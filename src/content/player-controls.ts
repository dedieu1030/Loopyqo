import { loopEngine } from "./loop-engine";
import type { Segment, LoopStatePayload, Settings } from "../shared/messages";
import { formatTime, parseTime, DEFAULT_SETTINGS } from "../shared/messages";

let controlBar: HTMLDivElement | null = null;
let pointA: number | null = null;
let pointB: number | null = null;
let currentSettings: Settings = { ...DEFAULT_SETTINGS };
let segments: Segment[] = [];
let activeSegmentId: string | null = null;

// ─── DOM Refs ───
let timeADisplay: HTMLInputElement;
let timeBDisplay: HTMLInputElement;
let loopBtn: HTMLButtonElement;
let loopStatusDot: HTMLSpanElement;
let repCountInput: HTMLInputElement;
let pauseInput: HTMLInputElement;
let segmentSelect: HTMLSelectElement;
let saveBtn: HTMLButtonElement;
let repDisplay: HTMLSpanElement;

export function getPointA() { return pointA; }
export function getPointB() { return pointB; }
export function setPointAValue(t: number) { pointA = t; if (timeADisplay) timeADisplay.value = formatTime(t); }
export function setPointBValue(t: number) { pointB = t; if (timeBDisplay) timeBDisplay.value = formatTime(t); }

export function setSettings(s: Settings) {
    currentSettings = s;
    if (repCountInput) repCountInput.value = String(s.defaultRepeats);
    if (pauseInput) pauseInput.value = String(s.defaultPause);
}

export function setSegments(segs: Segment[]) {
    segments = segs;
    updateSegmentSelect();
}

export function injectControls(video: HTMLVideoElement): HTMLDivElement | null {
    // Remove existing
    removeControls();

    // Find the best injection point — OUTSIDE the player to avoid overflow clipping
    // Strategy: insert below #player-container-outer or below #movie_player's parent
    const injectionTarget = findInjectionTarget();
    if (!injectionTarget) {
        console.log("[Loopyqo] Could not find injection target");
        return null;
    }

    controlBar = document.createElement("div");
    controlBar.id = "loopyqo-controls";
    controlBar.className = "loopyqo-bar";

    controlBar.innerHTML = `
    <div class="loopyqo-bar-inner">
      <!-- Left: A/B Points -->
      <div class="loopyqo-group">
        <button class="loopyqo-btn loopyqo-btn-a" id="loopyqo-set-a" title="Set Point A (Alt+A)">
          <span class="loopyqo-btn-label">A</span>
        </button>
        <input type="text" class="loopyqo-time-input" id="loopyqo-time-a" value="--:--.---" title="Start time (editable)" />

        <span class="loopyqo-separator">→</span>

        <button class="loopyqo-btn loopyqo-btn-b" id="loopyqo-set-b" title="Set Point B (Alt+B)">
          <span class="loopyqo-btn-label">B</span>
        </button>
        <input type="text" class="loopyqo-time-input" id="loopyqo-time-b" value="--:--.---" title="End time (editable)" />
      </div>

      <!-- Center: Loop Toggle -->
      <div class="loopyqo-group loopyqo-center">
        <button class="loopyqo-btn loopyqo-btn-loop" id="loopyqo-toggle-loop" title="Toggle Loop (Alt+L)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 2l4 4-4 4"/>
            <path d="M3 11v-1a4 4 0 0 1 4-4h14"/>
            <path d="M7 22l-4-4 4-4"/>
            <path d="M21 13v1a4 4 0 0 1-4 4H3"/>
          </svg>
          <span class="loopyqo-loop-dot" id="loopyqo-loop-dot"></span>
        </button>
        <span class="loopyqo-rep-display" id="loopyqo-rep-display"></span>
      </div>

      <!-- Right: Config -->
      <div class="loopyqo-group">
        <label class="loopyqo-label">
          <span class="loopyqo-label-text">×</span>
          <input type="number" class="loopyqo-num-input" id="loopyqo-rep-count" min="0" value="${currentSettings.defaultRepeats}" title="Repeat count (0 = ∞)" />
        </label>
        <label class="loopyqo-label">
          <span class="loopyqo-label-text">⏸</span>
          <input type="number" class="loopyqo-num-input" id="loopyqo-pause" min="0" step="0.1" value="${currentSettings.defaultPause}" title="Pause between reps (seconds)" />
        </label>
        <select class="loopyqo-select" id="loopyqo-segment-select" title="Select segment">
          <option value="">New segment</option>
        </select>
        <button class="loopyqo-btn loopyqo-btn-save" id="loopyqo-save" title="Save segment">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/>
            <polyline points="7 3 7 8 15 8"/>
          </svg>
        </button>
      </div>
    </div>
  `;

    // Insert at the injection point
    injectionTarget.element.insertAdjacentElement(injectionTarget.position, controlBar);
    console.log("[Loopyqo] Control bar injected at:", injectionTarget.description);

    // Cache refs
    timeADisplay = controlBar.querySelector("#loopyqo-time-a") as HTMLInputElement;
    timeBDisplay = controlBar.querySelector("#loopyqo-time-b") as HTMLInputElement;
    loopBtn = controlBar.querySelector("#loopyqo-toggle-loop") as HTMLButtonElement;
    loopStatusDot = controlBar.querySelector("#loopyqo-loop-dot") as HTMLSpanElement;
    repCountInput = controlBar.querySelector("#loopyqo-rep-count") as HTMLInputElement;
    pauseInput = controlBar.querySelector("#loopyqo-pause") as HTMLInputElement;
    segmentSelect = controlBar.querySelector("#loopyqo-segment-select") as HTMLSelectElement;
    saveBtn = controlBar.querySelector("#loopyqo-save") as HTMLButtonElement;
    repDisplay = controlBar.querySelector("#loopyqo-rep-display") as HTMLSpanElement;

    // Bind events
    bindEvents(video);

    return controlBar;
}

