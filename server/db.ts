import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  MenuCatalogItem,
  PaymentMethod,
  PaymentStatus,
  PeyMethod,
  RestaurantTable,
  SplitMode,
  TableItem,
  TablePayment,
} from '../shared/types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'mesaya.db'));

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS restaurant_tables (
    id TEXT PRIMARY KEY,
    business_name TEXT NOT NULL,
    table_label TEXT NOT NULL,
    neighborhood TEXT NOT NULL,
    waiter_name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS table_items (
    id TEXT PRIMARY KEY,
    table_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price_mxn REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'unpaid',
    paid_by TEXT,
    payment_id TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_items_table ON table_items(table_id);

  CREATE TABLE IF NOT EXISTS table_payments (
    id TEXT PRIMARY KEY,
    table_id TEXT NOT NULL,
    payer_name TEXT NOT NULL,
    split_mode TEXT NOT NULL,
    item_ids_json TEXT NOT NULL,
    bill_amount_mxn REAL NOT NULL,
    tip_percent INTEGER NOT NULL,
    tip_mxn REAL NOT NULL,
    charged_amount_mxn REAL NOT NULL,
    is_demo_peso_mode INTEGER NOT NULL DEFAULT 0,
    pey_method TEXT NOT NULL,
    mode TEXT NOT NULL,
    status TEXT NOT NULL,
    pey_transaction_id TEXT,
    pey_codi_id TEXT,
    pey_qr_id TEXT,
    pey_qr_string TEXT,
    pey_qr_data_url TEXT,
    phone_number TEXT,
    num_ref TEXT NOT NULL,
    webhook_deliveries INTEGER NOT NULL DEFAULT 0,
    idempotency_blocked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    paid_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_payments_table ON table_payments(table_id);
  CREATE INDEX IF NOT EXISTS idx_payments_tx ON table_payments(pey_transaction_id);
  CREATE INDEX IF NOT EXISTS idx_payments_qr ON table_payments(pey_qr_id);

  CREATE TABLE IF NOT EXISTS processed_webhooks (
    idempotency_key TEXT PRIMARY KEY,
    webhook_id TEXT,
    transaction_id TEXT,
    payment_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    raw_payload TEXT NOT NULL,
    received_at TEXT NOT NULL
  );
`);

interface TableSeed {
  id: string;
  businessName: string;
  tableLabel: string;
  neighborhood: string;
  waiterName: string;
  initialItems: MenuCatalogItem[];
  catalog: MenuCatalogItem[];
}

const TABLE_SEEDS: TableSeed[] = [
  {
    id: 'taqueria-mesa-4',
    businessName: 'Taquería El Pastorcito',
    tableLabel: 'Mesa 4',
    neighborhood: 'Narvarte, CDMX',
    waiterName: 'Carlos M.',
    initialItems: [
      { name: 'Orden 4 Tacos al Pastor', category: 'Tacos', priceMxn: 96 },
      { name: 'Gringa de Pastor con Queso', category: 'Especiales', priceMxn: 78 },
      { name: 'Guacamole con Totopos', category: 'Entradas', priceMxn: 95 },
      { name: 'Volcán de Bistec', category: 'Especiales', priceMxn: 50 },
      { name: 'Agua de Horchata 1 L', category: 'Bebidas', priceMxn: 55 },
      { name: 'Refresco de Vidrio', category: 'Bebidas', priceMxn: 36 },
    ],
    catalog: [
      { name: 'Taco de Suadero', category: 'Tacos', priceMxn: 26 },
      { name: 'Quesadilla de Chicharrón', category: 'Especiales', priceMxn: 48 },
      { name: 'Cebollitas Asadas', category: 'Entradas', priceMxn: 42 },
      { name: 'Agua de Jamaica 1 L', category: 'Bebidas', priceMxn: 55 },
      { name: 'Flan de la Casa', category: 'Postres', priceMxn: 58 },
    ],
  },
  {
    id: 'cafe-mesa-2',
    businessName: 'Café Roma',
    tableLabel: 'Mesa 2',
    neighborhood: 'Roma Norte, CDMX',
    waiterName: 'Sofía R.',
    initialItems: [
      { name: 'Chilaquiles Verdes con Pollo', category: 'Desayunos', priceMxn: 145 },
      { name: 'Pan Francés con Frutos Rojos', category: 'Dulce', priceMxn: 130 },
      { name: 'Flat White Doble', category: 'Café', priceMxn: 68 },
      { name: 'Matcha Latte Frío', category: 'Café', priceMxn: 75 },
      { name: 'Croissant de Almendra', category: 'Panadería', priceMxn: 62 },
    ],
    catalog: [
      { name: 'Espresso Cortado', category: 'Café', priceMxn: 48 },
      { name: 'Cold Brew Naranja', category: 'Café', priceMxn: 72 },
      { name: 'Molletes Clásicos', category: 'Desayunos', priceMxn: 115 },
      { name: 'Rol de Cardamomo', category: 'Panadería', priceMxn: 56 },
    ],
  },
  {
    id: 'fonda-mesa-7',
    businessName: 'Fonda La Esquina',
    tableLabel: 'Mesa 7',
    neighborhood: 'Coyoacán, CDMX',
    waiterName: 'Lupita G.',
    initialItems: [
      { name: 'Enchiladas Suizas', category: 'Fuertes', priceMxn: 135 },
      { name: 'Sopa Azteca Tradicional', category: 'Entradas', priceMxn: 85 },
      { name: 'Milanesa con Ensalada', category: 'Fuertes', priceMxn: 140 },
      { name: 'Agua Fresca de Jamaica', category: 'Bebidas', priceMxn: 35 },
      { name: 'Flan Napolitano', category: 'Postres', priceMxn: 55 },
    ],
    catalog: [
      { name: 'Arroz Rojo Casero', category: 'Entradas', priceMxn: 45 },
      { name: 'Chiles Rellenos', category: 'Fuertes', priceMxn: 138 },
      { name: 'Café de Olla', category: 'Bebidas', priceMxn: 38 },
      { name: 'Arroz con Leche', category: 'Postres', priceMxn: 49 },
    ],
  },
];

function seedTablesIfEmpty(): void {
  const existing = db.prepare('SELECT COUNT(*) as c FROM restaurant_tables').get() as { c: number };
  if (existing.c > 0) return;

  for (const seed of TABLE_SEEDS) {
    db.prepare(`
      INSERT INTO restaurant_tables (id, business_name, table_label, neighborhood, waiter_name)
      VALUES (?, ?, ?, ?, ?)
    `).run(seed.id, seed.businessName, seed.tableLabel, seed.neighborhood, seed.waiterName);

    insertSeedItems(seed);
  }
}

function insertSeedItems(seed: TableSeed): void {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO table_items (id, table_id, name, category, price_mxn, status, paid_by, payment_id, created_at)
    VALUES (?, ?, ?, ?, ?, 'unpaid', NULL, NULL, ?)
  `);
  for (const item of seed.initialItems) {
    stmt.run(
      `itm_${crypto.randomBytes(4).toString('hex')}`,
      seed.id,
      item.name,
      item.category,
      item.priceMxn,
      now
    );
  }
}

seedTablesIfEmpty();

function mapItemRow(row: Record<string, unknown>): TableItem {
  return {
    id: String(row.id),
    tableId: String(row.table_id),
    name: String(row.name),
    category: String(row.category),
    priceMxn: Number(row.price_mxn),
    status: String(row.status) === 'paid' ? 'paid' : 'unpaid',
    paidBy: row.paid_by ? String(row.paid_by) : null,
    paymentId: row.payment_id ? String(row.payment_id) : null,
    createdAt: String(row.created_at),
  };
}

function mapPaymentRow(row: Record<string, unknown>): TablePayment {
  return {
    id: String(row.id),
    tableId: String(row.table_id),
    payerName: String(row.payer_name),
    splitMode: String(row.split_mode) === 'equal' ? 'equal' : 'by_item',
    itemIds: JSON.parse(String(row.item_ids_json || '[]')) as string[],
    billAmountMxn: Number(row.bill_amount_mxn),
    tipPercent: Number(row.tip_percent),
    tipMxn: Number(row.tip_mxn),
    chargedAmountMxn: Number(row.charged_amount_mxn),
    isDemoPesoMode: Boolean(row.is_demo_peso_mode),
    peyMethod: (String(row.pey_method) === 'cash'
      ? 'cash'
      : String(row.pey_method) === 'qr'
        ? 'qr'
        : 'pn') as PaymentMethod,
    mode: String(row.mode) === 'production' ? 'production' : 'sandbox',
    status: String(row.status) === 'PAID' ? 'PAID' : 'PENDING',
    peyTransactionId: row.pey_transaction_id ? String(row.pey_transaction_id) : null,
    peyCodiId: row.pey_codi_id ? String(row.pey_codi_id) : null,
    peyQrId: row.pey_qr_id ? String(row.pey_qr_id) : null,
    peyQrString: row.pey_qr_string ? String(row.pey_qr_string) : null,
    peyQrDataUrl: row.pey_qr_data_url ? String(row.pey_qr_data_url) : null,
    phoneNumber: row.phone_number ? String(row.phone_number) : null,
    numRef: String(row.num_ref),
    webhookDeliveries: Number(row.webhook_deliveries || 0),
    idempotencyBlocked: Number(row.idempotency_blocked || 0),
    createdAt: String(row.created_at),
    paidAt: row.paid_at ? String(row.paid_at) : null,
  };
}

export function listTablesSummary(): Array<{
  id: string;
  businessName: string;
  tableLabel: string;
  neighborhood: string;
}> {
  const rows = db.prepare('SELECT id, business_name, table_label, neighborhood FROM restaurant_tables').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    businessName: String(r.business_name),
    tableLabel: String(r.table_label),
    neighborhood: String(r.neighborhood),
  }));
}

