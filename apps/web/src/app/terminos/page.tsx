import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Términos de Uso - Galia",
};

export default function TerminosPage() {
  return (
    <main className="min-h-screen bg-bg">
      <nav className="border-b border-border/50 bg-bg">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center">
          <Link
            href="/"
            className="text-xs font-semibold tracking-[0.25em] text-primary"
          >
            GALIA
          </Link>
        </div>
      </nav>

      <article className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="font-serif text-4xl text-text mb-2">
          Términos de Uso
        </h1>
        <p className="text-light text-sm mb-12">
          Última actualización: febrero 2026
        </p>

        <div className="space-y-8 text-muted leading-relaxed">
          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              1. Aceptación de los términos
            </h2>
            <p>
              Al acceder y utilizar Galia, aceptas estos términos de uso. Si no
              estás de acuerdo con alguno de ellos, no utilices el servicio.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              2. Descripción del servicio
            </h2>
            <p>
              Galia es una aplicación de bienestar para parejas que ofrece
              herramientas de check-in emocional, preguntas diarias e insights
              de relación. Galia no sustituye la terapia de pareja ni el consejo
              de profesionales de salud mental.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              3. Cuentas de usuario
            </h2>
            <p>
              Eres responsable de mantener la confidencialidad de tu cuenta.
              Debes proporcionar información veraz al registrarte. Cada usuario
              debe tener su propia cuenta individual.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              4. Uso aceptable
            </h2>
            <p>
              Te comprometes a utilizar Galia de forma respetuosa y conforme a
              la ley. No debes utilizar el servicio para acosar, intimidar o
              perjudicar a otras personas. Nos reservamos el derecho de
              suspender cuentas que violen estos términos.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              5. Propiedad intelectual
            </h2>
            <p>
              Todo el contenido de Galia (diseño, textos, preguntas, marca)
              es propiedad de Galia. No puedes reproducir, distribuir ni
              modificar ningún contenido sin autorización previa.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              6. Limitación de responsabilidad
            </h2>
            <p>
              Galia se proporciona &quot;tal cual&quot;. No garantizamos que el
              servicio esté disponible de forma ininterrumpida. No somos
              responsables de los resultados que obtengas al utilizar la
              aplicación en tu relación de pareja.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              7. Modificaciones
            </h2>
            <p>
              Nos reservamos el derecho de modificar estos términos en cualquier
              momento. Te notificaremos de cambios significativos a través de la
              aplicación o por correo electrónico.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">8. Contacto</h2>
            <p>
              Para consultas sobre estos términos, escríbenos a{" "}
              <a
                href="mailto:hola@galia.app"
                className="text-primary hover:underline"
              >
                hola@galia.app
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
