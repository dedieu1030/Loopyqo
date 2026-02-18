import { loopEngine } from "./loop-engine";
import {
    injectControls,
    removeControls,
    setSegments,
    setSettings,
    updateLoopState,
    setPointAValue,
    setPointBValue,
} from "./player-controls";
import { createOverlay, updateOverlay, removeOverlay } from "./timeline-overlay";
import { initKeyboardShortcuts, removeKeyboardShortcuts } from "./keyboard-shortcuts";
import type { Message, Segment, PlaySegmentPayload, LoopStatePayload } from "../shared/messages";

let currentVideoId = "";
let initialized = false;

// ─── Initialize ───

function init() {
    console.log("[Loopyqo] Content script loaded");

    // YouTube SPA navigation event
    document.addEventListener("yt-navigate-finish", () => {
        console.log("[Loopyqo] yt-navigate-finish detected");
        onNavigation();
    });

    // Also listen for URL changes via popstate
    window.addEventListener("popstate", () => {
        setTimeout(() => onNavigation(), 500);
    });

    // Listen for messages from background/side panel
    chrome.runtime.onMessage.addListener((message: Message) => {
        handleMessage(message);
    });

    // Check immediately AND with retries for initial page load
    // (yt-navigate-finish may have already fired before our script loaded)
    attemptInit();
}

function attemptInit() {
    if (isWatchPage()) {
        console.log("[Loopyqo] Watch page detected, starting initialization...");
        onNavigation();
    } else {
        console.log("[Loopyqo] Not a watch page, setting up observer...");
    }

    // Also observe DOM changes using MutationObserver as a fallback
    // YouTube loads content dynamically, so we need to detect when the player appears
    const observer = new MutationObserver(() => {
        if (isWatchPage() && !initialized) {
            console.log("[Loopyqo] Watch page detected via MutationObserver");
            onNavigation();
        }
    });

    observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true,
    });

    // Safety: also poll a few times for initial load
    let attempts = 0;
    const pollInterval = setInterval(() => {
        attempts++;
        if (isWatchPage() && !initialized) {
            console.log(`[Loopyqo] Watch page detected via polling (attempt ${attempts})`);
            onNavigation();
            clearInterval(pollInterval);
        }
        if (attempts >= 15) {
            clearInterval(pollInterval);
        }
    }, 1000);
}

function isWatchPage(): boolean {
    return window.location.pathname === "/watch";
}

async function onNavigation() {
    const videoId = getVideoId();

    // Skip if same video already initialized
    if (videoId && videoId === currentVideoId && initialized) return;

    // Clean up previous
    cleanup();

    if (!isWatchPage() || !videoId) return;

    currentVideoId = videoId;

    console.log(`[Loopyqo] Initializing for video: ${videoId}`);

    // Wait for video element to be ready
    const video = await waitForVideo();
    if (!video) {
        console.log("[Loopyqo] Video element not found after timeout");
        return;
    }

    console.log("[Loopyqo] Video element found, setting up...");

    // Set up loop engine
    loopEngine.setVideo(video);
    loopEngine.onStateChanged((state: LoopStatePayload) => {
        updateLoopState(state);
        const activeSegment = state.activeSegment;
        loadSegments().then((segs) => {
            updateOverlay(segs, activeSegment?.id || null, video.duration);
        });
    });

    // Load settings
    try {
        const response = await chrome.runtime.sendMessage({ action: "GET_SETTINGS" });
        if (response) {
            loopEngine.setSettings(response);
            setSettings(response);
        }
    } catch { /* extension context might be invalidated */ }

    // Wait for player container to be in the DOM
    const playerReady = await waitForElement("#movie_player", 10000);
    if (!playerReady) {
        console.log("[Loopyqo] Player container not found");
        return;
    }

    // Inject controls
    const controls = injectControls(video);
    if (controls) {
        console.log("[Loopyqo] Controls injected successfully");
        initialized = true;
    } else {
        console.log("[Loopyqo] Failed to inject controls");
        return;
    }

    // Create timeline overlay
    createOverlay();

    // Load and display segments
    const segments = await loadSegments();
    setSegments(segments);
    updateOverlay(segments, null, video.duration);

    // Set up keyboard shortcuts
    initKeyboardShortcuts(video);

    // Notify side panel of video change
    try {
        chrome.runtime.sendMessage({
            action: "VIDEO_CHANGED",
            payload: {
                videoId,
                videoTitle: getVideoTitle(),
            },
        });
    } catch { /* ignore */ }
}

async function loadSegments(): Promise<Segment[]> {
    try {
        const response = await chrome.runtime.sendMessage({
            action: "GET_SEGMENTS",
            payload: { videoId: currentVideoId },
        });
        return response || [];
    } catch {
        return [];
    }
}

function cleanup() {
    loopEngine.detach();
    removeControls();
    removeOverlay();
    removeKeyboardShortcuts();
    currentVideoId = "";
    initialized = false;
}

// ─── Message Handling ───

function handleMessage(message: Message) {
    switch (message.action) {
        case "PLAY_SEGMENT": {
            const { segment } = message.payload as PlaySegmentPayload;
            loopEngine.startLoop(segment);
            setPointAValue(segment.startTime);
            setPointBValue(segment.endTime);
            break;
        }

        case "STOP_LOOP": {
            loopEngine.stopLoop();
            break;
        }

        case "SEGMENT_UPDATED": {
            // Reload segments
            loadSegments().then((segs) => {
                setSegments(segs);
                const video = document.querySelector("video") as HTMLVideoElement;
                if (video) {
                    updateOverlay(segs, loopEngine.getActiveSegment()?.id || null, video.duration);
                }
            });
            break;
        }
    }
}

// ─── Utilities ───

function getVideoId(): string {
    const url = new URL(window.location.href);
    return url.searchParams.get("v") || "";
}

function getVideoTitle(): string {
    const titleEl = document.querySelector(
        "yt-formatted-string.style-scope.ytd-watch-metadata"
    ) as HTMLElement;
    return titleEl?.textContent?.trim() || document.title.replace(" - YouTube", "");
}

function waitForVideo(timeout = 15000): Promise<HTMLVideoElement | null> {
    return new Promise((resolve) => {
        // Check immediately
        const existing = document.querySelector("video") as HTMLVideoElement;
        if (existing && existing.readyState >= 1) {
            resolve(existing);
            return;
        }

        const startTime = Date.now();
        const interval = setInterval(() => {
            const video = document.querySelector("video") as HTMLVideoElement;
            if (video && video.readyState >= 1) {
                clearInterval(interval);
                resolve(video);
            } else if (Date.now() - startTime > timeout) {
                clearInterval(interval);
                // Try returning video even if not fully ready
                const v = document.querySelector("video") as HTMLVideoElement;
                resolve(v || null);
            }
        }, 300);
    });
}

function waitForElement(selector: string, timeout = 10000): Promise<Element | null> {
    return new Promise((resolve) => {
        const existing = document.querySelector(selector);
        if (existing) {
            resolve(existing);
            return;
        }

        const startTime = Date.now();
        const interval = setInterval(() => {
            const el = document.querySelector(selector);
            if (el) {
                clearInterval(interval);
                resolve(el);
            } else if (Date.now() - startTime > timeout) {
                clearInterval(interval);
                resolve(null);
            }
        }, 300);
    });
}

// ─── Start ───
init();
