"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

function useReveal() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    const targets = el.querySelectorAll(".reveal");
    targets.forEach((t) => observer.observe(t));

    return () => observer.disconnect();
  }, []);

  return ref;
}

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50">
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="flex h-18 items-center justify-between border-b border-border/40 backdrop-blur-md bg-bg/70">
          <span className="font-serif text-sm tracking-[0.25em] text-primary font-medium">
            GALIA
          </span>
          <a
            href="#descargar"
            className="text-sm font-medium text-white bg-text px-5 py-2.5 rounded-full hover:bg-primary transition-colors duration-300"
          >
            Descarga la app
          </a>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden mesh-warm">
      <div className="mx-auto max-w-6xl px-6 sm:px-10 w-full pt-24 pb-16">
        <div className="grid lg:grid-cols-[1fr_auto] gap-12 lg:gap-20 items-center">
          <div>
            <h1 className="animate-hero-enter font-serif text-[clamp(2.6rem,5.5vw,4.5rem)] leading-[1.1] text-text mb-8">
              ¿Qué pareja preferiríais
              <br />
              ser{" "}
              <span className="text-primary italic">esta noche?</span>
            </h1>
            <p className="animate-hero-enter delay-200 text-lg text-muted max-w-md leading-relaxed mb-10">
              Conversaciones con sentido en 5 minutos al día. Preguntas, juegos
              e insights personalizados para vuestra relación, con Galia.
            </p>
            <div className="animate-hero-enter delay-300 flex flex-wrap gap-4">
              <a
                href="#descargar"
                className="bg-primary text-white px-8 py-4 rounded-full text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:bg-primary-dark transition-all duration-300"
              >
                Descarga la app
              </a>
              <a
                href="#como-funciona"
                className="border border-border text-muted px-8 py-4 rounded-full text-base font-medium hover:border-primary hover:text-primary transition-colors duration-300"
              >
                Cómo funciona
              </a>
            </div>
          </div>

          <div className="animate-hero-enter delay-500 hidden lg:block relative">
            <div className="absolute -inset-8 bg-primary/6 rounded-full blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-primary/10 animate-pulse-ring" />
            <div className="animate-float relative w-[280px] h-[520px] bg-card rounded-[44px] shadow-2xl shadow-text/8 border border-border/60 overflow-hidden">
              <div className="p-7 flex flex-col h-full">
                <div className="text-center mb-5">
                  <p className="font-serif text-[10px] tracking-[0.25em] text-primary font-medium">
                    GALIA
                  </p>
                </div>
                <div className="flex justify-center gap-1.5 mb-8">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`w-1.5 h-1.5 rounded-full ${i === 0 ? "bg-primary" : "bg-border"}`}
                    />
                  ))}
                </div>
                <p className="font-serif text-2xl text-text text-center mb-2 leading-tight">
                  Tu Pulse
                </p>
                <p className="text-xs text-muted text-center mb-8">
                  ¿Cómo te sientes hoy?
                </p>
                <div className="flex justify-center gap-3 mb-auto">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                        n === 4
                          ? "bg-primary text-white scale-110 shadow-md shadow-primary/30"
                          : "bg-warm border border-border/60 text-light"
                      }`}
                    >
                      {n}
                    </div>
                  ))}
                </div>
                <div className="mt-auto bg-button rounded-full py-3.5 text-center">
                  <p className="text-white text-sm font-semibold tracking-wide">
                    Siguiente
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-bg to-transparent" />
    </section>
  );
}

const BENEFITS = [
  {
    icon: "5\u2019",
    title: "5 minutos al día",
    description:
      "Sin tiempo? Sin excusa. Galia está diseñada para parejas con vidas reales. Check-in rápido, impacto real.",
  },
  {
    icon: "💬",
    title: "Conoceros mejor",
    description:
      "Preguntas que sacan lo que no sale solo. Ambos respondéis antes de ver la respuesta del otro.",
  },
  {
    icon: "📊",
    title: "Ver cómo vais",
    description:
      "Insights semanales sobre vuestro bienestar emocional. Patrones que no veis a simple vista, ahora claros.",
  },
  {
    icon: "🎲",
    title: "Divertiros juntos",
    description:
      "Quizzes, juegos de predicción y retos que demuestran cuánto os conocéis. O cuánto os queda por descubrir.",
  },
];

function Benefits() {
  const ref = useReveal();
  return (
    <section className="py-28 px-6 sm:px-10" ref={ref}>
      <div className="max-w-6xl mx-auto">
        <div className="mb-16">
          <p className="reveal text-xs font-semibold tracking-[0.3em] text-primary uppercase mb-5">
            Beneficios
          </p>
          <h2 className="reveal reveal-delay-1 font-serif text-[clamp(2rem,4vw,3.2rem)] text-text leading-[1.15] max-w-lg">
            Vuestra relación merece{" "}
            <span className="text-primary italic">5 minutos al día</span>
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BENEFITS.map((b, i) => (
            <div
              key={b.title}
              className={`reveal reveal-delay-${i + 1} bg-card rounded-3xl p-7 border border-border/40 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 hover:-translate-y-1`}
            >
              <span className="inline-block text-3xl mb-5">{b.icon}</span>
              <h3 className="font-serif text-lg text-text mb-3">{b.title}</h3>
              <p className="text-sm text-muted leading-relaxed">
                {b.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyGalia() {
  const ref = useReveal();
  return (
    <section className="py-28 px-6 sm:px-10 mesh-soft relative" ref={ref}>
      <div className="max-w-3xl mx-auto text-center">
        <p className="reveal text-xs font-semibold tracking-[0.3em] text-primary uppercase mb-5">
          ¿Por qué &ldquo;Galia&rdquo;?
        </p>
        <h2 className="reveal reveal-delay-1 font-serif text-[clamp(1.8rem,3.5vw,2.8rem)] text-text leading-[1.3] mb-8">
          Había un pequeño pueblo que resistía al imperio más grande del mundo.{" "}
          <span className="text-primary italic">¿Su secreto? Estar unidos.</span>
        </h2>
        <p className="reveal reveal-delay-2 text-lg text-muted leading-relaxed max-w-2xl mx-auto">
          Galia nace de esa idea: las parejas que se cuidan cada día son
          imparables. No hace falta ser perfectos — hace falta ser equipo.
        </p>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    tag: "01",
    title: "Pulse",
    subtitle: "Check-in emocional diario",
    description:
      "¿Cómo estáis hoy? Puntúa del 1 al 5, elige emociones e identifica qué os está influyendo. Cada día, en 5 minutos.",
    accent: "bg-primary/10 text-primary",
  },
  {
    tag: "02",
    title: "Explore",
    subtitle: "Preguntas, quizzes y juegos",
    description:
      "Una pregunta nueva cada día. Quizzes de compatibilidad. Juegos para descubrir cuánto os conocéis. Nunca os aburriréis.",
    accent: "bg-button/15 text-button",
  },
  {
    tag: "03",
    title: "Insights",
    subtitle: "Entended vuestros patrones",
    description:
      "Visualizad cómo evoluciona vuestra conexión semana a semana. Emociones, influencias y tendencias.",
    accent: "bg-accent-green/10 text-accent-green",
  },
];

function Features() {
  const ref = useReveal();
  return (
    <section className="py-28 px-6 sm:px-10" id="features" ref={ref}>
      <div className="max-w-6xl mx-auto">
        <div className="mb-20">
          <p className="reveal text-xs font-semibold tracking-[0.3em] text-primary uppercase mb-5">
            Características
          </p>
          <h2 className="reveal reveal-delay-1 font-serif text-[clamp(2rem,4vw,3.2rem)] text-text leading-[1.15] max-w-md">
            Todo lo que{" "}
            <span className="text-primary italic">necesitáis</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className={`reveal reveal-delay-${i + 1} group bg-card rounded-3xl p-8 border border-border/40 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 hover:-translate-y-1`}
            >
              <span
                className={`inline-block text-xs font-bold px-3 py-1.5 rounded-full mb-6 ${f.accent}`}
              >
                {f.tag}
              </span>
              <h3 className="font-serif text-2xl text-text mb-1">{f.title}</h3>
              <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-5">
                {f.subtitle}
              </p>
              <p className="text-muted leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    number: "01",
    title: "Descargad Galia",
    description:
      "Disponible en iOS y Android. Cuenta creada en 30 segundos.",
  },
  {
    number: "02",
    title: "Invita a tu pareja",
    description:
      "Le envías un código y listo. Solo necesitáis un móvil cada uno.",
  },
  {
    number: "03",
    title: "Cread vuestra rutina",
    description:
      "Un pulse, una pregunta, insights compartidos. Cada día, juntos.",
  },
];

function HowItWorks() {
  const ref = useReveal();
  return (
    <section
      className="py-28 px-6 sm:px-10 mesh-soft relative"
      id="como-funciona"
      ref={ref}
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-20">
          <p className="reveal text-xs font-semibold tracking-[0.3em] text-primary uppercase mb-5">
            Cómo funciona
          </p>
          <h2 className="reveal reveal-delay-1 font-serif text-[clamp(2rem,4vw,3.2rem)] text-text">
            Tres pasos,{" "}
            <span className="text-primary italic">cinco minutos</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-16 relative">
          <div className="hidden md:block absolute top-8 left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          {STEPS.map((step, i) => (
            <div
              key={step.number}
              className={`reveal reveal-delay-${i + 1} text-center relative`}
            >
              <div className="relative inline-block mb-6">
                <span className="font-serif text-6xl text-primary/15 leading-none">
                  {step.number}
                </span>
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary" />
              </div>
              <h3 className="font-serif text-xl text-text mb-3">
                {step.title}
              </h3>
              <p className="text-muted leading-relaxed max-w-xs mx-auto">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: "¿Qué es Galia?",
    a: "Galia es una app de bienestar de pareja. Cada día os propone un momento breve para hacer check-in emocional, responder preguntas que importan y ver insights sobre vuestra relación. No es terapia — es cuidaros.",
  },
  {
    q: "¿Para qué tipo de parejas es?",
    a: "Para todas. Da igual si lleváis 6 meses o 20 años. Galia funciona para parejas que quieren cuidarse, no solo para las que tienen problemas. Como ir al gym — no esperas a estar mal para empezar.",
  },
  {
    q: "¿Cuánto tiempo lleva?",
    a: "5 minutos al día. El check-in es rápido. Las preguntas y juegos son opcionales y os llevarán unos minutos más si queréis profundizar.",
  },
  {
    q: "¿Puede ver mi pareja mis respuestas?",
    a: "Solo cuando ambos hayáis respondido. Primero escribís cada uno por separado, y después se revelan las respuestas a la vez. Sin trampas.",
  },
  {
    q: "¿Es gratis?",
    a: "Sí. Galia es gratuita. Todas las funciones están disponibles sin coste.",
  },
  {
    q: "¿Es una app de terapia de pareja?",
    a: "No. Galia no sustituye a un terapeuta. Es una herramienta de bienestar relacional — como meditar o hacer ejercicio, pero para vuestra relación. Si necesitáis ayuda profesional, siempre recomendamos acudir a un especialista.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-border/40">
      <button
        onClick={() => setOpen(!open)}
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
        className={`overflow-hidden transition-all duration-400 ${open ? "max-h-60 pb-6" : "max-h-0"}`}
      >
        <p className="text-muted leading-relaxed pr-12">{a}</p>
      </div>
    </div>
  );
}

function FAQ() {
  const ref = useReveal();
  return (
    <section className="py-28 px-6 sm:px-10" ref={ref}>
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <p className="reveal text-xs font-semibold tracking-[0.3em] text-primary uppercase mb-5">
            FAQ
          </p>
          <h2 className="reveal reveal-delay-1 font-serif text-[clamp(2rem,4vw,3.2rem)] text-text">
            Preguntas frecuentes
          </h2>
        </div>

        <div className="reveal reveal-delay-2">
          {FAQS.map((faq) => (
            <FaqItem key={faq.q} q={faq.q} a={faq.a} />
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  const ref = useReveal();
  return (
    <section
      className="py-36 px-6 sm:px-10 mesh-soft relative"
      id="descargar"
      ref={ref}
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/6 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative z-10 max-w-2xl mx-auto text-center">
        <h2 className="reveal font-serif text-[clamp(2.2rem,5vw,3.8rem)] text-text leading-[1.12] mb-8">
          Juntos sois{" "}
          <span className="text-primary italic">más fuertes</span>
        </h2>
        <p className="reveal reveal-delay-1 text-lg text-muted mb-12 leading-relaxed">
          Las mejores relaciones no son las perfectas — son las que se cuidan
          cada día.
        </p>
        <div className="reveal reveal-delay-2 flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="#"
            className="bg-text text-white px-8 py-4 rounded-full text-base font-semibold flex items-center justify-center gap-3 hover:bg-primary transition-colors duration-300"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
            </svg>
            App Store
          </a>
          <a
            href="#"
            className="bg-text text-white px-8 py-4 rounded-full text-base font-semibold flex items-center justify-center gap-3 hover:bg-primary transition-colors duration-300"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3.18 23.67c-.42-.24-.68-.67-.68-1.17V1.5c0-.5.26-.93.68-1.17L14.1 12 3.18 23.67zM15.05 12.94L5.38 22.62l12.87-7.43-3.2-2.25zm3.92-2.25L16 9.06l3.2-2.25c.75.43.75 1.5 0 1.93l-.23.13v1.82zM5.38 1.38l9.67 9.68 3.2-2.25L5.38 1.38z" />
            </svg>
            Google Play
          </a>
        </div>
        <p className="reveal reveal-delay-3 text-light text-sm mt-8">
          Próximamente en App Store y Google Play.
        </p>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/40 py-14 px-6 sm:px-10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <span className="font-serif text-sm tracking-[0.25em] text-primary font-medium">
          GALIA
        </span>
        <div className="flex gap-8">
          <Link
            href="/privacidad"
            className="text-sm text-light hover:text-primary transition-colors duration-300"
          >
            Privacidad
          </Link>
          <Link
            href="/terminos"
            className="text-sm text-light hover:text-primary transition-colors duration-300"
          >
            Términos
          </Link>
        </div>
        <p className="text-sm text-light">© {new Date().getFullYear()} Galia</p>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <main className="grain">
      <Navbar />
      <Hero />
      <Benefits />
      <WhyGalia />
      <Features />
      <HowItWorks />
      <FAQ />
      <FinalCTA />
      <Footer />
    </main>
  );
}
