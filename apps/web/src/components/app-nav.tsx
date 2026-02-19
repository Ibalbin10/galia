"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

const TABS = [
  { href: "/app/home", label: "Inicio" },
  { href: "/app/explore", label: "Explorar" },
  { href: "/app/insights", label: "Insights" },
];

export function AppNav({ noPair }: { noPair: boolean }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-border/40 bg-bg/80 backdrop-blur-md sticky top-0 z-40">
      <div className="mx-auto max-w-2xl px-6">
        <div className="flex items-center justify-between h-14">
          <span className="text-xs font-semibold tracking-[0.25em] text-primary">
            GALIA
          </span>

          <div className="flex items-center gap-4">
            {noPair && (
              <Link
                href="/app/pair"
                className="text-xs font-semibold bg-primary text-white px-3 py-1.5 rounded-full hover:bg-primary-dark transition-colors"
              >
                + Invitar
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="text-xs text-muted hover:text-text transition-colors"
            >
              Salir
            </button>
          </div>
        </div>

        <nav className="flex gap-1 -mb-px">
          {TABS.map((tab) => {
            const isActive =
              pathname === tab.href || pathname.startsWith(tab.href + "/");
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex-1 text-center py-3 text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-text"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
