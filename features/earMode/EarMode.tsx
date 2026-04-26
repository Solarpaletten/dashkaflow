/**
 * ╔═══════════════════════════════════════════════════════════════════╗
 * ║ 📄  features/earMode/EarMode.tsx                                   ║
 * ║ 🏷️  version:  3.1.0 (Ear Mode)                                     ║
 * ║ 👥  author:   Solar Team · Leanid + Claude + Dashka                ║
 * ║                                                                    ║
 * ║ 🎯  Ear Mode — single screen, no chat UI                           ║
 * ║                                                                    ║
 * ║     Architectural principle (Dashka):                              ║
 * ║       Ear is the interface. Screen is secondary.                   ║
 * ║                                                                    ║
 * ║     Pipeline: mic → STT → translate → (TTS) → AirPods              ║
 * ╚═══════════════════════════════════════════════════════════════════╝
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChunkRecorder } from "@/lib/earRecorder";
import { AudioQueue } from "@/lib/audioQueue";
import { processEarChunk, type EarPipelineConfig } from "@/lib/earPipeline";

interface RecentPair {
  id: number;
  source: string;
  translated: string;
}

const DIRECTIONS = [
  { id: "en-ru", label: "EN → RU", source: "EN", target: "RU", voice: "Eve" },
  { id: "de-ru", label: "DE → RU", source: "DE", target: "RU", voice: "Eve" },
  { id: "ru-en", label: "RU → EN", source: "RU", target: "EN", voice: "Leo" },
] as const;

type DirectionId = (typeof DIRECTIONS)[number]["id"];

export default function EarMode() {
  const [isLive, setIsLive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [direction, setDirection] = useState<DirectionId>("en-ru");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [recent, setRecent] = useState<RecentPair[]>([]);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);

  const recorderRef = useRef<ChunkRecorder | null>(null);
  const queueRef = useRef<AudioQueue | null>(null);
  const directionRef = useRef<DirectionId>(direction);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  const idCounterRef = useRef(0);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    queueRef.current = new AudioQueue();
    return () => {
      queueRef.current?.clear();
    };
  }, []);

  // Restore prefs from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedDir = window.localStorage.getItem("ear-direction") as DirectionId | null;
    if (savedDir && DIRECTIONS.some((d) => d.id === savedDir)) {
      setDirection(savedDir);
    }
    const savedVoice = window.localStorage.getItem("ear-voice");
    if (savedVoice === "0") setVoiceEnabled(false);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("ear-direction", direction);
  }, [direction]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("ear-voice", voiceEnabled ? "1" : "0");
  }, [voiceEnabled]);

  const currentConfig = useCallback((): EarPipelineConfig => {
    const d = DIRECTIONS.find((x) => x.id === directionRef.current)!;
    return {
      sourceLang: d.source,
      targetLang: d.target,
      voice: d.voice,
      voiceEnabled: voiceEnabledRef.current,
    };
  }, []);

  const handleChunk = useCallback(
    async (blob: Blob) => {
      const config = currentConfig();
      try {
        const result = await processEarChunk(blob, config);
        if (!result) return;

        if (result.audioBlob && config.voiceEnabled) {
          queueRef.current?.enqueue(result.audioBlob, {
            source: result.source,
            translated: result.translated,
          });
        }

        setLastLatencyMs(Math.round(result.timings.totalMs));
        setRecent((prev) => {
          const next: RecentPair = {
            id: ++idCounterRef.current,
            source: result.source,
            translated: result.translated,
          };
          return [next, ...prev].slice(0, 3);
        });
      } catch (err) {
        console.error("Chunk processing error", err);
      }
    },
    [currentConfig]
  );

  const handleStart = useCallback(async () => {
    if (isLive || isStarting) return;
    setError(null);
    setIsStarting(true);

    try {
      const recorder = new ChunkRecorder({
        chunkMs: 2500,
        onChunk: handleChunk,
        onError: (err) => setError(err.message),
      });
      await recorder.start();
      recorderRef.current = recorder;
      setIsLive(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Не удалось получить доступ к микрофону"
      );
    } finally {
      setIsStarting(false);
    }
  }, [isLive, isStarting, handleChunk]);

  const handleStop = useCallback(() => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    queueRef.current?.clear();
    setIsLive(false);
  }, []);

  useEffect(() => {
    return () => {
      recorderRef.current?.stop();
      queueRef.current?.clear();
    };
  }, []);

  return (
    <div className="ear-page">
      <header className="ear-header">
        <h1 className="ear-title">🎧 Ear Mode</h1>
        <p className="ear-subtitle">real-time translation in your ear</p>
      </header>

      <div className="ear-controls">
        <label className="ear-row">
          <span className="ear-label">Direction:</span>
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as DirectionId)}
            disabled={isLive}
            className="ear-select"
          >
            {DIRECTIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <label className="ear-row">
          <span className="ear-label">Voice:</span>
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`ear-toggle ${voiceEnabled ? "is-on" : ""}`}
            aria-pressed={voiceEnabled}
          >
            {voiceEnabled ? "🔊 ON" : "🔇 OFF"}
          </button>
        </label>
      </div>

      <div className="ear-status">
        <span className={`ear-dot ${isLive ? "is-live" : ""}`} />
        <span className="ear-status-text">
          {isLive ? "L I V E" : isStarting ? "starting…" : "idle"}
        </span>
      </div>

      {!isLive ? (
        <button
          type="button"
          onClick={handleStart}
          disabled={isStarting}
          className="ear-btn ear-btn-start"
        >
          {isStarting ? (
            <>
              <span className="ear-spinner" />
              <span>Запрашиваю микрофон…</span>
            </>
          ) : (
            <>
              <span className="ear-btn-icon">▶</span>
              <span>START</span>
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleStop}
          className="ear-btn ear-btn-stop"
        >
          <span className="ear-btn-icon">⏸</span>
          <span>STOP</span>
        </button>
      )}

      {error && <div className="ear-error">⚠ {error}</div>}

      {lastLatencyMs !== null && (
        <div className="ear-latency">
          Latency: ~{(lastLatencyMs / 1000).toFixed(1)}s
        </div>
      )}

      {recent.length > 0 && (
        <section className="ear-recent">
          <h2 className="ear-recent-title">Recent</h2>
          <div className="ear-recent-list">
            {recent.map((pair) => (
              <div key={pair.id} className="ear-pair">
                <div className="ear-pair-source">{pair.source}</div>
                <div className="ear-pair-translated">→ {pair.translated}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="ear-footer">
        <a href="/" className="ear-back-link">← back to Dashka Chat</a>
      </footer>
    </div>
  );
}