// ─── Find where to inject the control bar ───
// We try several strategies in order, to be resilient to YouTube DOM changes
function findInjectionTarget(): { element: Element; position: InsertPosition; description: string } | null {
    // Strategy 1: After #below element (primary layout area below video)
    const below = document.querySelector("#below");
    if (below) {
        return { element: below, position: "beforebegin", description: "before #below" };
    }

    // Strategy 2: After #player-container-outer
    const playerOuter = document.querySelector("#player-container-outer");
    if (playerOuter) {
        return { element: playerOuter, position: "afterend", description: "after #player-container-outer" };
    }

    // Strategy 3: After #player-container
    const playerContainer = document.querySelector("#player-container");
    if (playerContainer) {
        return { element: playerContainer, position: "afterend", description: "after #player-container" };
    }

    // Strategy 4: After ytd-player
    const ytdPlayer = document.querySelector("ytd-player");
    if (ytdPlayer) {
        return { element: ytdPlayer, position: "afterend", description: "after ytd-player" };
    }

    // Strategy 5: After #movie_player (last resort)
    const moviePlayer = document.querySelector("#movie_player");
    if (moviePlayer) {
        return { element: moviePlayer, position: "afterend", description: "after #movie_player" };
    }

    return null;
}

function bindEvents(video: HTMLVideoElement) {
    const setABtn = controlBar?.querySelector("#loopyqo-set-a");
    const setBBtn = controlBar?.querySelector("#loopyqo-set-b");

    setABtn?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        pointA = video.currentTime;
        timeADisplay.value = formatTime(pointA);
    });

    setBBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        pointB = video.currentTime;
        timeBDisplay.value = formatTime(pointB);
    });

    loopBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleLoop(video);
    });

    saveBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveCurrentSegment();
    });

    // Manual time editing
    timeADisplay?.addEventListener("change", () => {
        pointA = parseTime(timeADisplay.value);
        timeADisplay.value = formatTime(pointA);
    });

    timeBDisplay?.addEventListener("change", () => {
        pointB = parseTime(timeBDisplay.value);
        timeBDisplay.value = formatTime(pointB);
    });

    // Segment select
    segmentSelect?.addEventListener("change", () => {
        const seg = segments.find(s => s.id === segmentSelect.value);
        if (seg) {
            pointA = seg.startTime;
            pointB = seg.endTime;
            timeADisplay.value = formatTime(seg.startTime);
            timeBDisplay.value = formatTime(seg.endTime);
            repCountInput.value = String(seg.repeats);
            pauseInput.value = String(seg.pause);
            activeSegmentId = seg.id;
        } else {
            activeSegmentId = null;
        }
    });

    // Stop events from bubbling to YouTube player
    controlBar?.addEventListener("click", (e) => e.stopPropagation());
    controlBar?.addEventListener("mousedown", (e) => e.stopPropagation());
    controlBar?.addEventListener("dblclick", (e) => e.stopPropagation());
    controlBar?.addEventListener("keydown", (e) => e.stopPropagation());
}

export function toggleLoop(video: HTMLVideoElement) {
    if (pointA === null || pointB === null) return;
    if (pointA >= pointB) return;

    const segment: Segment = {
        id: activeSegmentId || `temp_${Date.now()}`,
        videoId: getVideoId(),
        videoTitle: getVideoTitle(),
        label: "Quick Loop",
        startTime: pointA,
        endTime: pointB,
        repeats: parseInt(repCountInput?.value || "0", 10),
        pause: parseFloat(pauseInput?.value || "0.5"),
        isFavorite: false,
        createdAt: Date.now(),
    };

    loopEngine.toggleLoop(segment);
}

function saveCurrentSegment() {
    if (pointA === null || pointB === null || pointA >= pointB) return;

    const segment = {
        videoId: getVideoId(),
        videoTitle: getVideoTitle(),
        label: `Segment ${segments.length + 1}`,
        startTime: pointA,
        endTime: pointB,
        repeats: parseInt(repCountInput?.value || "0", 10),
        pause: parseFloat(pauseInput?.value || "0.5"),
        isFavorite: false,
    };

    chrome.runtime.sendMessage({
        action: "SAVE_SEGMENT",
        payload: { segment },
    });
}

function updateSegmentSelect() {
    if (!segmentSelect) return;
    const currentVal = segmentSelect.value;
    segmentSelect.innerHTML = '<option value="">New segment</option>';
    segments.forEach(seg => {
        const opt = document.createElement("option");
        opt.value = seg.id;
        opt.textContent = `${seg.label} (${formatTime(seg.startTime)} → ${formatTime(seg.endTime)})`;
        segmentSelect.appendChild(opt);
    });
    if (currentVal) segmentSelect.value = currentVal;
}

export function updateLoopState(state: LoopStatePayload) {
    if (!loopStatusDot || !loopBtn) return;

    if (state.isLooping) {
        loopStatusDot.classList.add("loopyqo-active");
        loopBtn.classList.add("loopyqo-btn-active");
        if (state.totalReps > 0) {
            repDisplay.textContent = `${state.currentRep}/${state.totalReps}`;
        } else {
            repDisplay.textContent = `${state.currentRep} ∞`;
        }
    } else {
        loopStatusDot.classList.remove("loopyqo-active");
        loopBtn.classList.remove("loopyqo-btn-active");
        repDisplay.textContent = "";
    }
}

export function removeControls() {
    controlBar?.remove();
    controlBar = null;
}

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