export function getTableDetail(tableId: string): RestaurantTable | null {
  const tableRow = db
    .prepare('SELECT * FROM restaurant_tables WHERE id = ?')
    .get(tableId) as Record<string, unknown> | undefined;
  if (!tableRow) return null;

  const itemRows = db
    .prepare('SELECT * FROM table_items WHERE table_id = ? ORDER BY created_at ASC, rowid ASC')
    .all(tableId) as Record<string, unknown>[];
  const items = itemRows.map(mapItemRow);

  const paymentRows = db
    .prepare('SELECT * FROM table_payments WHERE table_id = ? ORDER BY created_at DESC')
    .all(tableId) as Record<string, unknown>[];
  const payments = paymentRows.map(mapPaymentRow);

  const totalMxn = round2(items.reduce((acc, it) => acc + it.priceMxn, 0));

  const paidByItemMxn = items
    .filter((it) => it.status === 'paid')
    .reduce((acc, it) => acc + it.priceMxn, 0);

  const paidByEqualMxn = payments
    .filter((p) => p.status === 'PAID' && p.splitMode === 'equal')
    .reduce((acc, p) => acc + p.billAmountMxn, 0);

  const paidMxn = round2(Math.min(totalMxn, paidByItemMxn + paidByEqualMxn));
  const remainingMxn = round2(Math.max(0, totalMxn - paidMxn));

  // Ahorro realista frente a terminal bancaria tradicional (~3.6% + $3 MXN por transacción CoDi)
  const confirmedCodiPayments = payments.filter(
    (p) => p.status === 'PAID' && p.peyMethod !== 'cash'
  );
  const savedCommissionMxn = round2(
    confirmedCodiPayments.reduce((acc, p) => acc + (p.billAmountMxn + p.tipMxn) * 0.0406, 0)
  );

  const enrichedItems: TableItem[] = items.map((it) => {
    if (it.status !== 'paid') return { ...it, paidMethod: null };
    const matched = payments.find((p) => p.id === it.paymentId);
    return {
      ...it,
      paidMethod: matched?.peyMethod === 'cash' ? 'cash' : 'codi',
    };
  });

  const seed = TABLE_SEEDS.find((s) => s.id === tableId);

  return {
    id: String(tableRow.id),
    businessName: String(tableRow.business_name),
    tableLabel: String(tableRow.table_label),
    neighborhood: String(tableRow.neighborhood),
    waiterName: String(tableRow.waiter_name),
    totalMxn,
    paidMxn,
    remainingMxn,
    savedCommissionMxn,
    items: enrichedItems,
    payments,
    catalog: seed?.catalog || [],
  };
}

