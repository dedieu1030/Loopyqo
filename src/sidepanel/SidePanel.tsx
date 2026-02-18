import { useState, useEffect, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SegmentList } from "./components/SegmentList";
import { HistoryView } from "./components/HistoryView";
import { PlaylistMode } from "./components/PlaylistMode";
import { SettingsView } from "./components/SettingsView";
import type { Segment, Settings, Message, VideoChangedPayload, LoopStatePayload } from "@/shared/messages";
import { DEFAULT_SETTINGS } from "@/shared/messages";
import { Repeat, Clock, Star, Settings as SettingsIcon, ListMusic } from "lucide-react";

export function SidePanel() {
    const [currentVideoId, setCurrentVideoId] = useState("");
    const [currentVideoTitle, setCurrentVideoTitle] = useState("");
    const [segments, setSegments] = useState<Segment[]>([]);
    const [allSegments, setAllSegments] = useState<Record<string, Segment[]>>({});
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
    const [loopState, setLoopState] = useState<LoopStatePayload>({
        isLooping: false,
        activeSegment: null,
        currentRep: 0,
        totalReps: 0,
    });

    const loadSegments = useCallback(async () => {
        if (!currentVideoId) return;
        try {
            const segs = await chrome.runtime.sendMessage({
                action: "GET_SEGMENTS",
                payload: { videoId: currentVideoId },
            });
            setSegments(segs || []);
        } catch { /* ignore */ }
    }, [currentVideoId]);

    const loadAllSegments = useCallback(async () => {
        try {
            const all = await chrome.runtime.sendMessage({ action: "GET_ALL_SEGMENTS" });
            setAllSegments(all || {});
        } catch { /* ignore */ }
    }, []);

    const loadSettings = useCallback(async () => {
        try {
            const s = await chrome.runtime.sendMessage({ action: "GET_SETTINGS" });
            if (s) setSettings(s);
        } catch { /* ignore */ }
    }, []);

    useEffect(() => {
        loadSettings();
        loadAllSegments();

        // Listen for messages
        const listener = (message: Message) => {
            if (message.action === "VIDEO_CHANGED") {
                const payload = message.payload as VideoChangedPayload;
                setCurrentVideoId(payload.videoId);
                setCurrentVideoTitle(payload.videoTitle);
            } else if (message.action === "SEGMENT_UPDATED") {
                loadSegments();
                loadAllSegments();
            } else if (message.action === "LOOP_STATE_CHANGED") {
                setLoopState(message.payload as LoopStatePayload);
            }
        };

        chrome.runtime.onMessage.addListener(listener);
        return () => chrome.runtime.onMessage.removeListener(listener);
    }, [loadSegments, loadAllSegments, loadSettings]);

    useEffect(() => {
        if (currentVideoId) {
            loadSegments();
        }
    }, [currentVideoId, loadSegments]);

    const handlePlaySegment = async (segment: Segment) => {
        try {
            // Send to the active tab's content script
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab?.id) {
                chrome.tabs.sendMessage(tab.id, {
                    action: "PLAY_SEGMENT",
                    payload: { segment },
                });
            }
        } catch { /* ignore */ }
    };

    const handleStopLoop = async () => {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab?.id) {
                chrome.tabs.sendMessage(tab.id, { action: "STOP_LOOP" });
            }
        } catch { /* ignore */ }
    };

    const handleDeleteSegment = async (segment: Segment) => {
        await chrome.runtime.sendMessage({
            action: "DELETE_SEGMENT",
            payload: { videoId: segment.videoId, segmentId: segment.id },
        });
    };

    const handleUpdateSegment = async (segment: Segment) => {
        await chrome.runtime.sendMessage({
            action: "UPDATE_SEGMENT",
            payload: { segment },
        });
    };

    const handleUpdateSettings = async (newSettings: Partial<Settings>) => {
        const updated = await chrome.runtime.sendMessage({
            action: "UPDATE_SETTINGS",
            payload: newSettings,
        });
        if (updated) setSettings(updated);
    };

    const favorites = segments.filter((s) => s.isFavorite);

    return (
        <TooltipProvider>
            <div className="flex h-screen flex-col bg-background text-foreground overflow-hidden">
                {/* Header */}
                <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                    <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                            <Repeat className="h-4 w-4 text-primary" />
                        </div>
                        <h1 className="text-sm font-semibold tracking-tight">Loopyqo</h1>
                    </div>
                    {loopState.isLooping && (
                        <div className="ml-auto flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                            </span>
                            <span className="text-xs text-green-500 font-medium">
                                {loopState.totalReps > 0
                                    ? `${loopState.currentRep}/${loopState.totalReps}`
                                    : `${loopState.currentRep} ∞`}
                            </span>
                        </div>
                    )}
                </div>

                {/* Current Video Info */}
                {currentVideoTitle && (
                    <div className="border-b border-border px-4 py-2">
                        <p className="text-xs text-muted-foreground truncate">{currentVideoTitle}</p>
                    </div>
                )}

                {/* Tabs */}
                <Tabs defaultValue="segments" className="flex flex-1 flex-col overflow-hidden">
                    <TabsList className="mx-3 mt-2 grid w-auto grid-cols-5 bg-muted/50">
                        <TabsTrigger value="segments" className="text-xs gap-1">
                            <Repeat className="h-3 w-3" />
                            <span className="hidden sm:inline">Segments</span>
                        </TabsTrigger>
                        <TabsTrigger value="favorites" className="text-xs gap-1">
                            <Star className="h-3 w-3" />
                            <span className="hidden sm:inline">Favs</span>
                        </TabsTrigger>
                        <TabsTrigger value="playlist" className="text-xs gap-1">
                            <ListMusic className="h-3 w-3" />
                            <span className="hidden sm:inline">Playlist</span>
                        </TabsTrigger>
                        <TabsTrigger value="history" className="text-xs gap-1">
                            <Clock className="h-3 w-3" />
                            <span className="hidden sm:inline">History</span>
                        </TabsTrigger>
                        <TabsTrigger value="settings" className="text-xs gap-1">
                            <SettingsIcon className="h-3 w-3" />
                            <span className="hidden sm:inline">Settings</span>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="segments" className="flex-1 overflow-hidden mt-0">
                        <SegmentList
                            segments={segments}
                            activeSegmentId={loopState.activeSegment?.id || null}
                            onPlay={handlePlaySegment}
                            onStop={handleStopLoop}
                            onDelete={handleDeleteSegment}
                            onUpdate={handleUpdateSegment}
                            isLooping={loopState.isLooping}
                        />
                    </TabsContent>

                    <TabsContent value="favorites" className="flex-1 overflow-hidden mt-0">
                        <SegmentList
                            segments={favorites}
                            activeSegmentId={loopState.activeSegment?.id || null}
                            onPlay={handlePlaySegment}
                            onStop={handleStopLoop}
                            onDelete={handleDeleteSegment}
                            onUpdate={handleUpdateSegment}
                            isLooping={loopState.isLooping}
                        />
                    </TabsContent>

                    <TabsContent value="playlist" className="flex-1 overflow-hidden mt-0">
                        <PlaylistMode
                            segments={segments}
                            onPlayPlaylist={(segs) => {
                                // Send playlist to content script
                                chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
                                    if (tab?.id) {
                                        // For now, play first segment
                                        if (segs.length > 0) {
                                            handlePlaySegment(segs[0]);
                                        }
                                    }
                                });
                            }}
                        />
                    </TabsContent>

                    <TabsContent value="history" className="flex-1 overflow-hidden mt-0">
                        <HistoryView
                            allSegments={allSegments}
                            onPlay={handlePlaySegment}
                            onDelete={handleDeleteSegment}
                        />
                    </TabsContent>

                    <TabsContent value="settings" className="flex-1 overflow-hidden mt-0">
                        <SettingsView
                            settings={settings}
                            onUpdate={handleUpdateSettings}
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </TooltipProvider>
    );
}
