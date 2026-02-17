// ═══════════════════════════════════════════════════
//  YT Content Genius — Options page logic V4
// ═══════════════════════════════════════════════════

const elTranscript = document.getElementById("transcript-key");
const elGemini = document.getElementById("gemini-key");
const elModel = document.getElementById("gemini-model");
const elYtData = document.getElementById("youtube-data-key");
const elSave = document.getElementById("save-btn");
const elClear = document.getElementById("clear-btn");
const elStatus = document.getElementById("status-msg");

function showStatus(icon, msg, color = "var(--green)") {
    elStatus.innerHTML = `<span class="material-icons-round" style="color:${color}">${icon}</span> ${msg}`;
    setTimeout(() => { elStatus.innerHTML = ""; }, 2500);
}

// Load saved values
chrome.storage.local.get(["transcriptKey", "geminiKey", "geminiModel", "youtubeDataKey"], r => {
    elTranscript.value = r.transcriptKey || "";
    elGemini.value = r.geminiKey || "";
    elModel.value = r.geminiModel || "gemini-2.5-flash";
    elYtData.value = r.youtubeDataKey || "";
});

// Save
elSave.addEventListener("click", () => {
    chrome.storage.local.set({
        transcriptKey: elTranscript.value.trim(),
        geminiKey: elGemini.value.trim(),
        geminiModel: elModel.value,
        youtubeDataKey: elYtData.value.trim()
    }, () => {
        showStatus("check_circle", "Enregistré !");
    });
});

// Clear
elClear.addEventListener("click", () => {
    chrome.storage.local.remove(["transcriptKey", "geminiKey", "geminiModel", "youtubeDataKey"], () => {
        elTranscript.value = "";
        elGemini.value = "";
        elModel.value = "gemini-2.5-flash";
        elYtData.value = "";
        showStatus("delete_sweep", "Toutes les clés ont été supprimées.", "var(--red)");
    });
});
