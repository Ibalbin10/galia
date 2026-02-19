"use client";

import { useState, type FormEvent } from "react";
import { createSupabaseBrowserClient } from "../lib/supabase";

type WaitlistStatus = "idle" | "loading" | "success" | "error";

export function WaitlistForm({ className = "" }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<WaitlistStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus("loading");
    const supabase = createSupabaseBrowserClient();

    const { error } = await supabase
      .from("waitlist")
      .insert({ email: email.trim().toLowerCase() });

    if (error) {
      if (error.code === "23505") {
        setStatus("success");
        return;
      }
      setErrorMsg("Algo ha ido mal. Inténtalo de nuevo.");
      setStatus("error");
      return;
    }

    setStatus("success");
  }

  if (status === "success") {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <div className="w-10 h-10 rounded-full bg-accent-green/15 flex items-center justify-center shrink-0">
          <span className="text-accent-green text-lg">✓</span>
        </div>
        <p className="text-text font-medium">
          Te avisaremos cuando Galia esté lista.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex flex-col gap-3 ${className}`}
    >
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          required
          placeholder="tu@email.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setStatus("idle");
          }}
          className="flex-1 px-5 py-4 rounded-full border border-border bg-card text-text placeholder:text-light text-base focus:outline-none focus:border-primary transition-colors duration-200"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="bg-primary text-white px-8 py-4 rounded-full text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:bg-primary-dark transition-all duration-300 disabled:opacity-50 shrink-0"
        >
          {status === "loading" ? "Enviando..." : "Únete a la lista"}
        </button>
      </div>
      {status === "error" && (
        <p className="text-red-500 text-sm">{errorMsg}</p>
      )}
    </form>
  );
}
