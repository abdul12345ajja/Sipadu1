import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveSharedDbPath } from './_qrisShared.js';
import type { OptionLetter } from '../src/data/cpns/types.ts';
import type { SkdExamScoreSummary } from '../src/utils/cpnsShuffle.ts';
import type { PaymentSku } from './paymentPricing.ts';

export type CpnsPackageSku = 'CPNS_REGULER' | 'CPNS_HEMAT' | 'CPNS_INTENSIF';
export type CpnsTransactionStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
export type CpnsPaymentMethod = 'QRIS_BRI' | 'MANUAL' | 'ADMIN';
export type CpnsExamSessionStatus = 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';

export interface CpnsUserRecord {
  userId: string;
  namaLengkap: string;
  email: string;
  emailNorm: string;
  whatsapp: string;
  whatsappNorm: string;
  jabatan?: string;
  jenjang?: string;
  createdAt: string;
}

export interface SkbAccessTokenRecord {
  skbToken: string;
  userId: string;
  namaPeserta: string;
  jabatan: string;
  jenjang: string;
  bidangStudi?: string;
  targetSoal: 80 | 100;
  skdSessionId: string;
  passedAll: boolean;
  issuedAt: string;
}

export interface CpnsTransactionRecord {
  merchantOrderId: string;
  userId: string;
  packageSku: CpnsPackageSku;
  packageName: string;
  amount: number;
  quotaTotal: number;
  quotaRemaining: number;
  status: CpnsTransactionStatus;
  token: string | null;
  paymentMethod: CpnsPaymentMethod;
  paymentUrl: string | null;
  qrString: string | null;
  reference: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface CpnsExamViolationLogEntry {
  type: string;
  detail: string;
  timestamp: string;
}

export interface CpnsExamSessionRecord {
  sessionId: string;
  userId: string;
  merchantOrderId: string;
  token: string;
  paktaAcceptedAt: string;
  startedAt: string;
  expiresAt: string;
  finishedAt: string | null;
  status: CpnsExamSessionStatus;
  tabViolations: number;
  violationLogs?: CpnsExamViolationLogEntry[];
  orderedQuestionIds: string[];
  optionOrders: Record<string, OptionLetter[]>;
  /** Answers keyed by questionId -> original option key ('A'..'E') */
  answers: Record<string, OptionLetter>;
  resultSummary: SkdExamScoreSummary | null;
}

export interface SipaduAdminTokenRecord {
  token: string;
  sku: PaymentSku;
  targetEmail: string;
  targetName: string;
  schoolName: string;
  merchantOrderId: string;
  status: 'PENDING' | 'ACTIVE' | 'USED' | 'REVOKED';
  createdAt: string;
  usedAt: string | null;
  receiptToken: string | null;
}

export interface AdminCredentialRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface QrisStaticConfigRecord {
  rawStaticQris: string;
  merchantLabel: string;
  updatedAt: string;
}

export interface QrisBriTransactionRecord {
  id_transaksi: string;
  moduleType: 'SIPADU' | 'CPNS';
  userId: string | null;
  paket: string;
  sku: string;
  documentId: string;
  unlockedDocumentIds: string[];
  schoolKey?: string;
  harga_dasar: number;
  kode_unik: number;
  total_bayar: number;
  qris_dinamis: string;
  status: 'PENDING' | 'MENUNGGU_KONFIRMASI' | 'MENUNGGU_AKTIVASI' | 'LUNAS' | 'EXPIRED' | 'DIBATALKAN';
  created_at: string;
  paid_at: string | null;
  confirmed_at?: string | null;
  activation_started_at?: number | null;
  buyer_name?: string | null;
  buyer_whatsapp?: string | null;
  buyer_contact?: string | null;
  approve_token?: string | null;
  issued_token: string | null;
  receipt_token: string | null;
  webhook_message?: string | null;
}

export interface SkbStoredQuestion {
  nomor_soal: number;
  segmen: 'KEMAMPUAN_UMUM' | 'KEMAMPUAN_KHUSUS';
  tipe_hots: 'LITERASI' | 'NUMERASI';
  adaptive_level: number;
  pertanyaan: string;
  opsi: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  kunci_jawaban: OptionLetter;
  pembahasan: string;
  ringkasan_topik: string;
}

export interface SkbExamSessionRecord {
  sessionId: string;
  mode: 'TOKEN_SKD' | 'DEMO' | 'ADMIN_BYPASS';
  isAdminBypass?: boolean;
  persistedToDatabase?: boolean;
  namaPeserta: string;
  jabatan: string;
  jenjang?: string;
  bidangStudi?: string;
  targetSoal: 80 | 100;
  startedAt: string;
  expiresAt: string;
  finishedAt: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';
  violationCount?: number;
  violationLogs?: CpnsExamViolationLogEntry[];
  terminatedByViolation?: boolean;
  terminationReason?: string;
  adaptiveLevel: number;
  lastResult: 'BENAR' | 'SALAH' | null;
  lastTopik: string | null;
  riwayatTopik: string[];
  questions: SkbStoredQuestion[];
  answers: Record<number, OptionLetter>;
}

export interface StoreBillingDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface StoreOrderRecord {
  orderCode: string;
  packageId: string;
  packageName: string;
  durationLabel: string;
  unitNormalPrice: number;
  unitActivePrice: number;
  promoApplied: boolean;
  promoLabel: string | null;
  subtotal: number;
  serviceFee: number;
  totalAmount: number;
  paymentMethodCode: string;
  paymentMethodLabel: string;
  paymentProviderGroup: 'MANUAL_TRANSFER' | 'DUITKU_GATEWAY';
  destinationAccountNumber: string;
  destinationAccountName: string;
  destinationBankLabel: string;
  qrisString?: string;
  paymentUrl?: string | null;
  duitkuReference?: string | null;
  duitkuEnv?: 'sandbox' | 'production' | null;
  duitkuPaymentMethod?: string | null;
  billing: StoreBillingDetails;
  status: 'PENDING' | 'PAID' | 'EXPIRED';
  issuedAccessToken?: string | null;
  activatedTokens?: {
    cpnsToken?: string | null;
    skbToken?: string | null;
    sipaduToken?: string | null;
  } | null;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
}

export interface ContactSupportTicketRecord {
  ticketId: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface CpnsPlatformDbState {
  users: Record<string, CpnsUserRecord>;
  usersByEmail: Record<string, string>;
  transactions: Record<string, CpnsTransactionRecord>;
  tokenIndex: Record<string, string>;
  examSessions: Record<string, CpnsExamSessionRecord>;
  skbSessions: Record<string, SkbExamSessionRecord>;
  skbAdminPreviewSessions?: Record<string, SkbExamSessionRecord>;
  skbAccessTokens: Record<string, SkbAccessTokenRecord>;
  sipaduAdminTokens: Record<string, SipaduAdminTokenRecord>;
  adminCredential: AdminCredentialRecord | null;
  qrisConfig: QrisStaticConfigRecord | null;
  qrisTransactions: Record<string, QrisBriTransactionRecord>;
  revokedOrders: Record<string, { orderId: string; revokedAt: string }>;
  approvedOrders: Record<string, { orderId: string; approvedAt: string; token: string }>;
  storeOrders?: Record<string, StoreOrderRecord>;
  contactTickets?: Record<string, ContactSupportTicketRecord>;
}

function createEmptyState(): CpnsPlatformDbState {
  return {
    users: {},
    usersByEmail: {},
    transactions: {},
    tokenIndex: {},
    examSessions: {},
    skbSessions: {},
    skbAdminPreviewSessions: {},
    skbAccessTokens: {},
    sipaduAdminTokens: {},
    adminCredential: null,
    qrisConfig: null,
    qrisTransactions: {},
    revokedOrders: {},
    approvedOrders: {},
    storeOrders: {},
    contactTickets: {},
  };
}

export class CpnsDatabase {
  private filePath: string | null;
  private usesDynamicEnvPath: boolean;
  private state: CpnsPlatformDbState;
  private lastLoadedMtimeMs = 0;
  private lastLoadedSize = -1;

