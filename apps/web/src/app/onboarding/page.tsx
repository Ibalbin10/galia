"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

type Step = "profile" | "pair";
type PairMode = "choose" | "create" | "join";

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [step, setStep] = useState<Step>("profile");
  const [displayName, setDisplayName] = useState("");
  const [pairMode, setPairMode] = useState<PairMode>("choose");
  const [inviteCode, setInviteCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleProfileNext() {
    if (!displayName.trim()) return;
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error: err } = await supabase
      .from("profiles")
      .update({ display_name: displayName.trim() })
      .eq("id", user.id);

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    setStep("pair");
  }

  async function handleCreatePair() {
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
    setPairMode("create");
    setLoading(false);
  }

  async function handleJoinPair() {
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

    await completeOnboarding();
  }

  async function completeOnboarding() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("profiles")
      .update({ onboarding_completed: true })
      .eq("id", user.id);

    router.push("/app/pulse");
    router.refresh();
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <p className="text-center text-xs font-semibold tracking-[0.3em] text-primary mb-12">
          GALIA
        </p>

        {step === "profile" && (
          <>
            <p className="text-sm text-muted mb-2">1 / 2</p>
            <h1 className="font-serif text-3xl font-bold text-text mb-2">
              Tu perfil
            </h1>
            <p className="text-muted mb-8">
              ¿Cómo quieres que te vea tu pareja?
            </p>

            <input
              type="text"
              placeholder="Tu nombre"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoFocus
              className="w-full px-4 py-3.5 rounded-xl border border-border bg-card text-text text-lg placeholder:text-light focus:outline-none focus:border-primary transition-colors mb-6"
            />

            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <button
              onClick={handleProfileNext}
              disabled={!displayName.trim() || loading}
              className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-40"
            >
              Continuar
            </button>
          </>
        )}

        {step === "pair" && pairMode === "choose" && (
          <>
            <p className="text-sm text-muted mb-2">2 / 2</p>
            <h1 className="font-serif text-3xl font-bold text-text mb-2">
              Conecta con tu pareja
            </h1>
            <p className="text-muted mb-8">
              Invita a tu pareja o únete con un código.
            </p>

            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <div className="space-y-3">
              <button
                onClick={handleCreatePair}
                disabled={loading}
                className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50"
              >
                {loading ? "Creando..." : "Invitar a mi pareja"}
              </button>
              <button
                onClick={() => setPairMode("join")}
                className="w-full border border-primary text-primary py-3.5 rounded-xl font-semibold hover:bg-primary/5 transition-colors"
              >
                Tengo un código
              </button>
              <button
                onClick={completeOnboarding}
                className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
              >
                Continuar sin pareja
              </button>
            </div>
          </>
        )}

        {step === "pair" && pairMode === "create" && (
          <>
            <h1 className="font-serif text-3xl font-bold text-text mb-2">
              Invita a tu pareja
            </h1>
            <p className="text-muted mb-8">
              Comparte este código con tu pareja para que se una.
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
              onClick={completeOnboarding}
              className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors mb-3"
            >
              Continuar
            </button>

            <button
              onClick={() => setPairMode("join")}
              className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
            >
              Tengo un código de mi pareja
            </button>
          </>
        )}

        {step === "pair" && pairMode === "join" && (
          <>
            <h1 className="font-serif text-3xl font-bold text-text mb-2">
              Únete a tu pareja
            </h1>
            <p className="text-muted mb-8">
              Introduce el código de 6 caracteres que te envió tu pareja.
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

            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <button
              onClick={handleJoinPair}
              disabled={joinCode.length < 6 || loading}
              className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-40 mb-3"
            >
              {loading ? "Uniéndose..." : "Unirme"}
            </button>

            <button
              onClick={() => {
                setPairMode("choose");
                setError("");
              }}
              className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
            >
              Volver
            </button>
          </>
        )}
      </div>
    </div>
  );
}
