import { useEffect, useState } from 'react';
import { Loader2, Printer, X } from 'lucide-react';
import { printIsolatedHtml } from './ReceiptModal';

interface TableQrModalProps {
  tableId: string;
  businessName: string;
  tableLabel: string;
  onClose: () => void;
}

export function TableQrModal({ tableId, businessName, tableLabel, onClose }: TableQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [tableUrl, setTableUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/tables/${tableId}/qr`)
      .then((r) => r.json())
      .then((data: { qrDataUrl: string; tableUrl: string }) => {
        setQrDataUrl(data.qrDataUrl);
        setTableUrl(data.tableUrl);
      })
      .finally(() => setLoading(false));
  }, [tableId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-sm rounded-3xl border border-[#E7E5E0] bg-white p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="no-print absolute top-4 right-4 cursor-pointer rounded-full border border-[#E7E5E0] bg-[#FAF9F6] p-1.5 text-[#57534E] hover:bg-[#F2EFE9]"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
          QR para poner en la mesa
        </p>
        <h3 className="mt-1 font-serif-display text-3xl text-[#141413]">{businessName}</h3>
        <p className="text-sm font-semibold text-[#57534E]">{tableLabel}</p>

        <div className="mt-4 flex justify-center">
          {loading ? (
            <div className="flex h-52 w-52 items-center justify-center rounded-2xl border border-[#E7E5E0]">
              <Loader2 className="h-6 w-6 animate-spin text-[#57534E]" />
            </div>
          ) : (
            <img
              src={qrDataUrl}
              alt={`QR de ${tableLabel}`}
              className="h-52 w-52 rounded-2xl border border-[#E7E5E0] p-2"
            />
          )}
        </div>

        <p className="mt-3 text-xs font-medium text-[#141413]">
          Escanea para ver tu cuenta, elegir tus platillos y pagar con CoDi sin esperar terminal.
        </p>
        {tableUrl && (
          <p className="mt-1.5 truncate font-mono text-[10px] text-[#78716C]">{tableUrl}</p>
        )}

        <div className="no-print mt-5 flex gap-2">
          <button
            type="button"
            onClick={() =>
              printIsolatedHtml(
                `Hablador ${businessName} - ${tableLabel}`,
                `<div class="sheet" style="text-align:center;">
                  <span class="badge">PAGA EN TU MESA · CODI® $0 COMISIÓN</span>
                  <h1>${businessName}</h1>
                  <p class="sub">${tableLabel}</p>
                  ${qrDataUrl ? `<div class="qr-wrap"><img src="${qrDataUrl}" alt="QR Mesa" style="width:210px;height:210px;" /></div>` : ''}
                  <p class="foot">Escanea para dividir la cuenta, elegir tus platillos y pagar con CoDi® sin esperar terminal.<br/>${tableUrl}</p>
                </div>`
              )
            }
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#141413] py-2.5 text-xs font-semibold text-white hover:bg-[#292927]"
          >
            <Printer className="h-4 w-4" />
            Imprimir tarjetón
          </button>
          {tableUrl && (
            <a
              href={tableUrl}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] py-2.5 text-xs font-semibold text-[#141413] hover:bg-[#EFECE6]"
            >
              Abrir vista comensal
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