  constructor(filePath?: string | null) {
    if (filePath === null) {
      this.filePath = null;
      this.usesDynamicEnvPath = false;
      this.state = createEmptyState();
      return;
    }
    this.usesDynamicEnvPath = filePath === undefined;
    this.filePath = filePath ?? resolveSharedDbPath();
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): CpnsPlatformDbState {
    if (!this.filePath) return createEmptyState();
    try {
      if (!fs.existsSync(this.filePath)) {
        this.lastLoadedMtimeMs = 0;
        this.lastLoadedSize = -1;
        return createEmptyState();
      }
      const stat = fs.statSync(this.filePath);
      this.lastLoadedMtimeMs = stat.mtimeMs;
      this.lastLoadedSize = stat.size;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CpnsPlatformDbState>;
      return {
        users: parsed.users ?? {},
        usersByEmail: parsed.usersByEmail ?? {},
        transactions: parsed.transactions ?? {},
        tokenIndex: parsed.tokenIndex ?? {},
        examSessions: parsed.examSessions ?? {},
        skbSessions: parsed.skbSessions ?? {},
        skbAdminPreviewSessions: parsed.skbAdminPreviewSessions ?? {},
        skbAccessTokens: parsed.skbAccessTokens ?? {},
        sipaduAdminTokens: parsed.sipaduAdminTokens ?? {},
        adminCredential: parsed.adminCredential ?? null,
        qrisConfig: parsed.qrisConfig ?? null,
        qrisTransactions: parsed.qrisTransactions ?? {},
        revokedOrders: parsed.revokedOrders ?? {},
        approvedOrders: parsed.approvedOrders ?? {},
        storeOrders: parsed.storeOrders ?? {},
        contactTickets: parsed.contactTickets ?? {},
      };
    } catch {
      return createEmptyState();
    }
  }

