import { useEffect } from 'react';
import { Code2, ExternalLink, X } from 'lucide-react';

interface LegalModalProps {
  mode: 'privacy' | 'howto' | 'code';
  githubRepoUrl?: string;
  onClose: () => void;
}

export function LegalModal({ mode, githubRepoUrl, onClose }: LegalModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E7E5E0] bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="sticky top-0 float-right cursor-pointer rounded-full border border-[#E7E5E0] bg-[#FAF9F6] p-1.5 text-[#57534E] hover:bg-[#F2EFE9]"
        >
          <X className="h-4 w-4" />
        </button>

        {mode === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-[#57534E]">
            <h3 className="font-serif-display text-2xl text-[#141413]">
              Aviso de Privacidad · MesaYa
            </h3>
            <p>
              En cumplimiento con la Ley Federal de Protección de Datos Personales en Posesión de
              los Particulares (LFPDPPP), <strong>MesaYa</strong> informa que los datos
              proporcionados en esta plataforma (nombre opcional de comensal y número telefónico a
              10 dígitos cuando se elige Notificación Push CoDi®) se utilizan exclusivamente para
              generar el Mensaje de Cobro CoDi® solicitado y conciliar en tiempo real el pago de la
              mesa correspondiente.
            </p>
            <p>
              Los pagos se procesan directamente hacia la cuenta del establecimiento mediante el API
              de <strong>pey</strong> y la red <strong>CoDi®</strong> de Banco de México. MesaYa no
              almacena contraseñas bancarias, NIPs ni números de tarjeta.
            </p>
            <p>
              Los restaurantes y platillos precargados en esta demostración son ficticios con fines
              ilustrativos para el Hackatón México 2026. Para ejercer derechos ARCO o solicitar la
              eliminación de registros de prueba, puedes contactar al equipo responsable del
              proyecto.
            </p>
            <p>
              <strong>Sin custodia de fondos:</strong> los cobros se liquidan directamente de cuenta a cuenta vía <strong>Banxico CoDi® / SPEI</strong> mediante la API de <strong>pey</strong> ($0.00 comisión bancaria), conforme a los lineamientos de interoperabilidad CoDi® y cumplimiento LFPDPPP.
            </p>
            <p>
              <strong>Analítica anónima de usabilidad:</strong> utilizamos Microsoft Clarity con enmascaramiento estricto de campos únicamente para analizar navegación y mejorar la experiencia de la demostración; nunca se capturan números telefónicos, RFC, CLABE ni datos bancarios.
            </p>
          </div>
        ) : mode === 'code' ? (
          <div className="space-y-4 text-xs leading-relaxed text-[#57534E]">
            <div className="flex items-center gap-2 text-emerald-700">
              <Code2 className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Arquitectura técnica · MesaYa
              </span>
            </div>
            <h3 className="font-serif-display text-2xl text-[#141413]">
              Cómo está construido MesaYa
            </h3>
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5">
                <p className="font-bold text-[#141413]">1. API de pey y Red CoDi®</p>
                <p className="mt-1">
                  Genera cobros reales desde servidor con{' '}
                  <code className="font-mono text-[#141413]">POST /codi/pn</code> (Push) y{' '}
                  <code className="font-mono text-[#141413]">POST /codi/qr</code> (QR), además de
                  consultar estatus en vivo mediante{' '}
                  <code className="font-mono text-[#141413]">GET /transaction/...</code>.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5">
                <p className="font-bold text-[#141413]">2. Webhooks firmados e idempotencia</p>
                <p className="mt-1">
                  Verifica firmas HMAC sobre <code className="font-mono">rawBody</code> con{' '}
                  <code className="font-mono">standardwebhooks</code> y guarda cada evento en la
                  tabla SQLite <code className="font-mono">processed_webhooks</code> para evitar
                  doble conciliación.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5">
                <p className="font-bold text-[#141413]">3. Sincronización en tiempo real</p>
                <p className="mt-1">
                  Cada pago (CoDi® o Efectivo) actualiza SQLite y notifica vía Server-Sent Events
                  (SSE) tanto al celular del comensal como a la pantalla de Caja al instante.
                </p>
              </div>
            </div>
            {githubRepoUrl ? (
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#141413] py-3 text-xs font-bold text-white hover:bg-[#292927]"
              >
                Abrir repositorio en GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <p className="rounded-xl border border-dashed border-[#D6D1C7] bg-[#FAF9F6] px-3 py-2 text-[11px] text-[#78716C]">
                Stack: React 19 + Vite + Tailwind + Express + SQLite (Node 24). Agrega{' '}
                <code className="font-mono">GITHUB_REPO_URL</code> en Render para enlazar directo al
                repositorio público.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4 text-xs leading-relaxed text-[#57534E]">
            <h3 className="font-serif-display text-2xl text-[#141413]">
              ¿Cómo funciona MesaYa en un negocio real?
            </h3>
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5">
                <p className="font-bold text-[#141413]">1. El comensal escanea el QR de su mesa</p>
                <p className="mt-1">
                  Sin descargar apps ni crear cuentas, ve la cuenta exacta de su mesa en vivo y
                  toca solo los platillos que pidió (o divide en partes iguales).
                </p>
              </div>
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5">
                <p className="font-bold text-[#141413]">2. Paga con CoDi Push o QR (0% comisión)</p>
                <p className="mt-1">
                  MesaYa genera un cobro vía <code className="font-mono">/codi/pn</code> o{' '}
                  <code className="font-mono">/codi/qr</code> a través del API de pey. El dinero cae
                  en segundos directo a la cuenta bancaria del negocio.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5">
                <p className="font-bold text-[#141413]">3. Caja se concilia sola en tiempo real</p>
                <p className="mt-1">
                  Al recibir el webhook verificado (con idempotencia para jamás marcar dos veces un
                  mismo cargo), los platillos cambian a <strong>Pagado</strong> frente al mesero y
                  a toda la mesa.
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-end border-t border-black/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
