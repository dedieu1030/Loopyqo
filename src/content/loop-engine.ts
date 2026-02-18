import type { Segment, Settings, LoopStatePayload, Message } from "../shared/messages";
import { DEFAULT_SETTINGS } from "../shared/messages";

export type LoopStateCallback = (state: LoopStatePayload) => void;

export class LoopEngine {
    private video: HTMLVideoElement | null = null;
    private activeSegment: Segment | null = null;
    private isLooping = false;
    private currentRep = 0;
    private settings: Settings = { ...DEFAULT_SETTINGS };
    private pauseTimeout: ReturnType<typeof setTimeout> | null = null;
    private isPaused = false;
    private onStateChange: LoopStateCallback | null = null;
    private boundOnTimeUpdate: (() => void) | null = null;

    // Playlist mode
    private playlist: Segment[] = [];
    private playlistIndex = -1;
    private isPlaylistMode = false;

    setVideo(video: HTMLVideoElement) {
        this.detach();
        this.video = video;
    }

    setSettings(settings: Settings) {
        this.settings = settings;
    }

    onStateChanged(callback: LoopStateCallback) {
        this.onStateChange = callback;
    }

    getState(): LoopStatePayload {
        return {
            isLooping: this.isLooping,
            activeSegment: this.activeSegment,
            currentRep: this.currentRep,
            totalReps: this.activeSegment?.repeats || 0,
        };
    }

    startLoop(segment: Segment) {
        this.stopLoop();
        this.activeSegment = segment;
        this.isLooping = true;
        this.currentRep = 0;
        this.isPaused = false;

        if (this.video) {
            this.video.currentTime = segment.startTime;
            this.video.play();

            this.boundOnTimeUpdate = () => this.onTimeUpdate();
            this.video.addEventListener("timeupdate", this.boundOnTimeUpdate);
        }

        this.emitState();
    }

    stopLoop() {
        this.isLooping = false;

        if (this.pauseTimeout) {
            clearTimeout(this.pauseTimeout);
            this.pauseTimeout = null;
        }
        this.isPaused = false;

        if (this.video && this.boundOnTimeUpdate) {
            this.video.removeEventListener("timeupdate", this.boundOnTimeUpdate);
            this.boundOnTimeUpdate = null;
        }

        this.activeSegment = null;
        this.currentRep = 0;
        this.emitState();
    }

    toggleLoop(segment: Segment) {
        if (this.isLooping && this.activeSegment?.id === segment.id) {
            this.stopLoop();
        } else {
            this.startLoop(segment);
        }
    }

    // ─── Playlist Mode ───

    startPlaylist(segments: Segment[]) {
        if (segments.length === 0) return;
        this.isPlaylistMode = true;
        this.playlist = [...segments];
        this.playlistIndex = 0;
        this.startLoop(this.playlist[0]);
    }

    stopPlaylist() {
        this.isPlaylistMode = false;
        this.playlist = [];
        this.playlistIndex = -1;
        this.stopLoop();
    }

    private advancePlaylist() {
        this.playlistIndex++;
        if (this.playlistIndex < this.playlist.length) {
            this.startLoop(this.playlist[this.playlistIndex]);
        } else {
            this.stopPlaylist();
        }
    }

    // ─── Time Update Logic ───

    private onTimeUpdate() {
        if (!this.video || !this.activeSegment || !this.isLooping || this.isPaused) return;

        const currentTime = this.video.currentTime;
        const { endTime, startTime, repeats, pause } = this.activeSegment;
        const effectivePause = pause ?? this.settings.defaultPause;
        const effectiveRepeats = repeats ?? this.settings.defaultRepeats;

        if (currentTime >= endTime) {
            this.currentRep++;

            // Check if we've reached the target number of reps
            if (effectiveRepeats > 0 && this.currentRep >= effectiveRepeats) {
                if (this.isPlaylistMode) {
                    this.advancePlaylist();
                } else {
                    this.stopLoop();
                }
                return;
            }

            // Pause before next rep if configured
            if (effectivePause > 0) {
                this.video.pause();
                this.isPaused = true;
                this.emitState();

                this.pauseTimeout = setTimeout(() => {
                    this.isPaused = false;
                    if (this.video && this.isLooping) {
                        this.video.currentTime = startTime;
                        this.video.play();
                    }
                    this.emitState();
                }, effectivePause * 1000);
            } else {
                this.video.currentTime = startTime;
            }

            this.emitState();
        }
    }

    private emitState() {
        if (this.onStateChange) {
            this.onStateChange(this.getState());
        }

        // Broadcast to side panel
        try {
            chrome.runtime.sendMessage({
                action: "LOOP_STATE_CHANGED",
                payload: this.getState(),
            } as Message).catch(() => { });
        } catch {
            // Content script context may be invalidated
        }
    }

    detach() {
        this.stopLoop();
        this.video = null;
    }

    isActive() {
        return this.isLooping;
    }

    getActiveSegment() {
        return this.activeSegment;
    }
}

export const loopEngine = new LoopEngine();