  private reloadIfChanged(): void {
    if (this.usesDynamicEnvPath) {
      const currentTarget = resolveSharedDbPath();
      if (currentTarget !== this.filePath) {
        this.filePath = currentTarget;
        this.lastLoadedMtimeMs = 0;
        this.lastLoadedSize = -1;
        this.state = this.loadFromDisk();
        return;
      }
    }
    if (!this.filePath) return;
    try {
      if (!fs.existsSync(this.filePath)) {
        if (this.lastLoadedMtimeMs > 0 || this.lastLoadedSize >= 0) {
          this.lastLoadedMtimeMs = 0;
          this.lastLoadedSize = -1;
          this.state = createEmptyState();
        }
        return;
      }
      const stat = fs.statSync(this.filePath);
      if (stat.mtimeMs !== this.lastLoadedMtimeMs || stat.size !== this.lastLoadedSize) {
        this.state = this.loadFromDisk();
      }
    } catch {
      // Ignore transient stat errors
    }
  }

  private flush(): void {
    if (!this.filePath) return;
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.filePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
      try {
        const st = fs.statSync(this.filePath);
        this.lastLoadedMtimeMs = st.mtimeMs;
        this.lastLoadedSize = st.size;
      } catch {
        // Ignore stat error after rename
      }
    } catch {
      const fallbackPath = path.join(os.tmpdir(), 'sipadu-platform.json');
      if (fallbackPath === this.filePath) return;
      try {
        fs.mkdirSync(path.dirname(fallbackPath), { recursive: true });
        const tmpPath = `${fallbackPath}.${process.pid}.tmp`;
        fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
        fs.renameSync(tmpPath, fallbackPath);
        this.filePath = fallbackPath;
        this.lastLoadedMtimeMs = fs.statSync(fallbackPath).mtimeMs;
      } catch {
        // Ignore if environment forbids disk writes
      }
    }
  }

  getUserById(userId: string): CpnsUserRecord | null {
    this.reloadIfChanged();
    return this.state.users[userId] ?? null;
  }

  getUserByEmailNorm(emailNorm: string): CpnsUserRecord | null {
    this.reloadIfChanged();
    const uid = this.state.usersByEmail[emailNorm];
    return uid ? this.state.users[uid] ?? null : null;
  }

  saveUser(user: CpnsUserRecord): CpnsUserRecord {
    this.reloadIfChanged();
    this.state.users[user.userId] = user;
    this.state.usersByEmail[user.emailNorm] = user.userId;
    this.flush();
    return user;
  }

