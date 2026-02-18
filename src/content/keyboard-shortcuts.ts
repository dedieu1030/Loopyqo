import { toggleLoop, getPointA, getPointB, setPointAValue, setPointBValue } from "./player-controls";

let boundHandler: ((e: KeyboardEvent) => void) | null = null;

export function initKeyboardShortcuts(video: HTMLVideoElement) {
    removeKeyboardShortcuts();

    boundHandler = (e: KeyboardEvent) => {
        // Don't capture when typing in inputs
        const target = e.target as HTMLElement;
        if (
            target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable
        ) {
            return;
        }

        if (!e.altKey) return;

        switch (e.key.toLowerCase()) {
            case "a":
                e.preventDefault();
                e.stopPropagation();
                setPointAValue(video.currentTime);
                break;
            case "b":
                e.preventDefault();
                e.stopPropagation();
                setPointBValue(video.currentTime);
                break;
            case "l":
                e.preventDefault();
                e.stopPropagation();
                toggleLoop(video);
                break;
        }
    };

    document.addEventListener("keydown", boundHandler, true);
}

export function removeKeyboardShortcuts() {
    if (boundHandler) {
        document.removeEventListener("keydown", boundHandler, true);
        boundHandler = null;
    }
}
