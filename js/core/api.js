/* ═══════════════════════════════════════════════════
   YT Content Genius — API Module
   External API calls: TranscriptAPI, YouTube Data API, Gemini AI
   ═══════════════════════════════════════════════════ */

const TA_BASE = "https://transcriptapi.com/api/v2/youtube";

// ═══════════════════════════════════════════════════
//  TRANSCRIPT API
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
    let results = [],
        cont = null,
        safe = 0;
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
        videoId: r.videoId,
        title: r.title,
        viewCountText: r.viewCount ? `${r.viewCount} views` : "",
        lengthText: "",
        thumbnails: r.thumbnail?.url ? [{ url: r.thumbnail.url }] : []
    }));
}

async function fetchTranscript(vid, key) {
    const d = await taFetch(
        `/transcript?video_url=${encodeURIComponent(vid)}&send_metadata=true&format=json&include_timestamp=false`,
        key
    );
    const transcript = Array.isArray(d?.transcript)
        ? d.transcript.map(s => s.text).join(" ")
        : typeof d?.transcript === "string"
            ? d.transcript
            : "";
    return {
        videoId: vid,
        title: d?.metadata?.title || "",
        author: d?.metadata?.author_name || "",
        transcript
    };
}

// ═══════════════════════════════════════════════════
//  YOUTUBE COMMENTS API (v3)
// ═══════════════════════════════════════════════════

async function fetchComments(videoId, ytKey) {
    if (!ytKey) return [];
    try {
        const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
            videoId
        )}&maxResults=50&order=relevance&key=${encodeURIComponent(ytKey)}`;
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
//  GEMINI AI ENGINE
// ═══════════════════════════════════════════════════

async function callGemini({ geminiKey, model, contents }) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
    )}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const body = {
        contents,
        generationConfig: { temperature: 0.8, topP: 0.95, maxOutputTokens: 8192 }
    };
    const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`Erreur moteur IA [${r.status}]`);
    const data = await r.json();
    return data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "(Réponse vide)";
}

// ═══════════════════════════════════════════════════
//  IMAGEN 3 (Image Generation)
// ═══════════════════════════════════════════════════

async function callImagen(prompt, geminiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:generateContent?key=${encodeURIComponent(
        geminiKey
    )}`;
    const body = {
        contents: [{ parts: [{ text: prompt }] }]
    };
    const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    if (!r.ok) {
        const err = await r.text();
        throw new Error(`Imagen error [${r.status}]: ${err}`);
    }
    const data = await r.json();
    const base64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64) throw new Error("Aucune image générée");
    return base64;
}
