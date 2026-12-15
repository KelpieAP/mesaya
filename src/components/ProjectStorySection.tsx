import { CheckCircle2, Clock, Code2, Coins, FileText, Printer, Sparkles, Users } from 'lucide-react';

interface ProjectStorySectionProps {
  githubRepoUrl?: string;
  onOpenCodeModal: () => void;
}

export function ProjectStorySection({ githubRepoUrl, onOpenCodeModal }: ProjectStorySectionProps) {
  return (
    <section className="mt-14 space-y-10 border-t border-[#EFECE6] pt-12">
      <details className="group rounded-3xl border border-black/10 bg-white/85 px-6 py-4 shadow-2xs">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-neutral-600 select-none">
          <span>Historia, arquitectura y próximos pasos del proyecto</span>
          <span className="rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-bold text-neutral-700 group-open:hidden">Ver detalles</span>
          <span className="hidden rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-bold text-neutral-700 group-open:inline">Ocultar</span>
        </summary>
        <div className="mt-6 space-y-10">
      {/* Block A: Why MesaYa exists */}
      <div>
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5E0] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
            ¿Por qué nace MesaYa?
          </span>
          <h2 className="mt-3 font-serif-display text-3xl leading-tight text-[#141413]">
            Cobrar una mesa grande en México no debería costar el 4.06% (3.5% + IVA) ni tomar 15 minutos.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            En fondas, taquerías y cafés, cuando un grupo pide dividir la cuenta el mesero pasa
            tarjeta por tarjeta cargando comisiones altas y atorando otras mesas. Con{' '}
            <strong>CoDi® y la API de pey</strong>, cada comensal paga su parte desde su teléfono y
            la caja se concilia en segundos.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-[#E7E5E0] bg-white p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF9F6] text-[#141413]">
              <Coins className="h-4 w-4 text-emerald-700" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-[#141413]">
              4.06% perdido en terminales
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Las terminales tradicionales cobran 4.06% (3.5% + IVA) en cada consumo. En una taquería con
              margen ajustado, eso se come la ganancia de la jornada.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E7E5E0] bg-white p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF9F6] text-[#141413]">
              <Clock className="h-4 w-4 text-emerald-700" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-[#141413]">
              12–15 min esperando la cuenta
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Dividir platillos a mano con calculadora genera errores y retrasa la rotación de
              mesas en horas pico de comida y cena.
            </p>
          </div>

          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-[#141413]">
              CoDi® vía pey ($0 comisión)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Cada persona elige sus platillos, paga por Push o QR y el dinero cae directo a la
              CLABE del negocio en segundos, marcando la mesa al instante (y con botón de efectivo
              para el mesero).
            </p>
          </div>
        </div>
      </div>

      {/* Block B: Roadmap */}
      <div className="rounded-3xl border border-[#E7E5E0] bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
              Próximas actualizaciones
            </span>
            <h3 className="mt-1 font-serif-display text-2xl text-[#141413]">
              Lo que sigue para llevar MesaYa a miles de restaurantes
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Hoy en vivo: Cobro CoDi® Push y QR real + caja sincronizada
            </span>
            {githubRepoUrl ? (
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F2EFE9] px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#E7E2D8]"
              >
                <Code2 className="h-3.5 w-3.5" />
                Ver el código
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenCodeModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F2EFE9] px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#E7E2D8]"
              >
                <Code2 className="h-3.5 w-3.5" />
                Ver el código
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#141413]">
              <FileText className="h-4 w-4 text-emerald-700" />
              Facturación CFDI en 1 clic
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Timbrado automático desde el recibo del comensal con su RFC sin salir del navegador.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#141413]">
              <Printer className="h-4 w-4 text-emerald-700" />
              Impresora térmica de comanda
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Impresión automática de ticket liquidado en barra o cocina cuando la mesa llega al 100%.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#141413]">
              <Users className="h-4 w-4 text-emerald-700" />
              Reparto de propinas por mesero
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Corte automático al cierre del turno con propinas acumuladas por mesero y por mesa.
            </p>
          </div>
        </div>
      </div>
        </div>
      </details>
    </section>
  );
}
