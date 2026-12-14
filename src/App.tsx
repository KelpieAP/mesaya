import { useEffect, useState } from 'react';
import { Code2, HelpCircle, Loader2, Utensils } from 'lucide-react';
import type { RestaurantTable, SystemConfigStatus, TablePayment } from '../shared/types';
import { DinerPhoneFlow } from './components/DinerPhoneFlow';
import { CashierTabletView } from './components/CashierTabletView';
import { TableQrModal } from './components/TableQrModal';
import { LegalModal } from './components/LegalModals';
import { ProjectStorySection } from './components/ProjectStorySection';
import { LiveEngineShowcase } from './components/LiveEngineShowcase';

interface TableSummary {
  id: string;
  businessName: string;
  tableLabel: string;
  neighborhood: string;
}

export default function App() {
  const [config, setConfig] = useState<SystemConfigStatus | null>(null);
  const [tables, setTables] = useState<TableSummary[]>([]);
  const [activeTableId, setActiveTableId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mesa') || 'taqueria-mesa-4';
  });
  const [isDinerOnlyMode, setIsDinerOnlyMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('vista') === 'comensal';
  });

  const [table, setTable] = useState<RestaurantTable | null>(null);
  const [loadingTable, setLoadingTable] = useState(true);
  const [mobileDevice, setMobileDevice] = useState<'phone' | 'cashier'>('phone');
  const [isDemoPesoMode, setIsDemoPesoMode] = useState(true);

  const [showTableQrModal, setShowTableQrModal] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'howto' | 'code' | null>(null);
  const [addingDish, setAddingDish] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [payingCashItemId, setPayingCashItemId] = useState<string | null>(null);
  const [testingIdempotencyId, setTestingIdempotencyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast((curr) => (curr?.text === text ? null : curr)), 4000);
  };

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((c: SystemConfigStatus) => setConfig(c))
      .catch(() => null);

    fetch('/api/tables')
      .then((r) => r.json())
      .then((data: { tables: TableSummary[] }) => setTables(data.tables))
      .catch(() => null);
  }, []);

  useEffect(() => {
    setLoadingTable(true);
    fetch(`/api/tables/${activeTableId}`)
      .then((r) => r.json())
      .then((data: { table?: RestaurantTable }) => {
        if (data.table) setTable(data.table);
      })
      .finally(() => setLoadingTable(false));

    const es = new EventSource(`/api/tables/${activeTableId}/stream`);

    es.addEventListener('table_updated', (ev) => {
      const data = JSON.parse((ev as MessageEvent).data) as { table: RestaurantTable };
      setTable(data.table);
    });

    es.addEventListener('payment_confirmed', (ev) => {
      const data = JSON.parse((ev as MessageEvent).data) as {
        payment: TablePayment;
        table: RestaurantTable;
      };
      setTable(data.table);
      showToast(
        'ok',
        `CoDi confirmado: ${data.payment.payerName} pagó $${data.payment.chargedAmountMxn.toFixed(2)}`
      );
    });

    es.addEventListener('idempotency_blocked', (ev) => {
      const data = JSON.parse((ev as MessageEvent).data) as { table: RestaurantTable };
      setTable(data.table);
      showToast('ok', 'Webhook duplicado bloqueado por idempotencia (sin doble cobro).');
    });

    return () => es.close();
  }, [activeTableId]);

  const selectTable = (id: string) => {
    setActiveTableId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('mesa', id);
    window.history.replaceState({}, '', url.toString());
  };

  const handleAddDish = async (item: { name: string; category: string; priceMxn: number }) => {
    if (!table) return;
    setAddingDish(true);
    try {
      const res = await fetch(`/api/tables/${table.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      const data = (await res.json()) as { table?: RestaurantTable; error?: string };
      if (!res.ok) throw new Error(data.error || 'Error agregando platillo');
      if (data.table) setTable(data.table);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error agregando platillo');
    } finally {
      setAddingDish(false);
    }
  };

  const handleReset = async () => {
    if (!table) return;
    setResetting(true);
    try {
      const res = await fetch(`/api/tables/${table.id}/reset`, { method: 'POST' });
      const data = (await res.json()) as { table?: RestaurantTable };
      if (data.table) setTable(data.table);
      showToast('ok', 'Mesa reiniciada.');
    } finally {
      setResetting(false);
    }
  };

  const handleMarkItemCash = async (itemId: string) => {
    if (!table) return;
    setPayingCashItemId(itemId);
    try {
      const res = await fetch(`/api/tables/${table.id}/cash-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds: [itemId], payerName: 'Efectivo' }),
      });
      const data = (await res.json()) as { table?: RestaurantTable; error?: string };
      if (!res.ok) throw new Error(data.error || 'Error registrando efectivo');
      if (data.table) setTable(data.table);
      showToast('ok', 'Platillo cobrado en efectivo.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error registrando efectivo');
    } finally {
      setPayingCashItemId(null);
    }
  };

  const handleTestIdempotency = async (paymentId: string) => {
    setTestingIdempotencyId(paymentId);
    try {
      await fetch(`/api/payments/${paymentId}/test-idempotency`, { method: 'POST' });
    } finally {
      setTestingIdempotencyId(null);
    }
  };

  // --- CLEAN FULL-SCREEN DINER MODE WHEN SCANNED FROM TABLE QR ---
  if (isDinerOnlyMode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-between bg-[#FAF9F6] px-3 py-5">
        {toast && (
          <div className="fixed top-4 right-4 z-50 rounded-2xl border border-[#E7E5E0] bg-white px-4 py-2.5 text-xs font-semibold shadow-lg">
            {toast.text}
          </div>
        )}
        <div className="w-full max-w-md rounded-3xl border border-[#E7E5E0] bg-white shadow-sm">
          {loadingTable || !table ? (
            <div className="flex h-80 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#78716C]" />
            </div>
          ) : (
            <DinerPhoneFlow
              table={table}
              config={config}
              isDemoPesoMode={isDemoPesoMode}
              onRefreshTable={setTable}
              onResetTable={() => void handleReset()}
              onError={(msg) => showToast('err', msg)}
            />
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setIsDinerOnlyMode(false);
            const url = new URL(window.location.href);
            url.searchParams.delete('vista');
            window.history.replaceState({}, '', url.toString());
          }}
          className="mt-5 cursor-pointer text-[11px] font-medium text-[#78716C] underline"
        >
          Ver vista completa (Celular + Caja)
        </button>
        <p className="mt-3 max-w-md text-center text-[11px] leading-relaxed text-[#78716C]">
          Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
          <strong className="text-[#141413]">Kelpie Alcalá</strong>.
          <br />
          <strong>MesaYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
          oficial de pey ni de Banco de México.{' '}
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="cursor-pointer font-semibold text-[#141413] underline"
          >
            Aviso de Privacidad
          </button>
        </p>
        {legalModal && (
          <LegalModal
            mode={legalModal}
            githubRepoUrl={config?.githubRepoUrl}
            onClose={() => setLegalModal(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141413]">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm rounded-2xl border border-[#E7E5E0] bg-white px-4 py-3 text-xs font-semibold shadow-lg">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                toast.type === 'ok' ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            />
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Single Clean Top Bar */}
      <header className="border-b border-[#EFECE6] bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#141413] text-white">
                <Utensils className="h-4 w-4" />
              </div>
              <span className="font-serif-display text-2xl leading-none text-[#141413]">
                MesaYa
              </span>
            </div>

            {/* Subtle table selector pills */}
            <div className="hidden items-center gap-1.5 md:flex">
              {tables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTable(t.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                    t.id === activeTableId
                      ? 'bg-[#141413] text-white'
                      : 'text-[#57534E] hover:bg-[#EFECE6]'
                  }`}
                >
                  {t.businessName} · {t.tableLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Compact Demo $0.01 switch */}
            <button
              type="button"
              onClick={() => setIsDemoPesoMode((v) => !v)}
              title="Activa cobro simbólico de $0.01 MXN por CoDi para probar en vivo"
              className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                isDemoPesoMode
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-[#E7E5E0] bg-white text-[#57534E]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isDemoPesoMode ? 'bg-emerald-600' : 'bg-[#A8A29E]'
                }`}
              />
              Demo $0.01 MXN
            </button>

            {config && (
              <span className="hidden items-center gap-1.5 rounded-full border border-[#E7E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#57534E] sm:inline-flex">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    config.peyMode === 'production' ? 'bg-emerald-600' : 'bg-amber-500'
                  }`}
                />
                {config.peyMode === 'production' ? 'Producción' : 'Prueba local'}
              </span>
            )}

            <button
              type="button"
              onClick={() => setLegalModal('howto')}
              aria-label="Cómo funciona"
              className="flex cursor-pointer items-center gap-1 rounded-full border border-[#E7E5E0] bg-white px-2.5 py-1 text-xs font-medium text-[#57534E] hover:bg-[#EFECE6]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cómo funciona</span>
            </button>

            <a
              href="https://youtu.be/3ctZSD9jPFU"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full border border-[#E7E5E0] bg-white px-3 py-1 text-xs font-semibold text-[#141413] transition hover:bg-[#EFECE6]"
            >
              <span>▶</span>
              <span>Video Demo</span>
            </a>

            {config?.githubRepoUrl ? (
              <a
                href={config.githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-[#F2EFE9] px-3 py-1 text-xs font-semibold text-[#141413] transition hover:bg-[#E7E2D8]"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>Ver el código</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setLegalModal('code')}
                className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F2EFE9] px-3 py-1 text-xs font-semibold text-[#141413] transition hover:bg-[#E7E2D8]"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>Ver el código</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile table selector */}
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-2.5 md:hidden">
          {tables.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTable(t.id)}
              className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${
                t.id === activeTableId
                  ? 'bg-[#141413] text-white'
                  : 'border border-[#E7E5E0] bg-white text-[#57534E]'
              }`}
            >
              {t.businessName} · {t.tableLabel}
            </button>
          ))}
        </div>
      </header>

      {/* Main Stage */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Calm 2-line Hero */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#E7E5E0] bg-white px-3.5 py-1 text-[11px] font-semibold tracking-wide text-[#57534E] shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Hackatón México 2026 · Proyecto participante
          </div>
          <h1 className="font-serif-display text-4xl leading-tight text-[#141413] sm:text-5xl">
            Cada quien paga lo suyo, sin esperar la terminal.
          </h1>
          <p className="mt-2.5 text-sm text-[#57534E]">
            Prueba en el celular como comensal y mira cómo se concilia la caja del negocio al
            instante con CoDi® ($0 comisión).
          </p>

          {/* Mobile view switcher */}
          <div className="mt-5 inline-flex rounded-full border border-[#E7E5E0] bg-white p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileDevice('phone')}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold ${
                mobileDevice === 'phone' ? 'bg-[#141413] text-white' : 'text-[#57534E]'
              }`}
            >
              Celular del comensal
            </button>
            <button
              type="button"
              onClick={() => setMobileDevice('cashier')}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold ${
                mobileDevice === 'cashier' ? 'bg-[#141413] text-white' : 'text-[#57534E]'
              }`}
            >
              Pantalla de caja
            </button>
          </div>
        </div>

                {/* Quick-start 3-step bar */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-xs font-medium text-neutral-700 shadow-2xs">
          <span className="font-bold text-neutral-900">Cómo probar en 3 pasos:</span>
          <span className="rounded-full bg-neutral-100 px-3 py-1">1. Elige platillos en el celular</span>
          <span className="text-neutral-400">→</span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">2. Paga con CoDi® ($0.01 Demo)</span>
          <span className="text-neutral-400">→</span>
          <span className="rounded-full bg-neutral-100 px-3 py-1">3. Caja conciliada en vivo</span>
        </div>

        {/* Dual Device Stage */}
        {loadingTable || !table ? (
          <div className="flex h-80 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#78716C]" />
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-10 lg:grid-cols-12">
            {/* LEFT: COMENSAL PHONE MOCKUP */}
            <div
              className={`flex flex-col items-center lg:col-span-5 ${
                mobileDevice === 'phone' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              <span className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#78716C]">
                Vista del comensal (celular)
              </span>

              {/* Realistic sleek phone bezel on sm+ */}
              <div className="w-full max-w-[365px] overflow-hidden rounded-[36px] border border-[#E2DFD8] bg-white shadow-xl sm:rounded-[46px] sm:border-[10px] sm:border-[#1C1B1A] sm:shadow-2xl">
                {/* Subtle speaker notch on desktop frame */}
                <div className="hidden justify-center bg-white pt-2.5 pb-1 sm:flex">
                  <div className="h-1.5 w-16 rounded-full bg-[#E7E5E0]" />
                </div>

                <div className="min-h-[540px] flex flex-col">
                  <DinerPhoneFlow
                    table={table}
                    config={config}
                    isDemoPesoMode={isDemoPesoMode}
                    onRefreshTable={setTable}
                    onResetTable={() => void handleReset()}
                    onError={(msg) => showToast('err', msg)}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT: MESERO / CAJA TABLET POS */}
            <div
              className={`lg:col-span-7 ${
                mobileDevice === 'cashier' ? 'block' : 'hidden lg:block'
              }`}
            >
              <span className="mb-3 block text-center text-[11px] font-semibold uppercase tracking-widest text-[#78716C] lg:text-left">
                Vista del mesero / caja (en vivo)
              </span>

              <div className="overflow-hidden rounded-[28px] border border-[#E2DFD8] bg-white shadow-lg">
                <CashierTabletView
                  table={table}
                  addingDish={addingDish}
                  resetting={resetting}
                  payingCashItemId={payingCashItemId}
                  testingIdempotencyId={testingIdempotencyId}
                  onAddDish={(item) => void handleAddDish(item)}
                  onReset={() => void handleReset()}
                  onOpenQr={() => setShowTableQrModal(true)}
                  onMarkItemCash={(id) => void handleMarkItemCash(id)}
                  onTestIdempotency={(id) => void handleTestIdempotency(id)}
                />
              </div>
            </div>
          </div>
        )}

        <LiveEngineShowcase />
        <ProjectStorySection
          githubRepoUrl={config?.githubRepoUrl}
          onOpenCodeModal={() => setLegalModal('code')}
        />
      </main>

      {/* Clean Footer */}
      <footer className="mt-14 border-t border-[#EFECE6] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#78716C] sm:px-6">
          <div className="space-y-1">
            <p className="font-medium text-[#141413]">
              Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
              <strong>Kelpie Alcalá</strong>.
            </p>
            <p className="text-[11px]">
              <strong>MesaYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
              oficial de pey ni de Banco de México. Negocios y menús precargados son ficticios para
              demostración.
            </p>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#141413]">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="cursor-pointer hover:underline"
            >
              Aviso de Privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('howto')}
              className="cursor-pointer hover:underline"
            >
              Cómo funciona
            </button>
          </div>
        </div>
      </footer>

      {showTableQrModal && table && (
        <TableQrModal
          tableId={table.id}
          businessName={table.businessName}
          tableLabel={table.tableLabel}
          onClose={() => setShowTableQrModal(false)}
        />
      )}

      {legalModal && (
        <LegalModal
          mode={legalModal}
          githubRepoUrl={config?.githubRepoUrl}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
}
