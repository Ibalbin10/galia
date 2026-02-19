"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

type Mode = "choose" | "create" | "join";

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function PairPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [mode, setMode] = useState<Mode>("choose");
  const [inviteCode, setInviteCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    setLoading(true);
    setError("");

    const code = generateCode();
    const { error: err } = await supabase.rpc("create_relationship", {
      p_invite_code: code,
    });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setInviteCode(code);
    setMode("create");
    setLoading(false);
  }

  async function handleJoin() {
    if (joinCode.length < 6) return;
    setLoading(true);
    setError("");

    const { error: err } = await supabase.rpc("join_relationship", {
      p_invite_code: joinCode.trim().toUpperCase(),
    });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    router.push("/app/pulse");
    router.refresh();
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-sm mx-auto py-8">
      {mode === "choose" && (
        <>
          <h1 className="font-serif text-3xl font-bold text-text mb-2 text-center">
            Conecta con tu pareja
          </h1>
          <p className="text-muted text-center mb-8">
            Invita a tu pareja o únete con un código.
          </p>

          {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}

          <div className="space-y-3">
            <button
              onClick={handleCreate}
              disabled={loading}
              className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50"
            >
              {loading ? "Creando..." : "Invitar a mi pareja"}
            </button>
            <button
              onClick={() => setMode("join")}
              className="w-full border border-primary text-primary py-3.5 rounded-xl font-semibold hover:bg-primary/5 transition-colors"
            >
              Tengo un código
            </button>
          </div>
        </>
      )}

      {mode === "create" && (
        <>
          <h1 className="font-serif text-3xl font-bold text-text mb-2 text-center">
            Invita a tu pareja
          </h1>
          <p className="text-muted text-center mb-8">
            Comparte este código con tu pareja.
          </p>

          <div className="bg-card border-2 border-primary rounded-2xl py-6 px-8 text-center mb-6">
            <p className="text-4xl font-extrabold text-primary tracking-[0.25em] font-mono">
              {inviteCode}
            </p>
          </div>

          <button
            onClick={handleCopy}
            className="w-full border border-primary text-primary py-3.5 rounded-xl font-semibold hover:bg-primary/5 transition-colors mb-3"
          >
            {copied ? "Copiado ✓" : "Copiar código"}
          </button>

          <button
            onClick={() => {
              router.push("/app/pulse");
              router.refresh();
            }}
            className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors mb-3"
          >
            Hecho
          </button>

          <button
            onClick={() => {
              setMode("join");
              setError("");
            }}
            className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
          >
            Tengo un código de mi pareja
          </button>
        </>
      )}

      {mode === "join" && (
        <>
          <h1 className="font-serif text-3xl font-bold text-text mb-2 text-center">
            Únete a tu pareja
          </h1>
          <p className="text-muted text-center mb-8">
            Introduce el código de 6 caracteres de tu pareja.
          </p>

          <input
            type="text"
            maxLength={6}
            placeholder="CÓDIGO"
            value={joinCode}
            onChange={(e) =>
              setJoinCode(e.target.value.toUpperCase().slice(0, 6))
            }
            className="w-full px-4 py-4 rounded-xl border border-border bg-card text-text text-center text-2xl font-bold tracking-[0.3em] font-mono placeholder:text-light placeholder:tracking-[0.3em] placeholder:font-normal placeholder:text-base focus:outline-none focus:border-primary transition-colors mb-6"
          />

          {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}

          <button
            onClick={handleJoin}
            disabled={joinCode.length < 6 || loading}
            className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-40 mb-3"
          >
            {loading ? "Uniéndose..." : "Unirme"}
          </button>

          <button
            onClick={() => {
              setMode("choose");
              setError("");
            }}
            className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
          >
            Volver
          </button>
        </>
      )}
    </div>
  );
}
