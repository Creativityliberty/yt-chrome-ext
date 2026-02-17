/* ═══════════════════════════════════════════════════
   YT Content Genius — Background Service Worker
   Relays messages from content script.
   ═══════════════════════════════════════════════════ */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "ghost_analyze" && message.channel) {
        // Store the channel for the popup to consume on next open
        chrome.storage.local.set({ ghostChannel: message.channel }, () => {
            sendResponse({ ok: true });
        });
        return true; // async response
    }
});
