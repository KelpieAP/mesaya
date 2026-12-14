import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Loader2,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type {
  PeyMethod,
  RestaurantTable,
  SplitMode,
  SystemConfigStatus,
  TablePayment,
} from '../../shared/types';
import { ReceiptModal } from './ReceiptModal';

interface DinerPhoneFlowProps {
  table: RestaurantTable;
  config: SystemConfigStatus | null;
  isDemoPesoMode: boolean;
  onRefreshTable: (table: RestaurantTable) => void;
  onResetTable?: () => void;
  onError: (message: string) => void;
}

type DinerStep = 'select' | 'pay' | 'receipt';

export function DinerPhoneFlow({
  table,
  config,
  isDemoPesoMode,
  onRefreshTable,
  onResetTable,
  onError,
}: DinerPhoneFlowProps) {
  const [step, setStep] = useState<DinerStep>('select');
  const [splitMode, setSplitMode] = useState<SplitMode>('by_item');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [equalParts, setEqualParts] = useState<number>(2);
  const [tipPercent, setTipPercent] = useState<number>(10);
  const [payerName, setPayerName] = useState<string>('');
  const [peyMethod, setPeyMethod] = useState<PeyMethod>('pn');
  const [phoneNumber, setPhoneNumber] = useState<string>('');

  const [activePaymentId, setActivePaymentId] = useState<string | null>(null);
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [confirmingSandbox, setConfirmingSandbox] = useState(false);
  const [flaggedItemIds, setFlaggedItemIds] = useState<string[]>([]);
  const [cfdiRfc, setCfdiRfc] = useState('');
  const [cfdiEmail, setCfdiEmail] = useState('');
  const [cfdiSaved, setCfdiSaved] = useState(false);
  const [dinerRating, setDinerRating] = useState(0);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [qrSecondsLeft, setQrSecondsLeft] = useState(900);

  // Reset local selection when switching to another table
  useEffect(() => {
    setStep('select');
    setSelectedItemIds([]);
    setActivePaymentId(null);
    setPushError(null);
  }, [table.id]);

  // Keep selected items synced if someone else pays for one of them
  useEffect(() => {
    setSelectedItemIds((prev) =>
      prev.filter((id) => table.items.some((it) => it.id === id && it.status === 'unpaid'))
    );
  }, [table.items]);

  const activePayment: TablePayment | null = activePaymentId
    ? table.payments.find((p) => p.id === activePaymentId) || null
    : null;

  useEffect(() => {
    if (!activePayment || activePayment.status !== 'PENDING') {
      setQrSecondsLeft(900);
      return;
    }
    const elapsed = Math.floor((Date.now() - new Date(activePayment.createdAt).getTime()) / 1000);
    setQrSecondsLeft(Math.max(0, 900 - Math.max(0, elapsed)));
    const timer = window.setInterval(() => {
      setQrSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePayment?.id, activePayment?.status, activePayment?.createdAt]);

  // Automatically transition to Receipt step when SSE confirms payment
  useEffect(() => {
    if (activePayment?.status === 'PAID' && step === 'pay') {
      setStep('receipt');
    }
  }, [activePayment?.status, step]);

  // Poll pey transaction status in production so localhost tests confirm even before HTTPS webhook deploy
  useEffect(() => {
    if (
      step !== 'pay' ||
      !activePayment ||
      activePayment.status !== 'PENDING' ||
      config?.peyMode !== 'production'
    ) {
      return;
    }

    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/${activePayment.id}/check-status`, {
          method: 'POST',
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          paid?: boolean;
          table?: RestaurantTable;
        };
        if (data.paid && data.table) {
          onRefreshTable(data.table);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [step, activePayment?.id, activePayment?.status, config?.peyMode, onRefreshTable]);

  const unpaidItems = table.items.filter((it) => it.status === 'unpaid');
  const progressPct =
    table.totalMxn > 0 ? Math.min(100, Math.round((table.paidMxn / table.totalMxn) * 100)) : 0;

  const selectedBillMxn =
    splitMode === 'by_item'
      ? table.items
          .filter((it) => selectedItemIds.includes(it.id) && it.status === 'unpaid')
          .reduce((acc, it) => acc + it.priceMxn, 0)
      : table.remainingMxn > 0
        ? Math.round((table.remainingMxn / equalParts) * 100) / 100
        : 0;

  const tipMxn = Math.round(selectedBillMxn * (tipPercent / 100) * 100) / 100;
  const realTotalMxn = Math.round((selectedBillMxn + tipMxn) * 100) / 100;
  const chargedAmountMxn = isDemoPesoMode && realTotalMxn > 0 ? 0.01 : realTotalMxn;

  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleStartPayment = async (methodOverride?: PeyMethod) => {
    const method = methodOverride || peyMethod;
    if (realTotalMxn <= 0) return;
    if (method === 'pn' && phoneNumber.replace(/\D/g, '').length < 10) {
      onError('Ingresa un celular de 10 dígitos para enviar la notificación Push.');
      return;
    }

    setCreatingPayment(true);
    setPushError(null);
    try {
      const res = await fetch(`/api/tables/${table.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payerName: payerName.trim() || 'Comensal',
          splitMode,
          itemIds: selectedItemIds,
          equalParts,
          tipPercent,
          isDemoPesoMode,
          peyMethod: method,
          phoneNumber,
        }),
      });
      const data = (await res.json()) as {
        payment?: TablePayment;
        table?: RestaurantTable;
        error?: string;
      };
      if (!res.ok || !data.payment) {
        throw new Error(data.error || 'No se pudo iniciar el cobro CoDi');
      }
      if (data.table) onRefreshTable(data.table);
      setActivePaymentId(data.payment.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error generando cobro CoDi';
      if (method === 'pn') {
        setPushError(msg);
      } else {
        onError(msg);
      }
    } finally {
      setCreatingPayment(false);
    }
  };

  const handleConfirmDemo = async () => {
    if (!activePaymentId) return;
    setConfirmingSandbox(true);
    try {
      const res = await fetch(`/api/payments/${activePaymentId}/demo-confirm`, {
        method: 'POST',
      });
      const data = (await res.json()) as { table?: RestaurantTable; error?: string };
      if (!res.ok) throw new Error(data.error || 'No se pudo simular el pago');
      if (data.table) onRefreshTable(data.table);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error confirmando pago');
    } finally {
      setConfirmingSandbox(false);
    }
  };

  const handleDone = () => {
    setActivePaymentId(null);
    setSelectedItemIds([]);
    setStep('select');
  };

  // --- STEP 3: RECEIPT ---
  if (step === 'receipt' && activePayment) {
    const paidItems = table.items.filter((it) => activePayment.itemIds.includes(it.id));
    return (
      <div className="flex h-full flex-col justify-between px-5 py-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Pago CoDi confirmado
          </p>
          <h3 className="mt-1 font-serif-display text-3xl text-[#141413]">
            ¡Listo, {activePayment.payerName}!
          </h3>
          <p className="mt-1 text-xs text-[#78716C]">
            {table.businessName} · {table.tableLabel}
          </p>

          <div className="mt-5 rounded-2xl border border-[#EAE6DE] bg-[#FAF9F6] p-4 text-left text-xs">
            <div className="flex justify-between py-1">
              <span className="text-[#78716C]">Pagado con CoDi</span>
              <span className="font-bold text-[#141413]">
                ${activePayment.chargedAmountMxn.toFixed(2)} MXN
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#78716C]">Comisión</span>
              <span className="font-semibold text-emerald-700">$0.00 MXN</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#78716C]">Folio</span>
              <span className="font-mono text-[11px] text-[#141413]">
                {activePayment.peyTransactionId?.slice(0, 14) || activePayment.numRef}
              </span>
            </div>
            {paidItems.length > 0 && (
              <div className="mt-2.5 border-t border-[#EAE6DE] pt-2.5">
                <p className="mb-1 text-[11px] font-semibold text-[#141413]">Tu consumo:</p>
                <ul className="space-y-1 text-[11px] text-[#57534E]">
                  {paidItems.map((it) => (
                    <li key={it.id} className="flex justify-between">
                      <span>{it.name}</span>
                      <span>${it.priceMxn.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {/* 5-star Google-style rating */}
          <div className="rounded-2xl border border-[#EAE6DE] bg-[#FAF9F6] p-3 text-center">
            <p className="text-[11px] font-semibold text-[#57534E]">
              {dinerRating > 0 ? '¡Gracias por tu calificación!' : 'Califica tu experiencia (5★)'}
            </p>
            <div className="mt-1.5 flex justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDinerRating(s)}
                  className="cursor-pointer text-lg leading-none transition hover:scale-110"
                  aria-label={`${s} estrellas`}
                >
                  <span className={dinerRating >= s ? 'text-amber-500' : 'text-[#D6D1C7]'}>★</span>
                </button>
              ))}
            </div>
          </div>

          {/* Collapsible CFDI quick request */}
          <details className="rounded-2xl border border-[#EAE6DE] bg-white px-3.5 py-2.5 text-left text-xs">
            <summary className="cursor-pointer font-semibold text-[#141413]">
              ¿Requieres factura CFDI?
            </summary>
            {cfdiSaved ? (
              <p className="mt-2 font-semibold text-emerald-700">
                Pre-solicitud CFDI registrada para folio {activePayment.peyTransactionId?.slice(0, 14) || activePayment.numRef}.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                <input
                  type="text"
                  value={cfdiRfc}
                  onChange={(e) => setCfdiRfc(e.target.value.toUpperCase())}
                  placeholder="RFC (ej. XAXX010101000)"
                  className="w-full rounded-xl border border-[#E7E5E0] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="email"
                  value={cfdiEmail}
                  onChange={(e) => setCfdiEmail(e.target.value)}
                  placeholder="Correo para XML/PDF"
                  className="w-full rounded-xl border border-[#E7E5E0] px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setCfdiSaved(true)}
                  className="w-full cursor-pointer rounded-xl bg-[#141413] py-1.5 text-[11px] font-bold text-white"
                >
                  Solicitar CFDI
                </button>
              </div>
            )}
          </details>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Recibo CoDi® MesaYa (${table.businessName} · ${table.tableLabel}): $${activePayment.chargedAmountMxn.toFixed(2)} MXN · Comisión $0.00 · Folio ${activePayment.peyTransactionId?.slice(0, 14) || activePayment.numRef}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="flex flex-1 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 py-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => setShowReceiptModal(true)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#E7E5E0] bg-white py-3 text-xs font-semibold text-[#141413] hover:bg-[#FAF9F6]"
          >
            <Printer className="h-3.5 w-3.5" />
            Recibo
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="flex-1 cursor-pointer rounded-2xl bg-[#141413] py-3 text-xs font-bold text-white hover:bg-[#292927]"
          >
            Listo
          </button>
        </div>

        {showReceiptModal && (
          <ReceiptModal
            onClose={() => setShowReceiptModal(false)}
            accentColor="#B45309"
            badgeText="PAGADO CON CODI® · $0.00 COMISIÓN"
            title={table.businessName}
            subtitle={`${table.tableLabel} · ${table.neighborhood}`}
            folio={activePayment.peyTransactionId?.slice(0, 14) || activePayment.numRef}
            rows={[
              { label: 'Comensal', value: activePayment.payerName, bold: true },
              { label: 'Método de pago', value: 'CoDi® / SPEI Banxico' },
              { label: 'Comisión bancaria', value: '$0.00 MXN' },
              ...(cfdiSaved && cfdiRfc ? [{ label: 'Pre-solicitud CFDI', value: cfdiRfc }] : []),
            ]}
            items={[
              ...paidItems.map((it) => ({
                label: it.name,
                amount: `$${it.priceMxn.toFixed(2)}`,
              })),
              ...(activePayment.tipMxn > 0
                ? [
                    {
                      label: `Propina (${activePayment.tipPercent}%)`,
                      amount: `$${activePayment.tipMxn.toFixed(2)}`,
                    },
                  ]
                : []),
            ]}
            totalLabel="Total de tu parte"
            totalValue={`$${(activePayment.billAmountMxn + activePayment.tipMxn).toFixed(2)} MXN`}
            demoNote={
              activePayment.isDemoPesoMode
                ? 'Modo Demo Jurado: cobro real enviado a Banxico CoDi® por $0.01 MXN'
                : undefined
            }
          />
        )}
      </div>
    );
  }

  // --- STEP 2: PAY WITH CODI ---
  if (step === 'pay') {
    const isWaitingPayment = Boolean(activePayment && activePayment.status === 'PENDING');

    return (
      <div className="flex h-full flex-col justify-between px-5 py-5">
        <div>
          <button
            type="button"
            onClick={() => {
              setActivePaymentId(null);
              setStep('select');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#141413]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Cambiar selección
          </button>

          <div className="mt-3 flex items-baseline justify-between">
            <div>
              <p className="text-[11px] text-[#78716C]">{table.businessName}</p>
              <h3 className="font-serif-display text-2xl text-[#141413]">Pagar con CoDi®</h3>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold text-[#141413]">
                ${chargedAmountMxn.toFixed(2)}
              </p>
              {isDemoPesoMode && realTotalMxn > 0.01 && (
                <p className="text-[10px] text-emerald-700">
                  Demo $0.01 (cuenta ${realTotalMxn.toFixed(2)})
                </p>
              )}
            </div>
          </div>

          {!isWaitingPayment ? (
            <>
              {/* Tip pills */}
              <div className="mt-4">
                <p className="text-[11px] font-semibold text-[#78716C]">Propina</p>
                <div className="mt-1.5 flex gap-1.5">
                  {[0, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setTipPercent(pct)}
                      className={`flex-1 cursor-pointer rounded-xl py-2 text-xs font-semibold transition ${
                        tipPercent === pct
                          ? 'bg-[#141413] text-white'
                          : 'border border-[#E7E5E0] bg-[#FAF9F6] text-[#57534E]'
                      }`}
                    >
                      {pct === 0 ? '0%' : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Name */}
              <div className="mt-3.5">
                <input
                  type="text"
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder="Tu nombre (opcional, ej. Ana)"
                  className="w-full rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#141413] placeholder-[#A8A29E] focus:border-[#141413] focus:outline-none"
                />
              </div>

              {/* CoDi Method Toggle */}
              <div className="mt-4 flex rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-1">
                <button
                  type="button"
                  onClick={() => setPeyMethod('pn')}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    peyMethod === 'pn' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#78716C]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
                  Push a mi cel
                </button>
                <button
                  type="button"
                  onClick={() => setPeyMethod('qr')}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    peyMethod === 'qr' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#78716C]'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5 text-emerald-700" />
                  Código QR
                </button>
              </div>

              {peyMethod === 'pn' && (
                <div className="mt-3">
                  <input
                    type="tel"
                    maxLength={14}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Celular a 10 dígitos (ej. 5512345678)"
                    className="w-full rounded-xl border border-[#E7E5E0] bg-white px-3.5 py-2.5 font-mono text-xs text-[#141413] placeholder-[#A8A29E] focus:border-[#141413] focus:outline-none"
                  />
                </div>
              )}
            </>
          ) : (
            /* WAITING FOR BANK CONFIRMATION INSIDE PHONE */
            <div className="mt-5 rounded-2xl border border-[#EAE6DE] bg-[#FAF9F6] p-4 text-center">
              {activePayment?.peyMethod === 'pn' ? (
                <>
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                  <p className="mt-2.5 text-sm font-bold text-[#141413]">
                    Revisa tu app bancaria
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Enviamos una solicitud CoDi al{' '}
                    <span className="font-mono font-semibold">
                      ***{activePayment.phoneNumber?.slice(-4)}
                    </span>
                    . Acepta con tu huella y aquí se confirma solo.
                  </p>
                  {activePayment.peyCodiId && (
                    <p className="mt-2 font-mono text-[10px] text-[#78716C]">
                      Folio: {activePayment.peyCodiId}
                    </p>
                  )}
                </>
              ) : (
                <>
                  {activePayment?.peyQrDataUrl && (
                    <img
                      src={activePayment.peyQrDataUrl}
                      alt="QR CoDi"
                      className="mx-auto h-44 w-44 rounded-xl border border-[#E7E5E0] bg-white p-2"
                    />
                  )}
                  <p className="mt-2.5 text-xs font-medium text-[#57534E]">
                    Escanea este QR desde la sección <strong>CoDi</strong> de tu banco.
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 space-y-2">
          {!isWaitingPayment ? (
            <>
              <button
                type="button"
                disabled={
                  creatingPayment ||
                  (peyMethod === 'pn' && phoneNumber.replace(/\D/g, '').length < 10)
                }
                onClick={() => void handleStartPayment()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#141413] py-3.5 text-xs font-bold text-white transition hover:bg-[#292927] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {creatingPayment && <Loader2 className="h-4 w-4 animate-spin" />}
                {peyMethod === 'pn' ? 'Enviar cobro a mi banco' : 'Generar código QR CoDi'}
              </button>

              {pushError && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                  <p className="font-semibold">No se pudo enviar el Push ({pushError}).</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPeyMethod('qr');
                      void handleStartPayment('qr');
                    }}
                    className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#141413] py-2 text-[11px] font-bold text-white hover:bg-[#292927]"
                  >
                    <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                    Pagar con Código QR en su lugar
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-50/90 px-3 py-1.5 font-mono text-[10px] font-bold text-amber-900">
                <span>Vigencia CoDi®: {String(Math.floor(qrSecondsLeft / 60)).padStart(2, '0')}:{String(qrSecondsLeft % 60).padStart(2, '0')}</span>
              </div>
              <button
                type="button"
                disabled={confirmingSandbox}
                onClick={() => void handleConfirmDemo()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-emerald-600 bg-emerald-50/70 py-3 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-50"
              >
                {confirmingSandbox ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                )}
                Simular confirmación (vista rápida)
              </button>
              <p className="text-center text-[10px] leading-snug text-[#78716C]">
                ¿Sin tu app bancaria a la mano? Prueba el flujo aquí; el cobro CoDi real sigue activo.
              </p>
            </div>
          )}
          <p className="text-center text-[10px] text-[#78716C]">
            $0.00 comisión · Directo al negocio vía pey
          </p>
        </div>
      </div>
    );
  }

  // --- STEP 1: SELECT ITEMS OR EQUAL SPLIT ---
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="px-5 pt-5 pb-3">
        {/* Restaurant + table header */}
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[#78716C]">{table.neighborhood}</p>
            <h3 className="font-serif-display text-2xl leading-tight text-[#141413]">
              {table.businessName}
            </h3>
          </div>
          <span className="rounded-full bg-[#F2EFE9] px-2.5 py-1 text-[11px] font-semibold text-[#141413]">
            {table.tableLabel}
          </span>
        </div>

        {/* Thin progress */}
        <div className="mt-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-[#78716C]">
            <span>${table.paidMxn.toFixed(0)} pagado</span>
            <span>Resta ${table.remainingMxn.toFixed(0)}</span>
          </div>
        </div>

        {/* Minimal Split Toggle or 100% Paid Celebration */}
        {table.remainingMxn === 0 && table.totalMxn > 0 ? (
          <div className="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h4 className="mt-2.5 font-serif-display text-2xl text-[#141413]">
              ¡Cuenta liquidada al 100%!
            </h4>
            <p className="mt-1 text-xs text-[#57534E]">
              Todos los platillos de {table.tableLabel} ya fueron pagados. ¡Gracias por tu visita!
            </p>
            {onResetTable && (
              <button
                type="button"
                onClick={onResetTable}
                className="mt-4 w-full cursor-pointer rounded-2xl bg-[#141413] py-2.5 text-xs font-bold text-white hover:bg-[#292927]"
              >
                Reiniciar mesa para otra prueba
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mt-3.5 flex rounded-2xl border border-[#E7E5E0] bg-[#FAF9F6] p-1">
              <button
                type="button"
                onClick={() => setSplitMode('by_item')}
                className={`flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-semibold transition ${
                  splitMode === 'by_item' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#78716C]'
                }`}
              >
                Por platillo
              </button>
              <button
                type="button"
                onClick={() => setSplitMode('equal')}
                className={`flex-1 cursor-pointer rounded-xl py-1.5 text-xs font-semibold transition ${
                  splitMode === 'equal' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#78716C]'
                }`}
              >
                Partes iguales
              </button>
            </div>

        {/* Items list */}
        {splitMode === 'by_item' ? (
          <div className="mt-3 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
            {table.items.map((item) => {
              const isPaid = item.status === 'paid';
              const isSelected = selectedItemIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition ${
                    isPaid
                      ? 'border-transparent bg-emerald-50/60 opacity-75'
                      : isSelected
                        ? 'border-[#141413] bg-[#FAF9F6]'
                        : 'border-[#EFECE6] bg-white hover:border-[#D6D1C7]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isPaid}
                    onClick={() => toggleItem(item.id)}
                    className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${
                      isPaid ? 'cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <div
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isPaid
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : isSelected
                            ? 'border-[#141413] bg-[#141413] text-white'
                            : 'border-[#C7C2B8]'
                      }`}
                    >
                      {(isPaid || isSelected) && <Check className="h-3 w-3" />}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold leading-snug ${
                          isPaid ? 'text-[#78716C] line-through' : 'text-[#141413]'
                        }`}
                      >
                        {item.name}
                      </p>
                      {isPaid && item.paidBy && (
                        <p className="text-[10px] font-medium text-emerald-700">
                          {item.paidMethod === 'cash'
                            ? 'Pagado · Efectivo'
                            : `Pagado · ${item.paidBy}`}
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    {!isPaid && (
                      flaggedItemIds.includes(item.id) ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Mesero avisado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setFlaggedItemIds((prev) => [...prev, item.id])}
                          className="cursor-pointer rounded-full border border-[#E7E5E0] px-2 py-0.5 text-[10px] font-medium text-[#78716C] hover:border-amber-300 hover:text-amber-800"
                        >
                          ¿No es tuyo?
                        </button>
                      )
                    )}
                    <span className="text-xs font-bold text-[#141413]">
                      ${item.priceMxn.toFixed(0)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
            <p className="text-xs font-medium text-[#57534E]">
              ¿Entre cuántos dividen los ${table.remainingMxn.toFixed(2)} pendientes?
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEqualParts(n)}
                  className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition ${
                    equalParts === n
                      ? 'bg-[#141413] text-white'
                      : 'border border-[#E7E5E0] bg-white text-[#57534E]'
                  }`}
                >
                  ÷{n}
                </button>
              ))}
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {/* Bottom Sticky Action inside phone */}
      <div className="border-t border-[#EFECE6] bg-[#FAF9F6]/80 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#78716C]">
              {selectedBillMxn > 0
                ? isDemoPesoMode
                  ? `Cuenta $${selectedBillMxn.toFixed(0)} · Demo $0.01`
                  : 'Tu parte'
                : unpaidItems.length === 0 || table.remainingMxn === 0
                  ? 'Cuenta liquidada'
                  : 'Toca tus platillos'}
            </p>
            <p className="text-xl font-extrabold text-[#141413]">
              ${selectedBillMxn > 0 ? (isDemoPesoMode ? '0.01' : selectedBillMxn.toFixed(2)) : '0.00'}
            </p>
          </div>

          <button
            type="button"
            disabled={selectedBillMxn <= 0}
            onClick={() => setStep('pay')}
            className="cursor-pointer rounded-2xl bg-[#141413] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#292927] disabled:cursor-not-allowed disabled:opacity-35"
          >
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
}
