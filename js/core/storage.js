/* ═══════════════════════════════════════════════════
   YT Content Genius — Storage Module
   Chrome storage helpers for keys, favorites, and history
   ═══════════════════════════════════════════════════ */

// ═══════════════════════════════════════════════════
//  API KEYS MANAGEMENT
// ═══════════════════════════════════════════════════

function withKeys(fn) {
    chrome.storage.local.get(
        ["transcriptKey", "geminiKey", "geminiModel", "youtubeDataKey"],
        r => {
            fn(
                r.transcriptKey || "",
                r.geminiKey || "",
                r.geminiModel || "gemini-2.5-flash",
                r.youtubeDataKey || ""
            );
        }
    );
}

// ═══════════════════════════════════════════════════
//  FAVORITES / RECENT CHANNELS
// ═══════════════════════════════════════════════════

const elFavBar = document.getElementById("favorites-bar");

function loadFavorites() {
    chrome.storage.local.get(["recentChannels"], r => {
        const recent = r.recentChannels || [];
        if (!recent.length) {
            elFavBar.innerHTML = "";
            return;
        }
        elFavBar.innerHTML = recent
            .slice(0, 5)
            .map(ch => `<button class="fav-chip" data-ch="${esc(ch)}">${esc(ch)}</button>`)
            .join("");
        elFavBar.querySelectorAll(".fav-chip").forEach(btn => {
            btn.addEventListener("click", () => {
                document.getElementById("channel-input").value = btn.dataset.ch;
            });
        });
    });
}

function saveToRecent(channelInput) {
    chrome.storage.local.get(["recentChannels"], r => {
        let recent = r.recentChannels || [];
        recent = recent.filter(c => c !== channelInput);
        recent.unshift(channelInput);
        recent = recent.slice(0, 10);
        chrome.storage.local.set({ recentChannels: recent });
    });
}

// ═══════════════════════════════════════════════════
//  HISTORY (saved sessions)
// ═══════════════════════════════════════════════════

const elHistoryList = document.getElementById("history-list");

function saveToHistory(channelInput, chatHist, rawMd) {
    const item = {
        id: Date.now(),
        channel: channelInput,
        date: new Date().toISOString(),
        chatHistory: chatHist,
        markdown: rawMd
    };
    chrome.storage.local.get(["analysisHistory"], r => {
        const hist = r.analysisHistory || [];
        hist.unshift(item);
        chrome.storage.local.set({ analysisHistory: hist.slice(0, 20) });
    });
}

function loadHistory() {
    chrome.storage.local.get(["analysisHistory"], r => {
        const hist = r.analysisHistory || [];
        if (!hist.length) {
            elHistoryList.innerHTML = `<div class="empty-state">
        <span class="material-icons-round">inbox</span>
        <p>Aucune analyse sauvegardée.</p>
      </div>`;
            return;
        }
        elHistoryList.innerHTML = "";
        hist.forEach(item => {
            const card = document.createElement("div");
            card.className = "history-card glass-light";
            const date = new Date(item.date).toLocaleDateString("fr-FR");
            card.innerHTML = `
        <div class="hc-header">
          <div>
            <strong>${esc(item.channel || "Canal inconnu")}</strong>
            <div class="hc-date">${date}</div>
          </div>
          <button class="hc-delete icon-btn" title="Supprimer">
            <span class="material-icons-round">delete</span>
          </button>
        </div>
      `;
            card.addEventListener("click", e => {
                if (e.target.closest(".hc-delete")) return;
                chatHistory = item.chatHistory || [];
                lastRawMd = item.markdown || "";
                document.getElementById("chat-messages").innerHTML = "";
                chatHistory.forEach(h => {
                    if (h.role === "user" && chatHistory.indexOf(h) === 0) return;
                    addChatMessage(h.role === "model" ? "ai" : "user", h.parts?.[0]?.text || "");
                });
                switchToTab("chat");
            });
            card.querySelector(".hc-delete").addEventListener("click", e => {
                e.stopPropagation();
                chrome.storage.local.get(["analysisHistory"], r2 => {
                    const filtered = (r2.analysisHistory || []).filter(x => x.id !== item.id);
                    chrome.storage.local.set({ analysisHistory: filtered }, loadHistory);
                });
            });
            elHistoryList.appendChild(card);
        });
    });
}
