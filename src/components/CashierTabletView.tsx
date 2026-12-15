import { useState } from 'react';
import { Banknote, Check, Plus, QrCode, RotateCcw, ShieldCheck } from 'lucide-react';
import type { RestaurantTable } from '../../shared/types';

interface CashierTabletViewProps {
  table: RestaurantTable;
  addingDish: boolean;
  resetting: boolean;
  payingCashItemId: string | null;
  testingIdempotencyId: string | null;
  onAddDish: (item: { name: string; category: string; priceMxn: number }) => void;
  onReset: () => void;
  onOpenQr: () => void;
  onMarkItemCash: (itemId: string) => void;
  onTestIdempotency: (paymentId: string) => void;
}

export function CashierTabletView({
  table,
  addingDish,
  resetting,
  payingCashItemId,
  testingIdempotencyId,
  onAddDish,
  onReset,
  onOpenQr,
  onMarkItemCash,
  onTestIdempotency,
}: CashierTabletViewProps) {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [calcTablesPerDay, setCalcTablesPerDay] = useState(30);
  const [calcAvgTicket, setCalcAvgTicket] = useState(450);
  const monthlySavings = Math.round(calcTablesPerDay * calcAvgTicket * 30 * 0.0406);
  const confirmedPayments = table.payments.filter((p) => p.status === 'PAID');
  const totalTipsMxn = confirmedPayments.reduce((acc, p) => acc + (p.tipMxn || 0), 0);

  return (
    <div className="p-6 sm:p-7">
      {/* Top POS Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE6] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            <span className="text-xs font-semibold text-emerald-800">Caja en vivo</span>
            <span className="text-xs text-[#A8A29E]">·</span>
            <span className="text-xs text-[#78716C]">Mesero: {table.waiterName}</span>
          </div>
          <h3 className="mt-1 font-serif-display text-3xl text-[#141413]">
            {table.businessName} — {table.tableLabel}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenQr}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#EFECE6]"
          >
            <QrCode className="h-3.5 w-3.5" />
            QR de mesa
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={resetting}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7E5E0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#57534E] hover:bg-[#FAF9F6]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar
          </button>
        </div>
      </div>

      {/* 3 Clean Airy Metrics */}
      <div className="grid grid-cols-3 gap-4 border-b border-[#EFECE6] py-5">
        <div>
          <p className="text-[11px] font-medium text-[#78716C]">Cobrado (consumo)</p>
          <p className="mt-0.5 text-2xl font-extrabold text-emerald-700">
            ${table.paidMxn.toFixed(0)}
          </p>
          {totalTipsMxn > 0 && (
            <p className="text-[10px] font-semibold text-emerald-700/80">
              +${totalTipsMxn.toFixed(2)} propina
            </p>
          )}
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#78716C]">Por cobrar</p>
          <p className="mt-0.5 text-2xl font-extrabold text-[#141413]">
            ${table.remainingMxn.toFixed(0)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#78716C]">Ahorro vs terminal</p>
          <p className="mt-0.5 text-2xl font-extrabold text-emerald-700">
            ${table.savedCommissionMxn.toFixed(2)}
          </p>
          <p className="text-[10px] text-[#78716C]">4.06% s/ total + propina</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Calculadora de ahorro CoDi®:</strong>{' '}
            <strong className="text-emerald-800">${monthlySavings.toLocaleString('es-MX')} MXN/mes</strong>{' '}
            (${(monthlySavings * 12).toLocaleString('es-MX')}/año) frente a terminal (4.06%).
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 text-[11px] text-emerald-900">
          <label className="flex flex-col gap-1">
            <span>Mesas/día: <strong>{calcTablesPerDay}</strong></span>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={calcTablesPerDay}
              onChange={(e) => setCalcTablesPerDay(Number(e.target.value))}
              className="accent-emerald-700"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Ticket promedio: <strong>${calcAvgTicket}</strong></span>
            <input
              type="range"
              min={150}
              max={1500}
              step={50}
              value={calcAvgTicket}
              onChange={(e) => setCalcAvgTicket(Number(e.target.value))}
              className="accent-emerald-700"
            />
          </label>
        </div>
      </div>

      {/* Live Order Table */}
      <div className="py-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            Consumo de la mesa
          </p>
          {table.catalog.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#141413] hover:underline"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-700" />
              {showAddMenu ? 'Ocultar menú' : 'Agregar platillo'}
            </button>
          )}
        </div>

        {showAddMenu && (
          <div className="mt-3 flex flex-wrap gap-1.5 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-3">
            {table.catalog.map((cat) => (
              <button
                key={cat.name}
                type="button"
                disabled={addingDish}
                onClick={() => onAddDish(cat)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141413] hover:border-[#141413] disabled:opacity-50"
              >
                <Plus className="h-3 w-3 text-emerald-700" />
                {cat.name} (${cat.priceMxn})
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 divide-y divide-[#F2EFE9]">
          {table.items.map((item) => {
            const isPaid = item.status === 'paid';
            return (
              <div key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  {isPaid ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-amber-400 mx-1" />
                  )}
                  <span className={isPaid ? 'text-[#78716C] line-through' : 'font-medium text-[#141413]'}>
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  {isPaid ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.paidMethod === 'cash'
                          ? 'bg-stone-100 text-stone-700'
                          : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {item.paidMethod === 'cash' ? 'Efectivo ✓' : `CoDi · ${item.paidBy}`}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={payingCashItemId === item.id}
                      onClick={() => onMarkItemCash(item.id)}
                      title="Marcar platillo como pagado en efectivo"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7E5E0] bg-[#FAF9F6] px-2.5 py-0.5 text-[10px] font-semibold text-[#57534E] transition hover:border-[#141413] hover:bg-white hover:text-[#141413] disabled:opacity-50"
                    >
                      <Banknote className="h-3 w-3 text-amber-700" />
                      {payingCashItemId === item.id ? '...' : 'Efectivo'}
                    </button>
                  )}
                  <span className="w-14 text-right font-semibold text-[#141413]">
                    ${item.priceMxn.toFixed(0)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmed Payments */}
      <div className="border-t border-[#EFECE6] pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
          Pagos recibidos ({confirmedPayments.length})
        </p>

        {confirmedPayments.length === 0 ? (
          <p className="mt-2.5 text-xs text-[#78716C]">
            Cuando el comensal pague con CoDi o marques un platillo en efectivo, aparecerá aquí al instante.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {confirmedPayments.map((p) => {
              const isCash = p.peyMethod === 'cash';
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#141413]">
                      {isCash ? 'Pago en efectivo' : p.payerName}
                    </span>
                    <span className="mx-1.5 text-[#A8A29E]">·</span>
                    <span className="font-mono text-[11px] text-[#78716C]">
                      {isCash
                        ? 'Caja mesero'
                        : `${p.peyMethod === 'pn' ? 'CoDi Push' : 'CoDi QR'} · Ref ${p.numRef}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {!isCash && (
                      <button
                        type="button"
                        onClick={() => onTestIdempotency(p.id)}
                        disabled={testingIdempotencyId === p.id}
                        title="Prueba que reenviar el mismo webhook no duplica el cobro"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7E5E0] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#57534E] hover:border-[#141413]"
                      >
                        <ShieldCheck className="h-3 w-3 text-emerald-700" />
                        {testingIdempotencyId === p.id
                          ? 'Probando...'
                          : `Anti-duplicado (${p.idempotencyBlocked})`}
                      </button>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-extrabold ${
                          isCash ? 'text-[#57534E]' : 'text-emerald-700'
                        }`}
                      >
                        +${(p.billAmountMxn + p.tipMxn).toFixed(2)}
                      </span>
                      {p.isDemoPesoMode && !isCash && (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                          Demo $0.01
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <details className="mt-4 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] px-4 py-2.5 text-xs">
        <summary className="cursor-pointer font-semibold text-[#57534E]">
          Ver telemetría pey (Webhooks + Idempotencia)
        </summary>
        <div className="mt-2.5 space-y-1.5 font-mono text-[11px] text-[#141413]">
          {confirmedPayments.length === 0 ? (
            <p className="text-[#78716C]">Sin webhooks recibidos en esta mesa todavía.</p>
          ) : (
            confirmedPayments.map((p) => (
              <div key={p.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-[#EFECE6] bg-white px-3 py-1.5">
                <span>{p.peyTransactionId || p.numRef}</span>
                <span className="text-emerald-700">HMAC-SHA256 ✓ · idempotencyBlocked={p.idempotencyBlocked}</span>
              </div>
            ))
          )}
        </div>
      </details>
    </div>
  );
}
