/* ═══════════════════════════════════════════════════
   YT Content Genius — Core Utilities
   Helper functions for UI, formatting, and data parsing
   ═══════════════════════════════════════════════════ */

// UI refs (shared across modules)
const elStatusIcon = document.querySelector(".status-icon");
const elStatusText = document.getElementById("status-text");
const elLoader = document.getElementById("loader");
const elLoaderText = document.getElementById("loader-text");

// ═══════════════════════════════════════════════════
//  STATUS & LOADER
// ═══════════════════════════════════════════════════

function setStatus(msg, icon = "info") {
    elStatusText.textContent = msg;
    if (elStatusIcon) elStatusIcon.textContent = icon;
}

function showLoader(msg) {
    elLoader.classList.remove("hidden");
    elLoaderText.textContent = msg;
}

function hideLoader() {
    elLoader.classList.add("hidden");
}

// ═══════════════════════════════════════════════════
//  TOAST NOTIFICATIONS
// ═══════════════════════════════════════════════════

function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2000);
}

// ═══════════════════════════════════════════════════
//  DATA PARSING & FORMATTING
// ═══════════════════════════════════════════════════

function parseViewsText(vt) {
    if (!vt) return 0;
    try {
        let s = String(vt).toLowerCase().replace(/views|vues/g, "").trim().replace(/,/g, "");
        const m = s.endsWith("m") ? 1e6 : s.endsWith("k") ? 1e3 : 1;
        s = s.replace(/[mk]$/, "");
        const n = parseFloat(s);
        return isFinite(n) ? n * m : 0;
    } catch {
        return 0;
    }
}

function esc(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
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
//  VIDEO SELECTION
// ═══════════════════════════════════════════════════

function getSelectedIds() {
    return [...document.querySelectorAll(".video-select:checked")].map(c => c.value);
}
