/* ═══════════════════════════════════════════════════
   YT Content Genius — Progress Stepper
   Visual progress indicator for multi-step operations
   ═══════════════════════════════════════════════════ */

const elStepper = document.getElementById("stepper");

function showStepper() {
    elStepper.classList.remove("hidden");
}

function hideStepper() {
    elStepper.classList.add("hidden");
}

function setStep(n) {
    const steps = [
        { icon: "search", label: "Résolution" },
        { icon: "video_library", label: "Vidéos" },
        { icon: "description", label: "Transcripts" },
        { icon: "psychology", label: "Analyse IA" }
    ];
    document.querySelectorAll(".step").forEach((el, i) => {
        el.classList.toggle("active", i + 1 === n);
        el.classList.toggle("done", i + 1 < n);
    });
}

function resetStepper() {
    document.querySelectorAll(".step").forEach(el => {
        el.classList.remove("active", "done");
    });
}
