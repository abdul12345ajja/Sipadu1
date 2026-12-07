import type {
  CompleteEkstrakurikulerPackage,
  CompleteKokurikulerPackage,
  CompletePerangkatAjar,
  CurriculumPillarMode,
} from '../types/perangkatAjar.ts';

export interface QrisPaymentReceipt {
  merchantOrderId: string;
  documentId: string;
  amount: number;
  paidAt: string;
  reference: string;
  receiptToken: string;
}

export const PAID_DOCUMENTS_STORAGE_KEY = 'sipadu_paid_documents_v1';
export const LEGACY_GLOBAL_RECEIPT_KEY = 'sipadu_qris_payment_receipt_v1';
const MAX_STORED_RECEIPTS = 30;

function fnv1aHex(input: string, seed = 0x811c9dc5): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function normalizePart(val: unknown): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function sanitizeIdSegment(raw: string, maxLen = 28): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return (cleaned || 'doc').slice(0, maxLen);
}

export function generateUniqueDocInstanceId(
  prefix: 'INTRA' | 'KOKU' | 'EKSKUL' = 'INTRA'
): string {
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export function computeActiveDocumentId(params: {
  activeMode: CurriculumPillarMode;
  activePackage: CompletePerangkatAjar | null;
  activeKokurikuler: CompleteKokurikulerPackage | null;
  activeEkstra: CompleteEkstrakurikulerPackage | null;
}): string | null {
  const { activeMode, activePackage, activeKokurikuler, activeEkstra } = params;

  if (activeMode === 'intrakurikuler') {
    if (!activePackage) return null;
    const signatureSource = [
      'intrakurikuler',
      activePackage.id,
      activePackage.createdAt,
      normalizePart(activePackage.input.mataPelajaran),
      normalizePart(activePackage.input.jenjang),
      normalizePart(activePackage.input.fase),
      normalizePart(activePackage.input.kelas),
      normalizePart(activePackage.input.semester),
      normalizePart(activePackage.input.tahunAjaran),
    ].join('|');
    const h1 = fnv1aHex(signatureSource, 0x811c9dc5);
    const h2 = fnv1aHex(signatureSource.split('').reverse().join(''), 0x9e3779b9);
    return `DOC-INTRA-${sanitizeIdSegment(activePackage.id)}-${h1}${h2}`.slice(0, 100);
  }

  if (activeMode === 'kokurikuler') {
    if (!activeKokurikuler) return null;
    const signatureSource = [
      'kokurikuler',
      activeKokurikuler.id,
      activeKokurikuler.createdAt,
      normalizePart(activeKokurikuler.input.temaProjek),
      normalizePart(activeKokurikuler.input.topikProjek),
      normalizePart(activeKokurikuler.input.jenjang),
      normalizePart(activeKokurikuler.input.fase),
      normalizePart(activeKokurikuler.input.kelas),
      normalizePart(activeKokurikuler.input.semester),
    ].join('|');
    const h1 = fnv1aHex(signatureSource, 0x811c9dc5);
    const h2 = fnv1aHex(signatureSource.split('').reverse().join(''), 0x9e3779b9);
    return `DOC-KOKU-${sanitizeIdSegment(activeKokurikuler.id)}-${h1}${h2}`.slice(0, 100);
  }

  if (!activeEkstra) return null;
  const signatureSource = [
    'ekstrakurikuler',
    activeEkstra.id,
    activeEkstra.createdAt,
    normalizePart(activeEkstra.input.jenisEkstrakurikuler),
    normalizePart(activeEkstra.input.namaEkstrakurikuler),
    normalizePart(activeEkstra.input.jenjang),
    normalizePart(activeEkstra.input.tahunAjaran),
  ].join('|');
  const h1 = fnv1aHex(signatureSource, 0x811c9dc5);
  const h2 = fnv1aHex(signatureSource.split('').reverse().join(''), 0x9e3779b9);
  return `DOC-EKSKUL-${sanitizeIdSegment(activeEkstra.id)}-${h1}${h2}`.slice(0, 100);
}

export function clearLegacyGlobalReceipt(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(LEGACY_GLOBAL_RECEIPT_KEY);
  } catch {
    // Ignore storage errors
  }
}

function readReceiptMap(): Record<string, QrisPaymentReceipt> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(PAID_DOCUMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<QrisPaymentReceipt>>;
    if (!parsed || typeof parsed !== 'object') return {};

    const clean: Record<string, QrisPaymentReceipt> = {};
    for (const [key, item] of Object.entries(parsed)) {
      if (
        item &&
        typeof item.merchantOrderId === 'string' &&
        typeof item.documentId === 'string' &&
        typeof item.receiptToken === 'string' &&
        item.merchantOrderId &&
        item.documentId === key &&
        item.receiptToken
      ) {
        clean[key] = {
          merchantOrderId: item.merchantOrderId,
          documentId: item.documentId,
          amount: typeof item.amount === 'number' ? item.amount : 15000,
          paidAt: typeof item.paidAt === 'string' ? item.paidAt : '',
          reference:
            typeof item.reference === 'string' ? item.reference : item.merchantOrderId,
          receiptToken: item.receiptToken,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function writeReceiptMap(map: Record<string, QrisPaymentReceipt>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const entries = Object.entries(map)
      .sort((a, b) => (b[1].paidAt || '').localeCompare(a[1].paidAt || ''))
      .slice(0, MAX_STORED_RECEIPTS);
    window.localStorage.setItem(
      PAID_DOCUMENTS_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPaidDocumentReceipt(documentId: string): QrisPaymentReceipt | null {
  if (!documentId) return null;
  const map = readReceiptMap();
  return map[documentId] ?? null;
}

export function savePaidDocumentReceipt(receipt: QrisPaymentReceipt): void {
  if (!receipt.documentId || !receipt.merchantOrderId || !receipt.receiptToken) return;
  const map = readReceiptMap();
  map[receipt.documentId] = receipt;
  writeReceiptMap(map);
}

export function removePaidDocumentReceipt(documentId: string): void {
  if (!documentId) return;
  const map = readReceiptMap();
  if (documentId in map) {
    delete map[documentId];
    writeReceiptMap(map);
  }
}