  listUsers(): CpnsUserRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.users);
  }

  getTransaction(merchantOrderId: string): CpnsTransactionRecord | null {
    this.reloadIfChanged();
    return this.state.transactions[merchantOrderId] ?? null;
  }

  getTransactionByToken(token: string): CpnsTransactionRecord | null {
    this.reloadIfChanged();
    const orderId = this.state.tokenIndex[token.trim().toUpperCase()];
    return orderId ? this.state.transactions[orderId] ?? null : null;
  }

  listTransactionsByUser(userId: string): CpnsTransactionRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.transactions)
      .filter((tx) => tx.userId === userId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  listAllTransactions(): CpnsTransactionRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.transactions).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  }

  saveTransaction(tx: CpnsTransactionRecord): CpnsTransactionRecord {
    this.reloadIfChanged();
    this.state.transactions[tx.merchantOrderId] = tx;
    if (tx.token) {
      this.state.tokenIndex[tx.token.trim().toUpperCase()] = tx.merchantOrderId;
    }
    this.flush();
    return tx;
  }

  tokenExists(token: string): boolean {
    this.reloadIfChanged();
    const upper = token.trim().toUpperCase();
    return Boolean(this.state.tokenIndex[upper] || this.state.sipaduAdminTokens[upper]);
  }

  getExamSession(sessionId: string): CpnsExamSessionRecord | null {
    this.reloadIfChanged();
    return this.state.examSessions[sessionId] ?? null;
  }

  listExamSessionsByUser(userId: string): CpnsExamSessionRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.examSessions)
      .filter((s) => s.userId === userId)
      .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  }

  saveExamSession(session: CpnsExamSessionRecord): CpnsExamSessionRecord {
    this.reloadIfChanged();
    this.state.examSessions[session.sessionId] = session;
    this.flush();
    return session;
  }

  getSkbSession(sessionId: string): SkbExamSessionRecord | null {
    this.reloadIfChanged();
    return this.state.skbSessions[sessionId] ?? null;
  }

  saveSkbSession(session: SkbExamSessionRecord): SkbExamSessionRecord {
    this.reloadIfChanged();
    if (session.isAdminBypass || session.mode === 'ADMIN_BYPASS') {
      return session;
    }
    this.state.skbSessions[session.sessionId] = session;
    this.flush();
    return session;
  }

  listRegularSkbSessions(): SkbExamSessionRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.skbSessions).filter(
      (s) => !s.isAdminBypass && s.mode !== 'ADMIN_BYPASS'
    );
  }

  getSkbAdminPreviewSession(sessionId: string): SkbExamSessionRecord | null {
    this.reloadIfChanged();
    return this.state.skbAdminPreviewSessions?.[sessionId] ?? null;
  }

  saveSkbAdminPreviewSession(session: SkbExamSessionRecord): SkbExamSessionRecord {
    this.reloadIfChanged();
    if (!this.state.skbAdminPreviewSessions) {
      this.state.skbAdminPreviewSessions = {};
    }
    this.state.skbAdminPreviewSessions[session.sessionId] = session;
    this.flush();
    return session;
  }

  getSkbAccessToken(token: string): SkbAccessTokenRecord | null {
    this.reloadIfChanged();
    const key = token.trim().toUpperCase();
    return this.state.skbAccessTokens[key] ?? null;
  }

  saveSkbAccessToken(record: SkbAccessTokenRecord): SkbAccessTokenRecord {
    this.reloadIfChanged();
    const key = record.skbToken.trim().toUpperCase();
    this.state.skbAccessTokens[key] = { ...record, skbToken: key };
    this.flush();
    return this.state.skbAccessTokens[key];
  }

  getSipaduAdminToken(token: string): SipaduAdminTokenRecord | null {
    this.reloadIfChanged();
    return this.state.sipaduAdminTokens[token.trim().toUpperCase()] ?? null;
  }

  listSipaduAdminTokens(): SipaduAdminTokenRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.sipaduAdminTokens).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  }

  saveSipaduAdminToken(record: SipaduAdminTokenRecord): SipaduAdminTokenRecord {
    this.reloadIfChanged();
    this.state.sipaduAdminTokens[record.token.trim().toUpperCase()] = record;
    this.flush();
    return record;
  }

  getAdminCredential(): AdminCredentialRecord | null {
    this.reloadIfChanged();
    return this.state.adminCredential;
  }

  setAdminCredential(cred: AdminCredentialRecord): void {
    this.reloadIfChanged();
    this.state.adminCredential = cred;
    this.flush();
  }

  getQrisConfig(): QrisStaticConfigRecord | null {
    this.reloadIfChanged();
    return this.state.qrisConfig;
  }

  setQrisConfig(config: QrisStaticConfigRecord): QrisStaticConfigRecord {
    this.reloadIfChanged();
    this.state.qrisConfig = config;
    this.flush();
    return config;
  }

  getQrisTransaction(idTransaksi: string): QrisBriTransactionRecord | null {
    this.reloadIfChanged();
    return this.state.qrisTransactions[idTransaksi] ?? null;
  }

  listQrisTransactions(): QrisBriTransactionRecord[] {
    this.reloadIfChanged();
    return Object.values(this.state.qrisTransactions).sort(
      (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)
    );
  }

  saveQrisTransaction(tx: QrisBriTransactionRecord): QrisBriTransactionRecord {
    this.reloadIfChanged();
    this.state.qrisTransactions[tx.id_transaksi] = tx;
    this.flush();
    return tx;
  }

  isOrderRevoked(orderId: string): boolean {
    this.reloadIfChanged();
    const id = orderId.trim();
    if (!id) return false;
    if (this.state.revokedOrders[id]) return true;
    const qrisTx = this.state.qrisTransactions[id];
    return qrisTx?.status === 'DIBATALKAN';
  }

  markOrderRevoked(orderId: string, revokedAt = new Date().toISOString()): void {
    this.reloadIfChanged();
    const id = orderId.trim();
    if (!id) return;
    this.state.revokedOrders[id] = { orderId: id, revokedAt };
    delete this.state.approvedOrders[id];
    const qrisTx = this.state.qrisTransactions[id];
    if (qrisTx) {
      qrisTx.status = 'DIBATALKAN';
      qrisTx.issued_token = null;
      qrisTx.receipt_token = null;
    }
    const cpnsTx = this.state.transactions[id];
    if (cpnsTx) {
      cpnsTx.status = 'FAILED';
      cpnsTx.quotaRemaining = 0;
      cpnsTx.token = null;
    }
    this.flush();
  }

  clearOrderRevoked(orderId: string): void {
    this.reloadIfChanged();
    const id = orderId.trim();
    if (!id) return;
    delete this.state.revokedOrders[id];
    this.flush();
  }

  isOrderApproved(orderId: string): boolean {
    this.reloadIfChanged();
    const id = orderId.trim();
    if (!id) return false;
    if (this.state.approvedOrders[id]) return true;
    const qrisTx = this.state.qrisTransactions[id];
    return qrisTx?.status === 'LUNAS';
  }

  markOrderApproved(
    orderId: string,
    token: string,
    approvedAt = new Date().toISOString()
  ): void {
    this.reloadIfChanged();
    const id = orderId.trim();
    if (!id) return;
    delete this.state.revokedOrders[id];
    this.state.approvedOrders[id] = { orderId: id, approvedAt, token };
    this.flush();
  }

  getStoreOrder(orderCode: string): StoreOrderRecord | null {
    this.reloadIfChanged();
    const id = orderCode.trim().toUpperCase();
    if (!id) return null;
    return this.state.storeOrders?.[id] ?? null;
  }

  saveStoreOrder(order: StoreOrderRecord): StoreOrderRecord {
    this.reloadIfChanged();
    if (!this.state.storeOrders) {
      this.state.storeOrders = {};
    }
    this.state.storeOrders[order.orderCode.toUpperCase()] = order;
    this.flush();
    return order;
  }

  saveContactTicket(ticket: ContactSupportTicketRecord): ContactSupportTicketRecord {
    this.reloadIfChanged();
    if (!this.state.contactTickets) {
      this.state.contactTickets = {};
    }
    this.state.contactTickets[ticket.ticketId] = ticket;
    this.flush();
    return ticket;
  }
}

export const defaultCpnsDb = new CpnsDatabase();
