/* ═══════════════════════════════════════════════════
   YT Content Genius — V4 popup.js
   Material · MD→HTML · Chat · Export · History · Stepper
   + Tone · Viral Score · Comments · Image Prompts · Ghost Rider
   ═══════════════════════════════════════════════════ */

// ====== API base
const TA_BASE = "https://transcriptapi.com/api/v2/youtube";

// ====== UI refs — Scan tab
const elInput = document.getElementById("channel-input");
const elSearchBtn = document.getElementById("search-btn");
const elSort = document.getElementById("sort-select");
const elLimit = document.getElementById("limit-select");
const elTone = document.getElementById("tone-select");
const elStatusIcon = document.querySelector(".status-icon");
const elStatusText = document.getElementById("status-text");
const elList = document.getElementById("video-list");
const elMixBtn = document.getElementById("mix-btn");
const elMixText = document.getElementById("mix-btn-text");
const elLoader = document.getElementById("loader");
const elLoaderText = document.getElementById("loader-text");
const elOpenOpts = document.getElementById("open-options");
const elFavBar = document.getElementById("favorites-bar");
const elStepper = document.getElementById("stepper");
const elSelectAct = document.getElementById("select-actions");
const elSelectAll = document.getElementById("select-all");
const elDeselectAll = document.getElementById("deselect-all");
const elGetTitles = document.getElementById("get-titles");

// ====== UI refs — Chat tab
const elChatMsgs = document.getElementById("chat-messages");
const elChatInput = document.getElementById("chat-input");
const elChatSend = document.getElementById("chat-send");
const elExportCopy = document.getElementById("export-copy");
const elExportHtml = document.getElementById("export-html");
const elExportMd = document.getElementById("export-md");
const elExportJson = document.getElementById("export-json");
const elImgPrompts = document.getElementById("gen-img-prompts");
const elActShorts = document.getElementById("act-shorts");
const elActPersona = document.getElementById("act-persona");
const elActClickbait = document.getElementById("act-clickbait");
const elActTrend = document.getElementById("act-trend");
const elActThumbAB = document.getElementById("act-thumbnail-ab");

// ====== UI refs — History tab
const elHistoryList = document.getElementById("history-list");

// ====== UI refs — Studio tab
const elTabStudio = document.getElementById("tab-studio");
const elPlatformSelect = document.getElementById("platform-select");
const elStudioConceptBox = document.getElementById("studio-concept-box");
const elStudioGenBtn = document.getElementById("studio-gen-btn");
const elStudioResults = document.getElementById("studio-results");

// ====== Tone map
const TONE_MAP = {
    pro: "Professionnel — style clair, posé, crédible, vocabulaire expert.",
    edu: "Éducatif — pédagogue, exemples concrets, simplicité, progression logique.",
    humor: "Humoristique — blagues, auto-dérision, références pop culture, ton léger.",
    story: "Storytelling — narratif, tension dramatique, anecdotes, suspense.",
    provoc: "Provocateur — titres-chocs, phrases punch, opinions tranchées, teasing."
};

// ====== State
let lastVideos = [];
let chatHistory = [];   // [{ role, parts }]
let lastRawMd = "";
let lastChannelInput = "";

// ═══════════════════════════════════════════════════
//  MARKDOWN → HTML CONVERTER
// ═══════════════════════════════════════════════════

function mdToHtml(md) {
    if (!md) return "";
    let html = md;

    html = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    // Code blocks
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) =>
        `<pre><code class="lang-${lang}">${code.trim()}</code></pre>`
    );
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    // Headings
    html = html.replace(/^#### (.+)$/gm, "<h4>$1</h4>");
    html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");
    html = html.replace(/^---+$/gm, "<hr>");

    // Bold & italic
    html = html.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

    // Blockquotes
    html = html.replace(/^&gt; (.+)$/gm, "<blockquote>$1</blockquote>");

    // Tables
    html = html.replace(/^(\|.+\|)\n\|[-| :]+\|\n((?:\|.+\|\n?)*)/gm, (_, header, body) => {
        const ths = header.split("|").filter(c => c.trim()).map(c => `<th>${c.trim()}</th>`).join("");
        const rows = body.trim().split("\n").map(row => {
            const tds = row.split("|").filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join("");
            return `<tr>${tds}</tr>`;
        }).join("");
        return `<table><thead><tr>${ths}</tr></thead><tbody>${rows}</tbody></table>`;
    });

    // Lists
    html = html.replace(/^(\s*)[*\-] (.+)$/gm, (_, indent, text) => {
        const depth = Math.floor(indent.length / 4);
        return `<li data-depth="${depth}">${text}</li>`;
    });
    html = html.replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>");
    html = html.replace(/((?:<li[^>]*>.*<\/li>\n?)+)/g, match => `<ul>${match}</ul>`);

    // Paragraphs
    html = html.replace(/^(?!<[a-z/])((?!^\s*$).+)$/gm, "<p>$1</p>");
    html = html.replace(/<p>\s*<\/p>/g, "");

    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    return html;
}

// ═══════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════

function setStatus(msg, icon = "info") {
    elStatusText.textContent = msg;
    if (elStatusIcon) elStatusIcon.textContent = icon;
}

function showLoader(msg) {
    elLoader.classList.remove("hidden");
    elLoaderText.textContent = msg;
}
function hideLoader() { elLoader.classList.add("hidden"); }

function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2000);
}

function parseViewsText(vt) {
    if (!vt) return 0;
    try {
        let s = String(vt).toLowerCase().replace(/views|vues/g, "").trim().replace(/,/g, "");
        const m = s.endsWith("m") ? 1e6 : s.endsWith("k") ? 1e3 : 1;
        s = s.replace(/[mk]$/, "");
        const n = parseFloat(s);
        return isFinite(n) ? n * m : 0;
    } catch { return 0; }
}

function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function getSelectedIds() {
    return [...document.querySelectorAll(".video-select:checked")].map(c => c.value);
}

