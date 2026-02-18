import type { Segment } from "../shared/messages";

let overlayContainer: HTMLDivElement | null = null;
let resizeObserver: ResizeObserver | null = null;

export function createOverlay() {
    removeOverlay();

    const progressBar = document.querySelector(".ytp-progress-bar-container") as HTMLElement | null;
    if (!progressBar) return;

    overlayContainer = document.createElement("div");
    overlayContainer.id = "loopyqo-timeline-overlay";
    overlayContainer.className = "loopyqo-timeline-container";

    // Insert inside the progress bar area
    // We use z-index 0 in CSS to stay behind the red ball
    progressBar.appendChild(overlayContainer);

    // Watch for resize
    resizeObserver = new ResizeObserver(() => {
        // Segments will be re-rendered by the caller
    });
    resizeObserver.observe(progressBar);
}

export function updateOverlay(segments: Segment[], activeSegmentId: string | null, videoDuration: number) {
    if (!overlayContainer) return;
    if (videoDuration <= 0) return;

    const progressBar = overlayContainer.parentElement;
    if (!progressBar) return;
    const barWidth = progressBar.clientWidth;

    overlayContainer.innerHTML = "";

    segments.forEach((seg) => {
        const startPct = (seg.startTime / videoDuration) * 100;
        const widthPct = ((seg.endTime - seg.startTime) / videoDuration) * 100;

        const bar = document.createElement("div");
        bar.className = "loopyqo-segment-marker";
        if (seg.id === activeSegmentId) {
            bar.classList.add("loopyqo-segment-active");
        }
        bar.style.left = `${startPct}%`;
        bar.style.width = `${widthPct}%`;
        bar.title = `${seg.label}`;

        overlayContainer!.appendChild(bar);
    });
}

export function removeOverlay() {
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    overlayContainer?.remove();
    overlayContainer = null;
}
