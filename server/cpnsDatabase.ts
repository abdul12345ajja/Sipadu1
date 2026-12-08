import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveSharedDbPath } from '../api/_qrisShared.js';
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
  createdAt: string;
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
  status: 'PENDING' | 'MENUNGGU_KONFIRMASI' | 'LUNAS' | 'EXPIRED';
  created_at: string;
  paid_at: string | null;
  confirmed_at?: string | null;
  buyer_name?: string | null;
  buyer_whatsapp?: string | null;
  buyer_contact?: string | null;
  approve_token?: string | null;
  issued_token: string | null;
  receipt_token: string | null;
  webhook_message?: string | null;
}

export interface CpnsPlatformDbState {
  users: Record<string, CpnsUserRecord>;
  usersByEmail: Record<string, string>;
  transactions: Record<string, CpnsTransactionRecord>;
  tokenIndex: Record<string, string>;
  examSessions: Record<string, CpnsExamSessionRecord>;
  sipaduAdminTokens: Record<string, SipaduAdminTokenRecord>;
  adminCredential: AdminCredentialRecord | null;
  qrisConfig: QrisStaticConfigRecord | null;
  qrisTransactions: Record<string, QrisBriTransactionRecord>;
}

function createEmptyState(): CpnsPlatformDbState {
  return {
    users: {},
    usersByEmail: {},
    transactions: {},
    tokenIndex: {},
    examSessions: {},
    sipaduAdminTokens: {},
    adminCredential: null,
    qrisConfig: null,
    qrisTransactions: {},
  };
}

export class CpnsDatabase {
  private filePath: string | null;
  private state: CpnsPlatformDbState;
  private lastLoadedMtimeMs = 0;

  constructor(filePath?: string | null) {
    if (filePath === null) {
      this.filePath = null;
      this.state = createEmptyState();
      return;
    }
    this.filePath = filePath ?? resolveSharedDbPath();
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): CpnsPlatformDbState {
    if (!this.filePath) return createEmptyState();
    try {
      if (!fs.existsSync(this.filePath)) {
        this.lastLoadedMtimeMs = 0;
        return createEmptyState();
      }
      const stat = fs.statSync(this.filePath);
      this.lastLoadedMtimeMs = stat.mtimeMs;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CpnsPlatformDbState>;
      return {
        users: parsed.users ?? {},
        usersByEmail: parsed.usersByEmail ?? {},
        transactions: parsed.transactions ?? {},
        tokenIndex: parsed.tokenIndex ?? {},
        examSessions: parsed.examSessions ?? {},
        sipaduAdminTokens: parsed.sipaduAdminTokens ?? {},
        adminCredential: parsed.adminCredential ?? null,
        qrisConfig: parsed.qrisConfig ?? null,
        qrisTransactions: parsed.qrisTransactions ?? {},
      };
    } catch {
      return createEmptyState();
    }
  }

  private reloadIfChanged(): void {
    if (!this.filePath) return;
    try {
      if (!fs.existsSync(this.filePath)) return;
      const stat = fs.statSync(this.filePath);
      if (stat.mtimeMs > this.lastLoadedMtimeMs) {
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
        this.lastLoadedMtimeMs = fs.statSync(this.filePath).mtimeMs;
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
}

export const defaultCpnsDb = new CpnsDatabase();