export function addItemToTable(
  tableId: string,
  params: { name: string; category?: string; priceMxn: number }
): TableItem {
  const id = `itm_${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO table_items (id, table_id, name, category, price_mxn, status, paid_by, payment_id, created_at)
    VALUES (?, ?, ?, ?, ?, 'unpaid', NULL, NULL, ?)
  `).run(
    id,
    tableId,
    params.name.trim().slice(0, 60),
    (params.category || 'Extra').trim().slice(0, 24),
    round2(params.priceMxn),
    now
  );
  const row = db.prepare('SELECT * FROM table_items WHERE id = ?').get(id) as Record<string, unknown>;
  return mapItemRow(row);
}

export function resetTable(tableId: string): RestaurantTable | null {
  const seed = TABLE_SEEDS.find((s) => s.id === tableId);
  if (!seed) return null;

  db.prepare('DELETE FROM processed_webhooks WHERE payment_id IN (SELECT id FROM table_payments WHERE table_id = ?)').run(tableId);
  db.prepare('DELETE FROM table_payments WHERE table_id = ?').run(tableId);
  db.prepare('DELETE FROM table_items WHERE table_id = ?').run(tableId);
  insertSeedItems(seed);

  return getTableDetail(tableId);
}

export function createPendingPayment(params: {
  tableId: string;
  payerName: string;
  splitMode: SplitMode;
  itemIds: string[];
  billAmountMxn: number;
  tipPercent: number;
  tipMxn: number;
  chargedAmountMxn: number;
  isDemoPesoMode: boolean;
  peyMethod: PeyMethod;
  mode: 'production' | 'sandbox';
  numRef: string;
}): TablePayment {
  const id = `pay_${crypto.randomBytes(5).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO table_payments (
      id, table_id, payer_name, split_mode, item_ids_json,
      bill_amount_mxn, tip_percent, tip_mxn, charged_amount_mxn, is_demo_peso_mode,
      pey_method, mode, status, num_ref, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)
  `).run(
    id,
    params.tableId,
    params.payerName,
    params.splitMode,
    JSON.stringify(params.itemIds),
    round2(params.billAmountMxn),
    params.tipPercent,
    round2(params.tipMxn),
    round2(params.chargedAmountMxn),
    params.isDemoPesoMode ? 1 : 0,
    params.peyMethod,
    params.mode,
    params.numRef,
    now
  );

  return getPaymentById(id)!;
}

