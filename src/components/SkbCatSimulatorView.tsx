import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  buildSkbKisiKisiWithBidangStudi,
  getJenjangOptionsForJabatan,
  isGuruFormasi,
  resolveSkbBidangStudiOptions,
  SKB_ASN_JENJANG_OPTIONS,
  SKB_GURU_JENJANG_OPTIONS,
  SKB_KISI_KISI_CATALOG,
  type SkbJabatanKisiKisi,
} from '../../shared/skbKisiKisi.ts';
import type { OptionLetter } from '../data/cpns/types.ts';
import {
  loadCpnsParticipantSession,
  saveCpnsParticipantSession,
  type StoredCpnsParticipantSession,
} from '../utils/cpnsSessionStorage.ts';
import {
  ExamAntiCheatGuard,
  exitExamFullscreen,
  requestExamFullscreen,
  type ExamViolationLog,
} from './ExamAntiCheatGuard.tsx';
import { SiteFooter } from './SiteFooter.tsx';

interface SkbCatSimulatorViewProps {
  onBackToPortal: () => void;
  onBackToSkd?: () => void;
  adminBypassToken?: string | null;
  isAdminBypass?: boolean;
  onBackToRuangAdmin?: () => void;
}

interface ServerGeminiStatus {
  loading: boolean;
  geminiConfigured: boolean | null;
  checkedVars: string[];
  activeEnvSource: string | null;
}

interface ClientSkbQuestion {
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
}

interface SkbReviewItem {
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
  userAnswer: OptionLetter | null;
  kunci_jawaban: OptionLetter;
  isCorrect: boolean;
  pembahasan: string;
  ringkasan_topik: string;
}

interface SkbResultSummary {
  sessionId: string;
  mode: 'TOKEN_SKD' | 'DEMO' | 'ADMIN_BYPASS';
  status?: 'ACTIVE' | 'COMPLETED' | 'TERMINATED_VIOLATION';
  violationCount?: number;
  terminatedByViolation?: boolean;
  terminationReason?: string;
  isAdminBypass?: boolean;
  persistedToDatabase?: boolean;
  namaPeserta: string;
  jabatan: string;
  jenjang?: string;
  bidangStudi?: string;
  referensiMenpan: string;
  targetSoal: 80 | 100;
  generatedCount: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  skorSkala500: number;
  akurasiGeneratedPersen: number;
  literasiTotal: number;
  literasiCorrect: number;
  numerasiTotal: number;
  numerasiCorrect: number;
  umumTotal: number;
  umumCorrect: number;
  khususTotal: number;
  khususCorrect: number;
  startedAt: string;
  finishedAt: string;
  reviewItems: SkbReviewItem[];
}

const SKB_DURATION_SEC = 90 * 60;
const OPTION_LETTERS: readonly OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

