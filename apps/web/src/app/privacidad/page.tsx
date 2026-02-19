import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidad - Galia",
};

export default function PrivacidadPage() {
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
          Política de Privacidad
        </h1>
        <p className="text-light text-sm mb-12">
          Última actualización: febrero 2026
        </p>

        <div className="space-y-8 text-muted leading-relaxed">
          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              1. Información que recopilamos
            </h2>
            <p>
              Recopilamos la información que nos proporcionas al crear una
              cuenta: dirección de correo electrónico, nombre de usuario y los
              datos que introduces en la aplicación (check-ins emocionales,
              respuestas a preguntas y preferencias de configuración).
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              2. Cómo usamos tu información
            </h2>
            <p>
              Utilizamos tu información exclusivamente para proporcionar y
              mejorar el servicio de Galia. Esto incluye: mostrar tus datos de
              bienestar emocional, compartir respuestas con tu pareja vinculada,
              generar insights personalizados y enviar notificaciones de
              recordatorio que hayas configurado.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              3. Compartición de datos
            </h2>
            <p>
              Tus datos emocionales y respuestas solo se comparten con tu pareja
              vinculada dentro de la aplicación. No vendemos, alquilamos ni
              compartimos tu información personal con terceros con fines
              comerciales. Utilizamos Supabase como proveedor de infraestructura
              para el almacenamiento seguro de datos.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              4. Seguridad de los datos
            </h2>
            <p>
              Implementamos medidas de seguridad estándar de la industria,
              incluyendo cifrado en tránsito (TLS) y políticas de acceso a nivel
              de fila (RLS) en nuestra base de datos para garantizar que solo
              puedas acceder a tus propios datos y los de tu pareja.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">
              5. Tus derechos
            </h2>
            <p>
              Puedes solicitar la eliminación de tu cuenta y todos los datos
              asociados en cualquier momento contactando con nosotros. Tienes
              derecho a acceder, rectificar y portar tus datos personales de
              acuerdo con el RGPD.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-text mb-3">6. Contacto</h2>
            <p>
              Para cualquier consulta relacionada con la privacidad, puedes
              escribirnos a{" "}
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
