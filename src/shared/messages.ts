// ─── Message Types for cross-context communication ───

export interface Segment {
  id: string;
  videoId: string;
  videoTitle: string;
  label: string;
  startTime: number; // seconds with ms precision
  endTime: number;
  repeats: number; // 0 = infinite
  pause: number; // seconds between reps
  isFavorite: boolean;
  createdAt: number;
}

export interface Settings {
  defaultRepeats: number;
  defaultPause: number;
}

export const DEFAULT_SETTINGS: Settings = {
  defaultRepeats: 0, // infinite
  defaultPause: 0.5,
};

// ─── Message Actions ───

export type MessageAction =
  | "SET_A"
  | "SET_B"
  | "TOGGLE_LOOP"
  | "SAVE_SEGMENT"
  | "GET_SEGMENTS"
  | "GET_ALL_SEGMENTS"
  | "DELETE_SEGMENT"
  | "UPDATE_SEGMENT"
  | "PLAY_SEGMENT"
  | "STOP_LOOP"
  | "GET_CURRENT_VIDEO"
  | "GET_SETTINGS"
  | "UPDATE_SETTINGS"
  | "SEGMENT_UPDATED"
  | "VIDEO_CHANGED"
  | "LOOP_STATE_CHANGED";

export interface Message {
  action: MessageAction;
  payload?: unknown;
}

// ─── Typed payloads ───

export interface SaveSegmentPayload {
  segment: Omit<Segment, "id" | "createdAt">;
}

export interface GetSegmentsPayload {
  videoId: string;
}

export interface DeleteSegmentPayload {
  segmentId: string;
  videoId: string;
}

export interface UpdateSegmentPayload {
  segment: Segment;
}

export interface PlaySegmentPayload {
  segment: Segment;
}

export interface LoopStatePayload {
  isLooping: boolean;
  activeSegment: Segment | null;
  currentRep: number;
  totalReps: number;
}

export interface VideoChangedPayload {
  videoId: string;
  videoTitle: string;
}

// ─── Helpers ───

export function generateId(): string {
  return `seg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(3, "0")}`;
}

export function parseTime(timeStr: string): number {
  const parts = timeStr.split(":");
  if (parts.length === 2) {
    const mins = parseInt(parts[0], 10);
    const secParts = parts[1].split(".");
    const secs = parseInt(secParts[0], 10);
    const ms = secParts[1] ? parseInt(secParts[1].padEnd(3, "0"), 10) : 0;
    return mins * 60 + secs + ms / 1000;
  }
  return parseFloat(timeStr) || 0;
}