function withKeys(fn) {
    chrome.storage.local.get(["transcriptKey", "geminiKey", "geminiModel", "youtubeDataKey"], r => {
        fn(r.transcriptKey || "", r.geminiKey || "", r.geminiModel || "gemini-2.5-flash", r.youtubeDataKey || "");
    });
}

// ═══════════════════════════════════════════════════
//  VIRAL SCORE
// ═══════════════════════════════════════════════════

function getHeatLevel(viewsText) {
    const v = parseViewsText(viewsText);
    if (v >= 1_000_000) return 3;
    if (v >= 100_000) return 2;
    if (v >= 10_000) return 1;
    return 0;
}

function heatBadgeHtml(level) {
    if (level === 0) return "";
    const labels = { 1: "10K+", 2: "100K+", 3: "1M+" };
    return `<span class="heat-badge heat-${level}" title="Score viral">
    <span class="material-icons-round">local_fire_department</span>${labels[level]}
  </span>`;
}

// ═══════════════════════════════════════════════════
//  STEPPER
// ═══════════════════════════════════════════════════

function showStepper() { elStepper.classList.remove("hidden"); }
function hideStepper() { elStepper.classList.add("hidden"); }

function setStep(n) {
    const steps = elStepper.querySelectorAll(".step");
    const lines = elStepper.querySelectorAll(".step-line");
    steps.forEach((s, i) => {
        const idx = i + 1;
        s.classList.remove("active", "done");
        if (idx < n) s.classList.add("done");
        else if (idx === n) s.classList.add("active");
    });
    lines.forEach((l, i) => {
        l.classList.toggle("done", i + 1 < n);
    });
}

function resetStepper() {
    const steps = elStepper.querySelectorAll(".step");
    const lines = elStepper.querySelectorAll(".step-line");
    steps.forEach(s => s.classList.remove("active", "done"));
    lines.forEach(l => l.classList.remove("done"));
}

// ═══════════════════════════════════════════════════
//  FAVORITES / RECENT CHANNELS
// ═══════════════════════════════════════════════════

function loadFavorites() {
    chrome.storage.local.get(["recentChannels"], r => {
        const channels = r.recentChannels || [];
        elFavBar.innerHTML = "";
        channels.slice(0, 8).forEach(ch => {
            const chip = document.createElement("button");
            chip.className = "fav-chip";
            chip.innerHTML = `<span class="material-icons-round">schedule</span> ${esc(ch)}`;
            chip.addEventListener("click", () => {
                elInput.value = ch;
                elSearchBtn.click();
            });
            elFavBar.appendChild(chip);
        });
    });
}

function saveToRecent(channelInput) {
    chrome.storage.local.get(["recentChannels"], r => {
        let channels = r.recentChannels || [];
        channels = channels.filter(c => c !== channelInput);
        channels.unshift(channelInput);
        channels = channels.slice(0, 10);
        chrome.storage.local.set({ recentChannels: channels });
    });
}

// ═══════════════════════════════════════════════════
//  HISTORY (saved sessions)
// ═══════════════════════════════════════════════════

function saveToHistory(channelInput, chatHist, rawMd) {
    chrome.storage.local.get(["analysisHistory"], r => {
        const history = r.analysisHistory || [];
        history.unshift({
            id: Date.now(), channel: channelInput,
            date: new Date().toISOString(), chatHistory: chatHist, rawMd
        });
        chrome.storage.local.set({ analysisHistory: history.slice(0, 20) });
    });
}

