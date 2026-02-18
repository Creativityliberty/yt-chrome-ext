/* ═══════════════════════════════════════════════════
   YT Content Genius — Tab Navigation
   Manages tab switching and panel visibility
   ═══════════════════════════════════════════════════ */

function switchToTab(name) {
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${name}`));
    if (name === "history") loadHistory();
}
