import { useEffect, useState } from 'react';
import { ArrowDown, Loader2, QrCode, Utensils } from 'lucide-react';
import type { RestaurantTable, SystemConfigStatus, TablePayment } from '../shared/types';
import { DinerPhoneFlow } from './components/DinerPhoneFlow';
import { CashierTabletView } from './components/CashierTabletView';
import { TableQrModal } from './components/TableQrModal';
import { LegalModal } from './components/LegalModals';
import { ProjectStorySection } from './components/ProjectStorySection';
import { CompactMenu } from './components/CompactMenu';
import { RevealSection } from './components/RevealSection';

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

  if (isDinerOnlyMode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-between bg-[#FAF7F2] px-3 py-5">
        {toast && (
          <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-[80] pointer-events-auto rounded-2xl border border-[#E7E0D5] bg-[#FFFDF9] px-4 py-2.5 text-xs font-semibold shadow-lg">
            {toast.text}
          </div>
        )}
        <div className="w-full max-w-md rounded-3xl border border-[#E7E0D5] bg-[#FFFDF9] shadow-sm">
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
          <strong className="text-[#1C1917]">Kelpie Alcalá</strong>.
          <br />
          <strong>MesaYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
          oficial de pey ni de Banco de México.{' '}
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="cursor-pointer font-semibold text-[#1C1917] underline"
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
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917]">
      {toast && (
        <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-[80] pointer-events-auto max-w-sm rounded-2xl border border-[#E7E0D5] bg-[#FFFDF9] px-4 py-3 text-xs font-semibold shadow-lg">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${toast.type === 'ok' ? 'bg-emerald-600' : 'bg-rose-600'}`} />
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Minimal Bistro Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-[#E7E0D5] bg-[#FAF7F2]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1C1917] text-[#FAF7F2]">
              <Utensils className="h-4 w-4" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#1C1917]">MesaYa</span>
              <span className="hidden text-sm font-medium text-[#78716C] sm:inline"> · Taquerías &amp; Bistrós</span>
            </div>
          </div>

          <div className="flex items-center gap-5 text-sm font-semibold text-[#57534E]">
            <a href="#celular-mesa" className="hidden hover:text-[#1C1917] sm:inline">
              Mesa en vivo
            </a>
            <CompactMenu
              isDemoPesoMode={isDemoPesoMode}
              onToggleDemoPeso={() => {
                setIsDemoPesoMode((v) => {
                  const next = !v;
                  showToast('ok', next ? 'Modo Jurado ($0.01 MXN) activado.' : 'Modo Monto Real activado.');
                  return next;
                });
              }}
              peyMode={config?.peyMode}
              videoUrl="https://youtu.be/DkTWQNUvvQs"
              githubRepoUrl={config?.githubRepoUrl}
              onOpenHowTo={() => setLegalModal('howto')}
              onOpenCode={() => setLegalModal('code')}
              onOpenPrivacy={() => setLegalModal('privacy')}
            />
          </div>
        </div>
      </header>

      {/* 50/50 Asymmetric Bistro Editorial Hero */}
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-10 pb-16 sm:px-10 lg:grid-cols-12 lg:pt-14 lg:pb-20">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-[#B45309] uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Cero Comisión · CoDi® en Mesa
          </div>

          <h1 className="font-editorial text-5xl leading-[0.96] text-[#1C1917] sm:text-7xl">
            Divide la cuenta, <em className="italic text-[#B45309]">paga en 4 segundos.</em>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-[#57534E] sm:text-lg">
            El comensal escanea el QR de su mesa, elige sus platillos o divide en partes iguales y
            liquida directo por SPEI sin esperar al mesero ni pagar 4.06% de terminal.
          </p>

          {/* Table switcher */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {tables.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTable(t.id)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                  t.id === activeTableId
                    ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
                    : 'border border-[#D6CEC2] bg-[#FFFDF9] text-[#57534E] hover:border-[#1C1917]'
                }`}
              >
                {t.businessName} · {t.tableLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#vista-mesero"
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-6 py-3.5 text-sm font-bold text-[#FAF7F2] transition hover:bg-[#2E2A27]"
            >
              Ver vista de mesero <ArrowDown className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => setShowTableQrModal(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D6CEC2] bg-[#FFFDF9] px-5 py-3.5 text-sm font-semibold text-[#1C1917] transition hover:bg-[#F3EFE8]"
            >
              <QrCode className="h-4 w-4 text-[#B45309]" />
              Imprimir hablador QR
            </button>
          </div>
        </div>

        {/* Right: Realistic Diner iPhone Mockup */}
        <div id="celular-mesa" className="relative flex justify-center lg:col-span-6">
          <div className="bistro-glow pointer-events-none absolute top-10 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(217,119,6,0.16),transparent_70%)]" />
          <div className="phone-float relative z-10 w-full max-w-[375px] overflow-hidden rounded-[44px] border-[10px] border-[#18181B] bg-[#FFFDF9] shadow-2xl">
            <div className="flex justify-center bg-[#FFFDF9] pt-2.5 pb-1">
              <div className="h-5 w-24 rounded-full bg-[#18181B]" />
            </div>
            {loadingTable || !table ? (
              <div className="flex h-[520px] items-center justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-[#78716C]" />
              </div>
            ) : (
              <div className="min-h-[540px]">
                <DinerPhoneFlow
                  table={table}
                  config={config}
                  isDemoPesoMode={isDemoPesoMode}
                  onRefreshTable={setTable}
                  onResetTable={() => void handleReset()}
                  onError={(msg) => showToast('err', msg)}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Scroll Section 2: Floor Operations (Waiter POS + Printable Table QR) */}
      <section id="vista-mesero" className="border-t border-[#E7E0D5] bg-[#F5F0E7] py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-10">
          <RevealSection>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-[0.12em] text-[#78716C] uppercase">
                  Operación en piso
                </p>
                <h2 className="font-editorial text-4xl text-[#1C1917] sm:text-5xl">
                  Monitor de mesero y hablador imprimible
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#57534E]">
                Actualización instantánea vía Webhook HMAC + SSE
              </span>
            </div>

            {table && (
              <div className="overflow-hidden rounded-3xl border border-[#E7E0D5] bg-[#FFFDF9] shadow-sm">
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
            )}
          </RevealSection>
        </div>
      </section>

      {/* Scroll Section 3: Matching Motor CoDi + Project Story */}
      <section className="mx-auto max-w-7xl px-5 pb-12 sm:px-10">
        <RevealSection delayMs={120}>
          <ProjectStorySection
            githubRepoUrl={config?.githubRepoUrl}
            onOpenCodeModal={() => setLegalModal('code')}
          />
        </RevealSection>
      </section>
      </main>

      {/* Required Fine-Print Footer */}
      <footer className="border-t border-[#E7E0D5] bg-[#FAF7F2] py-7">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[#78716C] sm:px-10">
          <div className="space-y-1">
            <p className="font-medium text-[#1C1917]">
              Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
              <strong>Kelpie Alcalá</strong>.
            </p>
            <p className="text-[11px]">
              <strong>MesaYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
              oficial de pey ni de Banco de México. Negocios y datos precargados son ficticios para
              demostración.
            </p>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#1C1917]">
            <button type="button" onClick={() => setLegalModal('privacy')} className="cursor-pointer hover:underline">
              Aviso de Privacidad
            </button>
            <button type="button" onClick={() => setLegalModal('howto')} className="cursor-pointer hover:underline">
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