function loadHistory() {
    chrome.storage.local.get(["analysisHistory"], r => {
        const history = r.analysisHistory || [];
        elHistoryList.innerHTML = "";
        if (!history.length) {
            elHistoryList.innerHTML = `<div class="empty-chat">
        <span class="material-icons-round">inbox</span>
        <p>Tes analyses pr\u00e9c\u00e9dentes appara\u00eetront ici.</p>
      </div>`;
            return;
        }
        history.forEach(item => {
            const card = document.createElement("div");
            card.className = "history-card";
            const date = new Date(item.date);
            const dateStr = `${date.toLocaleDateString("fr-FR")} à ${date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
            card.innerHTML = `
        <div class="hc-icon"><span class="material-icons-round">auto_awesome</span></div>
        <div class="hc-meta">
          <div class="hc-title">${esc(item.channel)}</div>
          <div class="hc-date">${dateStr}</div>
        </div>
        <button class="hc-delete" data-id="${item.id}" title="Supprimer">
          <span class="material-icons-round">close</span>
        </button>`;
            card.addEventListener("click", (e) => {
                if (e.target.closest(".hc-delete")) return;
                chatHistory = item.chatHistory || [];
                lastRawMd = item.rawMd || "";
                lastChannelInput = item.channel;
                elChatMsgs.innerHTML = "";
                chatHistory.forEach(h => {
                    if (h.role === "user" && chatHistory.indexOf(h) === 0) return;
                    addChatMessage(h.role === "model" ? "ai" : "user", h.parts?.[0]?.text || "");
                });
                switchToTab("chat");
            });
            card.querySelector(".hc-delete").addEventListener("click", (e) => {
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

// ═══════════════════════════════════════════════════
//  RENDER VIDEOS (with Viral Score badges)
// ═══════════════════════════════════════════════════

function renderVideos(videos) {
    elList.innerHTML = "";
    if (!videos?.length) {
        setStatus("Aucune vidéo trouvée.", "warning");
        elMixBtn.disabled = true;
        elSelectAct.classList.add("hidden");
        return;
    }
    videos.forEach(v => {
        const card = document.createElement("div");
        card.className = "video-card";
        const thumb = v?.thumbnails?.[0]?.url || "";
        const title = v?.title || "(sans titre)";
        const views = v?.viewCountText || "";
        const vid = v?.videoId || "";
        const len = v?.lengthText ? ` · ${v.lengthText}` : "";
        const heat = heatBadgeHtml(getHeatLevel(views));
        card.innerHTML = `
      <input class="check video-select" type="checkbox" value="${vid}" />
      <img class="thumb" src="${thumb}" alt="" loading="lazy" />
      <div class="meta">
        <p class="vtitle">${esc(title)}</p>
        <div class="vsub">
          <span class="material-icons-round">visibility</span>
          ${esc(views)}${esc(len)}
          ${heat}
        </div>
      </div>`;
        elList.appendChild(card);
    });
    setStatus(`${videos.length} vidéos chargées. Coche celles à mixer.`, "check_circle");
    elSelectAct.classList.remove("hidden");
    bindCheckboxes();
}

function bindCheckboxes() {
    const update = () => {
        const n = getSelectedIds().length;
        elMixBtn.disabled = n === 0;
        elMixText.textContent = n === 0 ? "Générer mon concept" : `Générer mon concept (${n})`;
    };
    document.querySelectorAll(".video-select").forEach(cb => cb.addEventListener("change", update));
    update();
}

// ═══════════════════════════════════════════════════
//  API CALLS
// ═══════════════════════════════════════════════════

async function taFetch(path, key) {
    const r = await fetch(`${TA_BASE}${path}`, {
        headers: { Authorization: `Bearer ${key}` }
    });
    if (!r.ok) throw new Error(`Erreur service [${r.status}]`);
    return r.json();
}

async function resolveChannel(input, key) {
    return (await taFetch(`/channel/resolve?input=${encodeURIComponent(input)}`, key)).channel_id;
}

async function fetchChannelVideos(ch, key, limit) {
    let results = [], cont = null, safe = 0;
    while (results.length < limit && safe++ < 10) {
        const path = cont
            ? `/channel/videos?continuation=${encodeURIComponent(cont)}`
            : `/channel/videos?channel=${encodeURIComponent(ch)}`;
        const d = await taFetch(path, key);
        results = results.concat(d?.results || []);
        cont = d?.continuation_token || null;
        if (!d?.has_more || !cont) break;
    }
    return results.slice(0, limit);
}

async function fetchChannelLatest(ch, key) {
    const d = await taFetch(`/channel/latest?channel=${encodeURIComponent(ch)}`, key);
    return (d?.results || []).map(r => ({
        videoId: r.videoId, title: r.title,
        viewCountText: r.viewCount ? `${r.viewCount} views` : "",
        lengthText: "", thumbnails: r.thumbnail?.url ? [{ url: r.thumbnail.url }] : []
    }));
}

async function fetchTranscript(vid, key) {
    const d = await taFetch(`/transcript?video_url=${encodeURIComponent(vid)}&send_metadata=true&format=json&include_timestamp=false`, key);
    const transcript = Array.isArray(d?.transcript)
        ? d.transcript.map(s => s.text).join(" ")
        : (typeof d?.transcript === "string" ? d.transcript : "");
    return { videoId: vid, title: d?.metadata?.title || "", author: d?.metadata?.author_name || "", transcript };
}

// ═══════════════════════════════════════════════════
//  YOUTUBE COMMENTS API (v3)
// ═══════════════════════════════════════════════════

async function fetchComments(videoId, ytKey) {
    if (!ytKey) return [];
    try {
        const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(videoId)}&maxResults=50&order=relevance&key=${encodeURIComponent(ytKey)}`;
        const r = await fetch(url);
        if (!r.ok) return []; // silently fail if no key or quota exceeded
        const data = await r.json();
        return (data.items || []).map(item => {
            const s = item.snippet?.topLevelComment?.snippet;
            return {
                author: s?.authorDisplayName || "",
                text: (s?.textDisplay || "").replace(/<[^>]+>/g, " ").slice(0, 500),
                likes: s?.likeCount || 0
            };
        });
    } catch {
        return [];
    }
}

// ═══════════════════════════════════════════════════
//  IA ENGINE
// ═══════════════════════════════════════════════════

async function callGemini({ geminiKey, model, contents }) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const body = {
        contents,
        generationConfig: { temperature: 0.8, topP: 0.95, maxOutputTokens: 8192 }
    };
    const r = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`Erreur moteur IA [${r.status}]`);
    const data = await r.json();
    return data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "(Réponse vide)";
}

// ═══════════════════════════════════════════════════
//  IMAGEN 3 (Nano Banana)
// ═══════════════════════════════════════════════════

async function callImagen(prompt, geminiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const body = {
        contents: [{ parts: [{ text: prompt }] }]
    };
    const r = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Erreur Imagen [${r.status}]`);
    }
    const data = await r.json();
    const part = data?.candidates?.[0]?.content?.parts?.[0];
    if (part?.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
    throw new Error("Aucune image générée.");
}

// ═══════════════════════════════════════════════════
//  MASTER PROMPT (with Tone + Comments)
// ═══════════════════════════════════════════════════

function buildMasterPrompt(channelInput, sources, allComments, tone) {
    const pack = sources.map((s, i) => {
        const tr = (s.transcript || "").slice(0, 15000);
        return `## Source ${i + 1}\n- videoId: ${s.videoId}\n- title: ${s.title}\n- channel: ${s.author}\n\n### Transcript\n${tr}`;
    }).join("\n\n---\n\n");

    // Build comments section
    let commentSection = "";
    if (allComments.length > 0) {
        const commentPack = allComments.slice(0, 80).map(c =>
            `- [${c.likes} likes] ${c.author}: ${c.text}`
        ).join("\n");
        commentSection = `\n\nCommentaires du public (top ${allComments.length}):\n${commentPack}\n`;
    } else {
        commentSection = "\n\n> Note: Commentaires non disponibles (clé YouTube Data non configurée).\n";
    }

    // Tone instruction
    const toneLabel = TONE_MAP[tone] || TONE_MAP.pro;
    const toneInstruction = `- Ton souhaité: ${toneLabel}\n  Adapte le vocabulaire, le rythme, les hooks et les exemples à ce style.`;

    return `Tu es un stratège YouTube senior et scriptwriter expert.

Contexte:
- Chaîne analysée: ${channelInput}
- Objectif: générer 1 concept de vidéo ORIGINAL basé sur les patterns de réussite et les angles manquants.
${toneInstruction}

Données sources:
${pack}
${commentSection}

Ta mission (réponds en **Markdown propre** avec titres, listes, tableaux):
1) **ANALYSE**: 5 patterns qui font performer ces vidéos
2) **ANGLES**: 10 idées de vidéos nouvelles
3) **CHOIX**: la meilleure idée + justification (5 lignes)
4) **TITRES**: 8 titres "fort CTR" + 3 variantes safe
5) **THUMBNAIL**: 3 concepts de miniatures (texte court + description visuel détaillé)
6) **TIMELINE**: minute par minute (8-12 min, hook 0-10s)
7) **SCRIPT OUTLINE**: plan détaillé + transitions
8) **DESCRIPTION**: SEO + chapitrage + 15 tags
9) **BONUS**: "ce que le concurrent a oublié" (3 points)${allComments.length > 0 ? '\n10) **COMMENT GAPS**: 5 questions/frustrations récurrentes du public restées sans réponse adéquate' : ''}

Utilise des tableaux Markdown quand c'est pertinent. Sois précis et prêt à utiliser.`;
}

