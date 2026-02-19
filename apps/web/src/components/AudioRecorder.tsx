"use client";

import { useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "recorded";

interface AudioRecorderProps {
  onRecorded: (blob: Blob | null) => void;
}

export function AudioRecorder({ onRecorded }: AudioRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stopTimer();
      releaseStream();
    };
  }, []);

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function releaseStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      mediaRecorder.current = recorder;
      chunks.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: recorder.mimeType });
        onRecorded(blob);
        releaseStream();
      };

      recorder.start();
      setState("recording");
      setDuration(0);
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } catch {
      setError("No se pudo acceder al micrófono");
    }
  }

  function stopRecording() {
    stopTimer();
    mediaRecorder.current?.stop();
    setState("recorded");
  }

  function reset() {
    stopTimer();
    mediaRecorder.current?.state === "recording" && mediaRecorder.current.stop();
    releaseStream();
    chunks.current = [];
    setDuration(0);
    setState("idle");
    onRecorded(null);
  }

  function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  if (error) {
    return (
      <div className="w-full px-4 py-6 rounded-xl border border-red-300 bg-red-50 text-red-600 text-sm text-center">
        {error}
      </div>
    );
  }

  if (state === "idle") {
    return (
      <button
        type="button"
        onClick={startRecording}
        className="w-full px-4 py-6 rounded-xl border border-border bg-card text-light hover:border-primary hover:text-primary transition-colors flex flex-col items-center gap-2"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
        <span className="text-sm">Pulsa para grabar</span>
      </button>
    );
  }

  if (state === "recording") {
    return (
      <div className="w-full px-4 py-6 rounded-xl border border-red-400 bg-red-50 flex flex-col items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
          <span className="text-sm font-medium text-red-600">
            Grabando {formatTime(duration)}
          </span>
        </div>
        <button
          type="button"
          onClick={stopRecording}
          className="px-6 py-2 rounded-full bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-colors"
        >
          Parar
        </button>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-4 rounded-xl border border-border bg-card flex items-center justify-between">
      <div className="flex items-center gap-2">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
        <span className="text-sm text-text">Audio grabado ({formatTime(duration)})</span>
      </div>
      <button
        type="button"
        onClick={reset}
        className="text-sm text-light hover:text-red-500 transition-colors"
      >
        Eliminar
      </button>
    </div>
  );
}
