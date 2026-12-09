import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  SkipForward,
  UserCheck,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  inferCustomJabatanKisiKisi,
  SKB_KISI_KISI_CATALOG,
  type SkbJenjang,
} from '../../shared/skbKisiKisi.ts';
import {
  CPNS_EXAM_DURATION_SECONDS,
  CPNS_TOTAL_MAX_SCORE,
  type FiguralSpec,
  type OptionLetter,
  SKD_PASSING_GRADES,
  type SkdCategory,
} from '../data/cpns/types.ts';
import type { SkdExamScoreSummary } from '../utils/cpnsShuffle.ts';
import {
  loadCpnsParticipantSession,
  saveCpnsParticipantSession,
} from '../utils/cpnsSessionStorage.ts';
import {
  APP_COPYRIGHT_FULL,
  APP_DOMAIN_URL,
  CPNS_OFFICIAL_DISCLAIMER,
  CPNS_OFFICIAL_PURPOSE,
  getWhatsAppSupportPath,
} from '../utils/schoolGovernance.ts';
import { FiguralSvgDiagram } from './FiguralSvgDiagram.tsx';

const SKB_JENJANG_OPTIONS: readonly SkbJenjang[] = [
  'Pemula',
  'Terampil',
  'Mahir',
  'Penyelia',
  'Ahli Pertama',
  'Ahli Muda',
];

interface CpnsCatSimulatorViewProps {
  onBackToPortal: () => void;
  onOpenTokenValidation: () => void;
  onProceedToSkb?: (skbToken?: string) => void;
  adminBypassToken?: string | null;
  onBackToRuangAdmin?: () => void;
}

type CpnsPackageSku = 'CPNS_REGULER' | 'CPNS_HEMAT' | 'CPNS_INTENSIF';

interface CpnsPackageInfo {
  sku: CpnsPackageSku;
  name: string;
  amount: number;
  quota: number;
  description: string;
}

interface CpnsUserProfile {
  userId: string;
  namaLengkap: string;
  email: string;
  whatsapp: string;
  jabatan?: string;
  jenjang?: string;
  createdAt: string;
}

interface CpnsTransaction {
  merchantOrderId: string;
  userId: string;
  packageSku: CpnsPackageSku;
  packageName: string;
  amount: number;
  quotaTotal: number;
  quotaRemaining: number;
  status: 'PENDING' | 'PAID' | 'FAILED';
  token: string | null;
  paymentMethod: 'QRIS_BRI' | 'MANUAL' | 'ADMIN';
  paymentUrl: string | null;
  qrString: string | null;
  reference: string | null;
  createdAt: string;
  paidAt: string | null;
}

interface ClientExamQuestion {
  index: number;
  id: string;
  category: SkdCategory;
  topic: string;
  question: string;
  figural?: FiguralSpec;
  optionOrder: OptionLetter[];
  options: Array<{
    key: OptionLetter;
    text: string;
  }>;
}

interface ClientExamReviewItem {
  index: number;
  id: string;
  category: SkdCategory;
  topic: string;
  question: string;
  figural?: FiguralSpec;
  optionOrder: OptionLetter[];
  options: Array<{
    displayKey: OptionLetter;
    originalKey: OptionLetter;
    text: string;
    score: number;
  }>;
  userPickedDisplayKey: OptionLetter | null;
  userPickedScore: number;
  bestDisplayKey: OptionLetter;
  explanation: string;
}

interface ExamResultsState {
  sessionId?: string;
  status: string;
  finishedAt: string;
  tabViolations: number;
  terminatedByViolation: boolean;
  resultSummary: SkdExamScoreSummary;
  reviewItems: ClientExamReviewItem[];
  quotaRemaining: number;
  skbToken?: string;
  skbTokenProof?: string;
  skbGraduationToken?: string;
}