// ═══════════════════════════════════════════════════
//  CHAT SYSTEM
// ═══════════════════════════════════════════════════

function addChatMessage(role, text) {
    const empty = elChatMsgs.querySelector(".empty-chat");
    if (empty) empty.remove();

    const div = document.createElement("div");
    div.className = `msg ${role === "user" ? "user" : "ai"}`;

    if (role === "user") {
        div.textContent = text;
    } else {
        // MD to HTML
        let html = mdToHtml(text);

        // Inject "Générer Image" buttons for thumbnail concepts
        // Look for common patterns: **Concept 1**, **Miniature 1**, etc.
        html = html.replace(/<strong>(Concept \d+|Miniature \d+|Vignette \d+)<\/strong>(.*?)(?=<\/li>|<\/p>|<br>|$)/gi, (match, title, desc) => {
            const fullDesc = (title + " " + desc).replace(/<[^>]+>/g, " ").trim();
            return `${match} <button class="gen-btn-inline" data-prompt="${esc(fullDesc)}"><span class="material-icons-round">brush</span> Générer</button>`;
        });

        div.innerHTML = html;
        lastRawMd = text;

        // Add "Select for Studio" button at the bottom of AI messages
        const studioBtn = document.createElement("button");
        studioBtn.className = "chip-btn chip-purple studio-transfer-btn";
        studioBtn.innerHTML = `<span class="material-icons-round">movie_edit</span> Studio`;
        studioBtn.style.marginTop = "10px";
        studioBtn.addEventListener("click", () => selectForStudio(text));
        div.appendChild(studioBtn);

        // Attach listeners to newly created buttons
        div.querySelectorAll(".gen-btn-inline").forEach(btn => {
            btn.addEventListener("click", () => handleInlineGeneration(btn));
        });
    }

    elChatMsgs.appendChild(div);
    elChatMsgs.scrollTop = elChatMsgs.scrollHeight;
}

async function handleInlineGeneration(btn) {
    const prompt = btn.dataset.prompt;
    const originalContent = btn.innerHTML;

    btn.disabled = true;
    btn.innerHTML = `<span class="material-icons-round spin">hourglass_empty</span> Génération...`;

    const wrapper = document.createElement("div");
    wrapper.className = "gen-image-wrapper";
    wrapper.innerHTML = `<div class="gen-image-loading"><div class="spinner"></div><span>Création de la miniature...</span></div>`;
    btn.parentNode.insertBefore(wrapper, btn.nextSibling);
    elChatMsgs.scrollTop = elChatMsgs.scrollHeight;

    withKeys(async (_, geminiKey) => {
        if (!geminiKey) {
            toast("Clé API manquante.");
            wrapper.remove();
            btn.disabled = false;
            btn.innerHTML = originalContent;
            return;
        }

        try {
            const b64 = await callImagen(prompt, geminiKey);
            renderGeneratedImage(wrapper, b64, prompt);
        } catch (err) {
            console.error(err);
            toast("Erreur generation: " + err.message);
            wrapper.remove();
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalContent;
        }
    });
}

function renderGeneratedImage(wrapper, b64, prompt) {
    wrapper.innerHTML = `
        <img src="${b64}" alt="Miniature générée" />
        <div class="gen-image-actions">
            <button class="chip-btn chip-purple download-gen" title="Télécharger">
                <span class="material-icons-round">download</span>
            </button>
        </div>
    `;

    wrapper.querySelector(".download-gen").addEventListener("click", () => {
        const link = document.createElement("a");
        link.href = b64;
        link.download = `yt-thumbnail-${Date.now()}.png`;
        link.click();
    });
}

function addTypingIndicator() {
    const div = document.createElement("div");
    div.className = "typing-indicator";
    div.id = "typing";
    div.innerHTML = `<div class="dot"></div><div class="dot"></div><div class="dot"></div>`;
    elChatMsgs.appendChild(div);
    elChatMsgs.scrollTop = elChatMsgs.scrollHeight;
}

function removeTypingIndicator() {
    document.getElementById("typing")?.remove();
}

