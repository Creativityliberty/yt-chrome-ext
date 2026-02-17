/* ═══════════════════════════════════════════════════
   YT Content Genius — Content Script (Ghost Rider Mode)
   Detects the current YouTube channel and injects
   a floating "Analyze" button.
   ═══════════════════════════════════════════════════ */

(function () {
    "use strict";

    let currentChannel = null;
    let floatingBtn = null;

    // ── Extract channel handle or ID from the page ──

    function detectChannel() {
        // Method 1: canonical URL (most reliable on channel pages)
        const canonical = document.querySelector('link[rel="canonical"]');
        if (canonical) {
            const href = canonical.getAttribute("href") || "";
            // e.g. https://www.youtube.com/@MrBeast or /channel/UC...
            const matchHandle = href.match(/youtube\.com\/(@[\w.-]+)/);
            if (matchHandle) return matchHandle[1];
            const matchId = href.match(/youtube\.com\/channel\/(UC[\w-]+)/);
            if (matchId) return matchId[1];
        }

        // Method 2: URL path
        const path = window.location.pathname;
        const handleMatch = path.match(/^\/(@[\w.-]+)/);
        if (handleMatch) return handleMatch[1];
        const chanMatch = path.match(/^\/channel\/(UC[\w-]+)/);
        if (chanMatch) return chanMatch[1];

        // Method 3: meta tag
        const ogUrl = document.querySelector('meta[property="og:url"]');
        if (ogUrl) {
            const content = ogUrl.getAttribute("content") || "";
            const m = content.match(/youtube\.com\/(@[\w.-]+)/);
            if (m) return m[1];
        }

        // Method 4: channel name element (video watch page)
        const channelLink = document.querySelector(
            '#owner #channel-name a, ' +
            'ytd-video-owner-renderer a.yt-simple-endpoint, ' +
            '#upload-info #channel-name a'
        );
        if (channelLink) {
            const href = channelLink.getAttribute("href") || "";
            const m = href.match(/\/@([\w.-]+)/);
            if (m) return `@${m[1]}`;
        }

        return null;
    }

    // ── Inject floating button ──────────────────────

    function injectButton(channel) {
        if (floatingBtn) floatingBtn.remove();

        floatingBtn = document.createElement("button");
        floatingBtn.id = "ytcg-ghost-btn";
        floatingBtn.title = `Analyser ${channel}`;
        floatingBtn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
      <span>Analyser</span>
    `;

        floatingBtn.addEventListener("click", () => {
            // Store channel for popup to consume
            chrome.storage.local.set({ ghostChannel: channel });
            // Try to open the popup (this will fail in MV3, but we set the storage)
            // The user can click the extension icon
            chrome.runtime.sendMessage({ type: "ghost_analyze", channel });
            // Visual feedback
            floatingBtn.querySelector("span").textContent = "Ouvre l'extension →";
            floatingBtn.classList.add("ytcg-ghost-sent");
            setTimeout(() => {
                if (floatingBtn) {
                    floatingBtn.querySelector("span").textContent = "Analyser";
                    floatingBtn.classList.remove("ytcg-ghost-sent");
                }
            }, 3000);
        });

        document.body.appendChild(floatingBtn);
    }

    function removeButton() {
        if (floatingBtn) {
            floatingBtn.remove();
            floatingBtn = null;
        }
    }

    // ── Main detection logic ────────────────────────

    function checkPage() {
        const channel = detectChannel();
        if (channel && channel !== currentChannel) {
            currentChannel = channel;
            injectButton(channel);
        } else if (!channel) {
            currentChannel = null;
            removeButton();
        }
    }

    // Run on load
    setTimeout(checkPage, 1500);

    // YouTube SPA navigation: listen for yt-navigate-finish
    document.addEventListener("yt-navigate-finish", () => {
        setTimeout(checkPage, 1000);
    });

    // Fallback: MutationObserver on <title>
    const titleObserver = new MutationObserver(() => {
        setTimeout(checkPage, 800);
    });
    const titleEl = document.querySelector("title");
    if (titleEl) {
        titleObserver.observe(titleEl, { childList: true });
    }

    console.log("YT Content Genius — Ghost Rider loaded");
})();
