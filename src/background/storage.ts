import type { Segment, Settings } from "../shared/messages";
import { DEFAULT_SETTINGS, generateId } from "../shared/messages";

// ─── Storage Keys ───
const SEGMENTS_KEY = "loopyqo_segments";
const SETTINGS_KEY = "loopyqo_settings";

// ─── Segment CRUD ───

export async function getSegmentsByVideo(videoId: string): Promise<Segment[]> {
    const data = await chrome.storage.local.get(SEGMENTS_KEY);
    const allSegments: Record<string, Segment[]> = (data[SEGMENTS_KEY] || {}) as Record<string, Segment[]>;
    return allSegments[videoId] || [];
}

export async function getAllSegments(): Promise<Record<string, Segment[]>> {
    const data = await chrome.storage.local.get(SEGMENTS_KEY);
    return (data[SEGMENTS_KEY] || {}) as Record<string, Segment[]>;
}

export async function saveSegment(
    segment: Omit<Segment, "id" | "createdAt">
): Promise<Segment> {
    const data = await chrome.storage.local.get(SEGMENTS_KEY);
    const allSegments: Record<string, Segment[]> = (data[SEGMENTS_KEY] || {}) as Record<string, Segment[]>;

    const newSegment: Segment = {
        ...segment,
        id: generateId(),
        createdAt: Date.now(),
    };

    if (!allSegments[segment.videoId]) {
        allSegments[segment.videoId] = [];
    }
    allSegments[segment.videoId].push(newSegment);

    await chrome.storage.local.set({ [SEGMENTS_KEY]: allSegments });
    return newSegment;
}

export async function updateSegment(segment: Segment): Promise<void> {
    const data = await chrome.storage.local.get(SEGMENTS_KEY);
    const allSegments: Record<string, Segment[]> = (data[SEGMENTS_KEY] || {}) as Record<string, Segment[]>;

    if (allSegments[segment.videoId]) {
        const index = allSegments[segment.videoId].findIndex(
            (s) => s.id === segment.id
        );
        if (index !== -1) {
            allSegments[segment.videoId][index] = segment;
            await chrome.storage.local.set({ [SEGMENTS_KEY]: allSegments });
        }
    }
}

export async function deleteSegment(
    videoId: string,
    segmentId: string
): Promise<void> {
    const data = await chrome.storage.local.get(SEGMENTS_KEY);
    const allSegments: Record<string, Segment[]> = (data[SEGMENTS_KEY] || {}) as Record<string, Segment[]>;

    if (allSegments[videoId]) {
        allSegments[videoId] = allSegments[videoId].filter(
            (s) => s.id !== segmentId
        );
        if (allSegments[videoId].length === 0) {
            delete allSegments[videoId];
        }
        await chrome.storage.local.set({ [SEGMENTS_KEY]: allSegments });
    }
}

// ─── Settings ───

export async function getSettings(): Promise<Settings> {
    const data = await chrome.storage.local.get(SETTINGS_KEY);
    return { ...DEFAULT_SETTINGS, ...(data[SETTINGS_KEY] || {}) };
}

export async function updateSettings(
    settings: Partial<Settings>
): Promise<Settings> {
    const current = await getSettings();
    const updated = { ...current, ...settings };
    await chrome.storage.local.set({ [SETTINGS_KEY]: updated });
    return updated;
}
