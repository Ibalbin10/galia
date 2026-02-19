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
            Connect with your partner
          </h1>
          <p className="text-muted text-center mb-8">
            Invite your partner or join with a code.
          </p>

          {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}

          <div className="space-y-3">
            <button
              onClick={handleCreate}
              disabled={loading}
              className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50"
            >
              {loading ? "Creating..." : "Invite my partner"}
            </button>
            <button
              onClick={() => setMode("join")}
              className="w-full border border-primary text-primary py-3.5 rounded-xl font-semibold hover:bg-primary/5 transition-colors"
            >
              I have a code
            </button>
          </div>
        </>
      )}

      {mode === "create" && (
        <>
          <h1 className="font-serif text-3xl font-bold text-text mb-2 text-center">
            Invite your partner
          </h1>
          <p className="text-muted text-center mb-8">
            Share this code with your partner.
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
            {copied ? "Copied ✓" : "Copy code"}
          </button>

          <button
            onClick={() => {
              router.push("/app/pulse");
              router.refresh();
            }}
            className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors mb-3"
          >
            Done
          </button>

          <button
            onClick={() => {
              setMode("join");
              setError("");
            }}
            className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
          >
            I have a code from my partner
          </button>
        </>
      )}

      {mode === "join" && (
        <>
          <h1 className="font-serif text-3xl font-bold text-text mb-2 text-center">
            Join your partner
          </h1>
          <p className="text-muted text-center mb-8">
            Enter the 6-character code from your partner.
          </p>

          <input
            type="text"
            maxLength={6}
            placeholder="CODE"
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
            {loading ? "Joining..." : "Join"}
          </button>

          <button
            onClick={() => {
              setMode("choose");
              setError("");
            }}
            className="w-full text-muted py-3 text-sm hover:text-text transition-colors"
          >
            Back
          </button>
        </>
      )}
    </div>
  );
}
