"use client";

import { useState } from "react";

export function FaqItem({ q, a, id }: { q: string; a: string; id: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-border/40">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={id}
        className="w-full flex items-center justify-between py-6 text-left group"
      >
        <span className="font-serif text-lg text-text group-hover:text-primary transition-colors duration-200 pr-4">
          {q}
        </span>
        <span
          className={`text-primary text-xl shrink-0 transition-transform duration-300 ${open ? "rotate-45" : ""}`}
        >
          +
        </span>
      </button>
      <div
        id={id}
        role="region"
        className={`overflow-hidden transition-all duration-400 ${open ? "max-h-60 pb-6" : "max-h-0"}`}
      >
        <p className="text-muted leading-relaxed pr-12">{a}</p>
      </div>
    </div>
  );
}
