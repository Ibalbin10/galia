"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;

    setLoading(true);
    setError("");

    const supabase = createSupabaseBrowserClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push("/app/pulse");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="block text-center text-xs font-semibold tracking-[0.3em] text-primary mb-12"
        >
          GALIA
        </Link>

        <h1 className="font-serif text-3xl font-bold text-text mb-3">
          Iniciar sesión
        </h1>
        <p className="text-muted text-sm leading-relaxed mb-8">
          Entra con tu cuenta o regístrate gratis. Después podrás completar tu
          perfil, invitar a tu pareja con un código y empezar a hacer vuestro
          check-in diario juntos.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="w-full px-4 py-3.5 rounded-xl border border-border bg-card text-text placeholder:text-light focus:outline-none focus:border-primary transition-colors"
          />
          <input
            type="password"
            required
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="w-full px-4 py-3.5 rounded-xl border border-border bg-card text-text placeholder:text-light focus:outline-none focus:border-primary transition-colors"
          />

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-muted">
          ¿No tienes cuenta?{" "}
          <Link href="/signup" className="text-primary font-medium">
            Regístrate
          </Link>
        </p>
      </div>
    </div>
  );
}