function switchToTab(name) {
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${name}`));
    if (name === "history") loadHistory();
}

// ═══════════════════════════════════════════════════
//  EXPORT
// ═══════════════════════════════════════════════════

function getExportData() {
    return {
        channel: lastChannelInput,
        timestamp: new Date().toISOString(),
        conversation: chatHistory.map(h => ({
            role: h.role === "model" ? "assistant" : h.role,
            content: h.parts?.[0]?.text || ""
        })),
        lastMarkdown: lastRawMd
    };
}

function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click(); a.remove();
    URL.revokeObjectURL(url);
}

// ═══════════════════════════════════════════════════
//  TAB NAVIGATION
// ═══════════════════════════════════════════════════

document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => switchToTab(tab.dataset.tab));
});

// ═══════════════════════════════════════════════════
//  EVENT LISTENERS
// ═══════════════════════════════════════════════════

// -- Options
elOpenOpts.addEventListener("click", () => chrome.runtime.openOptionsPage());

// -- Select All / Deselect
elSelectAll.addEventListener("click", () => {
    document.querySelectorAll(".video-select").forEach(cb => { cb.checked = true; });
    bindCheckboxes();
});
elDeselectAll.addEventListener("click", () => {
    document.querySelectorAll(".video-select").forEach(cb => { cb.checked = false; });
    bindCheckboxes();
});

// -- Get Titles
elGetTitles.addEventListener("click", () => {
    if (!lastVideos || lastVideos.length === 0) {
        toast("Aucune vidéo chargée.");
        return;
    }
    const channelName = elInput.value.trim() || "canal-inconnu";
    let md = `# Titres récupérés de la chaîne : ${channelName}\n`;
    md += `Date d'extraction : ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR")}\n\n`;
    md += `| Titre | Vues | Lien |\n`;
    md += `| :--- | :--- | :--- |\n`;

    lastVideos.forEach(v => {
        const title = v.title || "(sans titre)";
        const views = v.viewCountText || "N/A";
        const url = `https://www.youtube.com/watch?v=${v.videoId}`;
        md += `| ${title} | ${views} | [Lien](${url}) |\n`;
    });

    const filename = `titres-${channelName.replace(/[@/]/g, "")}-${Date.now()}.md`;
    downloadFile(filename, md, "text/markdown;charset=utf-8");
    toast("Liste des titres téléchargée !");
});

// -- Search
elSearchBtn.addEventListener("click", async () => {
    const input = elInput.value.trim();
    if (!input) return setStatus("Entre un @handle ou URL.", "warning");

    withKeys(async (tKey) => {
        if (!tKey) { toast("Configure tes clés API dans les paramètres."); return; }

        try {
            elSearchBtn.disabled = true;
            const btnIcon = elSearchBtn.querySelector(".material-icons-round");
            if (btnIcon) btnIcon.textContent = "hourglass_top";
            elList.innerHTML = "";
            showStepper();
            setStep(1);
            showLoader("Résolution de la chaîne…");

            const chId = await resolveChannel(input, tKey);
            setStep(2);
            const limit = Number(elLimit.value || "30");

            if (elSort.value === "recent") {
                showLoader("Récupération des dernières vidéos…");
                lastVideos = await fetchChannelLatest(chId, tKey);
            } else {
                showLoader("Récupération des vidéos…");
                lastVideos = await fetchChannelVideos(chId, tKey, limit);
                lastVideos.sort((a, b) => parseViewsText(b.viewCountText) - parseViewsText(a.viewCountText));
            }

            saveToRecent(input);
            loadFavorites();
            hideStepper();
            hideLoader();
            renderVideos(lastVideos);
        } catch (err) {
            console.error(err);
            hideStepper();
            hideLoader();
            setStatus(`Erreur : ${err.message || "vérifie la chaîne ou paramètres"}`, "error");
            toast(`Détail : ${err.message}`);
        } finally {
            elSearchBtn.disabled = false;
            const btnIcon = elSearchBtn.querySelector(".material-icons-round");
            if (btnIcon) btnIcon.textContent = "bolt";
        }
    });
});

// -- Mix (Generate)
elMixBtn.addEventListener("click", async () => {
    const selected = getSelectedIds();
    if (!selected.length) return;
    lastChannelInput = elInput.value.trim();
    const tone = elTone.value;

    withKeys(async (tKey, gKey, gModel, ytKey) => {
        if (!tKey || !gKey) {
            toast("Configure tes clés dans les paramètres.");
            return;
        }

        try {
            elMixBtn.disabled = true;
            elMixBtn.classList.add("pulse");
            elMixText.textContent = "Analyse en cours…";
            showStepper();
            setStep(3);
            showLoader(`Extraction des données (0/${selected.length})…`);

            // Fetch transcripts
            const sources = [];
            for (let i = 0; i < selected.length; i++) {
                showLoader(`Extraction ${i + 1}/${selected.length}…`);
                sources.push(await fetchTranscript(selected[i], tKey));
            }

            // Fetch comments (if YouTube Data key configured)
            let allComments = [];
            if (ytKey) {
                showLoader("Récupération des commentaires…");
                for (const vid of selected) {
                    const comments = await fetchComments(vid, ytKey);
                    allComments = allComments.concat(comments);
                }
                // Sort by likes and deduplicate
                allComments.sort((a, b) => b.likes - a.likes);
            }

            setStep(4);
            showLoader("Analyse IA en cours…");
            const prompt = buildMasterPrompt(lastChannelInput, sources, allComments, tone);

            chatHistory = [{ role: "user", parts: [{ text: prompt }] }];

            const result = await callGemini({
                geminiKey: gKey, model: gModel,
                contents: chatHistory.map(h => ({ role: h.role, parts: h.parts }))
            });

            chatHistory.push({ role: "model", parts: [{ text: result }] });

            // Save to history
            saveToHistory(lastChannelInput, chatHistory, result);

            // Switch to chat tab and show result
            switchToTab("chat");
            elChatMsgs.innerHTML = "";
            addChatMessage("ai", result);

            hideStepper();
            hideLoader();
            setStatus("Analyse terminée ! Résultat dans l'onglet Chat.", "check_circle");
        } catch (err) {
            console.error(err);
            hideStepper();
            hideLoader();
            setStatus("Erreur pendant l'analyse.", "error");
            toast("Une erreur est survenue. Réessaie.");
        } finally {
            elMixBtn.disabled = false;
            elMixBtn.classList.remove("pulse");
            elMixText.textContent = `Générer mon concept (${selected.length})`;
        }
    });
});

// -- Chat send
async function sendChatMessage() {
    const text = elChatInput.value.trim();
    if (!text || chatHistory.length === 0) return;

    addChatMessage("user", text);
    chatHistory.push({ role: "user", parts: [{ text }] });
    elChatInput.value = "";

    withKeys(async (_, gKey, gModel) => {
        if (!gKey) { toast("Configure ta clé IA dans les paramètres."); return; }

        addTypingIndicator();

        try {
            const result = await callGemini({
                geminiKey: gKey, model: gModel,
                contents: chatHistory.map(h => ({ role: h.role, parts: h.parts }))
            });
            chatHistory.push({ role: "model", parts: [{ text: result }] });
            removeTypingIndicator();
            addChatMessage("ai", result);
        } catch (err) {
            removeTypingIndicator();
            addChatMessage("ai", `<strong>Erreur :</strong> Une erreur est survenue. Vérifie ta connexion et réessaie.`);
            console.error(err);
        }
    });
}

