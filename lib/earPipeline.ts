/**
 * ╔═══════════════════════════════════════════════════════════════════╗
 * ║ 📄  lib/earPipeline.ts                                             ║
 * ║ 🏷️  version:  3.1.0 (Ear Mode)                                     ║
 * ║ 👥  author:   Solar Team · Leanid + Claude + Dashka                ║
 * ║                                                                    ║
 * ║ 🎯  Pipeline: chunk → STT → translate → (optional TTS) → audio     ║
 * ║                                                                    ║
 * ║     Reuses existing /api/stt, /api/translate, /api/tts endpoints.  ║
 * ║     No backend changes required.                                   ║
 * ║                                                                    ║
 * ║     Failures are non-fatal: a bad chunk is a missing word, not a   ║
 * ║     broken product.                                                 ║
 * ╚═══════════════════════════════════════════════════════════════════╝
 */

export interface EarPipelineConfig {
  sourceLang: string;
  targetLang: string;
  voice: string;
  voiceEnabled: boolean;
}

export interface EarPipelineResult {
  source: string;
  translated: string;
  audioBlob: Blob | null; // null if voice disabled
  timings: {
    sttMs: number;
    translateMs: number;
    ttsMs: number;
    totalMs: number;
  };
}

async function stt(blob: Blob, language: string): Promise<string> {
  const form = new FormData();
  form.append("file", blob, "chunk.webm");
  form.append("language", language);

  const res = await fetch("/api/stt", { method: "POST", body: form });
  if (!res.ok) throw new Error(`STT ${res.status}`);
  const data = await res.json();
  if (data.status !== "ok" && data.status !== "success") {
    throw new Error(data.message || "STT failed");
  }
  return (data.text || data.transcript || "").trim();
}

async function translate(
  text: string,
  source: string,
  target: string
): Promise<string> {
  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      source_language: source,
      target_language: target,
    }),
  });
  if (!res.ok) throw new Error(`Translate ${res.status}`);
  const data = await res.json();
  if (data.status !== "ok" && data.status !== "success") {
    throw new Error(data.message || "Translate failed");
  }
  return (data.translated_text || "").trim();
}

async function tts(text: string, language: string, voice: string): Promise<Blob> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language, voice }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}`);
  return await res.blob();
}

/**
 * Process a single audio chunk through the full pipeline.
 * Returns null for non-fatal cases (silent chunk, empty result).
 */
export async function processEarChunk(
  audioBlob: Blob,
  config: EarPipelineConfig
): Promise<EarPipelineResult | null> {
  const t0 = performance.now();

  // 1. STT
  const tStt = performance.now();
  let sourceText: string;
  try {
    sourceText = await stt(audioBlob, config.sourceLang);
  } catch (err) {
    console.warn("[ear] STT failed, skipping chunk", err);
    return null;
  }
  const sttMs = performance.now() - tStt;

  if (!sourceText || sourceText.length < 2) return null;

  // 2. Translate
  const tTrans = performance.now();
  let translated: string;
  try {
    translated = await translate(sourceText, config.sourceLang, config.targetLang);
  } catch (err) {
    console.warn("[ear] Translate failed", err);
    return null;
  }
  const translateMs = performance.now() - tTrans;

  if (!translated) return null;

  // 3. TTS (optional — only when voice ON)
  let audioOut: Blob | null = null;
  let ttsMs = 0;
  if (config.voiceEnabled) {
    const tTts = performance.now();
    try {
      audioOut = await tts(translated, config.targetLang, config.voice);
    } catch (err) {
      console.warn("[ear] TTS failed (non-fatal)", err);
    }
    ttsMs = performance.now() - tTts;
  }

  const totalMs = performance.now() - t0;

  return {
    source: sourceText,
    translated,
    audioBlob: audioOut,
    timings: { sttMs, translateMs, ttsMs, totalMs },
  };
}