const DEFAULT_CPNS_PACKAGES: CpnsPackageInfo[] = [
  {
    sku: 'CPNS_REGULER',
    name: 'Paket Reguler CPNS 2026',
    amount: 15000,
    quota: 1,
    description: '1x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
  {
    sku: 'CPNS_HEMAT',
    name: 'Paket Hemat CPNS 2026',
    amount: 25000,
    quota: 2,
    description: '2x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
  {
    sku: 'CPNS_INTENSIF',
    name: 'Paket Intensif CPNS 2026',
    amount: 35000,
    quota: 3,
    description: '3x percobaan simulasi lengkap 110 soal CAT SKD BKN (terkunci 1 akun)',
  },
];

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function formatHms(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const CPNS_PENDING_ORDERS_KEY = 'cpns_pending_orders_v1';

interface StoredPendingCpnsOrder {
  orderId: string;
  pkg: string;
  sku: CpnsPackageSku;
  amount: number;
  createdAt?: number;
  p?: string;
  s?: string;
}

function loadPendingCpnsOrders(): StoredPendingCpnsOrder[] {
  try {
    const raw = window.localStorage.getItem(CPNS_PENDING_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredPendingCpnsOrder[]) : [];
  } catch {
    return [];
  }
}

function savePendingCpnsOrder(entry: StoredPendingCpnsOrder): void {
  try {
    const prev = loadPendingCpnsOrders().filter((item) => item.orderId !== entry.orderId);
    const next = [entry, ...prev].slice(0, 20);
    window.localStorage.setItem(CPNS_PENDING_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

export const CpnsCatSimulatorView: React.FC<CpnsCatSimulatorViewProps> = ({
  onBackToPortal,
  onOpenTokenValidation,
  onProceedToSkb,
  adminBypassToken = null,
  onBackToRuangAdmin,
}) => {
  const isVipAdminBypass = Boolean(adminBypassToken);
  const [vipQuickLoading, setVipQuickLoading] = useState<CpnsPackageSku | null>(null);

  // Phase & Strict Sequential Wizard State
  const [phase, setPhase] = useState<'wizard' | 'exam' | 'results'>('wizard');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);

  // Auth & Account State (Bearer token held strictly in React memory; Jabatan/Jenjang synced to localStorage)
  const storedSessionInit = useMemo(() => loadCpnsParticipantSession(), []);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [user, setUser] = useState<CpnsUserProfile | null>(null);
  const [userTransactions, setUserTransactions] = useState<CpnsTransaction[]>([]);
  const [authNama, setAuthNama] = useState(storedSessionInit?.namaPeserta || '');
  const [authEmail, setAuthEmail] = useState(storedSessionInit?.email || '');
  const [authWhatsapp, setAuthWhatsapp] = useState(storedSessionInit?.whatsapp || '');
  const [authJabatanPreset, setAuthJabatanPreset] = useState<string>(() => {
    const savedJab = storedSessionInit?.jabatan;
    if (savedJab) {
      const matched = SKB_KISI_KISI_CATALOG.find(
        (item) => item.namaJabatan.toLowerCase() === savedJab.toLowerCase()
      );
      return matched ? matched.namaJabatan : '__CUSTOM__';
    }
    return SKB_KISI_KISI_CATALOG[0]?.namaJabatan || 'Analis Kebijakan Ahli Pertama';
  });
  const [authCustomJabatan, setAuthCustomJabatan] = useState<string>(() => {
    const savedJab = storedSessionInit?.jabatan;
    if (!savedJab) return '';
    const matched = SKB_KISI_KISI_CATALOG.some(
      (item) => item.namaJabatan.toLowerCase() === savedJab.toLowerCase()
    );
    return matched ? '' : savedJab;
  });
  const [authJenjang, setAuthJenjang] = useState<SkbJenjang>(() => {
    const savedJenjang = storedSessionInit?.jenjang as SkbJenjang | undefined;
    if (savedJenjang && SKB_JENJANG_OPTIONS.includes(savedJenjang)) {
      return savedJenjang;
    }
    return SKB_KISI_KISI_CATALOG[0]?.jenjang || 'Ahli Pertama';
  });
  const [authLoading, setAuthLoading] = useState(false);

  const resolvedSelectedJabatan = useMemo(() => {
    if (authJabatanPreset === '__CUSTOM__') {
      return authCustomJabatan.trim() || 'Analis Kebijakan Ahli Pertama';
    }
    return authJabatanPreset;
  }, [authJabatanPreset, authCustomJabatan]);

  // Packages & Orders
  const [packages, setPackages] = useState<CpnsPackageInfo[]>(DEFAULT_CPNS_PACKAGES);
  const [activeOrder, setActiveOrder] = useState<CpnsTransaction | null>(null);
  const [orderLoading, setOrderLoading] = useState(false);

  // Payment Step 3 (QRIS Dinamis BRImerchant sebagai metode tunggal resmi)
  const [briTx, setBriTx] = useState<{
    id_transaksi: string;
    harga_dasar: number;
    kode_unik: number;
    total_bayar: number;
    qris_dinamis: string;
    qrImageUrl?: string;
    status:
      | 'PENDING'
      | 'MENUNGGU_AKTIVASI'
      | 'MENUNGGU_KONFIRMASI'
      | 'LUNAS'
      | 'EXPIRED'
      | 'DIBATALKAN';
    merchantLabel?: string;
    issued_token?: string | null;
    approve_token?: string | null;
    p?: string | null;
    s?: string | null;
    revokeSig?: string | null;
    activation_started_at?: number | null;
    remainingSeconds?: number;
  } | null>(null);
  const [briQrDataUrl, setBriQrDataUrl] = useState<string | null>(null);
  const [briLoading, setBriLoading] = useState(false);
  const [briError, setBriError] = useState<string | null>(null);
  const [confirmingBriTransfer, setConfirmingBriTransfer] = useState(false);
  const [statusChecking, setStatusChecking] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [briCountdownSec, setBriCountdownSec] = useState<number>(30);
  const briZeroTriggeredRef = useRef(false);

  // Step 4: Token Validation & Pakta Integritas
  const [tokenInput, setTokenInput] = useState('');
  const [manualCpnsOrderId, setManualCpnsOrderId] = useState('');
  const [validatedTokenTx, setValidatedTokenTx] = useState<CpnsTransaction | null>(null);
  const [tokenValidating, setTokenValidating] = useState(false);
  const [paktaAccepted, setPaktaAccepted] = useState(false);
  const [startingExam, setStartingExam] = useState(false);

  // Global wizard error banner
  const [wizardError, setWizardError] = useState<string | null>(null);

  // Active Exam State
  const [examSessionId, setExamSessionId] = useState<string | null>(null);
  const [examQuestions, setExamQuestions] = useState<ClientExamQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, OptionLetter>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(CPNS_EXAM_DURATION_SECONDS);
  const [activeQuotaInfo, setActiveQuotaInfo] = useState<{ remaining: number; total: number }>({
    remaining: 0,
    total: 0,
  });
  const [examStartedLabel, setExamStartedLabel] = useState('');
  const [finishingExam, setFinishingExam] = useState(false);

  // Anti-cheat & Modal State
  const [violations, setViolations] = useState(0);
  const [privacyShield, setPrivacyShield] = useState(false);
  const [violationModalCount, setViolationModalCount] = useState<number | null>(null);
  const [showDoubleConfirm, setShowDoubleConfirm] = useState(false);
  const [doubleConfirmChecked, setDoubleConfirmChecked] = useState(false);
  const [showExitExamConfirm, setShowExitExamConfirm] = useState(false);

  // Results & Review State
  const [examResults, setExamResults] = useState<ExamResultsState | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'ALL' | SkdCategory | 'INCORRECT'>('ALL');
  const [skbTargetSoal, setSkbTargetSoal] = useState<80 | 100>(
    storedSessionInit?.targetSoal === 80 ? 80 : 100
  );
  const [skbTokenUpdating, setSkbTokenUpdating] = useState(false);
  const [skbTokenCopied, setSkbTokenCopied] = useState(false);

  const answersRef = useRef<Record<string, OptionLetter>>({});
  answersRef.current = examAnswers;
  const lastViolationAtRef = useRef<number>(0);
  const finishingRef = useRef<boolean>(false);

  // Load package catalog from backend on mount
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/cpns/packages', { cache: 'no-store' });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: CpnsPackageInfo[];
        };
        if (!cancelled && res.ok && json.ok && Array.isArray(json.data) && json.data.length > 0) {
          setPackages(json.data);
        }
      } catch {
        // Keep static package fallback
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshProfile = useCallback(
    async (tokenOverride?: string) => {
      const tok = tokenOverride || sessionToken;
      if (!tok) return;
      try {
        const res = await fetch('/api/cpns/me', {
          headers: { Authorization: `Bearer ${tok}` },
          cache: 'no-store',
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: {
            user: CpnsUserProfile;
            transactions: CpnsTransaction[];
          };
        };
        if (res.ok && json.ok && json.data) {
          setUser(json.data.user);
          setUserTransactions(json.data.transactions);
        }
      } catch {
        // Ignore transient failure
      }
    },
    [sessionToken]
  );

  // Generate BRImerchant Dynamic QR Code image whenever briTx changes
  useEffect(() => {
    if (briTx?.qrImageUrl) {
      setBriQrDataUrl(briTx.qrImageUrl);
      return;
    }
    const rawBri = briTx?.qris_dinamis;
    if (!rawBri) {
      setBriQrDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(rawBri, { width: 230, margin: 2 })
      .then((url) => {
        if (!cancelled) setBriQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setBriQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [briTx?.qris_dinamis, briTx?.qrImageUrl]);

  const pollCpnsBriStatus = useCallback(async () => {
    if (!briTx || !briTx.id_transaksi.startsWith('BRI-') || !sessionToken) return;
    try {
      const qs = new URLSearchParams({ id: briTx.id_transaksi });
      if (briTx.p && briTx.s) {
        qs.set('p', briTx.p);
        qs.set('s', briTx.s);
      }
      const res = await fetch(`/api/check-status?${qs.toString()}`, { cache: 'no-store' });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          status:
            | 'PENDING'
            | 'MENUNGGU_AKTIVASI'
            | 'MENUNGGU_KONFIRMASI'
            | 'LUNAS'
            | 'EXPIRED'
            | 'DIBATALKAN';
          issued_token?: string | null;
          total_bayar: number;
          activation_started_at?: number | null;
          remainingSeconds?: number;
          revoked?: boolean;
        };
      };
      if (!res.ok || !json.ok || !json.data) return;

      if (json.data.status === 'DIBATALKAN' || json.data.revoked) {
        setBriTx((prev) =>
          prev
            ? { ...prev, status: 'DIBATALKAN', issued_token: null, remainingSeconds: 0 }
            : prev
        );
        setPaymentNotice(
          'Token dan transaksi ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.'
        );
      } else if (json.data.status === 'LUNAS' && json.data.issued_token) {
        setBriCountdownSec(0);
        setBriTx((prev) =>
          prev
            ? {
                ...prev,
                status: 'LUNAS',
                issued_token: json.data!.issued_token,
                remainingSeconds: 0,
              }
            : prev
        );
        setActiveOrder((prev) =>
          prev
            ? {
                ...prev,
                status: 'PAID',
                token: json.data!.issued_token ?? null,
                quotaRemaining: prev.quotaTotal,
              }
            : prev
        );
        setTokenInput(json.data.issued_token);
        setPaymentNotice('Pembayaran Berhasil (LUNAS)! Token CAT CPNS Anda telah aktif otomatis.');
        void refreshProfile(sessionToken);
      } else if (
        json.data.status === 'MENUNGGU_AKTIVASI' ||
        json.data.status === 'MENUNGGU_KONFIRMASI'
      ) {
        const startedAt = json.data.activation_started_at ?? briTx.activation_started_at ?? Date.now();
        const rem =
          typeof json.data.remainingSeconds === 'number'
            ? json.data.remainingSeconds
            : Math.max(0, Math.ceil((startedAt + 30_000 - Date.now()) / 1000));
        setBriCountdownSec(rem);
        setBriTx((prev) =>
          prev
            ? {
                ...prev,
                status: 'MENUNGGU_AKTIVASI',
                issued_token: json.data!.issued_token ?? prev.issued_token,
                activation_started_at: startedAt,
                remainingSeconds: rem,
              }
            : prev
        );
      } else if (json.data.status === 'EXPIRED') {
        setBriTx((prev) => (prev ? { ...prev, status: 'EXPIRED' } : prev));
        setPaymentNotice('Waktu pembayaran kode unik (30 menit) berakhir. Silakan buat QRIS baru.');
      }
    } catch {
      // Ignore transient network errors
    }
  }, [briTx, sessionToken, refreshProfile]);

  // 1-second live countdown during 30s auto-approve verification window
  useEffect(() => {
    if (
      phase !== 'wizard' ||
      wizardStep !== 3 ||
      !briTx ||
      (briTx.status !== 'MENUNGGU_AKTIVASI' && briTx.status !== 'MENUNGGU_KONFIRMASI')
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setBriCountdownSec((prev) => {
        const computed = briTx.activation_started_at
          ? Math.max(0, Math.ceil((briTx.activation_started_at + 30_000 - Date.now()) / 1000))
          : Math.max(0, prev - 1);
        if (computed <= 0 && !briZeroTriggeredRef.current) {
          briZeroTriggeredRef.current = true;
          void pollCpnsBriStatus();
        }
        return computed;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, wizardStep, briTx, pollCpnsBriStatus]);

  // Auto-poll Dynamic QRIS BRImerchant transaction status
  useEffect(() => {
    if (
      phase !== 'wizard' ||
      wizardStep !== 3 ||
      !briTx ||
      (briTx.status !== 'PENDING' &&
        briTx.status !== 'MENUNGGU_AKTIVASI' &&
        briTx.status !== 'MENUNGGU_KONFIRMASI') ||
      !briTx.id_transaksi.startsWith('BRI-') ||
      !sessionToken
    ) {
      return;
    }
    const intervalMs = briTx.status === 'PENDING' ? 5000 : 3000;
    const timer = window.setInterval(() => {
      void pollCpnsBriStatus();
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [phase, wizardStep, briTx, sessionToken, pollCpnsBriStatus]);

  // Finish Exam helper
  const submitFinishExam = useCallback(async () => {
    if (!examSessionId || !sessionToken || finishingRef.current) return;
    finishingRef.current = true;
    setFinishingExam(true);
    setShowDoubleConfirm(false);
    setShowExitExamConfirm(false);

    try {
      const res = await fetch('/api/cpns/exam/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          sessionId: examSessionId,
          answers: answersRef.current,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          sessionId?: string;
          status: string;
          finishedAt: string;
          tabViolations: number;
          resultSummary: SkdExamScoreSummary;
          reviewItems: ClientExamReviewItem[];
          quotaRemaining: number;
          skbToken?: string;
          skbTokenProof?: string;
          skbGraduationToken?: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setWizardError(json.error || 'Gagal menyimpan hasil akhir ujian.');
        finishingRef.current = false;
        setFinishingExam(false);
        return;
      }

      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }

      const activeJabatan = user?.jabatan || resolvedSelectedJabatan;
      const activeJenjang =
        user?.jenjang || authJenjang || inferCustomJabatanKisiKisi(activeJabatan).jenjang;
      const activeToken = json.data.skbToken || json.data.skbGraduationToken || '';

      saveCpnsParticipantSession({
        namaPeserta: user?.namaLengkap || authNama || 'Peserta CPNS',
        email: user?.email || authEmail || undefined,
        whatsapp: user?.whatsapp || authWhatsapp || undefined,
        jabatan: activeJabatan,
        jenjang: activeJenjang,
        targetSoal: skbTargetSoal,
        skdCompleted: true,
        skdPassed: json.data.resultSummary.passedAll,
        skdSessionId: json.data.sessionId ?? examSessionId,
        skbToken: activeToken || undefined,
        skbTokenProof: json.data.skbTokenProof,
        skbGraduationToken: json.data.skbGraduationToken,
      });

      setExamResults({
        sessionId: json.data.sessionId ?? examSessionId,
        status: json.data.status,
        finishedAt: json.data.finishedAt,
        tabViolations: json.data.tabViolations,
        terminatedByViolation: json.data.status === 'TERMINATED_VIOLATION',
        resultSummary: json.data.resultSummary,
        reviewItems: json.data.reviewItems,
        quotaRemaining: json.data.quotaRemaining,
        skbToken: activeToken || undefined,
        skbTokenProof: json.data.skbTokenProof,
        skbGraduationToken: json.data.skbGraduationToken,
      });
      setReviewFilter('ALL');
      setPhase('results');
      void refreshProfile(sessionToken);
    } catch {
      setWizardError('Koneksi terputus saat mengakhiri ujian. Coba tekan Selesai SKD lagi.');
    } finally {
      finishingRef.current = false;
      setFinishingExam(false);
    }
  }, [
    examSessionId,
    sessionToken,
    refreshProfile,
    user,
    resolvedSelectedJabatan,
    authJenjang,
    authNama,
    authEmail,
    authWhatsapp,
    skbTargetSoal,
  ]);

  const handleRefreshSkbToken = useCallback(
    async (nextTargetSoal: 80 | 100) => {
      if (!sessionToken || !examResults?.sessionId) return;
      const lockedJabatan = user?.jabatan || resolvedSelectedJabatan;
      const lockedJenjang =
        user?.jenjang || authJenjang || inferCustomJabatanKisiKisi(lockedJabatan).jenjang;
      setSkbTokenUpdating(true);
      try {
        const res = await fetch('/api/skb/issue-skd-token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            sessionId: examResults.sessionId,
            jabatan: lockedJabatan,
            jenjang: lockedJenjang,
            targetSoal: nextTargetSoal,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: {
            token?: string;
            skbToken?: string;
            skbTokenProof?: string;
            jwtToken?: string;
          };
        };
        if (res.ok && json.ok && json.data) {
          const updatedToken = json.data.skbToken || json.data.token;
          saveCpnsParticipantSession({
            namaPeserta: user?.namaLengkap || authNama || 'Peserta CPNS',
            email: user?.email || authEmail || undefined,
            whatsapp: user?.whatsapp || authWhatsapp || undefined,
            jabatan: lockedJabatan,
            jenjang: lockedJenjang,
            targetSoal: nextTargetSoal,
            skdCompleted: true,
            skdPassed: examResults.resultSummary.passedAll,
            skdSessionId: examResults.sessionId,
            skbToken: updatedToken,
            skbTokenProof: json.data.skbTokenProof,
            skbGraduationToken: json.data.jwtToken,
          });
          setExamResults((prev) =>
            prev
              ? {
                  ...prev,
                  skbToken: updatedToken ?? prev.skbToken,
                  skbTokenProof: json.data?.skbTokenProof ?? prev.skbTokenProof,
                  skbGraduationToken: json.data?.jwtToken ?? prev.skbGraduationToken,
                }
              : prev
          );
        }
      } catch {
        // Keep current issued token if network fails briefly
      } finally {
        setSkbTokenUpdating(false);
      }
    },
    [
      sessionToken,
      examResults?.sessionId,
      examResults?.resultSummary.passedAll,
      user,
      resolvedSelectedJabatan,
      authJenjang,
      authNama,
      authEmail,
      authWhatsapp,
    ]
  );

  // Countdown timer during active exam
  useEffect(() => {
    if (phase !== 'exam') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void submitFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, submitFinishExam]);

  // Anti-cheat violation handler (1s debounce so alt-tab fires once)
  const triggerTabViolation = useCallback(async () => {
    if (phase !== 'exam' || !examSessionId || !sessionToken || finishingRef.current) return;
    const now = Date.now();
    if (now - lastViolationAtRef.current < 1000) return;
    lastViolationAtRef.current = now;

    setPrivacyShield(true);
    try {
      const res = await fetch('/api/cpns/exam/violation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          sessionId: examSessionId,
          answers: answersRef.current,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          sessionId?: string;
          tabViolations: number;
          terminated: boolean;
          resultSummary?: SkdExamScoreSummary;
          reviewItems?: ClientExamReviewItem[];
          quotaRemaining?: number;
          skbToken?: string;
          skbTokenProof?: string;
          skbGraduationToken?: string;
        };
      };
      if (res.ok && json.ok && json.data) {
        setViolations(json.data.tabViolations);
        if (json.data.terminated && json.data.resultSummary && json.data.reviewItems) {
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          setPrivacyShield(false);
          setViolationModalCount(null);
          const activeJabatan = user?.jabatan || resolvedSelectedJabatan;
          const activeJenjang =
            user?.jenjang || authJenjang || inferCustomJabatanKisiKisi(activeJabatan).jenjang;
          const activeToken = json.data.skbToken || json.data.skbGraduationToken || '';

          saveCpnsParticipantSession({
            namaPeserta: user?.namaLengkap || authNama || 'Peserta CPNS',
            email: user?.email || authEmail || undefined,
            whatsapp: user?.whatsapp || authWhatsapp || undefined,
            jabatan: activeJabatan,
            jenjang: activeJenjang,
            targetSoal: skbTargetSoal,
            skdCompleted: true,
            skdPassed: json.data.resultSummary.passedAll,
            skdSessionId: json.data.sessionId ?? examSessionId,
            skbToken: activeToken || undefined,
            skbTokenProof: json.data.skbTokenProof,
            skbGraduationToken: json.data.skbGraduationToken,
          });

          setExamResults({
            sessionId: json.data.sessionId ?? examSessionId,
            status: 'TERMINATED_VIOLATION',
            finishedAt: new Date().toISOString(),
            tabViolations: json.data.tabViolations,
            terminatedByViolation: true,
            resultSummary: json.data.resultSummary,
            reviewItems: json.data.reviewItems,
            quotaRemaining: json.data.quotaRemaining ?? 0,
            skbToken: activeToken || undefined,
            skbTokenProof: json.data.skbTokenProof,
            skbGraduationToken: json.data.skbGraduationToken,
          });
          setReviewFilter('ALL');
          setPhase('results');
          void refreshProfile(sessionToken);
        } else {
          setViolationModalCount(json.data.tabViolations);
        }
      }
    } catch {
      // Keep local shield if temporarily offline
    }
  }, [
    phase,
    examSessionId,
    sessionToken,
    refreshProfile,
    user,
    resolvedSelectedJabatan,
    authJenjang,
    authNama,
    authEmail,
    authWhatsapp,
    skbTargetSoal,
  ]);

  // Anti-cheat event listeners during exam phase
  useEffect(() => {
    if (phase !== 'exam') return;

    const handleVisibility = () => {
      if (document.hidden) {
        void triggerTabViolation();
      } else {
        setPrivacyShield(false);
      }
    };

    const handleBlur = () => {
      void triggerTabViolation();
    };

    const handleFocus = () => {
      setPrivacyShield(false);
    };

    const handleBlockClipboard = (e: Event) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        setPrivacyShield(true);
        navigator.clipboard?.writeText?.('').catch(() => {});
        window.setTimeout(() => setPrivacyShield(false), 1800);
        return;
      }
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && ['c', 'x', 'v', 'a', 's', 'p', 'u'].includes(key)) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('contextmenu', handleBlockClipboard);
    document.addEventListener('copy', handleBlockClipboard);
    document.addEventListener('cut', handleBlockClipboard);
    document.addEventListener('paste', handleBlockClipboard);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('contextmenu', handleBlockClipboard);
      document.removeEventListener('copy', handleBlockClipboard);
      document.removeEventListener('cut', handleBlockClipboard);
      document.removeEventListener('paste', handleBlockClipboard);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, triggerTabViolation]);

  // Step 1 Handler
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWizardError(null);
    if (authJabatanPreset === '__CUSTOM__' && !authCustomJabatan.trim()) {
      setWizardError('Tuliskan Nama Jabatan Formasi yang dilamar terlebih dahulu.');
      return;
    }
    setAuthLoading(true);
    try {
      const chosenJabatan = resolvedSelectedJabatan;
      const chosenJenjang = authJenjang;
      const res = await fetch('/api/cpns/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaLengkap: authNama,
          email: authEmail,
          whatsapp: authWhatsapp,
          jabatan: chosenJabatan,
          jenjang: chosenJenjang,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          user: CpnsUserProfile;
          sessionToken: string;
          isReturning: boolean;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setWizardError(json.error || 'Gagal mendaftarkan/masuk akun peserta.');
        return;
      }
      saveCpnsParticipantSession({
        namaPeserta: json.data.user.namaLengkap,
        email: json.data.user.email,
        whatsapp: json.data.user.whatsapp,
        jabatan: json.data.user.jabatan || chosenJabatan,
        jenjang: json.data.user.jenjang || chosenJenjang,
        targetSoal: skbTargetSoal,
      });
      setSessionToken(json.data.sessionToken);
      setUser(json.data.user);
      await refreshProfile(json.data.sessionToken);
      setWizardStep(2);
    } catch (err) {
      setWizardError(err instanceof Error ? err.message : 'Gagal menghubungi server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateBriQris = useCallback(
    async (orderOverride?: CpnsTransaction, tokenOverride?: string) => {
      const targetOrder = orderOverride ?? activeOrder;
      const tok = tokenOverride ?? sessionToken;
      if (!tok || !targetOrder) return;
      setWizardError(null);
      setBriLoading(true);
      setBriError(null);
      setPaymentNotice(null);
      try {
        let briData: {
          id_transaksi: string;
          harga_dasar: number;
          kode_unik: number;
          total_bayar: number;
          qris_dinamis: string;
          status: 'PENDING' | 'LUNAS' | 'EXPIRED';
          merchantLabel?: string;
          approve_token?: string | null;
          p?: string | null;
          s?: string | null;
          revokeSig?: string | null;
        } | null = null;

        try {
          const contactValue = [user?.email, user?.whatsapp].filter(Boolean).join(' / ');
          const txRes = await fetch('/api/create-transaction', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tok}`,
            },
            body: JSON.stringify({
              moduleType: 'CPNS',
              packageSku: targetOrder.packageSku,
              buyerName: user?.namaLengkap || undefined,
              buyerWhatsapp: user?.whatsapp || undefined,
              buyerContact: contactValue || undefined,
            }),
          });
          const txJson = (await txRes.json().catch(() => ({}))) as {
            ok?: boolean;
            data?: {
              id_transaksi: string;
              harga_dasar: number;
              kode_unik: number;
              total_bayar: number;
              qris_dinamis: string;
              status: 'PENDING' | 'LUNAS' | 'EXPIRED';
              merchantLabel?: string;
              approve_token?: string | null;
              p?: string | null;
              s?: string | null;
              revokeSig?: string | null;
            };
          };
          if (txRes.ok && txJson.ok && txJson.data) {
            briData = txJson.data;
          }
        } catch {
          // Continue to /api/qris?amount=... when /api/create-transaction is unavailable
        }

        const targetAmount = briData?.total_bayar ?? targetOrder.amount;
        const qrRes = await fetch(
          `/api/qris?amount=${encodeURIComponent(String(targetAmount))}`,
          { method: 'GET', cache: 'no-store' }
        );
        const qrJson = (await qrRes.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          amount?: number;
          merchantLabel?: string;
          qrisString?: string;
          qris_dinamis?: string;
          qrImageUrl?: string;
          data?: {
            amount?: number;
            merchantLabel?: string;
            qrisString?: string;
            qris_dinamis?: string;
            qrImageUrl?: string;
          };
        };

        const qrImageUrl = qrJson.qrImageUrl || qrJson.data?.qrImageUrl || '';
        const qrisString =
          qrJson.qrisString ||
          qrJson.qris_dinamis ||
          qrJson.data?.qrisString ||
          qrJson.data?.qris_dinamis ||
          briData?.qris_dinamis ||
          '';

        if (!qrRes.ok || !qrJson.ok || !qrImageUrl) {
          setBriError(
            qrJson.error ||
              'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.'
          );
          return;
        }

        const resolvedTx = {
          id_transaksi: briData?.id_transaksi || targetOrder.merchantOrderId,
          harga_dasar: briData?.harga_dasar ?? targetOrder.amount,
          kode_unik: briData?.kode_unik ?? 0,
          total_bayar: targetAmount,
          qris_dinamis: qrisString,
          qrImageUrl,
          status: briData?.status ?? ('PENDING' as const),
          merchantLabel:
            briData?.merchantLabel || qrJson.merchantLabel || qrJson.data?.merchantLabel,
          approve_token: briData?.approve_token ?? null,
          p: briData?.p ?? null,
          s: briData?.s ?? null,
          revokeSig: briData?.revokeSig ?? null,
          activation_started_at: null,
          remainingSeconds: 30,
        };

        briZeroTriggeredRef.current = false;
        setBriCountdownSec(30);
        setBriQrDataUrl(qrImageUrl);
        setBriTx(resolvedTx);
        if (resolvedTx.id_transaksi.startsWith('BRI-')) {
          savePendingCpnsOrder({
            orderId: resolvedTx.id_transaksi,
            pkg: targetOrder.packageName,
            sku: targetOrder.packageSku,
            amount: resolvedTx.total_bayar,
            p: resolvedTx.p || undefined,
            s: resolvedTx.s || undefined,
          });
        }
        setPaymentNotice(
          resolvedTx.kode_unik > 0
            ? `QRIS Dinamis berhasil dibuat! Nominal ${formatRupiah(resolvedTx.total_bayar)} (termasuk kode unik ${resolvedTx.kode_unik}) sudah terkunci otomatis.`
            : `QRIS Dinamis berhasil dibuat! Nominal ${formatRupiah(resolvedTx.total_bayar)} sudah terkunci otomatis.`
        );
      } catch {
        setBriError(
          'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.'
        );
      } finally {
        setBriLoading(false);
      }
    },
    [activeOrder, sessionToken, user]
  );

  const handleConfirmCpnsTransfer = async (fromWaConfirm = false) => {
    if (!sessionToken || !activeOrder || !briTx) return;
    if (fromWaConfirm) {
      const startedAtNow = briTx.activation_started_at || Date.now();
      briZeroTriggeredRef.current = false;
      setBriCountdownSec(Math.max(0, Math.ceil((startedAtNow + 30_000 - Date.now()) / 1000)));
      setBriTx((prev) =>
        prev && prev.status === 'PENDING'
          ? { ...prev, status: 'MENUNGGU_AKTIVASI', activation_started_at: startedAtNow }
          : prev
      );
    } else {
      setConfirmingBriTransfer(true);
    }
    setPaymentNotice(null);
    setBriError(null);
    try {
      const res = await fetch('/api/confirm-transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        keepalive: true,
        body: JSON.stringify({
          fromWaConfirm,
          id_transaksi: briTx.id_transaksi,
          moduleType: 'CPNS',
          packageSku: activeOrder.packageSku,
          total_bayar: briTx.total_bayar,
          buyerName: user?.namaLengkap,
          buyerWhatsapp: user?.whatsapp,
          p: briTx.p || undefined,
          s: briTx.s || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          id_transaksi: string;
          status:
            | 'PENDING'
            | 'MENUNGGU_AKTIVASI'
            | 'MENUNGGU_KONFIRMASI'
            | 'LUNAS'
            | 'EXPIRED'
            | 'DIBATALKAN';
          issued_token?: string | null;
          p?: string | null;
          s?: string | null;
          revokeSig?: string | null;
          activation_started_at?: number | null;
          remainingSeconds?: number;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        if (!fromWaConfirm) {
          setPaymentNotice(json.error || 'Gagal mencatat konfirmasi transfer.');
        }
        return;
      }
      const d = json.data;
      const startedAt = d.activation_started_at || Date.now();
      const rem =
        typeof d.remainingSeconds === 'number'
          ? d.remainingSeconds
          : Math.max(0, Math.ceil((startedAt + 30_000 - Date.now()) / 1000));
      setBriCountdownSec(rem);
      savePendingCpnsOrder({
        orderId: d.id_transaksi,
        pkg: activeOrder.packageName,
        sku: activeOrder.packageSku,
        amount: briTx.total_bayar,
        createdAt: startedAt,
        p: d.p || briTx.p || undefined,
        s: d.s || briTx.s || undefined,
      });
      setBriTx((prev) =>
        prev
          ? {
              ...prev,
              id_transaksi: d.id_transaksi,
              status: d.status === 'LUNAS' ? 'LUNAS' : 'MENUNGGU_AKTIVASI',
              issued_token: d.issued_token ?? prev.issued_token,
              p: d.p || prev.p,
              s: d.s || prev.s,
              revokeSig: d.revokeSig || prev.revokeSig,
              activation_started_at: startedAt,
              remainingSeconds: rem,
            }
          : prev
      );
      if (d.status === 'LUNAS' && d.issued_token) {
        setActiveOrder((prev) =>
          prev
            ? { ...prev, status: 'PAID', token: d.issued_token ?? null, quotaRemaining: prev.quotaTotal }
            : prev
        );
        setTokenInput(d.issued_token);
        void refreshProfile(sessionToken);
      } else {
        setPaymentNotice(
          'Sistem sedang memverifikasi pembayaran QRIS secara otomatis (aktif otomatis dalam 30 detik, atau lebih cepat via 1-klik Admin di WhatsApp).'
        );
      }
    } catch (err) {
      if (!fromWaConfirm) {
        setPaymentNotice(err instanceof Error ? err.message : 'Gagal menghubungi server konfirmasi.');
      }
    } finally {
      if (!fromWaConfirm) {
        setConfirmingBriTransfer(false);
      }
    }
  };

  // VIP Admin Bypass Helper: Ensure CPNS session + validate VIP package without QRIS payment
  const handleVipSelectPackage = useCallback(
    async (sku: CpnsPackageSku) => {
      if (!adminBypassToken) return;
      setWizardError(null);
      setVipQuickLoading(sku);
      try {
        let tok = sessionToken;
        let currentUser = user;
        if (!tok) {
          const chosenJabatan = resolvedSelectedJabatan;
          const chosenJenjang = authJenjang;
          const authRes = await fetch('/api/cpns/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              namaLengkap: authNama.trim() || 'Master Admin SIPADU',
              email: authEmail.trim() || 'admin-vip@sipadu.my.id',
              whatsapp: authWhatsapp.trim() || '081200000000',
              jabatan: chosenJabatan,
              jenjang: chosenJenjang,
            }),
          });
          const authJson = (await authRes.json().catch(() => ({}))) as {
            ok?: boolean;
            error?: string;
            data?: { user: CpnsUserProfile; sessionToken: string };
          };
          if (!authRes.ok || !authJson.ok || !authJson.data) {
            setWizardError(authJson.error || 'Gagal menyiapkan sesi peserta VIP.');
            return;
          }
          tok = authJson.data.sessionToken;
          currentUser = authJson.data.user;
          saveCpnsParticipantSession({
            namaPeserta: currentUser.namaLengkap,
            email: currentUser.email,
            whatsapp: currentUser.whatsapp,
            jabatan: currentUser.jabatan || chosenJabatan,
            jenjang: currentUser.jenjang || chosenJenjang,
            targetSoal: skbTargetSoal,
          });
          setSessionToken(tok);
          setUser(currentUser);
        }

        const valRes = await fetch('/api/cpns/validate-token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tok}`,
            'X-Admin-Bypass': `Bearer ${adminBypassToken}`,
          },
          body: JSON.stringify({
            vipBypass: true,
            packageSku: sku,
          }),
        });
        const valJson = (await valRes.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: { valid: true; vipBypass?: boolean; transaction: CpnsTransaction };
        };
        if (!valRes.ok || !valJson.ok || !valJson.data) {
          setWizardError(valJson.error || 'Gagal mengaktifkan Mode VIP pada server.');
          return;
        }

        const vipTx = valJson.data.transaction;
        setActiveOrder(vipTx);
        setTokenInput(vipTx.token || '');
        setValidatedTokenTx(vipTx);
        setPaktaAccepted(true);
        setWizardStep(4);
        void refreshProfile(tok);
      } catch (err) {
        setWizardError(err instanceof Error ? err.message : 'Gagal mengakses Mode VIP.');
      } finally {
        setVipQuickLoading(null);
      }
    },
    [
      adminBypassToken,
      sessionToken,
      user,
      authNama,
      authEmail,
      authWhatsapp,
      resolvedSelectedJabatan,
      authJenjang,
      skbTargetSoal,
      refreshProfile,
    ]
  );

  // Step 2 Handler: Select Package -> Create Pending Order -> Directly generate Dynamic BRImerchant QRIS on Step 3 (or skip Step 3 if VIP Bypass active)
  const handleSelectPackage = async (sku: CpnsPackageSku) => {
    if (adminBypassToken) {
      await handleVipSelectPackage(sku);
      return;
    }
    if (!sessionToken) {
      setWizardStep(1);
      return;
    }
    setWizardError(null);
    setOrderLoading(true);
    setPaymentNotice(null);
    setBriError(null);

    try {
      const res = await fetch('/api/cpns/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ packageSku: sku }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: CpnsTransaction;
      };
      if (!res.ok || !json.ok || !json.data) {
        setWizardError(json.error || 'Gagal membuat pesanan paket Try Out.');
        return;
      }
      setActiveOrder(json.data);
      setBriTx(null);
      setBriQrDataUrl(null);
      setWizardStep(3);
      void refreshProfile(sessionToken);
      void handleCreateBriQris(json.data, sessionToken);
    } catch (err) {
      setWizardError(err instanceof Error ? err.message : 'Gagal membuat pesanan paket.');
    } finally {
      setOrderLoading(false);
    }
  };

  const handleManualStatusRefresh = async () => {
    if (!sessionToken || !activeOrder) return;
    setStatusChecking(true);
    setPaymentNotice(null);
    try {
      if (briTx?.id_transaksi.startsWith('BRI-')) {
        const qs = new URLSearchParams({ id: briTx.id_transaksi });
        if (briTx.p && briTx.s) {
          qs.set('p', briTx.p);
          qs.set('s', briTx.s);
        }
        const res = await fetch(`/api/check-status?${qs.toString()}`, { cache: 'no-store' });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: {
            status:
              | 'PENDING'
              | 'MENUNGGU_AKTIVASI'
              | 'MENUNGGU_KONFIRMASI'
              | 'LUNAS'
              | 'EXPIRED'
              | 'DIBATALKAN';
            issued_token?: string | null;
            activation_started_at?: number | null;
            remainingSeconds?: number;
            revoked?: boolean;
          };
        };
        if (!res.ok || !json.ok || !json.data) {
          setPaymentNotice(json.error || 'Gagal memeriksa status transaksi QRIS.');
          return;
        }
        if (json.data.status === 'DIBATALKAN' || json.data.revoked) {
          setBriTx((prev) =>
            prev ? { ...prev, status: 'DIBATALKAN', issued_token: null, remainingSeconds: 0 } : prev
          );
          setPaymentNotice(
            'Token ini telah DIBATALKAN oleh Admin karena dana transfer tidak masuk ke BRImerchant.'
          );
        } else if (json.data.status === 'LUNAS' && json.data.issued_token) {
          setBriCountdownSec(0);
          setBriTx((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'LUNAS',
                  issued_token: json.data!.issued_token,
                  remainingSeconds: 0,
                }
              : prev
          );
          setActiveOrder((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'PAID',
                  token: json.data!.issued_token ?? null,
                  quotaRemaining: prev.quotaTotal,
                }
              : prev
          );
          setTokenInput(json.data.issued_token);
          setPaymentNotice('Pembayaran Berhasil (LUNAS)! Token CAT CPNS Anda telah aktif otomatis.');
          void refreshProfile(sessionToken);
        } else if (
          json.data.status === 'MENUNGGU_AKTIVASI' ||
          json.data.status === 'MENUNGGU_KONFIRMASI'
        ) {
          const startedAt = json.data.activation_started_at ?? briTx.activation_started_at ?? Date.now();
          const rem =
            typeof json.data.remainingSeconds === 'number'
              ? json.data.remainingSeconds
              : Math.max(0, Math.ceil((startedAt + 30_000 - Date.now()) / 1000));
          setBriCountdownSec(rem);
          setBriTx((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'MENUNGGU_AKTIVASI',
                  issued_token: json.data!.issued_token ?? prev.issued_token,
                  activation_started_at: startedAt,
                  remainingSeconds: rem,
                }
              : prev
          );
          setPaymentNotice(
            `Sistem sedang memverifikasi pembayaran QRIS secara otomatis... Token aktif otomatis dalam ${rem} detik.`
          );
        } else if (json.data.status === 'EXPIRED') {
          setBriTx((prev) => (prev ? { ...prev, status: 'EXPIRED' } : prev));
          setPaymentNotice('Waktu pembayaran kode unik (30 menit) berakhir. Silakan buat QRIS baru.');
        } else {
          setPaymentNotice('Status saat ini: PENDING. Selesaikan transfer QRIS atau klik Konfirmasi ke WhatsApp Admin.');
        }
        return;
      }

      const res = await fetch(
        `/api/cpns/orders/${encodeURIComponent(activeOrder.merchantOrderId)}/status`,
        {
          headers: { Authorization: `Bearer ${sessionToken}` },
          cache: 'no-store',
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { transaction: CpnsTransaction; statusMessage: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setPaymentNotice(json.error || 'Gagal memeriksa status transaksi.');
        return;
      }
      setActiveOrder(json.data.transaction);
      setPaymentNotice(json.data.statusMessage);
      if (json.data.transaction.status === 'PAID' && json.data.transaction.token) {
        setTokenInput(json.data.transaction.token);
        void refreshProfile(sessionToken);
      }
    } catch {
      setPaymentNotice('Gagal memeriksa status ke server.');
    } finally {
      setStatusChecking(false);
    }
  };

  // Step 4 Handler: Validate Token & Start Exam
  const handleValidateToken = async (overrideToken?: string) => {
    if (!sessionToken) {
      setWizardStep(1);
      return;
    }
    const candidate = (overrideToken ?? tokenInput).trim().toUpperCase();
    if (!candidate) {
      setWizardError('Masukkan kode Token CPNS2026 terlebih dahulu.');
      return;
    }
    setWizardError(null);
    setTokenValidating(true);
    setValidatedTokenTx(null);

    try {
      const candidates = loadPendingCpnsOrders();
      const res = await fetch('/api/cpns/validate-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          token: candidate,
          orderId: manualCpnsOrderId.trim() || briTx?.id_transaksi || activeOrder?.merchantOrderId,
          pkg: activeOrder?.packageName,
          sku: activeOrder?.packageSku,
          p: briTx?.p || undefined,
          s: briTx?.s || undefined,
          candidates,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { valid: true; transaction: CpnsTransaction };
      };
      if (!res.ok || !json.ok || !json.data) {
        setWizardError(json.error || 'Token tidak valid atau bukan milik akun Anda.');
        return;
      }
      setTokenInput(json.data.transaction.token || candidate);
      setValidatedTokenTx(json.data.transaction);
    } catch (err) {
      setWizardError(err instanceof Error ? err.message : 'Gagal memvalidasi token.');
    } finally {
      setTokenValidating(false);
    }
  };

  const handleStartExam = async () => {
    if (!sessionToken || !validatedTokenTx?.token || !paktaAccepted) return;
    setWizardError(null);
    setStartingExam(true);

    try {
      const candidates = loadPendingCpnsOrders();
      const useVipBypass = Boolean(
        adminBypassToken &&
          (validatedTokenTx.paymentMethod === 'ADMIN' ||
            validatedTokenTx.token.startsWith('CPNS2026-VIP-'))
      );
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      };
      if (adminBypassToken) {
        headers['X-Admin-Bypass'] = `Bearer ${adminBypassToken}`;
      }
      const res = await fetch('/api/cpns/exam/start', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          token: validatedTokenTx.token,
          paktaAccepted: true,
          vipBypass: useVipBypass || undefined,
          packageSku: validatedTokenTx.packageSku,
          orderId:
            validatedTokenTx.merchantOrderId ||
            manualCpnsOrderId.trim() ||
            briTx?.id_transaksi ||
            activeOrder?.merchantOrderId,
          pkg: validatedTokenTx.packageName || activeOrder?.packageName,
          sku: validatedTokenTx.packageSku || activeOrder?.packageSku,
          p: briTx?.p || undefined,
          s: briTx?.s || undefined,
          candidates,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          sessionId: string;
          startedAt: string;
          expiresAt: string;
          durationSeconds: number;
          quotaRemaining: number;
          quotaTotal: number;
          questions: ClientExamQuestion[];
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setWizardError(json.error || 'Gagal memulai sesi ujian CAT.');
        return;
      }

      setExamSessionId(json.data.sessionId);
      setExamQuestions(json.data.questions);
      setExamAnswers({});
      setCurrentIndex(0);
      setSecondsLeft(json.data.durationSeconds || CPNS_EXAM_DURATION_SECONDS);
      setActiveQuotaInfo({
        remaining: json.data.quotaRemaining,
        total: json.data.quotaTotal,
      });
      setExamStartedLabel(
        new Date(json.data.startedAt).toLocaleString('id-ID', {
          dateStyle: 'short',
          timeStyle: 'short',
        })
      );
      setViolations(0);
      setViolationModalCount(null);
      setPrivacyShield(false);
      setShowDoubleConfirm(false);
      setDoubleConfirmChecked(false);
      setShowExitExamConfirm(false);
      setPhase('exam');
      void refreshProfile(sessionToken);

      document.documentElement.requestFullscreen?.().catch(() => {});
    } catch (err) {
      setWizardError(err instanceof Error ? err.message : 'Gagal memulai sesi ujian.');
    } finally {
      setStartingExam(false);
    }
  };

  // Answer selection during Exam + server persist
  const persistAnswerToServer = useCallback(
    async (questionId: string, displayKey: OptionLetter) => {
      if (!examSessionId || !sessionToken) return;
      try {
        await fetch('/api/cpns/exam/answer', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ sessionId: examSessionId, questionId, displayKey }),
        });
      } catch {
        // Final answers snapshot is also sent at submit
      }
    },
    [examSessionId, sessionToken]
  );

  const handleSelectAnswer = (questionId: string, displayKey: OptionLetter) => {
    setExamAnswers((prev) => ({ ...prev, [questionId]: displayKey }));
    void persistAnswerToServer(questionId, displayKey);
  };

  const handleSaveAndNext = () => {
    const q = examQuestions[currentIndex];
    if (q && examAnswers[q.id]) {
      void persistAnswerToServer(q.id, examAnswers[q.id]);
    }
    if (currentIndex < examQuestions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setDoubleConfirmChecked(false);
      setShowDoubleConfirm(true);
    }
  };

  const handleSkipQuestion = () => {
    if (currentIndex < examQuestions.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  };

  const paidActiveTokens = useMemo(
    () => userTransactions.filter((t) => t.status === 'PAID' && t.quotaRemaining > 0 && t.token),
    [userTransactions]
  );

  const currentQuestion = examQuestions[currentIndex] ?? null;
  const answeredCount = useMemo(() => Object.keys(examAnswers).length, [examAnswers]);
  const unansweredCount = Math.max(0, examQuestions.length - answeredCount);

  const subtestProgress = useMemo(() => {
    const groups: Record<SkdCategory, { total: number; answered: number; firstIdx: number }> = {
      TWK: { total: 0, answered: 0, firstIdx: 0 },
      TIU: { total: 0, answered: 0, firstIdx: 30 },
      TKP: { total: 0, answered: 0, firstIdx: 65 },
    };
    examQuestions.forEach((q, idx) => {
      if (groups[q.category].total === 0) {
        groups[q.category].firstIdx = idx;
      }
      groups[q.category].total += 1;
      if (examAnswers[q.id]) {
        groups[q.category].answered += 1;
      }
    });
    return groups;
  }, [examQuestions, examAnswers]);

  const watermarkText = useMemo(() => {
    if (!user) return 'SIPADU CAT CPNS 2026';
    return `${user.namaLengkap} · ${user.email} · ${user.whatsapp} · ${examStartedLabel || 'CAT 2026'}`;
  }, [user, examStartedLabel]);

  const filteredReviewItems = useMemo(() => {
    if (!examResults) return [];
    if (reviewFilter === 'ALL') return examResults.reviewItems;
    if (reviewFilter === 'INCORRECT') {
      return examResults.reviewItems.filter((r) => r.userPickedDisplayKey !== r.bestDisplayKey);
    }
    return examResults.reviewItems.filter((r) => r.category === reviewFilter);
  }, [examResults, reviewFilter]);

  const handleHeaderBack = () => {
    if (phase === 'exam') {
      setShowExitExamConfirm(true);
      return;
    }
    onBackToPortal();
  };

  return (
    <div
      className={`min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col relative ${
        phase === 'exam' ? 'select-none' : ''
      }`}
    >
      {/* Privacy Blackout Shield on Tab Loss / PrintScreen */}
      {phase === 'exam' && privacyShield && (
        <div
          className="fixed inset-0 z-[90] bg-black text-white flex flex-col items-center justify-center p-6 text-center gap-3"
          aria-live="assertive"
        >
          <ShieldAlert className="w-12 h-12 text-amber-400" />
          <p className="text-lg font-bold">Layar Ujian Dilindungi</p>
          <p className="text-xs text-slate-300 max-w-md">
            Sistem mendeteksi perpindahan fokus atau upaya tangkapan layar. Kembali fokus pada
            halaman ujian CAT CPNS 2026.
          </p>
        </div>
      )}

      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0B192C] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleHeaderBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={handleHeaderBack}
              className="hidden sm:inline-block text-sm font-extrabold tracking-tight text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
            >
              SIPADU
            </button>
            <span className="text-xs sm:text-sm font-bold text-slate-100 truncate">
              SIMULASI CAT SKD CPNS 2026
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {phase === 'exam' ? (
              <>
                {user && (
                  <div className="hidden md:flex flex-col text-right leading-tight">
                    <span className="text-xs font-bold text-white truncate max-w-[160px]">
                      {user.namaLengkap}
                    </span>
                    <span className="text-[10px] font-mono text-[#D4AF37] tabular-nums">
                      Sisa Kuota: {activeQuotaInfo.remaining}x
                    </span>
                  </div>
                )}
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-bold tabular-nums ${
                    secondsLeft <= 180
                      ? 'bg-red-600/30 border-red-400 text-red-100'
                      : secondsLeft <= 600
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                        : 'bg-[#059669]/25 border-[#059669] text-emerald-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{formatHms(secondsLeft)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDoubleConfirmChecked(false);
                    setShowDoubleConfirm(true);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap"
                >
                  Selesai SKD
                </button>
              </>
            ) : (
              <>
                {user && (
                  <div className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-200">
                    <UserCheck className="w-3.5 h-3.5 text-[#059669]" />
                    <span className="font-semibold truncate max-w-[140px]">
                      {user.namaLengkap}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onOpenTokenValidation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>Cek Token</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
        {/* ======================== WIZARD 4-STEP FLOW ======================== */}
        {phase === 'wizard' && (
          <div className="space-y-6">
            {/* Hero & Official Statements */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-[0_12px_36px_-14px_rgba(11,25,44,0.08)] space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2 max-w-3xl">
                  <p className="text-xs font-bold text-[#059669] uppercase tracking-wide">
                    Computer Assisted Test (CAT) SKD BKN · PermenPANRB No. 6 Tahun 2024
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C]">
                    Simulasi Try Out CAT SKD CPNS 2026 (110 Soal · 100 Menit)
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {CPNS_OFFICIAL_PURPOSE}
                  </p>
                </div>

                {user && (
                  <div className="shrink-0 bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 text-xs space-y-1 min-w-[240px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0B192C]">Akun &amp; Formasi Terkunci</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSessionToken(null);
                          setUser(null);
                          setUserTransactions([]);
                          setActiveOrder(null);
                          setValidatedTokenTx(null);
                          setWizardStep(1);
                          setWizardError(null);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Ganti Akun</span>
                      </button>
                    </div>
                    <p className="font-semibold text-slate-900 truncate">{user.namaLengkap}</p>
                    <p className="text-slate-600 truncate">
                      {user.jabatan || resolvedSelectedJabatan} · {user.jenjang || authJenjang}
                    </p>
                    <p className="font-mono text-slate-600">{user.whatsapp}</p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 leading-relaxed flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Disclaimer Resmi:</strong> {CPNS_OFFICIAL_DISCLAIMER}
                </span>
              </div>
            </section>

            {/* Strict Sequential 4-Step Progress Bar */}
            <nav aria-label="Tahapan Akses Simulasi CAT" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                { num: 1 as const, label: '1. Akun Peserta', unlocked: true },
                { num: 2 as const, label: '2. Pilih Paket', unlocked: Boolean(sessionToken) },
                {
                  num: 3 as const,
                  label: '3. Pembayaran',
                  unlocked: Boolean(sessionToken && activeOrder),
                },
                {
                  num: 4 as const,
                  label: '4. Token & Pakta',
                  unlocked: Boolean(
                    sessionToken &&
                      (paidActiveTokens.length > 0 || activeOrder?.status === 'PAID')
                  ),
                },
              ].map((st) => {
                const isActive = wizardStep === st.num;
                const isDone = wizardStep > st.num && st.unlocked;
                return (
                  <button
                    key={st.num}
                    type="button"
                    disabled={!st.unlocked}
                    onClick={() => {
                      if (st.unlocked) {
                        setWizardError(null);
                        setWizardStep(st.num);
                      }
                    }}
                    className={`px-3.5 py-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : isDone
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          : st.unlocked
                            ? 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                            : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    <span className="truncate">{st.label}</span>
                    {!st.unlocked ? (
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                    ) : isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {isVipAdminBypass && (
              <section
                aria-label="Kontrol VIP Ruang Admin"
                className="rounded-2xl border border-[#D4AF37] bg-amber-50/70 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-extrabold text-[#0B192C]">
                      Mode VIP Ruang Admin Aktif · Semua Paket Try Out CPNS Terbuka Tanpa Bayar
                    </p>
                    <p className="text-xs text-slate-700">
                      Pilih paket di bawah ini untuk langsung melompati pembayaran QRIS dan membuka
                      110 soal CAT.
                    </p>
                  </div>
                  {onBackToRuangAdmin && (
                    <button
                      type="button"
                      onClick={onBackToRuangAdmin}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0B192C] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Ruang Admin</span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {packages.map((pkg) => (
                    <button
                      key={pkg.sku}
                      type="button"
                      disabled={vipQuickLoading !== null}
                      onClick={() => void handleVipSelectPackage(pkg.sku)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      {vipQuickLoading === pkg.sku ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
                      )}
                      <span>
                        Buka {pkg.name} ({pkg.quota}x) · Gratis VIP
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {wizardError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>{wizardError}</span>
              </div>
            )}

            {/* STEP 1: REGISTRASI / LOGIN PESERTA */}
            {wizardStep === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={(e) => void handleAuthSubmit(e)}
                  className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0B192C]">
                      Langkah 1: Registrasi / Masuk Akun Peserta
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Identitas Anda akan dikunci secara permanen pada token ujian dan watermark
                      layar (anti-joki &amp; anti-berbagi token).
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Lengkap (Sesuai KTP)
                      </label>
                      <input
                        type="text"
                        required
                        value={authNama}
                        onChange={(e) => setAuthNama(e.target.value)}
                        placeholder="Contoh: Siti Rahmawati"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Email Aktif
                        </label>
                        <input
                          type="email"
                          required
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          placeholder="nama@email.com"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nomor WhatsApp Aktif
                        </label>
                        <input
                          type="tel"
                          required
                          value={authWhatsapp}
                          onChange={(e) => setAuthWhatsapp(e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                      <div className="sm:col-span-8">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Jabatan Formasi Dilamar (Otomatis Terkunci untuk SKB)
                        </label>
                        <select
                          value={authJabatanPreset}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAuthJabatanPreset(val);
                            if (val !== '__CUSTOM__') {
                              const found = SKB_KISI_KISI_CATALOG.find(
                                (item) => item.namaJabatan === val
                              );
                              if (found) {
                                setAuthJenjang(found.jenjang);
                              }
                            }
                          }}
                          className="w-full px-3.5 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B192C]"
                        >
                          {SKB_KISI_KISI_CATALOG.map((item) => (
                            <option key={item.id} value={item.namaJabatan}>
                              {item.namaJabatan} ({item.rumpun})
                            </option>
                          ))}
                          <option value="__CUSTOM__">Jabatan Lainnya (Tulis Manual...)</option>
                        </select>
                        {authJabatanPreset === '__CUSTOM__' && (
                          <input
                            type="text"
                            required
                            value={authCustomJabatan}
                            onChange={(e) => setAuthCustomJabatan(e.target.value)}
                            placeholder="Contoh: Apoteker Ahli Pertama / Penyuluh Pertanian"
                            className="mt-2 w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                          />
                        )}
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Jenjang Jabatan
                        </label>
                        <select
                          value={authJenjang}
                          onChange={(e) => setAuthJenjang(e.target.value as SkbJenjang)}
                          className="w-full px-3.5 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B192C]"
                        >
                          {SKB_JENJANG_OPTIONS.map((j) => (
                            <option key={j} value={j}>
                              {j}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors disabled:opacity-60"
                  >
                    {authLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memproses Akun Peserta...</span>
                      </>
                    ) : (
                      <span>Kunci Identitas &amp; Lanjut ke Pilih Paket →</span>
                    )}
                  </button>
                </form>

                {/* Komposisi SKD Card */}
                <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-extrabold text-[#0B192C]">
                    Struktur Resmi 110 Soal SKD (100 Menit)
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    {(['TWK', 'TIU', 'TKP'] as const).map((cat) => {
                      const meta = SKD_PASSING_GRADES[cat];
                      return (
                        <div
                          key={cat}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-bold text-[#0B192C]">{meta.label}</p>
                            <p className="text-slate-600">{meta.itemCountFull} Soal HOTS</p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="font-bold text-[#059669]">PG ≥ {meta.passingGrade}</p>
                            <p className="text-slate-500">Maks {meta.maxScore}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </aside>
              </div>
            )}

            {/* STEP 2: PILIH PAKET + TOKEN AKTIF EXISTING */}
            {wizardStep === 2 && sessionToken && (
              <div className="space-y-6">
                {paidActiveTokens.length > 0 && (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-emerald-950">
                          Token Aktif Tersedia di Akun Anda
                        </h2>
                        <p className="text-xs text-emerald-800">
                          Anda sudah memiliki token berkuota aktif. Pilih salah satu untuk langsung
                          masuk ke Langkah 4 (Validasi Token &amp; Pakta Integritas).
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {paidActiveTokens.map((tx) => (
                        <div
                          key={tx.merchantOrderId}
                          className="bg-white border border-emerald-200 rounded-xl p-4 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 text-xs space-y-0.5">
                            <p className="font-mono font-extrabold text-[#0B192C] text-sm">
                              {tx.token}
                            </p>
                            <p className="font-semibold text-slate-700 truncate">
                              {tx.packageName}
                            </p>
                            <p className="text-[#059669] font-bold font-mono tabular-nums">
                              Sisa Kuota: {tx.quotaRemaining} / {tx.quotaTotal} percobaan
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setTokenInput(tx.token || '');
                              setWizardStep(4);
                              void handleValidateToken(tx.token || '');
                            }}
                            className="px-3.5 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg whitespace-nowrap shrink-0"
                          >
                            Gunakan Token →
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#0B192C]">
                        Langkah 2: Pilih Paket Simulasi CAT CPNS 2026
                      </h2>
                      <p className="text-xs text-slate-600">
                        Setiap paket membuka 110 soal HOTS teracak Fisher-Yates dengan timer BKN
                        01:40:00 dan analisis kelulusan resmi.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWizardStep(1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Langkah 1</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {packages.map((pkg) => {
                      const highlighted = pkg.sku === 'CPNS_HEMAT';
                      return (
                        <article
                          key={pkg.sku}
                          className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 ${
                            highlighted
                              ? 'border-[#059669] bg-emerald-50/40 shadow-[0_12px_32px_-12px_rgba(5,150,105,0.22)]'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs font-mono font-bold">
                              <span className="text-[#1D4ED8]">{pkg.quota}x PERCOBAAN</span>
                              {highlighted && (
                                <span className="text-[#059669]">PALING HEMAT</span>
                              )}
                            </div>
                            <h3 className="text-base font-extrabold text-[#0B192C]">{pkg.name}</h3>
                            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0B192C]">
                              {formatRupiah(pkg.amount)}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {pkg.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={orderLoading || vipQuickLoading !== null}
                            onClick={() => void handleSelectPackage(pkg.sku)}
                            className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-colors disabled:opacity-60 ${
                              highlighted
                                ? 'bg-[#059669] hover:bg-emerald-700 text-white'
                                : 'bg-[#0B192C] hover:bg-[#162D4D] text-white'
                            }`}
                          >
                            <ShoppingBag className="w-4 h-4 shrink-0" />
                            <span>
                              {isVipAdminBypass
                                ? vipQuickLoading === pkg.sku
                                  ? 'Membuka Mode VIP...'
                                  : 'Buka Paket Ini (Mode VIP Gratis) →'
                                : orderLoading
                                  ? 'Membuat Order...'
                                  : 'Pilih Paket & Bayar →'}
                            </span>
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: PEMBAYARAN TUNGGAL QRIS DINAMIS BRIMERCHANT */}
            {wizardStep === 3 && sessionToken && activeOrder && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0B192C]">
                      Langkah 3: Pembayaran Paket Try Out CPNS (QRIS Dinamis BRImerchant)
                    </h2>
                    <p className="text-xs text-slate-600 font-mono">
                      Order ID: <strong>{activeOrder.merchantOrderId}</strong> ·{' '}
                      {activeOrder.packageName} ·{' '}
                      <strong>{formatRupiah(activeOrder.amount)}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Ganti Paket</span>
                  </button>
                </div>

                {activeOrder.status === 'PAID' && activeOrder.token ? (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-7 h-7 text-[#059669] shrink-0" />
                      <div className="space-y-1">
                        <h3 className="text-base font-extrabold text-emerald-950">
                          Pembayaran Terverifikasi LUNAS (PAID)!
                        </h3>
                        <p className="text-xs text-emerald-900">
                          Token resmi telah diterbitkan dan terikat khusus pada akun{' '}
                          <strong>{user?.email}</strong> ({activeOrder.quotaRemaining}x kuota
                          percobaan).
                        </p>
                      </div>
                    </div>

                    <div className="bg-white border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500">
                          KODE TOKEN UJIAN ANDA:
                        </p>
                        <p className="text-lg sm:text-xl font-mono font-extrabold text-[#0B192C] tracking-wider break-all">
                          {activeOrder.token}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTokenInput(activeOrder.token || '');
                          setWizardStep(4);
                          void handleValidateToken(activeOrder.token || '');
                        }}
                        className="min-h-[42px] px-5 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
                      >
                        Mulai Ujian Sekarang →
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paymentNotice && (
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-800">
                        {paymentNotice}
                      </div>
                    )}

                    {briError && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs text-amber-950 space-y-2.5">
                        <p className="font-medium leading-relaxed">
                          Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin
                          via WhatsApp.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={briLoading}
                            onClick={() => void handleCreateBriQris()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${briLoading ? 'animate-spin' : ''}`} />
                            <span>Coba Ulang</span>
                          </button>
                          <a
                            href={getWhatsAppSupportPath(
                              `Halo Admin SIPADU, mohon bantuan pembayaran QRIS Try Out CAT CPNS.\nOrder ID: ${activeOrder.merchantOrderId}\nPaket: ${activeOrder.packageName}\nNama: ${user?.namaLengkap}\nEmail: ${user?.email}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Hubungi Admin via WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    )}

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4">
                      {briLoading || (!briTx && !briError) ? (
                        <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
                          <Loader2 className="w-8 h-8 animate-spin text-[#059669]" />
                          <p className="text-xs font-medium text-slate-700">
                            Menyiapkan Barcode QRIS Dinamis BRImerchant dengan kode unik otomatis...
                          </p>
                        </div>
                      ) : briTx ? (
                        <div className="flex flex-col md:flex-row items-center gap-6">
                          {briQrDataUrl && (
                            <div className="p-3 bg-white rounded-xl border border-emerald-300 shadow-xs shrink-0 text-center">
                              <img
                                src={briQrDataUrl}
                                alt={`QRIS Dinamis ${formatRupiah(briTx.total_bayar)}`}
                                className="w-48 h-48 object-contain"
                              />
                              <p className="text-[10px] font-mono font-bold text-[#059669] mt-1">
                                {briTx.merchantLabel || 'QRIS DINAMIS BRIMERCHANT'}
                              </p>
                            </div>
                          )}

                          <div className="space-y-3 text-xs flex-1">
                            <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-1">
                              <div className="flex justify-between text-slate-600 font-mono">
                                <span>Harga Paket:</span>
                                <span>{formatRupiah(briTx.harga_dasar)}</span>
                              </div>
                              {briTx.kode_unik > 0 && (
                                <div className="flex justify-between text-slate-600 font-mono">
                                  <span>Kode Unik 3 Digit:</span>
                                  <span>+{briTx.kode_unik}</span>
                                </div>
                              )}
                              <div className="flex justify-between text-sm font-extrabold text-[#0B192C] font-mono pt-1 border-t border-slate-100">
                                <span>TOTAL BAYAR TEPAT:</span>
                                <span className="text-[#059669]">
                                  {formatRupiah(briTx.total_bayar)}
                                </span>
                              </div>
                            </div>

                            <p className="font-semibold text-[#0B192C] leading-relaxed">
                              Nominal <strong>{formatRupiah(briTx.total_bayar)}</strong> sudah
                              terisi otomatis saat Anda scan QRIS ini — cukup scan dan konfirmasi
                              PIN tanpa perlu mengetik angka.
                            </p>
                            <p className="text-slate-700 leading-relaxed">
                              Silakan scan QRIS di samping menggunakan BRImerchant, BRImo, DANA,
                              GoPay, OVO, ShopeePay, atau Mobile Banking dan bayar TEPAT sebesar{' '}
                              <strong>{formatRupiah(briTx.total_bayar)}</strong> lalu klik tombol{' '}
                              <strong>Saya Sudah Transfer</strong> di bawah ini.
                            </p>
                            <p className="text-[11px] font-mono text-slate-500">
                              ID Transaksi: {briTx.id_transaksi} · Pembeli: {user?.namaLengkap} (
                              {user?.whatsapp})
                            </p>

                            {briTx.status === 'DIBATALKAN' ? (
                              <div className="rounded-xl border border-red-300 bg-red-50 p-3.5 space-y-2 text-xs text-red-950">
                                <div className="flex items-center gap-2 font-extrabold text-red-900">
                                  <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" />
                                  <span>Status: DIBATALKAN ADMIN</span>
                                </div>
                                <p>
                                  Token untuk transaksi ini dibatalkan oleh Admin karena dana transfer
                                  tidak masuk ke BRImerchant. Silakan buat pesanan baru atau hubungi Admin.
                                </p>
                              </div>
                            ) : briTx.status === 'MENUNGGU_AKTIVASI' ||
                              briTx.status === 'MENUNGGU_KONFIRMASI' ? (
                              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-2 font-extrabold text-[#0B192C]">
                                    <Loader2 className="w-4 h-4 animate-spin text-[#059669] shrink-0" />
                                    <span>
                                      Sistem sedang memverifikasi pembayaran QRIS secara otomatis...
                                    </span>
                                  </span>
                                  <span className="font-mono font-bold text-[#059669]">
                                    {formatRupiah(briTx.total_bayar)}
                                  </span>
                                </div>

                                <div className="rounded-lg bg-white border border-emerald-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                                    <Clock className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                                    <span>Status: MENUNGGU AKTIVASI</span>
                                  </span>
                                  <span className="font-mono font-extrabold text-[#0B192C] tabular-nums">
                                    {briCountdownSec > 0
                                      ? `Aktif otomatis dalam ${briCountdownSec} detik`
                                      : 'Mengaktifkan token otomatis...'}
                                  </span>
                                </div>

                                {briTx.issued_token && (
                                  <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-center">
                                    <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                      Kode Token Ujian Anda (Segera Aktif Otomatis)
                                    </p>
                                    <p className="font-mono text-sm font-extrabold text-[#0B192C] tracking-wider mt-0.5">
                                      {briTx.issued_token}
                                    </p>
                                  </div>
                                )}

                                <p className="text-[11px] text-emerald-950">
                                  Token aktif otomatis setelah 30 detik (berlaku selamanya), atau Admin
                                  dapat mengaktifkan seketika via 1-klik tautan WhatsApp.
                                </p>
                                <a
                                  href={getWhatsAppSupportPath(
                                    [
                                      'Halo Admin SIPADU, saya sudah transfer QRIS:',
                                      `- Paket: ${activeOrder.packageName}`,
                                      `- Nominal: ${formatRupiah(briTx.total_bayar)}`,
                                      `- Email/WA: ${[user?.email, user?.whatsapp].filter(Boolean).join(' / ') || user?.namaLengkap || '-'}`,
                                      '',
                                      ...(briTx.p && briTx.s
                                        ? [
                                            'Klik link berikut untuk mengaktifkan token secara otomatis:',
                                            `${APP_DOMAIN_URL}/api/approve?p=${encodeURIComponent(briTx.p)}&s=${encodeURIComponent(briTx.s)}`,
                                          ]
                                        : briTx.approve_token
                                          ? [
                                              'Klik link berikut untuk mengaktifkan token secara otomatis:',
                                              `${APP_DOMAIN_URL}/api/approve?id=${encodeURIComponent(briTx.id_transaksi)}&key=${encodeURIComponent(briTx.approve_token)}`,
                                            ]
                                          : [`ID Transaksi: ${briTx.id_transaksi}`]),
                                      ...(briTx.revokeSig
                                        ? [
                                            '',
                                            'Klik di sini HANYA jika dana tidak masuk ke BRImerchant:',
                                            `${APP_DOMAIN_URL}/api/revoke?id=${encodeURIComponent(briTx.id_transaksi)}&s=${encodeURIComponent(briTx.revokeSig)}`,
                                          ]
                                        : []),
                                    ].join('\n')
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => void handleConfirmCpnsTransfer(true)}
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                  <span>Kirim Ulang Konfirmasi ke WhatsApp Admin</span>
                                </a>
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-2.5 pt-1">
                                <button
                                  type="button"
                                  disabled={confirmingBriTransfer}
                                  onClick={() => void handleConfirmCpnsTransfer(false)}
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg disabled:opacity-60"
                                >
                                  {confirmingBriTransfer ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                                  )}
                                  <span>
                                    {confirmingBriTransfer
                                      ? 'Mencatat...'
                                      : 'Saya Sudah Transfer'}
                                  </span>
                                </button>
                                <a
                                  href={getWhatsAppSupportPath(
                                    [
                                      'Halo Admin SIPADU, saya sudah transfer QRIS:',
                                      `- Paket: ${activeOrder.packageName}`,
                                      `- Nominal: ${formatRupiah(briTx.total_bayar)}`,
                                      `- Email/WA: ${[user?.email, user?.whatsapp].filter(Boolean).join(' / ') || user?.namaLengkap || '-'}`,
                                      '',
                                      ...(briTx.p && briTx.s
                                        ? [
                                            'Klik link berikut untuk mengaktifkan token secara otomatis:',
                                            `${APP_DOMAIN_URL}/api/approve?p=${encodeURIComponent(briTx.p)}&s=${encodeURIComponent(briTx.s)}`,
                                          ]
                                        : briTx.approve_token
                                          ? [
                                              'Klik link berikut untuk mengaktifkan token secara otomatis:',
                                              `${APP_DOMAIN_URL}/api/approve?id=${encodeURIComponent(briTx.id_transaksi)}&key=${encodeURIComponent(briTx.approve_token)}`,
                                            ]
                                          : [`ID Transaksi: ${briTx.id_transaksi}`]),
                                      ...(briTx.revokeSig
                                        ? [
                                            '',
                                            'Klik di sini HANYA jika dana tidak masuk ke BRImerchant:',
                                            `${APP_DOMAIN_URL}/api/revoke?id=${encodeURIComponent(briTx.id_transaksi)}&s=${encodeURIComponent(briTx.revokeSig)}`,
                                          ]
                                        : []),
                                    ].join('\n')
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => void handleConfirmCpnsTransfer(true)}
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>Konfirmasi ke WhatsApp Admin</span>
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <a
                          href={getWhatsAppSupportPath(
                            `Halo Admin SIPADU, saya butuh bantuan pembayaran Try Out CAT CPNS (${activeOrder.merchantOrderId}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#059669] bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Hubungi WhatsApp Admin</span>
                        </a>
                        <button
                          type="button"
                          disabled={statusChecking}
                          onClick={() => void handleManualStatusRefresh()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${statusChecking ? 'animate-spin' : ''}`} />
                          <span>Cek Status</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWizardStep(4)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Sudah Punya Token? Validasi di Langkah 4 →</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: VALIDASI TOKEN & PAKTA INTEGRITAS */}
            {wizardStep === 4 && sessionToken && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#0B192C]">
                      Langkah 4: Validasi Token Resmi
                    </h2>
                    <button
                      type="button"
                      onClick={() => setWizardStep(activeOrder ? 3 : 2)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0B192C]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">
                    Token bersifat privat untuk akun <strong>{user?.email}</strong> selama kuota
                    percobaan masih tersedia dan berlaku tanpa batas waktu kadaluarsa.
                  </p>

                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={tokenInput}
                        onChange={(e) => {
                          setTokenInput(e.target.value.toUpperCase());
                          setValidatedTokenTx(null);
                        }}
                        placeholder="CPNS2026-XXXXXXXX"
                        className="flex-1 px-3.5 py-2.5 text-sm font-mono font-bold uppercase border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B192C]"
                      />
                      <button
                        type="button"
                        disabled={tokenValidating}
                        onClick={() => void handleValidateToken()}
                        className="px-4 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl whitespace-nowrap disabled:opacity-60"
                      >
                        {tokenValidating ? 'Memeriksa...' : 'Validasi Token'}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={manualCpnsOrderId}
                      onChange={(e) => {
                        setManualCpnsOrderId(e.target.value.trim());
                        setValidatedTokenTx(null);
                      }}
                      placeholder="Order ID BRI-... (opsional, isi jika verifikasi dari perangkat berbeda)"
                      className="w-full px-3.5 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#0B192C]"
                    />
                  </div>

                  {validatedTokenTx && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-1.5 text-xs text-emerald-950">
                      <p className="font-extrabold inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                        <span>Token Terverifikasi &amp; Siap Digunakan</span>
                      </p>
                      <p>
                        Paket: <strong>{validatedTokenTx.packageName}</strong>
                      </p>
                      <p className="font-mono font-bold tabular-nums">
                        Sisa Kuota Sebelum Mulai: {validatedTokenTx.quotaRemaining} /{' '}
                        {validatedTokenTx.quotaTotal}x
                      </p>
                      <p className="text-[11px] text-emerald-800">
                        Menekan &ldquo;Mulai Ujian&rdquo; akan memotong kuota sebanyak 1x dan
                        mengacak 110 soal beserta opsi jawaban secara unik.
                      </p>
                    </div>
                  )}
                </div>

                {/* PAKTA INTEGRITAS & START BUTTON */}
                <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-[#0B192C]">
                    <FileCheck2 className="w-5 h-5 text-[#059669]" />
                    <h2 className="text-lg font-extrabold">Pakta Integritas &amp; Tata Tertib</h2>
                  </div>

                  <ol className="text-xs text-slate-700 space-y-2 list-decimal pl-4 leading-relaxed">
                    <li>
                      Simulasi terdiri dari <strong>110 soal HOTS</strong> (30 TWK, 35 TIU, 45 TKP)
                      dengan batas waktu otomatis <strong>01:40:00 (100 menit)</strong>.
                    </li>
                    <li>
                      Selama ujian berlangsung, sistem mengaktifkan <strong>Mode Fokus Ketat</strong>{' '}
                      (layar penuh, blokir klik kanan/salin/devtools, dan watermark identitas).
                    </li>
                    <li>
                      Dilarang berpindah tab atau keluar jendela ujian. Pelanggaran ke-1 dan ke-2
                      diberi peringatan; <strong>pelanggaran ke-3 ujian otomatis dihentikan dan dinilai</strong>.
                    </li>
                    <li>
                      Penilaian mengikuti ambang batas resmi BKN PermenPANRB No. 6/2024 (TWK ≥ 65,
                      TIU ≥ 80, TKP ≥ 166).
                    </li>
                  </ol>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-[#F8FAFC] cursor-pointer text-xs text-slate-800">
                    <input
                      type="checkbox"
                      checked={paktaAccepted}
                      onChange={(e) => setPaktaAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-slate-400 text-[#059669] focus:ring-[#059669]"
                    />
                    <span className="font-semibold">
                      Saya telah membaca dan menyetujui Pakta Integritas &amp; Tata Tertib Ujian
                      Simulasi CAT CPNS 2026 serta siap mengerjakan secara jujur dan mandiri.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!validatedTokenTx || !paktaAccepted || startingExam}
                    onClick={() => void handleStartExam()}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl shadow-[0_10px_28px_-8px_rgba(5,150,105,0.4)] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {startingExam ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyiapkan 110 Soal Acak...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>Mulai Ujian Sekarang (100 Menit)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================== ACTIVE CAT EXAM ROOM (70/30) ======================== */}
        {phase === 'exam' && currentQuestion && (
          <div className="relative">
            {/* Dynamic Diagonal Identity Watermark */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none fixed inset-0 z-20 overflow-hidden opacity-[0.055] flex flex-wrap items-center justify-around gap-12 -rotate-24 scale-125"
            >
              {Array.from({ length: 12 }).map((_, idx) => (
                <span
                  key={idx}
                  className="text-sm font-mono font-bold text-[#0B192C] whitespace-nowrap"
                >
                  {watermarkText}
                </span>
              ))}
            </div>

            <div className="relative z-30 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 70% (8 cols): Question + Figural SVG + Options */}
              <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-[0_12px_36px_-14px_rgba(11,25,44,0.1)] space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#0B192C] text-white text-[11px] font-bold font-mono">
                      {currentQuestion.category}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-[#1D4ED8] font-mono tabular-nums">
                      Soal {currentIndex + 1} dari {examQuestions.length}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {currentQuestion.topic}
                  </span>
                </div>

                {violations > 0 && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-[11px] font-bold text-amber-950 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                      <span>Catatan Pelanggaran Fokus Tercatat</span>
                    </span>
                    <span className="font-mono tabular-nums">{violations} / 3</span>
                  </div>
                )}

                <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed whitespace-pre-line">
                  {currentQuestion.question}
                </p>

                {currentQuestion.figural && (
                  <FiguralSvgDiagram
                    spec={currentQuestion.figural}
                    questionId={currentQuestion.id}
                    optionOrder={currentQuestion.optionOrder}
                  />
                )}

                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt) => {
                    const selected = examAnswers[currentQuestion.id] === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleSelectAnswer(currentQuestion.id, opt.key)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-colors flex items-start gap-3 ${
                          selected
                            ? 'border-[#059669] bg-emerald-50 text-[#0B192C] font-semibold'
                            : 'border-slate-200 hover:border-[#1D4ED8] hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                            selected
                              ? 'bg-[#059669] text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="leading-relaxed pt-0.5">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Sebelumnya</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIndex >= examQuestions.length - 1}
                      onClick={handleSkipQuestion}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-40"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Lewatkan</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveAndNext}
                      className="px-4 py-2 text-xs font-bold text-white bg-[#1D4ED8] hover:bg-blue-800 rounded-lg transition-colors"
                    >
                      {currentIndex < examQuestions.length - 1
                        ? 'Simpan & Lanjutkan →'
                        : 'Selesai SKD →'}
                    </button>
                  </div>
                </div>
              </section>

              {/* Right 30% (4 cols): Subtest Status + 1-110 Navigation Grid */}
              <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-[0_8px_24px_-14px_rgba(11,25,44,0.08)]">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#0B192C]">
                  <span>Navigasi 110 Soal CAT</span>
                  <span className="font-mono tabular-nums text-[#059669]">
                    {answeredCount}/{examQuestions.length} Dijawab
                  </span>
                </div>

                {/* Quick Subtest Jumpers */}
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {(['TWK', 'TIU', 'TKP'] as const).map((cat) => {
                    const info = subtestProgress[cat];
                    const active = currentQuestion.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCurrentIndex(info.firstIdx)}
                        className={`rounded-lg border px-2 py-1.5 text-center font-mono transition-colors ${
                          active
                            ? 'bg-[#0B192C] text-white border-[#0B192C] font-bold'
                            : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-bold">{cat}</span>
                        <span className="tabular-nums text-[10px] opacity-85">
                          {info.answered}/{info.total}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 1-110 Grid */}
                <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-6 xl:grid-cols-10 gap-1.5 max-h-[340px] overflow-y-auto p-1">
                  {examQuestions.map((q, idx) => {
                    const isAnswered = Boolean(examAnswers[q.id]);
                    const isCurrent = idx === currentIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`h-8 rounded font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          isCurrent
                            ? 'bg-[#0B192C] text-white ring-2 ring-[#D4AF37]'
                            : isAnswered
                              ? 'bg-[#059669] text-white'
                              : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-[#059669]" /> Dijawab ({answeredCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-red-600" /> Belum ({unansweredCount})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDoubleConfirmChecked(false);
                    setShowDoubleConfirm(true);
                  }}
                  className="w-full py-2.5 text-xs font-extrabold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors"
                >
                  Selesai SKD &amp; Hitung Nilai
                </button>
              </aside>
            </div>
          </div>
        )}

        {/* ======================== RESULTS & PROTECTED REVIEW ======================== */}
        {phase === 'results' && examResults && (
          <div className="space-y-6">
            {/* Official Status Banner */}
            <section
              className={`rounded-2xl p-6 sm:p-8 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 ${
                examResults.resultSummary.passedAll ? 'bg-[#064E3B]' : 'bg-[#0B192C]'
              }`}
            >
              <div className="space-y-2.5 max-w-2xl">
                <p className="text-xs font-bold text-[#D4AF37] uppercase tracking-wide">
                  Hasil Resmi Simulasi CAT SKD CPNS 2026 · PermenPANRB No. 6/2024
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl sm:text-3xl font-extrabold">
                    {examResults.resultSummary.passedAll
                      ? 'LULUS PASSING GRADE SKD'
                      : 'TIDAK LULUS PASSING GRADE SKD'}
                  </h2>
                </div>
                {examResults.terminatedByViolation && (
                  <p className="text-xs font-bold text-amber-300 bg-black/30 rounded-lg px-3 py-2 inline-block">
                    Ujian dihentikan otomatis karena batas pelanggaran fokus (3/3) tercapai.
                  </p>
                )}
                <p className="text-xs text-slate-200 leading-relaxed">{CPNS_OFFICIAL_PURPOSE}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {examResults.quotaRemaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaktaAccepted(false);
                      setValidatedTokenTx(null);
                      setPhase('wizard');
                      setWizardStep(4);
                      if (tokenInput) {
                        void handleValidateToken(tokenInput);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-400 rounded-xl transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ulangi Ujian (Sisa Kuota {examResults.quotaRemaining}x)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveOrder(null);
                    setValidatedTokenTx(null);
                    setPaktaAccepted(false);
                    setPhase('wizard');
                    setWizardStep(2);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Beli Paket Baru</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToPortal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Portal SIPADU</span>
                </button>
              </div>
            </section>

            {/* 4 Score Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                <p className="text-xs font-bold text-slate-500">TOTAL SKOR SKD</p>
                <p className="text-3xl font-extrabold font-mono tabular-nums text-[#0B192C]">
                  {examResults.resultSummary.totalScore}
                  <span className="text-sm font-semibold text-slate-400">
                    {' '}
                    / {CPNS_TOTAL_MAX_SCORE}
                  </span>
                </p>
                <p className="text-xs font-semibold text-slate-600">
                  Peserta: {user?.namaLengkap || '—'}
                </p>
              </div>

              {examResults.resultSummary.categories.map((cat) => (
                <div
                  key={cat.category}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#0B192C]">{cat.category}</span>
                    <span className={cat.passed ? 'text-[#059669]' : 'text-red-700'}>
                      {cat.passed ? 'LULUS PG' : 'TIDAK LULUS PG'}
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold font-mono tabular-nums text-[#0B192C]">
                    {cat.rawScore}
                    <span className="text-sm font-semibold text-slate-400">
                      {' '}
                      / {cat.maxPossible}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 font-mono tabular-nums">
                    Ambang Batas: ≥ {cat.passingGrade} · Terjawab {cat.answeredCount}/
                    {cat.questionCount}
                  </p>
                </div>
              ))}
            </section>

            {/* Ruang SKB Access Card — Always visible after Selesai SKD regardless of Passing Grade */}
            {(() => {
              const displaySkbToken =
                examResults.skbToken || examResults.skbGraduationToken || '';
              const lockedJabatan = user?.jabatan || resolvedSelectedJabatan;
              const lockedJenjang =
                user?.jenjang ||
                authJenjang ||
                inferCustomJabatanKisiKisi(lockedJabatan).jenjang;
              return (
                <section className="rounded-2xl bg-white border-2 border-[#059669]/45 p-6 space-y-5 shadow-[0_14px_32px_-16px_rgba(5,150,105,0.22)]">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#059669] uppercase tracking-wide">
                        Tahap Lanjutan · Simulasi CAT SKB CPNS (AI Adaptif)
                      </p>
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#0B192C]">
                        {examResults.resultSummary.passedAll
                          ? 'Lulus Passing Grade SKD · Lanjutkan ke Ruang SKB'
                          : 'Simulasi SKD Selesai · Tetap Dapat Masuk ke Ruang SKB'}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {examResults.resultSummary.passedAll
                          ? 'Skor SKD Anda memenuhi Passing Grade (TWK ≥ 65, TIU ≥ 80, TKP ≥ 166). Jabatan dan jenjang dari pendaftaran awal sudah terkunci otomatis untuk ruang ujian SKB.'
                          : 'Skor SKD belum mencapai Passing Grade BKN, namun ruang latihan Simulasi CAT SKB tetap terbuka agar Anda bisa berlatih sesuai jabatan dan jenjang yang sudah terkunci.'}
                      </p>
                    </div>

                    {onProceedToSkb && (
                      <button
                        type="button"
                        onClick={() => {
                          saveCpnsParticipantSession({
                            namaPeserta: user?.namaLengkap || authNama || 'Peserta CPNS',
                            email: user?.email || authEmail || undefined,
                            whatsapp: user?.whatsapp || authWhatsapp || undefined,
                            jabatan: lockedJabatan,
                            jenjang: lockedJenjang,
                            targetSoal: skbTargetSoal,
                            skdCompleted: true,
                            skdPassed: examResults.resultSummary.passedAll,
                            skdSessionId: examResults.sessionId,
                            skbToken: displaySkbToken || undefined,
                            skbTokenProof: examResults.skbTokenProof,
                            skbGraduationToken: examResults.skbGraduationToken,
                          });
                          onProceedToSkb(displaySkbToken);
                        }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Masuk ke Ruang SKB</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    )}
                  </div>

                  {/* Locked Biodata & Jabatan Display (Read-Only, no re-entry) */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-4 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 space-y-0.5">
                      <p className="text-[11px] font-bold text-slate-500 uppercase">Peserta</p>
                      <p className="text-xs font-extrabold text-[#0B192C] truncate">
                        {user?.namaLengkap || authNama || 'Peserta CPNS'}
                      </p>
                    </div>

                    <div className="md:col-span-5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 space-y-0.5">
                      <p className="text-[11px] font-bold text-slate-500 uppercase inline-flex items-center gap-1">
                        <Lock className="w-3 h-3 text-[#059669]" />
                        <span>Jabatan &amp; Jenjang (Terkunci)</span>
                      </p>
                      <p className="text-xs font-extrabold text-[#0B192C] truncate">
                        {lockedJabatan} · Jenjang {lockedJenjang}
                      </p>
                    </div>

                    <div className="md:col-span-3 space-y-1.5">
                      <label className="block text-[11px] font-bold text-[#0B192C] uppercase">
                        Target Soal SKB
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {([100, 80] as const).map((count) => {
                          const active = skbTargetSoal === count;
                          return (
                            <button
                              key={count}
                              type="button"
                              onClick={() => {
                                setSkbTargetSoal(count);
                                void handleRefreshSkbToken(count);
                              }}
                              className={`px-2.5 py-2 rounded-lg border text-xs font-bold transition-colors ${
                                active
                                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                                  : 'bg-[#F8FAFC] text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {count} Soal
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {displaySkbToken && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B192C] inline-flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-[#059669]" />
                          <span>Token Akses Ruang SKB (Salin untuk Masuk Ruang SKB)</span>
                          {skbTokenUpdating && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" />
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(displaySkbToken);
                            setSkbTokenCopied(true);
                            window.setTimeout(() => setSkbTokenCopied(false), 2500);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#0B192C]"
                        >
                          <Copy className="w-3.5 h-3.5 text-[#059669]" />
                          <span>{skbTokenCopied ? 'Tersalin!' : 'Salin Token SKB'}</span>
                        </button>
                      </div>
                      <p className="font-mono text-sm sm:text-base font-extrabold tracking-wide text-[#0B192C] break-all select-all bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                        {displaySkbToken}
                      </p>
                    </div>
                  )}
                </section>
              );
            })()}

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
              <strong>Disclaimer Resmi:</strong> {CPNS_OFFICIAL_DISCLAIMER}
            </div>

            {/* Protected Review & Pembahasan */}
            <section
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              className="relative select-none space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-base font-extrabold text-[#0B192C]">
                  <BookOpen className="w-4 h-4 text-[#059669]" />
                  <span>Pembahasan Terproteksi (110 Soal)</span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  {(
                    [
                      { id: 'ALL', label: 'Semua (110)' },
                      { id: 'TWK', label: 'TWK (30)' },
                      { id: 'TIU', label: 'TIU (35)' },
                      { id: 'TKP', label: 'TKP (45)' },
                      { id: 'INCORRECT', label: 'Belum Optimal / Salah' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReviewFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                        reviewFilter === f.id
                          ? 'bg-[#0B192C] text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {filteredReviewItems.map((item) => {
                  const isBest = item.userPickedDisplayKey === item.bestDisplayKey;
                  return (
                    <article
                      key={item.id}
                      className="relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs sm:text-sm"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.045] -rotate-12 text-xs font-mono font-bold text-[#0B192C]"
                      >
                        {watermarkText}
                      </div>

                      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#1D4ED8] font-mono">
                          No. {item.index + 1} · {item.category} · {item.topic}
                        </span>
                        <span
                          className={`font-bold inline-flex items-center gap-1 ${
                            isBest ? 'text-[#059669]' : 'text-amber-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {item.userPickedDisplayKey
                              ? `Jawaban Anda: ${item.userPickedDisplayKey} (+${item.userPickedScore} poin)`
                              : 'Tidak Dijawab (0 poin)'}{' '}
                            · Kunci Terbaik: {item.bestDisplayKey}
                          </span>
                        </span>
                      </div>

                      <p className="relative z-10 font-medium text-slate-900 leading-relaxed">
                        {item.question}
                      </p>

                      {item.figural && (
                        <div className="relative z-10">
                          <FiguralSvgDiagram
                            spec={item.figural}
                            questionId={`${item.id}-rev`}
                            optionOrder={item.optionOrder}
                          />
                        </div>
                      )}

                      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {item.options.map((opt) => {
                          const pickedThis = item.userPickedDisplayKey === opt.displayKey;
                          const bestThis = item.bestDisplayKey === opt.displayKey;
                          return (
                            <div
                              key={opt.displayKey}
                              className={`px-3 py-2 rounded-lg border flex items-start justify-between gap-2 ${
                                bestThis
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                                  : pickedThis
                                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                                    : 'bg-[#F8FAFC] border-slate-200 text-slate-700'
                              }`}
                            >
                              <span>
                                <strong className="font-mono">{opt.displayKey}.</strong> {opt.text}
                              </span>
                              <span className="font-mono font-bold shrink-0">
                                {opt.score}p
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="relative z-10 rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                        <p className="font-bold text-[#0B192C] mb-1 inline-flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>Pembahasan Resmi:</span>
                        </p>
                        <p>{item.explanation}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Violation Warning Modal (1 & 2) */}
      {phase === 'exam' && violationModalCount !== null && violationModalCount < 3 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-[#0B192C]/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-red-300 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-red-700">
              <ShieldAlert className="w-7 h-7 shrink-0" />
              <h3 className="text-base font-extrabold">
                Peringatan Pelanggaran Fokus ({violationModalCount}/3)
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Anda terdeteksi meninggalkan tab/jendela ujian. Sesuai Pakta Integritas, jika mencapai{' '}
              <strong>3 pelanggaran</strong>, sesi ujian akan otomatis dihentikan dan langsung
              dinilai.
            </p>
            <button
              type="button"
              onClick={() => {
                setViolationModalCount(null);
                setPrivacyShield(false);
                document.documentElement.requestFullscreen?.().catch(() => {});
              }}
              className="w-full py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl"
            >
              Saya Mengerti &amp; Lanjutkan Ujian
            </button>
          </div>
        </div>
      )}

      {/* Double Confirmation Finish Modal */}
      {phase === 'exam' && showDoubleConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-[#0B192C]/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#0B192C]">
              Konfirmasi Ganda: Akhiri Ujian?
            </h3>
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs space-y-1 font-mono">
              <p className="text-[#059669] font-bold">
                Soal Terjawab: {answeredCount} dari {examQuestions.length}
              </p>
              <p className="text-red-700 font-bold">
                Belum Dijawab: {unansweredCount} soal
              </p>
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={doubleConfirmChecked}
                onChange={(e) => setDoubleConfirmChecked(e.target.checked)}
                className="mt-0.5 rounded border-slate-400 text-[#059669]"
              />
              <span>
                Saya yakin ingin mengakhiri simulasi CAT sekarang. Jawaban tidak dapat diubah
                setelah dikunci.
              </span>
            </label>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDoubleConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Batal &amp; Kembali Kerjakan
              </button>
              <button
                type="button"
                disabled={!doubleConfirmChecked || finishingExam}
                onClick={() => void submitFinishExam()}
                className="px-4 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg disabled:opacity-45"
              >
                {finishingExam ? 'Menghitung Nilai...' : 'Ya, Akhiri & Nilai Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Exit During Active Exam */}
      {phase === 'exam' && showExitExamConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-[#0B192C]/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#0B192C]">
              Keluar dari Ruang Ujian Aktif?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Kuota percobaan untuk sesi ini sudah terpakai saat ujian dimulai. Pilih{' '}
              <strong>Selesaikan &amp; Nilai</strong> untuk langsung melihat hasil jawaban Anda saat
              ini, atau kembali melanjutkan ujian.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExitExamConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Lanjutkan Ujian
              </button>
              <button
                type="button"
                onClick={() => void submitFinishExam()}
                className="px-4 py-2 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-lg"
              >
                Selesaikan &amp; Nilai Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
        <span>{APP_COPYRIGHT_FULL}</span>
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
          <span>Modul Simulasi CAT SKD CPNS Terpadu SIPADU</span>
        </span>
      </footer>
    </div>
  );
};