elChatSend.addEventListener("click", sendChatMessage);
elChatInput.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
});

// -- Image Prompts Builder
elImgPrompts.addEventListener("click", () => {
    if (chatHistory.length === 0) { toast("Lance d'abord une analyse."); return; }

    const imgPromptRequest = `Génère 3 prompts ultra-détaillés et prêts à copier-coller pour Midjourney (format: --ar 16:9 --v 6 --style raw) pour chacun des 3 concepts de miniatures proposés plus haut.

Pour chaque prompt, inclus :
- Sujet principal et composition précise
- Palette de couleurs et éclairage (golden hour, studio, néon, etc.)
- Style photographique (cinématique, portrait, macro, flat lay, etc.)
- Texte overlay suggéré (position et typographie)
- Ambiance et émotion visée

Présente les prompts dans des blocs de code pour faciliter le copier-coller.`;

    addChatMessage("user", imgPromptRequest);
    chatHistory.push({ role: "user", parts: [{ text: imgPromptRequest }] });

    withKeys(async (_, gKey, gModel) => {
        if (!gKey) return;
        addTypingIndicator();
        try {
            const result = await callGemini({
                geminiKey: gKey, model: gModel,
                contents: chatHistory.map(h => ({ role: h.role, parts: h.parts }))
            });
            chatHistory.push({ role: "model", parts: [{ text: result }] });
            removeTypingIndicator();
            addChatMessage("ai", result);
        } catch (err) {
            removeTypingIndicator();
            addChatMessage("ai", `<strong>Erreur :</strong> Impossible de générer les prompts image.`);
            console.error(err);
        }
    });
});

// -- Exports
elExportCopy.addEventListener("click", async () => {
    if (!lastRawMd) { toast("Rien à copier."); return; }
    await navigator.clipboard.writeText(lastRawMd);
    toast("Copié dans le presse-papiers !");
});