function formatHms(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function resolveInitialJabatan(stored: StoredCpnsParticipantSession | null): {
  preset: string;
  custom: string;
  effectiveJabatan: string;
} {
  const initial = stored?.jabatan?.trim();
  if (initial) {
    const matched = SKB_KISI_KISI_CATALOG.find(
      (item) => item.namaJabatan.toLowerCase() === initial.toLowerCase()
    );
    return {
      preset: matched ? matched.namaJabatan : '__CUSTOM__',
      custom: matched ? '' : initial,
      effectiveJabatan: initial,
    };
  }
  const fallback = SKB_KISI_KISI_CATALOG[0]?.namaJabatan || 'Guru Ahli Pertama';
  return { preset: fallback, custom: '', effectiveJabatan: fallback };
}

function resolveInitialJenjang(
  effectiveJabatan: string,
  stored: StoredCpnsParticipantSession | null
): string {
  const allowed = getJenjangOptionsForJabatan(effectiveJabatan);
  const storedJenjang = stored?.jenjang?.trim();
  if (storedJenjang) {
    const exact = allowed.find((j) => j.toLowerCase() === storedJenjang.toLowerCase());
    if (exact) return exact;
  }
  if (isGuruFormasi(effectiveJabatan)) {
    return SKB_GURU_JENJANG_OPTIONS[0]; // 'SD'
  }
  const matched = SKB_KISI_KISI_CATALOG.find(
    (item) => item.namaJabatan.toLowerCase() === effectiveJabatan.toLowerCase()
  );
  if (matched && allowed.includes(matched.jenjang)) {
    return matched.jenjang;
  }
  return SKB_ASN_JENJANG_OPTIONS[4] || 'Ahli Pertama';
}

function resolveInitialBidangStudi(
  effectiveJabatan: string,
  effectiveJenjang: string,
  stored: StoredCpnsParticipantSession | null
): { preset: string; custom: string } {
  const options = resolveSkbBidangStudiOptions(effectiveJabatan, effectiveJenjang);
  const storedBidang = stored?.bidangStudi?.trim();
  if (storedBidang) {
    const matched = options.find(
      (opt) =>
        opt.label.toLowerCase() === storedBidang.toLowerCase() ||
        opt.id.toLowerCase() === storedBidang.toLowerCase()
    );
    if (matched) {
      return { preset: matched.label, custom: '' };
    }
    return { preset: '__CUSTOM_BIDANG__', custom: storedBidang };
  }
  return { preset: options[0]?.label || '', custom: '' };
}

export const SkbCatSimulatorView: React.FC<SkbCatSimulatorViewProps> = ({
  onBackToPortal,
  onBackToSkd,
  adminBypassToken = null,
  isAdminBypass,
  onBackToRuangAdmin,
}) => {
  const isAdminBypassActive = Boolean(adminBypassToken) && (isAdminBypass ?? true);

  const [phase, setPhase] = useState<'entry' | 'exam' | 'results'>('entry');
  const [lockedSession, setLockedSession] = useState<StoredCpnsParticipantSession | null>(() =>
    loadCpnsParticipantSession()
  );

  // Server Gemini readiness check via /api/generate-skb (never inspects process.env in client)
  const [serverStatus, setServerStatus] = useState<ServerGeminiStatus>({
    loading: true,
    geminiConfigured: null,
    checkedVars: ['GEMINI_API_KEY'],
    activeEnvSource: null,
  });

  // Single Token SKB input (auto-trim & uppercase on check)
  const [tokenInput, setTokenInput] = useState('');

  const initialSession = useMemo(() => loadCpnsParticipantSession(), []);
  const initialJab = useMemo(() => resolveInitialJabatan(initialSession), [initialSession]);
  const initialJen = useMemo(
    () => resolveInitialJenjang(initialJab.effectiveJabatan, initialSession),
    [initialJab.effectiveJabatan, initialSession]
  );
  const initialBidang = useMemo(
    () => resolveInitialBidangStudi(initialJab.effectiveJabatan, initialJen, initialSession),
    [initialJab.effectiveJabatan, initialJen, initialSession]
  );

  // Step 1: Formasi Jabatan
  const [coldJabatanPreset, setColdJabatanPreset] = useState<string>(initialJab.preset);
  const [coldCustomJabatan, setColdCustomJabatan] = useState<string>(initialJab.custom);

  // Step 2: Jenjang (SD / SMP / SMA/SMK for Guru; ASN grade for Non-Guru)
  const [coldJenjang, setColdJenjang] = useState<string>(initialJen);

  // Step 3: Bidang Studi / Spesialisasi Mata Pelajaran
  const [bidangStudiPreset, setBidangStudiPreset] = useState<string>(initialBidang.preset);
  const [customBidangStudi, setCustomBidangStudi] = useState<string>(initialBidang.custom);

  // Admin Bypass preview configuration (always editable without SKD/token gate)
  const [adminNamaPeserta, setAdminNamaPeserta] = useState<string>(
    () => initialSession?.namaPeserta || 'Admin Pratinjau SIPADU'
  );
  const [adminTargetSoal, setAdminTargetSoal] = useState<80 | 100>(
    () => (initialSession?.targetSoal === 80 ? 80 : 100)
  );

  const [entryError, setEntryError] = useState<string | null>(null);
  const [startingExam, setStartingExam] = useState(false);

  // Active exam state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [snapshotToken, setSnapshotToken] = useState<string>('');
  const [examNamaPeserta, setExamNamaPeserta] = useState('');
  const [examJabatan, setExamJabatan] = useState('');
  const [examJenjang, setExamJenjang] = useState('');
  const [examBidangStudi, setExamBidangStudi] = useState('');
  const [examKisiKisi, setExamKisiKisi] = useState<SkbJabatanKisiKisi | null>(null);
  const [targetSoal, setTargetSoal] = useState<80 | 100>(100);
  const [questions, setQuestions] = useState<ClientSkbQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, OptionLetter>>({});
  const [activeNomor, setActiveNomor] = useState<number>(1);
  const [adaptiveLevel, setAdaptiveLevel] = useState<number>(2);
  const [secondsLeft, setSecondsLeft] = useState<number>(SKB_DURATION_SEC);
  const [generatingNext, setGeneratingNext] = useState(false);
  const [examError, setExamError] = useState<string | null>(null);
  const [finishingExam, setFinishingExam] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);

  // Results state
  const [results, setResults] = useState<SkbResultSummary | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'ALL' | 'LITERASI' | 'NUMERASI' | 'WRONG'>('ALL');
  const [savingAdminPreview, setSavingAdminPreview] = useState(false);
  const [saveAdminPreviewNotice, setSaveAdminPreviewNotice] = useState<string | null>(null);

  const finishingRef = useRef(false);
  const answersRef = useRef<Record<number, OptionLetter>>({});
  answersRef.current = answers;

  const checkServerGeminiStatus = useCallback(async () => {
    setServerStatus((prev) => ({ ...prev, loading: true }));
    try {
      const res = await fetch('/api/generate-skb', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          geminiConfigured?: boolean;
          checkedVars?: string[];
          activeEnvSource?: string | null;
        };
      };
      if (res.ok && json.ok && json.data) {
        setServerStatus({
          loading: false,
          geminiConfigured: Boolean(json.data.geminiConfigured),
          checkedVars: json.data.checkedVars || ['GEMINI_API_KEY'],
          activeEnvSource: json.data.activeEnvSource ?? null,
        });
      } else {
        setServerStatus((prev) => ({ ...prev, loading: false, geminiConfigured: null }));
      }
    } catch {
      setServerStatus((prev) => ({ ...prev, loading: false, geminiConfigured: null }));
    }
  }, []);

  useEffect(() => {
    void checkServerGeminiStatus();
  }, [checkServerGeminiStatus]);

  useEffect(() => {
    const refreshStoredSession = () => {
      const latest = loadCpnsParticipantSession();
      setLockedSession(latest);
      if (latest?.jabatan) {
        const nextJab = resolveInitialJabatan(latest);
        const nextJen = resolveInitialJenjang(nextJab.effectiveJabatan, latest);
        const nextBid = resolveInitialBidangStudi(nextJab.effectiveJabatan, nextJen, latest);
        setColdJabatanPreset(nextJab.preset);
        setColdCustomJabatan(nextJab.custom);
        setColdJenjang(nextJen);
        setBidangStudiPreset(nextBid.preset);
        setCustomBidangStudi(nextBid.custom);
      }
      if (latest?.targetSoal === 80 || latest?.targetSoal === 100) {
        setAdminTargetSoal(latest.targetSoal);
      }
    };
    refreshStoredSession();
    window.addEventListener('focus', refreshStoredSession);
    window.addEventListener('storage', refreshStoredSession);
    return () => {
      window.removeEventListener('focus', refreshStoredSession);
      window.removeEventListener('storage', refreshStoredSession);
    };
  }, []);

  const resolvedJabatan = useMemo(() => {
    if (!isAdminBypassActive && lockedSession?.jabatan) {
      return lockedSession.jabatan;
    }
    if (coldJabatanPreset === '__CUSTOM__') {
      return coldCustomJabatan.trim() || 'Guru Ahli Pertama';
    }
    return coldJabatanPreset;
  }, [isAdminBypassActive, lockedSession?.jabatan, coldJabatanPreset, coldCustomJabatan]);

  const jenjangOptions = useMemo(
    () => getJenjangOptionsForJabatan(resolvedJabatan),
    [resolvedJabatan]
  );

  const resolvedJenjang = useMemo(() => {
    const rawCandidate =
      !isAdminBypassActive && lockedSession?.jenjang && !isGuruFormasi(resolvedJabatan)
        ? lockedSession.jenjang
        : coldJenjang;
    const matched = jenjangOptions.find(
      (j) => j.toLowerCase() === String(rawCandidate ?? '').toLowerCase()
    );
    return matched || jenjangOptions[0] || 'Ahli Pertama';
  }, [isAdminBypassActive, lockedSession?.jenjang, resolvedJabatan, coldJenjang, jenjangOptions]);

  const bidangStudiOptions = useMemo(
    () => resolveSkbBidangStudiOptions(resolvedJabatan, resolvedJenjang),
    [resolvedJabatan, resolvedJenjang]
  );

  // Sync valid bidangStudi selection when Formasi or Jenjang changes
  useEffect(() => {
    if (bidangStudiPreset === '__CUSTOM_BIDANG__') return;
    const stillValid = bidangStudiOptions.some((opt) => opt.label === bidangStudiPreset);
    if (!stillValid && bidangStudiOptions.length > 0) {
      setBidangStudiPreset(bidangStudiOptions[0].label);
    }
  }, [bidangStudiOptions, bidangStudiPreset]);

  const resolvedBidangStudi = useMemo(() => {
    if (bidangStudiPreset === '__CUSTOM_BIDANG__') {
      return customBidangStudi.trim() || bidangStudiOptions[0]?.label || resolvedJabatan;
    }
    return bidangStudiPreset || bidangStudiOptions[0]?.label || resolvedJabatan;
  }, [bidangStudiPreset, customBidangStudi, bidangStudiOptions, resolvedJabatan]);

  const activeKisiKisiPreview = useMemo(
    () =>
      buildSkbKisiKisiWithBidangStudi({
        jabatan: resolvedJabatan,
        jenjang: resolvedJenjang,
        bidangStudi: resolvedBidangStudi,
      }),
    [resolvedJabatan, resolvedJenjang, resolvedBidangStudi]
  );

  const handleJabatanChange = (nextVal: string) => {
    setColdJabatanPreset(nextVal);
    const effectiveName = nextVal === '__CUSTOM__' ? coldCustomJabatan.trim() : nextVal;
    const nextAllowedJenjang = getJenjangOptionsForJabatan(effectiveName);
    const matchedCatalog = SKB_KISI_KISI_CATALOG.find((item) => item.namaJabatan === nextVal);
    const nextJen = isGuruFormasi(effectiveName)
      ? nextAllowedJenjang[0] || 'SD'
      : matchedCatalog?.jenjang && nextAllowedJenjang.includes(matchedCatalog.jenjang)
        ? matchedCatalog.jenjang
        : nextAllowedJenjang[0] || 'Ahli Pertama';
    setColdJenjang(nextJen);
    const nextBidangOpts = resolveSkbBidangStudiOptions(effectiveName, nextJen);
    setBidangStudiPreset(nextBidangOpts[0]?.label || '');
    setCustomBidangStudi('');
  };

  const handleJenjangChange = (nextJen: string) => {
    setColdJenjang(nextJen);
    const nextBidangOpts = resolveSkbBidangStudiOptions(resolvedJabatan, nextJen);
    setBidangStudiPreset(nextBidangOpts[0]?.label || '');
    setCustomBidangStudi('');
  };

  const handleStartExam = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setEntryError(null);

    if (bidangStudiPreset === '__CUSTOM_BIDANG__' && !customBidangStudi.trim()) {
      setEntryError('Tuliskan Bidang Studi / Spesialisasi Mata Pelajaran terlebih dahulu.');
      return;
    }

    if (isAdminBypassActive) {
      if (coldJabatanPreset === '__CUSTOM__' && !coldCustomJabatan.trim()) {
        setEntryError('Tuliskan Nama Jabatan Formasi pratinjau terlebih dahulu.');
        return;
      }

      setStartingExam(true);
      try {
        const previewName = adminNamaPeserta.trim() || 'Admin Pratinjau SIPADU';
        saveCpnsParticipantSession({
          namaPeserta: previewName,
          jabatan: resolvedJabatan,
          jenjang: resolvedJenjang,
          bidangStudi: resolvedBidangStudi,
          targetSoal: adminTargetSoal,
          isAdminBypass: true,
        });

        const res = await fetch('/api/generate-skb', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Bypass': `Bearer ${adminBypassToken}`,
          },
          body: JSON.stringify({
            action: 'start',
            mode: 'ADMIN_BYPASS',
            namaPeserta: previewName,
            jabatan: resolvedJabatan,
            jenjang: resolvedJenjang,
            bidangStudi: resolvedBidangStudi,
            targetSoal: adminTargetSoal,
          }),
        });

        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          errorType?: string;
          data?: {
            sessionId: string;
            snapshotToken: string;
            namaPeserta: string;
            jabatan: string;
            jenjang?: string;
            bidangStudi?: string;
            kisiKisi: SkbJabatanKisiKisi;
            targetSoal: 80 | 100;
            durationSeconds: number;
            adaptiveLevel: number;
            currentQuestion: ClientSkbQuestion;
          };
        };

        if (!res.ok || !json.ok || !json.data) {
          if (json.errorType === 'API_KEY_EMPTY') {
            void checkServerGeminiStatus();
          }
          setEntryError(
            json.error || 'Gagal menyiapkan pratinjau soal SKB mode admin. Silakan coba lagi.'
          );
          return;
        }

        setSessionId(json.data.sessionId);
        setSnapshotToken(json.data.snapshotToken);
        setExamNamaPeserta(json.data.namaPeserta);
        setExamJabatan(json.data.jabatan);
        setExamJenjang(json.data.jenjang || json.data.kisiKisi?.jenjang || resolvedJenjang);
        setExamBidangStudi(
          json.data.bidangStudi || json.data.kisiKisi?.bidangStudi || resolvedBidangStudi
        );
        setExamKisiKisi(json.data.kisiKisi);
        setTargetSoal(json.data.targetSoal);
        setQuestions([json.data.currentQuestion]);
        setAnswers({});
        setActiveNomor(1);
        setAdaptiveLevel(json.data.adaptiveLevel);
        setSecondsLeft(json.data.durationSeconds || SKB_DURATION_SEC);
        setExamError(null);
        setResults(null);
        setSaveAdminPreviewNotice(null);
        setPhase('exam');
      } catch {
        setEntryError('Koneksi jaringan terputus saat membuka pratinjau Ruang SKB.');
      } finally {
        setStartingExam(false);
      }
      return;
    }

    const normalizedToken = tokenInput.trim().toUpperCase();
    setTokenInput(normalizedToken);

    if (!normalizedToken) {
      setEntryError('Masukkan Token SKB terlebih dahulu.');
      return;
    }

    if (!lockedSession && coldJabatanPreset === '__CUSTOM__' && !coldCustomJabatan.trim()) {
      setEntryError('Tuliskan Nama Jabatan Formasi Anda terlebih dahulu.');
      return;
    }

    // Trigger browser fullscreen synchronously on user click for regular participants
    void requestExamFullscreen();

    setStartingExam(true);
    try {
      const currentStored = saveCpnsParticipantSession({
        namaPeserta: lockedSession?.namaPeserta || 'Peserta SKB CPNS',
        jabatan: resolvedJabatan,
        jenjang: resolvedJenjang,
        bidangStudi: resolvedBidangStudi,
        targetSoal: lockedSession?.targetSoal || 100,
      });
      setLockedSession(currentStored);

      const res = await fetch('/api/generate-skb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          mode: 'TOKEN_SKD',
          token: normalizedToken,
          skbTokenProof: currentStored.skbTokenProof,
          namaPeserta: currentStored.namaPeserta,
          jabatan: resolvedJabatan,
          jenjang: resolvedJenjang,
          bidangStudi: resolvedBidangStudi,
          targetSoal: currentStored.targetSoal,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        errorType?: string;
        data?: {
          sessionId: string;
          snapshotToken: string;
          namaPeserta: string;
          jabatan: string;
          jenjang?: string;
          bidangStudi?: string;
          kisiKisi: SkbJabatanKisiKisi;
          targetSoal: 80 | 100;
          durationSeconds: number;
          adaptiveLevel: number;
          currentQuestion: ClientSkbQuestion;
        };
      };

      if (!res.ok || !json.ok || !json.data) {
        if (json.errorType === 'API_KEY_EMPTY') {
          void checkServerGeminiStatus();
        }
        setEntryError(
          json.error ||
            'Token SKB tidak valid atau gagal menyiapkan soal pertama. Periksa kembali token Anda.'
        );
        return;
      }

      setSessionId(json.data.sessionId);
      setSnapshotToken(json.data.snapshotToken);
      setExamNamaPeserta(json.data.namaPeserta);
      setExamJabatan(json.data.jabatan);
      setExamJenjang(json.data.jenjang || json.data.kisiKisi?.jenjang || resolvedJenjang);
      setExamBidangStudi(
        json.data.bidangStudi || json.data.kisiKisi?.bidangStudi || resolvedBidangStudi
      );
      setExamKisiKisi(json.data.kisiKisi);
      setTargetSoal(json.data.targetSoal);
      setQuestions([json.data.currentQuestion]);
      setAnswers({});
      setActiveNomor(1);
      setAdaptiveLevel(json.data.adaptiveLevel);
      setSecondsLeft(json.data.durationSeconds || SKB_DURATION_SEC);
      setExamError(null);
      setResults(null);
      setSaveAdminPreviewNotice(null);
      setPhase('exam');
      void requestExamFullscreen();
    } catch {
      setEntryError('Koneksi jaringan terputus saat memverifikasi Token SKB.');
    } finally {
      setStartingExam(false);
    }
  };

  const handleFinishExam = useCallback(
    async (terminationMeta?: {
      terminatedByViolation?: boolean;
      violationCount?: number;
      violationLogs?: ExamViolationLog[];
      terminationReason?: string;
    }) => {
      if (!sessionId || finishingRef.current) return;
      finishingRef.current = true;
      setFinishingExam(true);
      setExamError(null);
      setShowFinishConfirm(false);
      exitExamFullscreen();
      try {
        const res = await fetch('/api/generate-skb', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'finish',
            sessionId,
            snapshotToken,
            currentNomorSoal: activeNomor,
            selectedOption: answersRef.current[activeNomor],
            editedAnswers: answersRef.current,
            ...(terminationMeta?.terminatedByViolation
              ? {
                  terminatedByViolation: true,
                  violationCount: terminationMeta.violationCount,
                  violationLogs: terminationMeta.violationLogs,
                  terminationReason: terminationMeta.terminationReason,
                }
              : {}),
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: {
            results: SkbResultSummary;
            snapshotToken: string;
          };
        };
        if (!res.ok || !json.ok || !json.data) {
          setExamError(json.error || 'Gagal menghitung skor akhir CAT SKB.');
          return;
        }
        setSnapshotToken(json.data.snapshotToken);
        setResults(
          terminationMeta?.terminatedByViolation
            ? {
                ...json.data.results,
                status: 'TERMINATED_VIOLATION',
                terminatedByViolation: true,
                violationCount:
                  json.data.results.violationCount ?? terminationMeta.violationCount ?? 3,
                terminationReason:
                  json.data.results.terminationReason ?? terminationMeta.terminationReason,
              }
            : json.data.results
        );
        setSaveAdminPreviewNotice(null);
        setReviewFilter('ALL');
        setPhase('results');
      } catch {
        setExamError('Koneksi terputus saat menyelesaikan ujian. Silakan klik Selesai Ujian lagi.');
      } finally {
        finishingRef.current = false;
        setFinishingExam(false);
      }
    },
    [sessionId, snapshotToken, activeNomor]
  );

  const handleSkbProctorViolation = useCallback(
    async (
      event: ExamViolationLog
    ): Promise<{ count?: number; terminated?: boolean } | void> => {
      if (phase !== 'exam' || !sessionId || isAdminBypassActive || finishingRef.current) return;
      try {
        const res = await fetch('/api/generate-skb', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'violation',
            sessionId,
            snapshotToken,
            violationType: event.type,
            violationDetail: event.detail,
            timestamp: event.timestamp,
            currentNomorSoal: activeNomor,
            selectedOption: answersRef.current[activeNomor],
            editedAnswers: answersRef.current,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: {
            violationCount: number;
            terminated: boolean;
            snapshotToken: string;
            results?: SkbResultSummary;
          };
        };
        if (res.ok && json.ok && json.data) {
          if (json.data.snapshotToken) {
            setSnapshotToken(json.data.snapshotToken);
          }
          if (json.data.terminated && json.data.results) {
            finishingRef.current = true;
            exitExamFullscreen();
            setResults(json.data.results);
            setSaveAdminPreviewNotice(null);
            setReviewFilter('ALL');
            setPhase('results');
            finishingRef.current = false;
            return { count: json.data.violationCount, terminated: true };
          }
          return { count: json.data.violationCount, terminated: false };
        }
      } catch {
        // Guard keeps local violation count if offline
      }
      return { count: event.count, terminated: false };
    },
    [phase, sessionId, snapshotToken, activeNomor, isAdminBypassActive]
  );

  const handleSkbProctorAutoSubmit = useCallback(
    async (reason: string, logs: ExamViolationLog[], violationCount: number) => {
      if (phase !== 'exam' || isAdminBypassActive || finishingRef.current) return;
      await handleFinishExam({
        terminatedByViolation: true,
        violationCount,
        violationLogs: logs,
        terminationReason: reason,
      });
    },
    [phase, isAdminBypassActive, handleFinishExam]
  );

  const handleSaveAdminPreviewToArchive = async () => {
    if (!sessionId || !adminBypassToken || savingAdminPreview) return;
    setSavingAdminPreview(true);
    setSaveAdminPreviewNotice(null);
    try {
      const res = await fetch('/api/generate-skb', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Bypass': `Bearer ${adminBypassToken}`,
        },
        body: JSON.stringify({
          action: 'finish',
          sessionId,
          snapshotToken,
          saveAdminPreview: true,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          results: SkbResultSummary;
          snapshotToken: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setSaveAdminPreviewNotice(
          json.error || 'Gagal menyimpan pratinjau admin ke arsip terisolasi.'
        );
        return;
      }
      setSnapshotToken(json.data.snapshotToken);
      setResults(json.data.results);
      setSaveAdminPreviewNotice(
        'Hasil pratinjau admin berhasil disimpan ke arsip terisolasi (terpisah dari data peserta reguler).'
      );
    } catch {
      setSaveAdminPreviewNotice('Koneksi terputus saat menyimpan pratinjau admin.');
    } finally {
      setSavingAdminPreview(false);
    }
  };

  // 90-minute countdown timer
  useEffect(() => {
    if (phase !== 'exam') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, handleFinishExam]);

  const handleSaveAndNext = async () => {
    if (!sessionId || generatingNext) return;
    setExamError(null);

    const existingNext = questions.find((q) => q.nomor_soal === activeNomor + 1);
    if (existingNext) {
      setActiveNomor(existingNext.nomor_soal);
      return;
    }

    setGeneratingNext(true);
    try {
      const res = await fetch('/api/generate-skb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'next',
          sessionId,
          snapshotToken,
          currentNomorSoal: activeNomor,
          selectedOption: answers[activeNomor],
          editedAnswers: answers,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?:
          | {
              completed: false;
              snapshotToken: string;
              adaptiveLevel: number;
              generatedCount: number;
              nextQuestion: ClientSkbQuestion;
            }
          | {
              completed: true;
              snapshotToken: string;
              results: SkbResultSummary;
            };
      };

      if (!res.ok || !json.ok || !json.data) {
        setExamError(
          json.error ||
            'Gagal menyusun soal adaptif berikutnya. Klik Simpan & Lanjutkan untuk coba lagi.'
        );
        return;
      }

      setSnapshotToken(json.data.snapshotToken);

      if (json.data.completed) {
        setResults(json.data.results);
        setReviewFilter('ALL');
        setPhase('results');
        return;
      }

      const nextQ = json.data.nextQuestion;
      setAdaptiveLevel(json.data.adaptiveLevel);
      setQuestions((prev) => {
        const exists = prev.some((item) => item.nomor_soal === nextQ.nomor_soal);
        return exists ? prev : [...prev, nextQ];
      });
      setActiveNomor(nextQ.nomor_soal);
    } catch {
      setExamError(
        'Koneksi ke server terputus saat menyusun soal adaptif berikutnya. Jawaban Anda tetap tersimpan—klik coba lagi.'
      );
    } finally {
      setGeneratingNext(false);
    }
  };

  const currentQuestion = useMemo(
    () => questions.find((q) => q.nomor_soal === activeNomor) ?? questions[questions.length - 1] ?? null,
    [questions, activeNomor]
  );

  const answeredCount = useMemo(
    () => Object.keys(answers).filter((k) => Boolean(answers[Number(k)])).length,
    [answers]
  );

  const filteredReviews = useMemo(() => {
    if (!results) return [];
    if (reviewFilter === 'ALL') return results.reviewItems;
    if (reviewFilter === 'WRONG') return results.reviewItems.filter((item) => !item.isCorrect);
    return results.reviewItems.filter((item) => item.tipe_hots === reviewFilter);
  }, [results, reviewFilter]);

  const guruSelected = isGuruFormasi(resolvedJabatan);
  const effectiveTargetForPreview = isAdminBypassActive
    ? adminTargetSoal
    : lockedSession?.targetSoal ?? 100;
  const umumCutoffPreview = effectiveTargetForPreview === 80 ? 24 : 30;
  const khususCountPreview = effectiveTargetForPreview - umumCutoffPreview;

  const renderBidangStudiAndKisiKisiBlock = (prefix: string) => (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor={`${prefix}-bidang-studi`}
          className="block text-xs font-bold text-[#0B192C]"
        >
          3. Bidang Studi / Spesialisasi Mata Pelajaran
        </label>
        <select
          id={`${prefix}-bidang-studi`}
          value={bidangStudiPreset}
          onChange={(e) => setBidangStudiPreset(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
        >
          {bidangStudiOptions.map((opt) => (
            <option key={opt.id} value={opt.label}>
              {opt.label}
            </option>
          ))}
          <option value="__CUSTOM_BIDANG__">
            Bidang Studi / Spesialisasi Lainnya (Tulis Manual...)
          </option>
        </select>

        {bidangStudiPreset === '__CUSTOM_BIDANG__' && (
          <input
            type="text"
            value={customBidangStudi}
            onChange={(e) => setCustomBidangStudi(e.target.value)}
            placeholder="Contoh: Guru Bahasa Sunda SD / Fisika Terapan / Dokter Gigi"
            className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
          />
        )}
      </div>

      {/* Info Kisi-Kisi Aktif Sebelum Mulai */}
      <section
        aria-label="Info Kisi-Kisi Aktif Sebelum Mulai"
        className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3 text-xs text-slate-800"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 pb-2">
          <div className="flex items-center gap-2 font-extrabold text-[#0B192C]">
            <Layers className="w-4 h-4 text-[#059669] shrink-0" />
            <span>Info Kisi-Kisi Aktif Sebelum Mulai</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#059669]">
            Komposisi Resmi 30% / 70% ({effectiveTargetForPreview} Soal)
          </span>
        </div>

        <p className="font-semibold text-[#0B192C] leading-relaxed">
          {activeKisiKisiPreview.ringkasanCakupan}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-0.5">
          <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1.5">
            <p className="font-extrabold text-[#0B192C]">
              {activeKisiKisiPreview.komposisiUmumLabel ||
                (guruSelected
                  ? '30% Kompetensi Pedagogik (Umum)'
                  : '30% Kemampuan Umum Jabatan')}{' '}
              <span className="font-mono text-slate-500 font-semibold">
                (No. 1–{umumCutoffPreview})
              </span>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700 leading-relaxed">
              {activeKisiKisiPreview.kemampuanUmum.slice(0, 3).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1.5">
            <p className="font-extrabold text-[#0B192C]">
              {activeKisiKisiPreview.komposisiKhususLabel ||
                `70% Kompetensi Profesional (${resolvedBidangStudi})`}{' '}
              <span className="font-mono text-slate-500 font-semibold">
                (No. {umumCutoffPreview + 1}–{effectiveTargetForPreview}, {khususCountPreview} Soal)
              </span>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700 leading-relaxed">
              {activeKisiKisiPreview.kemampuanKhusus.slice(0, 5).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {activeKisiKisiPreview.requiresEnglishKhusus && (
          <p className="text-[11px] font-bold text-[#1D4ED8]">
            Catatan Bahasa: Soal &amp; opsi segmen Kompetensi Profesional (70%) akan disusun otomatis dalam Bahasa Inggris sesuai bidang studi.
          </p>
        )}
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Sticky Official CAT Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (phase === 'exam') {
                  setShowFinishConfirm(true);
                  return;
                }
                onBackToPortal();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <span className="font-extrabold text-[#0B192C] text-sm sm:text-base tracking-tight truncate">
              SIPADU · SIMULASI CAT SKB CPNS
            </span>
          </div>

          {phase === 'exam' ? (
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                className={`px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-extrabold tabular-nums inline-flex items-center gap-1.5 ${
                  secondsLeft <= 300
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-[#F8FAFC] border-slate-300 text-[#0B192C]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#059669]" />
                <span>{formatHms(secondsLeft)}</span>
              </div>
              <button
                type="button"
                disabled={finishingExam}
                onClick={() => setShowFinishConfirm(true)}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {finishingExam ? 'Menghitung...' : 'Selesai Ujian'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              {onBackToSkd && (
                <button
                  type="button"
                  onClick={onBackToSkd}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Simulasi SKD
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {isAdminBypassActive && (
        <div
          role="status"
          className="bg-amber-50 border-b border-[#D4AF37] px-4 sm:px-6 lg:px-8 py-2.5 text-xs text-[#0B192C]"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 font-extrabold">
              <ShieldCheck className="w-4 h-4 text-[#B45309] shrink-0" />
              <span>MODE RAHASIA ADMIN: Pratinjau Ruang SKB (Bypass SKD)</span>
              <span className="font-medium text-slate-700 hidden sm:inline">
                · Hasil pratinjau tidak masuk ke papan peringkat/database peserta reguler.
              </span>
            </div>
            {onBackToRuangAdmin && (
              <button
                type="button"
                onClick={onBackToRuangAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold text-[#0B192C] bg-white border border-[#D4AF37] hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Kembali ke Ruang Admin</span>
              </button>
            )}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* ======================== ENTRY & TOKEN VERIFICATION (OR ADMIN BYPASS PREVIEW) ======================== */}
        {phase === 'entry' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <section className="rounded-2xl bg-[#0B192C] text-white p-6 sm:p-8 space-y-2.5">
              <p className="text-xs font-bold text-[#D4AF37] uppercase tracking-wide">
                Ruang Ujian Simulasi CAT SKB CPNS · Surat MenPANRB No. B/5457/M.SM.01.00/2024
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {isAdminBypassActive
                  ? 'Pratinjau Ruang SKB (Bypass SKD Admin)'
                  : 'Verifikasi Akses & Kisi-Kisi Ruang SKB'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                {isAdminBypassActive
                  ? 'Akses langsung Ruang Admin aktif. Pilih formasi jabatan, jenjang, dan bidang studi spesifik untuk menguji soal adaptif SKB HOTS (30% Pedagogik/Umum + 70% Profesional).'
                  : 'Soal adaptif Literasi & Numerasi disusun dinamis sesuai jabatan, jenjang, dan bidang studi / spesialisasi mata pelajaran berdasarkan kisi-kisi resmi KemenPAN-RB.'}
              </p>
            </section>

            {/* Only display server warning when backend explicitly confirms Gemini key is not yet set */}
            {!serverStatus.loading && serverStatus.geminiConfigured === false && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">
                      Server belum mendeteksi GEMINI_API_KEY aktif pada rute /api/generate-skb.
                    </p>
                    <p className="text-xs text-red-800 leading-relaxed">
                      Jika Anda baru menambahkan <code className="font-mono">GEMINI_API_KEY</code> di
                      Environment Variables Vercel (Production/Preview), lakukan{' '}
                      <strong>Redeploy</strong> pada deployment Vercel agar variabel terbaca oleh
                      Serverless Function.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void checkServerGeminiStatus()}
                  className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold hover:bg-red-800 whitespace-nowrap shrink-0"
                >
                  Cek Ulang Server
                </button>
              </div>
            )}

            {isAdminBypassActive ? (
              <form
                onSubmit={(e) => void handleStartExam(e)}
                className="bg-white border-2 border-[#D4AF37]/70 rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_12px_36px_-14px_rgba(11,25,44,0.1)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#059669] uppercase tracking-wide">
                    <Unlock className="w-4 h-4" />
                    <span>Bypass Syarat Kelulusan SKD &amp; Token Aktif</span>
                  </span>
                  <span className="text-xs font-mono font-bold text-[#0B192C] tabular-nums">
                    {adminTargetSoal} Soal · 90 Menit
                  </span>
                </div>

                {entryError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 flex items-start gap-2.5"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{entryError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-6 space-y-1.5">
                    <label
                      htmlFor="admin-preview-nama"
                      className="block text-xs font-bold text-[#0B192C]"
                    >
                      Nama Sesi Pratinjau Admin
                    </label>
                    <input
                      id="admin-preview-nama"
                      type="text"
                      value={adminNamaPeserta}
                      onChange={(e) => setAdminNamaPeserta(e.target.value)}
                      placeholder="Admin Pratinjau SIPADU"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  <div className="sm:col-span-6 space-y-1.5">
                    <label className="block text-xs font-bold text-[#0B192C]">
                      Target Jumlah Soal Simulasi
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {([100, 80] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setAdminTargetSoal(cnt)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition-colors ${
                            adminTargetSoal === cnt
                              ? 'bg-[#0B192C] text-white border-[#0B192C]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {cnt} Soal (90 Menit)
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2 Dropdowns: Formasi Jabatan & Jenjang */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8 space-y-1.5">
                    <label
                      htmlFor="admin-preview-jabatan"
                      className="block text-xs font-bold text-[#0B192C]"
                    >
                      1. Pilih Formasi Jabatan CPNS
                    </label>
                    <select
                      id="admin-preview-jabatan"
                      value={coldJabatanPreset}
                      onChange={(e) => handleJabatanChange(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
                    >
                      {SKB_KISI_KISI_CATALOG.map((item) => (
                        <option key={item.id} value={item.namaJabatan}>
                          {item.namaJabatan} ({item.rumpun})
                        </option>
                      ))}
                      <option value="__CUSTOM__">Jabatan Lainnya (Tulis Manual...)</option>
                    </select>
                    {coldJabatanPreset === '__CUSTOM__' && (
                      <input
                        type="text"
                        value={coldCustomJabatan}
                        onChange={(e) => setColdCustomJabatan(e.target.value)}
                        placeholder="Contoh: Guru Ahli Pertama / Apoteker Ahli Pertama"
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
                      />
                    )}
                  </div>

                  <div className="sm:col-span-4 space-y-1.5">
                    <label
                      htmlFor="admin-preview-jenjang"
                      className="block text-xs font-bold text-[#0B192C]"
                    >
                      2. {guruSelected ? 'Jenjang Sekolah' : 'Jenjang'}
                    </label>
                    <select
                      id="admin-preview-jenjang"
                      value={resolvedJenjang}
                      onChange={(e) => handleJenjangChange(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
                    >
                      {jenjangOptions.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Dropdown 3 + Info Kisi-Kisi Aktif */}
                {renderBidangStudiAndKisiKisiBlock('admin-preview')}

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-700 flex items-start gap-2.5">
                  <Database className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>
                    <strong>Isolasi Data Pratinjau:</strong> Sesi ujian SKB yang dimulai dari jalur
                    Admin tidak akan masuk ke papan peringkat atau database nilai peserta reguler
                    (kecuali Anda memilih menyimpannya secara eksplisit setelah ujian selesai).
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={startingExam}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {startingExam ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    <span>
                      {startingExam
                        ? 'Menyiapkan Soal SKB HOTS...'
                        : 'Mulai Pratinjau Ujian SKB (Tanpa Token)'}
                    </span>
                  </button>

                  {onBackToRuangAdmin && (
                    <button
                      type="button"
                      onClick={onBackToRuangAdmin}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C] hover:underline"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Ruang Rahasia Admin</span>
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <>
                {/* Formasi & Bidang Studi Setup / Confirmation */}
                {lockedSession ? (
                  <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#059669] uppercase tracking-wide">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Formasi &amp; Identitas Peserta SKB</span>
                      </span>
                      <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                        {lockedSession.targetSoal} Soal · 90 Menit
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                      <div className="sm:col-span-4 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5">
                        <p className="text-slate-500 font-medium">Nama Peserta</p>
                        <p className="font-extrabold text-[#0B192C] mt-0.5 truncate">
                          {lockedSession.namaPeserta}
                        </p>
                      </div>
                      <div className="sm:col-span-5 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5">
                        <p className="text-slate-500 font-medium">1. Formasi Jabatan (Terkunci)</p>
                        <p className="font-extrabold text-[#0B192C] mt-0.5 truncate">
                          {lockedSession.jabatan}
                        </p>
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label
                          htmlFor="locked-jenjang-select"
                          className="block text-xs font-bold text-[#0B192C]"
                        >
                          2. {guruSelected ? 'Jenjang Sekolah' : 'Jenjang'}
                        </label>
                        {guruSelected ? (
                          <select
                            id="locked-jenjang-select"
                            value={resolvedJenjang}
                            onChange={(e) => handleJenjangChange(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                          >
                            {jenjangOptions.map((j) => (
                              <option key={j} value={j}>
                                {j}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2 font-extrabold text-[#0B192C]">
                            {resolvedJenjang}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Dropdown 3 + Info Kisi-Kisi Aktif */}
                    {renderBidangStudiAndKisiKisiBlock('locked')}
                  </section>
                ) : (
                  <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-[#0B192C]">
                          Pilih Formasi Jabatan, Jenjang &amp; Bidang Studi
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Lengkapi ketiga pilihan di bawah untuk menyelaraskan soal SKB HOTS dengan
                          kisi-kisi jabatan dan bidang studi Anda.
                        </p>
                      </div>
                      {onBackToSkd && (
                        <button
                          type="button"
                          onClick={onBackToSkd}
                          className="text-xs font-bold text-[#1D4ED8] hover:underline whitespace-nowrap"
                        >
                          Buka Halaman SKD →
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-8 space-y-1.5">
                        <label
                          htmlFor="cold-jabatan-select"
                          className="block text-xs font-bold text-[#0B192C]"
                        >
                          1. Pilih Formasi Jabatan CPNS
                        </label>
                        <select
                          id="cold-jabatan-select"
                          value={coldJabatanPreset}
                          onChange={(e) => handleJabatanChange(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        >
                          {SKB_KISI_KISI_CATALOG.map((item) => (
                            <option key={item.id} value={item.namaJabatan}>
                              {item.namaJabatan} ({item.rumpun})
                            </option>
                          ))}
                          <option value="__CUSTOM__">Jabatan Lainnya (Tulis Manual...)</option>
                        </select>
                        {coldJabatanPreset === '__CUSTOM__' && (
                          <input
                            type="text"
                            value={coldCustomJabatan}
                            onChange={(e) => setColdCustomJabatan(e.target.value)}
                            placeholder="Contoh: Apoteker Ahli Pertama / Pengawas Ketenagakerjaan"
                            className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
                          />
                        )}
                      </div>

                      <div className="sm:col-span-4 space-y-1.5">
                        <label
                          htmlFor="cold-jenjang-select"
                          className="block text-xs font-bold text-[#0B192C]"
                        >
                          2. {guruSelected ? 'Jenjang Sekolah' : 'Jenjang'}
                        </label>
                        <select
                          id="cold-jenjang-select"
                          value={resolvedJenjang}
                          onChange={(e) => handleJenjangChange(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        >
                          {jenjangOptions.map((j) => (
                            <option key={j} value={j}>
                              {j}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Dropdown 3 + Info Kisi-Kisi Aktif */}
                    {renderBidangStudiAndKisiKisiBlock('cold')}
                  </section>
                )}

                {entryError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 flex items-start gap-2.5"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{entryError}</span>
                  </div>
                )}

                {/* Single Clean Token SKB Input + Submit Button */}
                <form
                  onSubmit={(e) => void handleStartExam(e)}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_12px_36px_-14px_rgba(11,25,44,0.08)]"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="skb-token-entry-input"
                      className="block text-xs font-extrabold text-[#0B192C] uppercase tracking-wide"
                    >
                      Masukkan Token SKB
                    </label>
                    <input
                      id="skb-token-entry-input"
                      type="text"
                      autoComplete="off"
                      value={tokenInput}
                      onChange={(e) => {
                        setTokenInput(e.target.value);
                        if (entryError) setEntryError(null);
                      }}
                      onBlur={() => setTokenInput((prev) => prev.trim().toUpperCase())}
                      placeholder="Contoh: SKB-XXXXXXXX-XXXX"
                      className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-4 py-3.5 font-mono text-sm font-bold tracking-wide text-[#0B192C] uppercase focus:outline-none focus:ring-2 focus:ring-[#059669]"
                    />
                    <p className="text-[11px] text-slate-500">
                      Spasi di awal/akhir dan huruf kecil otomatis diubah menjadi huruf kapital saat
                      validasi. Gunakan Token SKB dari halaman hasil SKD Anda.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      disabled={startingExam}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-50"
                    >
                      {startingExam ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>
                        {startingExam
                          ? 'Memvalidasi Token & Menyiapkan Soal...'
                          : 'Mulai Ujian SKB'}
                      </span>
                    </button>

                    {onBackToSkd && (
                      <button
                        type="button"
                        onClick={onBackToSkd}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Kembali ke Halaman Hasil SKD</span>
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}
          </div>
        )}

        {/* ======================== ACTIVE BKN CAT SKB EXAM ======================== */}
        {phase === 'exam' && currentQuestion && (
          <ExamAntiCheatGuard
            active={phase === 'exam'}
            participantName={examNamaPeserta || 'Peserta CAT SKB'}
            participantMeta={`${examJabatan}${examBidangStudi ? ` · ${examBidangStudi}` : ''}`}
            examLabel="CAT SKB SIPADU"
            isAdminPreview={isAdminBypassActive}
            maxViolations={3}
            onViolation={handleSkbProctorViolation}
            onAutoSubmit={handleSkbProctorAutoSubmit}
          >
            <div className="space-y-4 relative z-10">
            {/* Clean Participant & Adaptive Metadata Strip (zero pills) */}
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <span>
                <strong className="text-[#0B192C]">{examNamaPeserta}</strong> · {examJabatan} ·{' '}
                {examJenjang || examKisiKisi?.jenjang || 'Ahli Pertama'}
                {examBidangStudi ? ` · ${examBidangStudi}` : ''}
              </span>
              <span className="font-mono font-bold text-[#0B192C] tabular-nums">
                {currentQuestion.segmen === 'KEMAMPUAN_UMUM'
                  ? isGuruFormasi(examJabatan)
                    ? 'Kompetensi Pedagogik (30%)'
                    : 'Kemampuan Umum (30%)'
                  : isGuruFormasi(examJabatan)
                    ? 'Kompetensi Profesional (70%)'
                    : 'Kemampuan Khusus (70%)'}{' '}
                · {currentQuestion.tipe_hots} · Level Adaptif {adaptiveLevel}/4
              </span>
            </div>

            {examError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 flex flex-wrap items-center justify-between gap-3"
              >
                <span className="inline-flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{examError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleSaveAndNext()}
                  className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold hover:bg-red-800 whitespace-nowrap shrink-0"
                >
                  Coba Lagi
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 8 cols: Active Question & A-E Options */}
              <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5 shadow-[0_12px_36px_-14px_rgba(11,25,44,0.08)]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <span className="text-xs sm:text-sm font-extrabold text-[#1D4ED8] font-mono tabular-nums">
                    Soal {currentQuestion.nomor_soal} dari {targetSoal}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    {currentQuestion.tipe_hots === 'LITERASI'
                      ? 'Tipe HOTS: Literasi Studi Kasus'
                      : 'Tipe HOTS: Numerasi / Analisis Data'}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed whitespace-pre-line">
                  {currentQuestion.pertanyaan}
                </p>

                <div className="space-y-2.5">
                  {OPTION_LETTERS.map((letter) => {
                    const selected = answers[currentQuestion.nomor_soal] === letter;
                    return (
                      <button
                        key={letter}
                        type="button"
                        disabled={generatingNext}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.nomor_soal]: letter,
                          }))
                        }
                        className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-colors flex items-start gap-3 disabled:opacity-60 ${
                          selected
                            ? 'border-[#059669] bg-emerald-50 text-[#0B192C] font-semibold'
                            : 'border-slate-200 hover:border-[#1D4ED8] hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                            selected ? 'bg-[#059669] text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="leading-relaxed pt-0.5">
                          {currentQuestion.opsi[letter]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={activeNomor <= 1 || generatingNext}
                    onClick={() => setActiveNomor((prev) => Math.max(1, prev - 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Sebelumnya</span>
                  </button>

                  <button
                    type="button"
                    disabled={generatingNext}
                    onClick={() => void handleSaveAndNext()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-extrabold text-white bg-[#1D4ED8] hover:bg-blue-800 rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {generatingNext ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Menyusun Soal Adaptif Berikutnya...</span>
                      </>
                    ) : activeNomor >= targetSoal ? (
                      <>
                        <span>Simpan &amp; Selesaikan Ujian</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        <span>Simpan &amp; Lanjutkan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </section>

              {/* Right 4 cols: 1..80 / 1..100 CAT Navigation Grid */}
              <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-[0_8px_24px_-14px_rgba(11,25,44,0.08)]">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#0B192C]">
                  <span>Navigasi {targetSoal} Soal SKB</span>
                  <span className="font-mono tabular-nums text-[#059669]">
                    {answeredCount}/{questions.length} Dijawab
                  </span>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-6 xl:grid-cols-10 gap-1.5 max-h-[340px] overflow-y-auto p-1">
                  {Array.from({ length: targetSoal }, (_, i) => i + 1).map((num) => {
                    const unlocked = num <= questions.length;
                    const isCurrent = num === activeNomor;
                    const isAnswered = Boolean(answers[num]);
                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={!unlocked || generatingNext}
                        onClick={() => {
                          if (unlocked) setActiveNomor(num);
                        }}
                        className={`h-8 rounded font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          isCurrent
                            ? 'bg-[#0B192C] text-white ring-2 ring-[#D4AF37]'
                            : !unlocked
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : isAnswered
                                ? 'bg-[#059669] text-white'
                                : 'bg-amber-500 text-white hover:bg-amber-600'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-[#059669]" /> Dijawab ({answeredCount})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-slate-200" /> Terkunci (Adaptif)
                    </span>
                  </div>
                  <p className="text-slate-500">
                    Soal adaptif dibuka satu per satu saat Anda menekan{' '}
                    <strong>Simpan &amp; Lanjutkan</strong> agar tingkat kesulitan menyesuaikan
                    performa Anda.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={finishingExam}
                  onClick={() => setShowFinishConfirm(true)}
                  className="w-full py-2.5 text-xs font-extrabold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors disabled:opacity-50"
                >
                  Selesai Ujian &amp; Lihat Pembahasan
                </button>
              </aside>
            </div>
          </div>
          </ExamAntiCheatGuard>
        )}

        {/* ======================== SKB RESULTS & PEMBAHASAN ======================== */}
        {phase === 'results' && results && (
          <div className="space-y-6">
            {(results.isAdminBypass || results.mode === 'ADMIN_BYPASS' || isAdminBypassActive) && (
              <section className="rounded-2xl border border-[#D4AF37] bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs text-[#0B192C]">
                  <p className="font-extrabold inline-flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-[#B45309] shrink-0" />
                    <span>
                      {results.persistedToDatabase
                        ? 'Tersimpan di Arsip Pratinjau Admin (Terpisah dari Database Peserta Reguler)'
                        : 'Isolasi Data Aktif — Hasil Pratinjau Tidak Masuk Papan Peringkat / Database Reguler'}
                    </span>
                  </p>
                  <p className="text-slate-700">
                    {saveAdminPreviewNotice ||
                      'Hasil simulasi mode Rahasia Admin secara bawaan bersifat sementara dan tidak memengaruhi rekap peserta reguler.'}
                  </p>
                </div>

                {!results.persistedToDatabase && adminBypassToken && (
                  <button
                    type="button"
                    disabled={savingAdminPreview}
                    onClick={() => void handleSaveAdminPreviewToArchive()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {savingAdminPreview ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-[#D4AF37]" />
                    )}
                    <span>
                      {savingAdminPreview ? 'Menyimpan...' : 'Simpan Hasil Pratinjau (Opsional)'}
                    </span>
                  </button>
                )}

                {results.persistedToDatabase && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669] whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Tersimpan di Arsip Admin</span>
                  </span>
                )}
              </section>
            )}

            <section className="rounded-2xl bg-[#0B192C] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-bold text-[#D4AF37] uppercase tracking-wide">
                  Hasil Simulasi CAT SKB · {results.referensiMenpan}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Skor Akhir: {results.skorSkala500} / 500
                </h2>
                {(results.terminatedByViolation || results.status === 'TERMINATED_VIOLATION') && (
                  <p className="text-xs font-bold text-amber-200 bg-red-900/75 border border-red-400/50 rounded-lg px-3.5 py-2 inline-block">
                    {results.terminationReason ||
                      'Diskualifikasi / Selesai Otomatis karena Pelanggaran Batas Pindah Tab'}{' '}
                    ({results.violationCount ?? 3}/3)
                  </p>
                )}
                <p className="text-xs sm:text-sm text-slate-300">
                  {results.namaPeserta} · {results.jabatan}
                  {results.jenjang ? ` (${results.jenjang})` : ''}
                  {results.bidangStudi ? ` · ${results.bidangStudi}` : ''} · {results.correctCount}{' '}
                  Benar dari {results.generatedCount} soal yang dikerjakan (Target{' '}
                  {results.targetSoal} soal).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPhase('entry');
                    setResults(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-400 rounded-xl transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {isAdminBypassActive
                      ? 'Ulangi / Ganti Formasi Pratinjau'
                      : 'Kembali ke Verifikasi SKB'}
                  </span>
                </button>
                {isAdminBypassActive && onBackToRuangAdmin && (
                  <button
                    type="button"
                    onClick={onBackToRuangAdmin}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-white/15 hover:bg-white/25 rounded-xl transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Ruang Admin</span>
                  </button>
                )}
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

            {/* 4 Clean Summary Metric Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                <p className="text-xs font-bold text-slate-500 uppercase">Skor Skala 500</p>
                <p className="text-3xl font-extrabold font-mono tabular-nums text-[#0B192C]">
                  {results.skorSkala500}
                  <span className="text-sm font-semibold text-slate-400"> / 500</span>
                </p>
                <p className="text-xs font-medium text-slate-600 tabular-nums">
                  Akurasi soal terbuka: {results.akurasiGeneratedPersen}%
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                <p className="text-xs font-bold text-slate-500 uppercase">Rekap Jawaban</p>
                <p className="text-3xl font-extrabold font-mono tabular-nums text-[#059669]">
                  {results.correctCount}
                  <span className="text-sm font-semibold text-slate-400"> Benar</span>
                </p>
                <p className="text-xs font-mono text-slate-600 tabular-nums">
                  {results.wrongCount} Salah · {results.unansweredCount} Kosong
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                <p className="text-xs font-bold text-slate-500 uppercase">HOTS Literasi</p>
                <p className="text-3xl font-extrabold font-mono tabular-nums text-[#0B192C]">
                  {results.literasiCorrect}
                  <span className="text-sm font-semibold text-slate-400">
                    {' '}
                    / {results.literasiTotal}
                  </span>
                </p>
                <p className="text-xs font-medium text-slate-600">Studi kasus regulasi &amp; SOP</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                <p className="text-xs font-bold text-slate-500 uppercase">HOTS Numerasi</p>
                <p className="text-3xl font-extrabold font-mono tabular-nums text-[#1D4ED8]">
                  {results.numerasiCorrect}
                  <span className="text-sm font-semibold text-slate-400">
                    {' '}
                    / {results.numerasiTotal}
                  </span>
                </p>
                <p className="text-xs font-medium text-slate-600">Analisis data &amp; hitungan</p>
              </div>
            </section>

            {/* Review & Pembahasan */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-base font-extrabold text-[#0B192C]">
                  <BookOpen className="w-4 h-4 text-[#059669]" />
                  <span>Pembahasan &amp; Kunci Jawaban ({results.generatedCount} Soal)</span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  {(
                    [
                      { id: 'ALL', label: `Semua (${results.generatedCount})` },
                      { id: 'LITERASI', label: `Literasi (${results.literasiTotal})` },
                      { id: 'NUMERASI', label: `Numerasi (${results.numerasiTotal})` },
                      { id: 'WRONG', label: 'Salah / Kosong' },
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
                {filteredReviews.map((item) => (
                  <article
                    key={item.nomor_soal}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs sm:text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#1D4ED8] font-mono">
                        No. {item.nomor_soal} ·{' '}
                        {item.segmen === 'KEMAMPUAN_UMUM'
                          ? isGuruFormasi(results.jabatan)
                            ? 'Kompetensi Pedagogik'
                            : 'Kemampuan Umum'
                          : isGuruFormasi(results.jabatan)
                            ? 'Kompetensi Profesional'
                            : 'Kemampuan Khusus'}{' '}
                        · {item.tipe_hots} · Level {item.adaptive_level}/4 · {item.ringkasan_topik}
                      </span>
                      <span
                        className={`font-bold ${item.isCorrect ? 'text-[#059669]' : 'text-red-700'}`}
                      >
                        {item.userAnswer
                          ? `Jawaban Anda: ${item.userAnswer}`
                          : 'Tidak Dijawab'}{' '}
                        · Kunci: {item.kunci_jawaban}
                      </span>
                    </div>

                    <p className="font-medium text-slate-900 leading-relaxed whitespace-pre-line">
                      {item.pertanyaan}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {OPTION_LETTERS.map((letter) => {
                        const isBest = item.kunci_jawaban === letter;
                        const isPicked = item.userAnswer === letter;
                        return (
                          <div
                            key={letter}
                            className={`px-3 py-2 rounded-lg border ${
                              isBest
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                                : isPicked
                                  ? 'bg-red-50 border-red-300 text-red-950'
                                  : 'bg-[#F8FAFC] border-slate-200 text-slate-700'
                            }`}
                          >
                            <strong className="font-mono">{letter}.</strong> {item.opsi[letter]}
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                      <p className="font-bold text-[#0B192C] mb-1 inline-flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Pembahasan &amp; Dasar Regulasi:</span>
                      </p>
                      <p className="whitespace-pre-line">{item.pembahasan}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Confirm Finish Exam Modal */}
      {phase === 'exam' && showFinishConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] bg-[#0B192C]/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#0B192C]">
              Selesaikan Simulasi CAT SKB Sekarang?
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Saat ini Anda telah membuka{' '}
              <strong className="font-mono">{questions.length}</strong> dari{' '}
              <strong className="font-mono">{targetSoal}</strong> target soal dan menjawab{' '}
              <strong className="font-mono text-[#059669]">{answeredCount}</strong> soal. Mengakhiri
              ujian akan langsung menghitung skor akhir serta membuka kunci jawaban &amp; pembahasan.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowFinishConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Lanjutkan Ujian
              </button>
              <button
                type="button"
                disabled={finishingExam}
                onClick={() => void handleFinishExam()}
                className="px-4 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg disabled:opacity-50"
              >
                {finishingExam ? 'Menghitung Nilai...' : 'Ya, Akhiri & Nilai'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter variant="light" />
    </div>
  );
};