export function recordCashPayment(params: {
  tableId: string;
  itemIds: string[];
  payerName?: string;
}): { error?: string; payment?: TablePayment; table?: RestaurantTable } {
  const table = getTableDetail(params.tableId);
  if (!table) return { error: 'Mesa no encontrada.' };

  const selectedItems = table.items.filter(
    (it) => params.itemIds.includes(it.id) && it.status === 'unpaid'
  );
  if (selectedItems.length === 0) {
    return { error: 'Ese platillo ya fue pagado.' };
  }

  const billAmountMxn = round2(selectedItems.reduce((acc, it) => acc + it.priceMxn, 0));
  const payerName = (params.payerName || '').trim() || 'Efectivo';
  const id = `pay_${crypto.randomBytes(5).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO table_payments (
      id, table_id, payer_name, split_mode, item_ids_json,
      bill_amount_mxn, tip_percent, tip_mxn, charged_amount_mxn, is_demo_peso_mode,
      pey_method, mode, status, num_ref, created_at, paid_at
    ) VALUES (?, ?, ?, 'by_item', ?, ?, 0, 0, ?, 0, 'cash', 'production', 'PAID', 'EFECTIVO', ?, ?)
  `).run(
    id,
    params.tableId,
    payerName,
    JSON.stringify(selectedItems.map((it) => it.id)),
    billAmountMxn,
    billAmountMxn,
    now,
    now
  );

  const markItem = db.prepare(`
    UPDATE table_items
    SET status = 'paid', paid_by = ?, payment_id = ?
    WHERE id = ? AND table_id = ? AND status = 'unpaid'
  `);
  for (const it of selectedItems) {
    markItem.run(payerName, id, it.id, params.tableId);
  }

  return {
    payment: getPaymentById(id)!,
    table: getTableDetail(params.tableId)!,
  };
}

export function attachPeyMetadata(
  paymentId: string,
  meta: {
    peyTransactionId?: string | null;
    peyCodiId?: string | null;
    peyQrId?: string | null;
    peyQrString?: string | null;
    peyQrDataUrl?: string | null;
    phoneNumber?: string | null;
  }
): TablePayment | null {
  db.prepare(`
    UPDATE table_payments SET
      pey_transaction_id = COALESCE(?, pey_transaction_id),
      pey_codi_id = COALESCE(?, pey_codi_id),
      pey_qr_id = COALESCE(?, pey_qr_id),
      pey_qr_string = COALESCE(?, pey_qr_string),
      pey_qr_data_url = COALESCE(?, pey_qr_data_url),
      phone_number = COALESCE(?, phone_number)
    WHERE id = ?
  `).run(
    meta.peyTransactionId ?? null,
    meta.peyCodiId ?? null,
    meta.peyQrId ?? null,
    meta.peyQrString ?? null,
    meta.peyQrDataUrl ?? null,
    meta.phoneNumber ?? null,
    paymentId
  );

  return getPaymentById(paymentId);
}