elExportHtml.addEventListener("click", () => {
    if (!lastRawMd) { toast("Rien à exporter."); return; }
    const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>YT Content Genius — Export</title>
<style>body{font-family:Inter,system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;background:#0d0d0d;color:#f0f0f0;line-height:1.7;}
h1{color:#e53935;border-bottom:2px solid #333;padding-bottom:6px;}h2{color:#42a5f5;}h3{color:#ccc;}
table{width:100%;border-collapse:collapse;margin:12px 0;}th,td{padding:8px 12px;border:1px solid #333;text-align:left;}th{background:#1a1a1a;color:#42a5f5;}
code{background:#1a1a1a;padding:2px 6px;border-radius:4px;color:#ce93d8;}pre{background:#0a0a0a;border:1px solid #333;border-radius:8px;padding:14px;overflow-x:auto;}
blockquote{border-left:3px solid #ab47bc;padding:6px 14px;margin:8px 0;color:#aaa;background:#111;}
a{color:#42a5f5;}</style></head>
<body>${mdToHtml(lastRawMd)}</body></html>`;
    downloadFile("yt-content-genius-export.html", html, "text/html;charset=utf-8");
    toast("HTML exporté !");
});

elExportMd.addEventListener("click", () => {
    if (!lastRawMd) { toast("Rien à exporter."); return; }
    downloadFile("yt-content-genius-export.md", lastRawMd, "text/markdown;charset=utf-8");
    toast("Markdown exporté !");
});

elExportJson.addEventListener("click", () => {
    if (chatHistory.length === 0) { toast("Rien à exporter."); return; }
    downloadFile("yt-content-genius-export.json", JSON.stringify(getExportData(), null, 2), "application/json;charset=utf-8");
    toast("JSON exporté !");
});

// ═══════════════════════════════════════════════════
//  V5 — AI ACTION BUTTONS
// ═══════════════════════════════════════════════════

// Helper: send a follow-up prompt and get AI response in chat
function sendAiAction(promptText, errorMsg) {
    if (chatHistory.length === 0) { toast("Lance d'abord une analyse."); return; }
    addChatMessage("user", promptText);
    chatHistory.push({ role: "user", parts: [{ text: promptText }] });

    withKeys(async (_, gKey, gModel) => {
        if (!gKey) { toast("Configure ta clé IA."); return; }
        addTypingIndicator();
        try {
            const result = await callGemini({
                geminiKey: gKey, model: gModel,
                contents: chatHistory.map(h => ({ role: h.role, parts: h.parts }))
            });
            chatHistory.push({ role: "model", parts: [{ text: result }] });
            removeTypingIndicator();
            addChatMessage("ai", result);
            return result;
        } catch (err) {
            removeTypingIndicator();
            addChatMessage("ai", `<strong>Erreur :</strong> ${errorMsg || "Une erreur est survenue."}`);
            console.error(err);
        }
    });
}

// 1) Shorts Repurposing 📱
elActShorts.addEventListener("click", () => {
    sendAiAction(
        `Convertis le concept de vidéo proposé en **3 scripts YouTube Shorts viraux** (< 60 secondes chacun).

Pour chaque Short, utilise ce format :
### Short 1 : [Titre accrocheur]
- **HOOK (0-3s)** : La phrase d'accroche qui arrête le scroll
- **BODY (3-45s)** : Le contenu principal, rythme rapide, phrases courtes
- **CTA (45-60s)** : L'appel à l'action + teaser pour la vidéo longue
- **Texte à l'écran** : 3-5 textes overlay clés
- **Son/Musique** : Style recommandé

Les 3 Shorts doivent avoir des angles DIFFÉRENTS sur le même sujet.`,
        "Impossible de générer les scripts Shorts."
    );
});

// 2) Persona Cloner 🎭
elActPersona.addEventListener("click", () => {
    const persona = prompt(
        "Quel créateur veux-tu cloner ?\n\nExemples : MrBeast, Alex Hormozi, Squeezie, Léna Situations, Casey Neistat...\n\nOu tape un style custom.",
        "MrBeast"
    );
    if (!persona) return;

    sendAiAction(
        `Réécris ENTIÈREMENT le plan de vidéo proposé plus haut **dans le style de ${persona}**.

Adapte :
- Le **vocabulaire** et les expressions typiques de ${persona}
- Le **rythme** et la structure (comment ${persona} construit ses vidéos)
- Les **hooks** et titres (comment ${persona} capte l'attention)
- Le **ton** et l'énergie
- Les **transitions** et catch-phrases

Garde le même sujet mais transforme-le pour que ça ressemble à du vrai contenu de ${persona}. Inclus des exemples de phrases exactes que ${persona} dirait.`,
        `Impossible de cloner le style de ${persona}.`
    );
});

// 3) Clickbait-o-meter 🧲
elActClickbait.addEventListener("click", () => {
    if (chatHistory.length === 0) { toast("Lance d'abord une analyse."); return; }

    const promptText = `Analyse CHAQUE titre proposé plus haut et donne-leur un **score de clickbait de 0 à 100** :
- 0-20 = Safe (informatif, honnête)
- 21-50 = Modéré (accrocheur mais correct)
- 51-75 = Agressif (curiosity gap, sensationnel)
- 76-100 = Insane (pur pute-à-clic)

Pour chaque titre, réponds avec ce format EXACT (une ligne par titre):
TITLE: [le titre] | SCORE: [nombre] | VERDICT: [Safe/Modéré/Agressif/Insane] | RAISON: [1 phrase]

À la fin, donne le **score moyen** de tous les titres et une recommandation.`;

    addChatMessage("user", promptText);
    chatHistory.push({ role: "user", parts: [{ text: promptText }] });

    withKeys(async (_, gKey, gModel) => {
        if (!gKey) { toast("Configure ta clé IA."); return; }
        addTypingIndicator();
        try {
            const result = await callGemini({
                geminiKey: gKey, model: gModel,
                contents: chatHistory.map(h => ({ role: h.role, parts: h.parts }))
            });
            chatHistory.push({ role: "model", parts: [{ text: result }] });
            removeTypingIndicator();
            addChatMessage("ai", result);

            // Try to extract average score and render gauge
            const scoreMatch = result.match(/score\s*moyen[^:]*:\s*(\d+)/i)
                || result.match(/moyenne[^:]*:\s*(\d+)/i)
                || result.match(/(\d+)\s*\/\s*100/i);
            if (scoreMatch) {
                const score = Math.min(100, Math.max(0, parseInt(scoreMatch[1])));
                renderClickbaitGauge(score);
            }
        } catch (err) {
            removeTypingIndicator();
            addChatMessage("ai", `<strong>Erreur :</strong> Impossible d'analyser le clickbait.`);
            console.error(err);
        }
    });
});

function renderClickbaitGauge(score) {
    const color = score <= 30 ? "var(--green)" : score <= 60 ? "#ffa726" : "var(--red)";
    const verdict = score <= 20 ? "Safe" : score <= 50 ? "Modéré" : score <= 75 ? "Agressif" : "INSANE";
    const gaugeDiv = document.createElement("div");
    gaugeDiv.className = "clickbait-gauge";
    gaugeDiv.innerHTML = `
        <div class="gauge-header">
            <span class="gauge-label">Clickbait-o-meter</span>
            <span class="gauge-score" style="color:${color}">${score}/100 — ${verdict}</span>
        </div>
        <div class="gauge-track">
            <div class="gauge-fill" style="width:0%"></div>
        </div>
        <div class="gauge-labels">
            <span>Safe</span><span>Modéré</span><span>Agressif</span><span>Insane</span>
        </div>`;
    elChatMsgs.appendChild(gaugeDiv);
    elChatMsgs.scrollTop = elChatMsgs.scrollHeight;
    // Animate fill
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            gaugeDiv.querySelector(".gauge-fill").style.width = `${score}%`;
        });
    });
}

// 4) Trend Pulse 📈
elActTrend.addEventListener("click", () => {
    sendAiAction(
        `Analyse la **tendance actuelle** du sujet de vidéo proposé ci-dessus.

Évalue les critères suivants :
1) **Volume de recherche estimé** : Le sujet est-il activement recherché ? (Haut / Moyen / Bas)
2) **Momentum** : Le sujet est-il en montée, stable, ou en déclin ?
3) **Concurrence YouTube** : Combien de créateurs majeurs couvrent déjà ce sujet ?
4) **Fenêtre d'opportunité** : Est-ce le bon moment pour publier ? (Oui / Risqué / Trop tard)
5) **Saisonnalité** : Le sujet est-il lié à une période spécifique ?

**VERDICT FINAL** : 🔥 HOT / 😐 WARM / ❄️ COLD

Justifie ton verdict en 3 lignes et propose un **timing de publication optimal** (jour de la semaine + heure).`,
        "Impossible d'analyser la tendance."
    );
});

// 5) Thumbnail A/B Simulator 🖼️
elActThumbAB.addEventListener("click", () => {
    sendAiAction(
        `Joue le rôle d'un expert CTR (Click-Through Rate) YouTube avec 10 ans d'expérience.

Analyse les 3 concepts de miniatures proposés plus haut et fais un **A/B/C test simulé** :

Pour chaque concept :
1) **Note CTR prédite** : /100 (sois précis et critique)
2) **Forces** : Ce qui fonctionne visuellement (2-3 points)
3) **Faiblesses** : Ce qui pourrait faire scroller (2-3 points)
4) **Amélioration** : 1 modification concrète pour augmenter le CTR de +15%

**CLASSEMENT FINAL** :
| Rang | Concept | Score CTR | Pourquoi |
|------|---------|-----------|----------|

**WINNER** : Quel concept publier et pourquoi en 2 phrases.`,
        "Impossible de simuler le test A/B."
    );
});

// ═══════════════════════════════════════════════════
//  GHOST RIDER — Check if content script sent a channel
// ═══════════════════════════════════════════════════

