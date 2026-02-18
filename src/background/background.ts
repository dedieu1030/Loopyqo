import {
    getSegmentsByVideo,
    getAllSegments,
    saveSegment,
    updateSegment,
    deleteSegment,
    getSettings,
    updateSettings,
} from "./storage";
import type { Message, SaveSegmentPayload, GetSegmentsPayload, DeleteSegmentPayload, UpdateSegmentPayload } from "../shared/messages";

// Open side panel on extension icon click
chrome.action.onClicked.addListener((tab) => {
    if (tab.id) {
        chrome.sidePanel.open({ tabId: tab.id });
    }
});

// Enable side panel for all tabs
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// Message handler
chrome.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse);
    return true; // async response
});

async function handleMessage(
    message: Message,
    _sender: chrome.runtime.MessageSender
): Promise<unknown> {
    switch (message.action) {
        case "SAVE_SEGMENT": {
            const { segment } = message.payload as SaveSegmentPayload;
            const saved = await saveSegment(segment);
            // Notify all tabs and panels
            broadcastMessage({ action: "SEGMENT_UPDATED", payload: { segment: saved } });
            return saved;
        }

        case "GET_SEGMENTS": {
            const { videoId } = message.payload as GetSegmentsPayload;
            return getSegmentsByVideo(videoId);
        }

        case "GET_ALL_SEGMENTS": {
            return getAllSegments();
        }

        case "DELETE_SEGMENT": {
            const { videoId, segmentId } = message.payload as DeleteSegmentPayload;
            await deleteSegment(videoId, segmentId);
            broadcastMessage({ action: "SEGMENT_UPDATED", payload: { videoId, segmentId, deleted: true } });
            return { success: true };
        }

        case "UPDATE_SEGMENT": {
            const { segment } = message.payload as UpdateSegmentPayload;
            await updateSegment(segment);
            broadcastMessage({ action: "SEGMENT_UPDATED", payload: { segment } });
            return { success: true };
        }

        case "GET_SETTINGS": {
            return getSettings();
        }

        case "UPDATE_SETTINGS": {
            return updateSettings(message.payload as Record<string, unknown>);
        }

        default:
            return { error: "Unknown action" };
    }
}

function broadcastMessage(message: Message) {
    // Send to all tabs (content scripts)
    chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
            if (tab.id) {
                chrome.tabs.sendMessage(tab.id, message).catch(() => { });
            }
        });
    });

    // Send to runtime (side panel)
    chrome.runtime.sendMessage(message).catch(() => { });
}
