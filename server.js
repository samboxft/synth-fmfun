import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    providerConfigured: Boolean(process.env.GEMINI_API_KEY),
    youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY),
    model: process.env.LYRIA_MODEL || "lyria-3-pro-preview"
  });
});

app.get("/api/youtube/search-playlists", async (req, res) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing YOUTUBE_API_KEY in .env" });
  }

  const query = String(req.query.q || "").trim();
  if (!query) {
    return res.status(400).json({ error: "Missing required query param: q" });
  }

  const maxResults = Math.min(Number(req.query.maxResults) || 5, 10);
  const params = new URLSearchParams({
    part: "snippet",
    type: "playlist",
    q: query,
    maxResults: String(maxResults),
    key: apiKey
  });

  try {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "YouTube search failed",
        details: data
      });
    }

    const playlists = (data.items || []).map((item) => ({
      playlistId: item?.id?.playlistId,
      title: item?.snippet?.title,
      channelTitle: item?.snippet?.channelTitle
    })).filter((x) => x.playlistId);

    return res.json({ query, playlists });
  } catch (err) {
    return res.status(500).json({
      error: "YouTube search crashed",
      details: err instanceof Error ? err.message : String(err)
    });
  }
});

app.get("/api/diagnostics", async (_req, res) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  const youtubeKey = process.env.YOUTUBE_API_KEY;
  const result = {
    ok: false,
    checks: {
      gemini: {
        configured: Boolean(geminiKey),
        ok: false,
        status: null,
        message: null
      },
      youtube: {
        configured: Boolean(youtubeKey),
        ok: false,
        status: null,
        message: null
      }
    }
  };

  if (!geminiKey) {
    result.checks.gemini.message = "Missing GEMINI_API_KEY";
  } else {
    try {
      const geminiResp = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models?key=" + encodeURIComponent(geminiKey),
        { method: "GET" }
      );
      const geminiData = await geminiResp.json().catch(() => ({}));
      result.checks.gemini.status = geminiResp.status;
      result.checks.gemini.ok = geminiResp.ok;
      result.checks.gemini.message = geminiResp.ok
        ? "Gemini key works."
        : geminiData?.error?.message || "Gemini check failed.";
    } catch (err) {
      result.checks.gemini.message = err instanceof Error ? err.message : String(err);
    }
  }

  if (!youtubeKey) {
    result.checks.youtube.message = "Missing YOUTUBE_API_KEY";
  } else {
    try {
      const params = new URLSearchParams({
        part: "snippet",
        type: "playlist",
        q: "royalty free music",
        maxResults: "1",
        key: youtubeKey
      });
      const ytResp = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`, {
        method: "GET"
      });
      const ytData = await ytResp.json().catch(() => ({}));
      result.checks.youtube.status = ytResp.status;
      result.checks.youtube.ok = ytResp.ok;
      result.checks.youtube.message = ytResp.ok
        ? "YouTube key works."
        : ytData?.error?.message || "YouTube check failed.";
    } catch (err) {
      result.checks.youtube.message = err instanceof Error ? err.message : String(err);
    }
  }

  result.ok = result.checks.gemini.ok && result.checks.youtube.ok;
  return res.status(result.ok ? 200 : 500).json(result);
});

app.post("/api/generate", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing GEMINI_API_KEY in .env" });
  }

  const prompt = req.body?.prompt;
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Prompt is required." });
  }

  const model = process.env.LYRIA_MODEL || "lyria-3-pro-preview";

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        model,
        input: prompt,
        response_format: { type: "audio" }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Music generation failed",
        details: data
      });
    }

    const audio = data?.output_audio?.data;
    const text = data?.output_text || "";
    if (!audio) {
      return res.status(502).json({ error: "No audio returned by model.", raw: data });
    }

    res.json({
      mimeType: "audio/mpeg",
      base64Audio: audio,
      lyrics: text
    });
  } catch (err) {
    res.status(500).json({
      error: "Failed to call Gemini API",
      details: err instanceof Error ? err.message : String(err)
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(port, () => {
  console.log(`RadioFusion running at http://localhost:${port}`);
});