function checkGhostChannel() {
    chrome.storage.local.get(["ghostChannel"], r => {
        if (r.ghostChannel) {
            elInput.value = r.ghostChannel;
            chrome.storage.local.remove("ghostChannel");
            toast(`Chaîne détectée : ${r.ghostChannel}`);
        }
    });
}

// ═══════════════════════════════════════════════════
//  V6 — OMEGA CONTENT STUDIO
// ═══════════════════════════════════════════════════

let selectedConceptForStudio = "";

const OMEGA_PLATFORMS = {
    tiktok: {
        name: "TikTok",
        icon: "bolt",
        rules: "Pattern interrupt + scroll stop. 0–2s critical hook. Visuals: Fast cuts, text overlays, motion. Voiceover energy High. CTA: Tribal, urgent."
    },
    youtube: {
        name: "YouTube",
        icon: "smart_display",
        rules: "Search intent + binge. 0–30s critical hook. Pattern breaks every 60–90s. Cinematic B-roll. CTA: Value-driven, SEO-optimized."
    },
    instagram: {
        name: "Instagram",
        icon: "photo_camera",
        rules: "Aesthetic scroll + reels. Vertical native 9:16. High production value, brand consistency. CTA: Lifestyle-coded, aspirational."
    },
    facebook: {
        name: "Facebook",
        icon: "groups",
        rules: "Social sharing + watch party. Assume muted (captions mandatory). Emotive faces, relatable. CTA: Community-driven, shareability."
    },
    linkedin: {
        name: "LinkedIn",
        icon: "business_center",
        rules: "Professional authority. Insight-dense, career value. Clean B2B aesthetic. CTA: Value exchange, industry leadership."
    },
    twitter_x: {
        name: "Twitter/X",
        icon: "tag",
        rules: "Real-time commentary + threads. Screenshot culture, meme templates. Text-first. CTA: Thread continuation, curiosity."
    }
};

function selectForStudio(conceptText) {
    selectedConceptForStudio = conceptText;
    elStudioConceptBox.innerHTML = `<div class="concept-card">
        <span class="material-icons-round">description</span>
        <p>${esc(conceptText.slice(0, 100))}...</p>
    </div>`;
    toast("Concept sélectionné pour le Studio !");
    switchToTab("studio");
}

elStudioGenBtn.addEventListener("click", async () => {
    if (!selectedConceptForStudio && chatHistory.length === 0) {
        toast("Aucun concept à traiter. Lance une analyse d'abord.");
        return;
    }

    const platform = elPlatformSelect.value;
    const config = OMEGA_PLATFORMS[platform];

    withKeys(async (_, gKey, gModel) => {
        if (!gKey) { toast("Configure ta clé IA."); return; }

        elStudioGenBtn.disabled = true;
        elStudioGenBtn.innerHTML = `<span class="material-icons-round spin">sync</span> Fabrication OMEGA...`;
        elStudioResults.classList.remove("hidden");
        elStudioResults.innerHTML = `<div class="loader-inline"><div class="spinner"></div><span>Architecture cognitive en cours...</span></div>`;

        const prompt = `Utilise le framework **OMEGA-FACTORY-UNIVERSAL** pour transformer ce concept en un pack de contenu complet pour **${config.name}**.

RÈGLES PLATEFORME :
${config.rules}

CONCEPT SOURCE :
${selectedConceptForStudio || "Utilise le dernier concept de vidéo généré précédemment."}

TA MISSION :
Génère un pack **${config.name}** ultra-performant contenant :
1) **HOOKS OMEGA** : 5 variantes (Threat, Curiosity, Authority, Reward, Pattern Break).
2) **SCRIPT COGNITIF** : Sequence complète (Pattern Break -> Gap Expansion -> Authority -> Value -> Re-Hook -> CTA).
3) **THUMBNAIL DA-OMEGA** : Une description visuelle ultra-détaillée (style prompt Midjourney) utilisant le DA Framework V5-OMEGA.
4) **PRODUCTION GUIDE** : Éclairage recommandé, mouvements de caméra et pacing visuel.

Réponds en Markdown structuré avec des classes d'icônes spécifiées (ex: [HOOK], [SCRIPT], [DA-FRAMEWORK]).`;

        try {
            const result = await callGemini({
                geminiKey: gKey, model: gModel,
                contents: [{ role: "user", parts: [{ text: prompt }] }]
            });

            renderStudioResults(result, config);
        } catch (err) {
            console.error(err);
            elStudioResults.innerHTML = `<div class="error-msg">Échec de la génération OMEGA.</div>`;
        } finally {
            elStudioGenBtn.disabled = false;
            elStudioGenBtn.innerHTML = `<span class="material-icons-round">auto_fix_high</span> Générer le Pack OMEGA`;
        }
    });
});

function renderStudioResults(md, config) {
    // Basic segmentation for UI cards
    const sections = md.split(/#{2,3}/g).filter(s => s.trim());
    elStudioResults.innerHTML = "";

    sections.forEach(sec => {
        const lines = sec.trim().split("\n");
        const title = lines[0].trim();
        const body = lines.slice(1).join("\n");

        const card = document.createElement("div");
        card.className = "studio-card";

        const iconMap = {
            "HOOK": "anchor",
            "SCRIPT": "description",
            "THUMBNAIL": "image",
            "PRODUCTION": "videocam",
            "DA-FRAMEWORK": "brush"
        };

        let icon = config.icon;
        for (const [key, val] of Object.entries(iconMap)) {
            if (title.toUpperCase().includes(key)) { icon = val; break; }
        }

        card.innerHTML = `
            <div class="card-header">
                <span class="material-icons-round">${icon}</span>
                ${title}
                <span class="omega-badge">OMEGA</span>
            </div>
            <div class="card-body">
                ${mdToHtml(body)}
            </div>
        `;
        elStudioResults.appendChild(card);
    });

    elStudioResults.scrollIntoView({ behavior: "smooth" });
}

// ═══════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════

loadFavorites();
checkGhostChannel();
