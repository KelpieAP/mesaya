export type SplitMode = 'by_item' | 'equal';
export type PeyMethod = 'pn' | 'qr';
export type PaymentMethod = 'pn' | 'qr' | 'cash';
export type PaymentStatus = 'PENDING' | 'PAID';

export interface MenuCatalogItem {
  name: string;
  category: string;
  priceMxn: number;
}

export interface TableItem {
  id: string;
  tableId: string;
  name: string;
  category: string;
  priceMxn: number;
  status: 'unpaid' | 'paid';
  paidBy: string | null;
  paidMethod?: 'codi' | 'cash' | null;
  paymentId: string | null;
  createdAt: string;
}

export interface TablePayment {
  id: string;
  tableId: string;
  payerName: string;
  splitMode: SplitMode;
  itemIds: string[];
  billAmountMxn: number;
  tipPercent: number;
  tipMxn: number;
  chargedAmountMxn: number;
  isDemoPesoMode: boolean;
  peyMethod: PaymentMethod;
  mode: 'production' | 'sandbox';
  status: PaymentStatus;
  peyTransactionId: string | null;
  peyCodiId: string | null;
  peyQrId: string | null;
  peyQrString: string | null;
  peyQrDataUrl: string | null;
  phoneNumber: string | null;
  numRef: string;
  webhookDeliveries: number;
  idempotencyBlocked: number;
  createdAt: string;
  paidAt: string | null;
}

export interface RestaurantTable {
  id: string;
  businessName: string;
  tableLabel: string;
  neighborhood: string;
  waiterName: string;
  totalMxn: number;
  paidMxn: number;
  remainingMxn: number;
  savedCommissionMxn: number;
  items: TableItem[];
  payments: TablePayment[];
  catalog: MenuCatalogItem[];
}

export interface SystemConfigStatus {
  peyMode: 'production' | 'sandbox';
  hasWebhookSecret: boolean;
  publicBaseUrl: string;
  webhookEndpoint: string;
  githubRepoUrl?: string;
}

export interface CreatePaymentRequest {
  payerName?: string;
  splitMode: SplitMode;
  itemIds?: string[];
  equalParts?: number;
  tipPercent?: number;
  isDemoPesoMode?: boolean;
  peyMethod: PeyMethod;
  phoneNumber?: string;
}