export function getPaymentById(paymentId: string): TablePayment | null {
  const row = db
    .prepare('SELECT * FROM table_payments WHERE id = ?')
    .get(paymentId) as Record<string, unknown> | undefined;
  return row ? mapPaymentRow(row) : null;
}

export function findPaymentForWebhook(params: {
  paymentId?: string;
  transactionId?: string;
  qrId?: string;
  numRef?: string;
}): TablePayment | null {
  if (params.paymentId) {
    const byId = getPaymentById(params.paymentId);
    if (byId) return byId;
  }
  if (params.transactionId) {
    const row = db
      .prepare('SELECT * FROM table_payments WHERE pey_transaction_id = ?')
      .get(params.transactionId) as Record<string, unknown> | undefined;
    if (row) return mapPaymentRow(row);
  }
  if (params.qrId) {
    const row = db
      .prepare('SELECT * FROM table_payments WHERE pey_qr_id = ?')
      .get(params.qrId) as Record<string, unknown> | undefined;
    if (row) return mapPaymentRow(row);
  }
  if (params.numRef) {
    const row = db
      .prepare('SELECT * FROM table_payments WHERE num_ref = ? ORDER BY created_at DESC LIMIT 1')
      .get(params.numRef) as Record<string, unknown> | undefined;
    if (row) return mapPaymentRow(row);
  }
  return null;
}

/**
 * Confirma un pago de manera atómica e idempotente.
 * Evita marcar platillos o sumar ingresos dos veces ante reintentos de webhook.
 */
export function confirmPaymentIdempotently(params: {
  idempotencyKey: string;
  webhookId: string;
  transactionId?: string;
  eventType: string;
  paymentId: string;
  rawPayload: string;
}): { isDuplicate: boolean; payment: TablePayment | null; table: RestaurantTable | null } {
  const existingKey = db
    .prepare('SELECT idempotency_key FROM processed_webhooks WHERE idempotency_key = ?')
    .get(params.idempotencyKey);

  const paymentBefore = getPaymentById(params.paymentId);
  if (!paymentBefore) {
    return { isDuplicate: false, payment: null, table: null };
  }

  if (existingKey || paymentBefore.status === 'PAID') {
    db.prepare(
      'UPDATE table_payments SET webhook_deliveries = webhook_deliveries + 1, idempotency_blocked = idempotency_blocked + 1 WHERE id = ?'
    ).run(params.paymentId);

    const updatedPayment = getPaymentById(params.paymentId);
    const table = getTableDetail(paymentBefore.tableId);
    return { isDuplicate: true, payment: updatedPayment, table };
  }

  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO processed_webhooks (idempotency_key, webhook_id, transaction_id, payment_id, event_type, raw_payload, received_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    params.idempotencyKey,
    params.webhookId,
    params.transactionId || null,
    params.paymentId,
    params.eventType,
    params.rawPayload,
    now
  );

  db.prepare(`
    UPDATE table_payments SET
      status = 'PAID',
      pey_transaction_id = COALESCE(?, pey_transaction_id),
      paid_at = ?,
      webhook_deliveries = webhook_deliveries + 1
    WHERE id = ?
  `).run(params.transactionId || null, now, params.paymentId);

  if (paymentBefore.splitMode === 'by_item' && paymentBefore.itemIds.length > 0) {
    const markItem = db.prepare(`
      UPDATE table_items
      SET status = 'paid', paid_by = ?, payment_id = ?
      WHERE id = ? AND table_id = ? AND status = 'unpaid'
    `);
    for (const itemId of paymentBefore.itemIds) {
      markItem.run(paymentBefore.payerName, paymentBefore.id, itemId, paymentBefore.tableId);
    }
  }

  return {
    isDuplicate: false,
    payment: getPaymentById(params.paymentId),
    table: getTableDetail(paymentBefore.tableId),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
