import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Flag,
  GraduationCap,
  Loader2,
  Lock,
  Maximize2,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  TKA_DURATION_SECONDS,
  TKA_LEVEL_CONFIG,
  TKA_TOTAL_QUESTIONS,
  type TkaClientQuestion,
  type TkaDifficultyLevel,
  type TkaOptionKey,
} from '../../shared/tkaQuestionBank.ts';
import type { TkaExamResultReport, TkaJenjang } from '../../server/tkaService.ts';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';
import { TkaCertificateShtka } from './TkaCertificateShtka.tsx';
import { TkaStimulusChartSvg, TkaTrajectoryChartSvg } from './TkaChartVisual.tsx';
import {
  exitTkaFullscreen,
  requestTkaFullscreen,
  TkaProctoringGuard,
  type TkaViolationLog,
} from './TkaProctoringGuard.tsx';

interface TkaExamViewProps {
  onBackToPortal: () => void;
  onOpenExaminerRoom?: () => void;
  onNavigatePath?: (path: FooterTargetPath, hash?: string) => void;
  initialRoomCode?: string;
}

type TkaStage = 'LOBBY' | 'EXAM' | 'RESULT';
type ReviewFilter = 'ALL' | 'WRONG' | 'NUMERASI' | 'LITERASI';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const TKA_DEVICE_ID_STORAGE_KEY = 'sipadu_tka_device_id_v1';
const TKA_SEEN_QIDS_STORAGE_KEY = 'sipadu_tka_seen_qids_v1';

function getOrCreateTkaDeviceId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.localStorage.getItem(TKA_DEVICE_ID_STORAGE_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(TKA_DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return '';
  }
}

function loadSeenTkaQuestionIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TKA_SEEN_QIDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((x) => String(x ?? '').trim())
      .filter((x) => x.length > 0)
      .slice(-250);
  } catch {
    return [];
  }
}

function recordSeenTkaQuestionIds(questions: TkaClientQuestion[]): void {
  if (typeof window === 'undefined' || !Array.isArray(questions) || questions.length === 0) return;
  try {
    const current = loadSeenTkaQuestionIds();
    const merged = new Set<string>(current);
    for (const q of questions) {
      if (q?.id) merged.add(q.id);
    }
    const bounded = Array.from(merged).slice(-250);
    window.localStorage.setItem(TKA_SEEN_QIDS_STORAGE_KEY, JSON.stringify(bounded));
  } catch {
    // Ignore localStorage quota/private mode errors
  }
}

export const TkaExamView: React.FC<TkaExamViewProps> = ({
  onBackToPortal,
  onOpenExaminerRoom,
  onNavigatePath,
  initialRoomCode = '',
}) => {
  const [stage, setStage] = useState<TkaStage>('LOBBY');

  // Lobby participant form
  const [namaMurid, setNamaMurid] = useState('');
  const [nisn, setNisn] = useState('');
  const [roomCode, setRoomCode] = useState(() => {
    if (initialRoomCode.trim()) return initialRoomCode.trim().toUpperCase();
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('ruang');
      if (q && q.trim()) return q.trim().toUpperCase();
    }
    return '';
  });
  const [jenjang, setJenjang] = useState<TkaJenjang>('SMA/SMK/MA');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [paktaChecked, setPaktaChecked] = useState(true);

  // Session state
  const [sessionId, setSessionId] = useState('');
  const [activeRoomCode, setActiveRoomCode] = useState('UMUM');
  const [snapshotToken, setSnapshotToken] = useState('');
  const [questions, setQuestions] = useState<TkaClientQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, TkaOptionKey>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [currentNomor, setCurrentNomor] = useState(1);
  const [currentLevel, setCurrentLevel] = useState<TkaDifficultyLevel>(2);
  const [showSystemLevelIndicator, setShowSystemLevelIndicator] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(TKA_DURATION_SECONDS);
  const [starting, setStarting] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Results state
  const [resultReport, setResultReport] = useState<TkaExamResultReport | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('ALL');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const answersRef = useRef<Record<number, TkaOptionKey>>({});
  answersRef.current = answers;
  const sessionIdRef = useRef('');
  sessionIdRef.current = sessionId;
  const snapshotTokenRef = useRef('');
  snapshotTokenRef.current = snapshotToken;
  const finishingRef = useRef(false);

  const currentQuestion = useMemo(
    () => questions.find((q) => q.nomorSoal === currentNomor) ?? questions[0] ?? null,
    [questions, currentNomor]
  );

  const buildHeaders = useCallback((): Record<string, string> => {
    return { 'Content-Type': 'application/json' };
  }, []);

  const handleFinishExam = useCallback(
    async (violationMeta?: {
      terminatedByViolation: boolean;
      reason: string;
      logs: TkaViolationLog[];
      count: number;
    }) => {
      if (finishingRef.current || !sessionIdRef.current) return;
      finishingRef.current = true;
      setFinishing(true);
      setConfirmFinishOpen(false);
      setErrorMsg(null);

      try {
        const res = await fetch('/api/tka/exam/finish', {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            snapshotToken: snapshotTokenRef.current,
            editedAnswers: answersRef.current,
            terminatedByViolation: violationMeta?.terminatedByViolation ?? false,
            violationCount: violationMeta?.count,
            violationLogs: violationMeta?.logs,
            terminationReason: violationMeta?.reason,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: TkaExamResultReport;
        };
        if (!res.ok || !json.ok || !json.data) {
          throw new Error(json.error || 'Gagal menghitung hasil akhir Ujian TKA.');
        }

        exitTkaFullscreen();
        setResultReport(json.data);
        setStage('RESULT');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal menyelesaikan Ujian TKA.');
      } finally {
        finishingRef.current = false;
        setFinishing(false);
      }
    },
    [buildHeaders]
  );

  // Global countdown timer while EXAM stage is active
  useEffect(() => {
    if (stage !== 'EXAM') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, handleFinishExam]);

  // Live check whether Examiner force-stopped this participant from Ruang Penguji
  useEffect(() => {
    if (stage !== 'EXAM' || !sessionId) return;
    const statusPoller = window.setInterval(() => {
      void (async () => {
        try {
          const res = await fetch('/api/tka/exam/status', {
            method: 'POST',
            headers: buildHeaders(),
            body: JSON.stringify({
              sessionId: sessionIdRef.current,
              snapshotToken: snapshotTokenRef.current,
            }),
          });
          const json = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            data?: {
              terminatedByExaminer?: boolean;
              terminationReason?: string | null;
            };
          };
          if (res.ok && json.ok && json.data?.terminatedByExaminer) {
            void handleFinishExam({
              terminatedByViolation: true,
              reason:
                json.data.terminationReason ||
                'Sesi ujian dihentikan oleh Penguji melalui Ruang Penguji.',
              logs: [],
              count: 0,
            });
          }
        } catch {
          // Ignore transient polling error
        }
      })();
    }, 6000);
    return () => window.clearInterval(statusPoller);
  }, [stage, sessionId, buildHeaders, handleFinishExam]);

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (namaMurid.trim().length < 2) {
      setErrorMsg('Nama Lengkap Murid wajib diisi minimal 2 karakter.');
      return;
    }
    if (nisn.trim().length < 4) {
      setErrorMsg('NISN / Nomor Induk Siswa wajib diisi (minimal 4 digit).');
      return;
    }
    if (!paktaChecked) {
      setErrorMsg('Harap menyetujui Pakta Integritas & Pengawasan Ujian TKA terlebih dahulu.');
      return;
    }

    // Strict requirement: Mandatory Fullscreen BEFORE exam starts
    if (typeof document !== 'undefined' && document.fullscreenEnabled) {
      const entered = await requestTkaFullscreen();
      if (!entered && !document.fullscreenElement) {
        setErrorMsg(
          'Mode Layar Penuh (Fullscreen) ditolak browser. Ujian TKA wajib dijalankan pada layar penuh; izinkan fullscreen lalu klik Mulai Ujian kembali.'
        );
        return;
      }
    }

    setStarting(true);
    try {
      const res = await fetch('/api/tka/exam/start', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({
          namaMurid: namaMurid.trim(),
          nisn: nisn.trim(),
          roomCode: roomCode.trim() || undefined,
          jenjang,
          asalSekolah: asalSekolah.trim() || 'Sekolah Peserta SIPADU',
          deviceId: getOrCreateTkaDeviceId() || undefined,
          excludeQuestionIds: loadSeenTkaQuestionIds(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          sessionId: string;
          snapshotToken: string;
          roomCode: string;
          currentNomorSoal: number;
          currentLevel: TkaDifficultyLevel;
          durationSeconds: number;
          questions: TkaClientQuestion[];
          answers: Record<number, TkaOptionKey>;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || 'Gagal memulai sesi Ujian TKA.');
      }

      recordSeenTkaQuestionIds(json.data.questions);
      setSessionId(json.data.sessionId);
      setSnapshotToken(json.data.snapshotToken);
      setActiveRoomCode(json.data.roomCode || 'UMUM');
      setQuestions(json.data.questions);
      setAnswers(json.data.answers || {});
      setFlagged([]);
      setCurrentNomor(json.data.currentNomorSoal || 1);
      setCurrentLevel(json.data.currentLevel || 2);
      setSecondsLeft(json.data.durationSeconds || TKA_DURATION_SECONDS);
      setResultReport(null);
      setStage('EXAM');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      exitTkaFullscreen();
      setErrorMsg(err instanceof Error ? err.message : 'Kendala jaringan saat memulai Ujian TKA.');
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = (nomor: number, option: TkaOptionKey) => {
    setAnswers((prev) => ({ ...prev, [nomor]: option }));
  };

  const handleToggleFlag = (nomor: number) => {
    setFlagged((prev) =>
      prev.includes(nomor) ? prev.filter((item) => item !== nomor) : [...prev, nomor]
    );
  };

  const handleSaveAndNext = async () => {
    if (!currentQuestion || advancing) return;
    setErrorMsg(null);

    // If user is on an already-unlocked earlier question, just move forward locally without calling adaptive endpoint unless they reached frontier
    if (currentNomor < questions.length) {
      setCurrentNomor(currentNomor + 1);
      return;
    }

    // If user is on the 40th question (last question), open finish confirmation
    if (currentNomor >= TKA_TOTAL_QUESTIONS && questions.length >= TKA_TOTAL_QUESTIONS) {
      setConfirmFinishOpen(true);
      return;
    }

    setAdvancing(true);
    try {
      const res = await fetch('/api/tka/exam/answer', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({
          sessionId,
          snapshotToken,
          currentNomorSoal: currentNomor,
          selectedOption: answers[currentNomor] ?? null,
          editedAnswers: answers,
          flagged,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          snapshotToken: string;
          currentNomorSoal: number;
          currentLevel: TkaDifficultyLevel;
          questions: TkaClientQuestion[];
          answers: Record<number, TkaOptionKey>;
          terminatedByExaminer?: boolean;
          terminationReason?: string | null;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || 'Gagal memuat soal adaptif berikutnya.');
      }

      if (json.data.terminatedByExaminer) {
        await handleFinishExam({
          terminatedByViolation: true,
          reason:
            json.data.terminationReason ||
            'Sesi ujian dihentikan oleh Penguji melalui Ruang Penguji.',
          logs: [],
          count: 0,
        });
        return;
      }

      recordSeenTkaQuestionIds(json.data.questions);
      setSnapshotToken(json.data.snapshotToken);
      setQuestions(json.data.questions);
      setAnswers(json.data.answers);
      setCurrentNomor(json.data.currentNomorSoal);
      setCurrentLevel(json.data.currentLevel);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal melanjutkan soal.');
    } finally {
      setAdvancing(false);
    }
  };

  const handleProctoringViolation = useCallback(
    async (entry: TkaViolationLog) => {
      if (!sessionIdRef.current) return;
      const res = await fetch('/api/tka/exam/violation', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          snapshotToken: snapshotTokenRef.current,
          violationType: entry.type,
          violationDetail: entry.detail,
          timestamp: entry.timestamp,
          editedAnswers: answersRef.current,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          snapshotToken?: string;
          violationCount?: number;
          terminated?: boolean;
        };
      };
      if (json.data?.snapshotToken) {
        setSnapshotToken(json.data.snapshotToken);
      }
      return {
        count: json.data?.violationCount,
        terminated: json.data?.terminated,
      };
    },
    [buildHeaders]
  );

  const handleAutoSubmitViolation = useCallback(
    async (reason: string, logs: TkaViolationLog[], count: number) => {
      await handleFinishExam({
        terminatedByViolation: true,
        reason,
        logs,
        count,
      });
    },
    [handleFinishExam]
  );

  const answeredReviewItems = useMemo(() => {
    if (!resultReport) return [];
    // Pastikan hanya soal yang BENAR-BENAR DIJAWAB yang menampilkan kunci jawaban & pembahasan
    return resultReport.reviewItems.filter((item) => Boolean(item.selectedOption));
  }, [resultReport]);

  const filteredReviewItems = useMemo(() => {
    switch (reviewFilter) {
      case 'WRONG':
        return answeredReviewItems.filter((item) => !item.isCorrect);
      case 'NUMERASI':
        return answeredReviewItems.filter((item) => item.domain === 'NUMERASI');
      case 'LITERASI':
        return answeredReviewItems.filter((item) => item.domain === 'LITERASI');
      default:
        return answeredReviewItems;
    }
  }, [answeredReviewItems, reviewFilter]);

  const handleCopyReport = () => {
    if (!resultReport || !navigator.clipboard?.writeText) return;
    const summaryText = [
      `LAPORAN HASIL UJIAN TKA ADAPTIF — SIPADU.MY.ID`,
      `Nama Murid: ${resultReport.namaMurid} (${resultReport.nisn})`,
      `Jenjang / Sekolah: ${resultReport.jenjang} · ${resultReport.asalSekolah}`,
      `Skor Akhir Adaptif: ${resultReport.skorAkhir} / 1000 (${resultReport.skorPersenBerbobot}%)`,
      `Predikat: ${resultReport.predikat}`,
      `Jawaban Benar: ${resultReport.correctCount} / ${resultReport.totalQuestions}`,
      `Level Tertinggi Dicapai: Level ${resultReport.highestLevelReached} (${TKA_LEVEL_CONFIG[resultReport.highestLevelReached].cognitiveRange})`,
      `Numerasi: ${resultReport.numerasi.correctCount}/${resultReport.numerasi.totalQuestions} benar (${resultReport.numerasi.accuracyPercent}%)`,
      `Literasi: ${resultReport.literasi.correctCount}/${resultReport.literasi.totalQuestions} benar (${resultReport.literasi.accuracyPercent}%)`,
      `Log Pelanggaran Proctoring: ${resultReport.violationCount} kali`,
    ].join('\n');

    navigator.clipboard
      .writeText(summaryText)
      .then(() => {
        setCopiedSummary(true);
        window.setTimeout(() => setCopiedSummary(false), 2200);
      })
      .catch(() => {});
  };

  // ==================== STAGE 1: LOBBY ====================
  if (stage === 'LOBBY') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={onBackToPortal}
              className="text-lg font-extrabold tracking-tight text-[#0B192C] hover:text-[#0284C7] transition-colors whitespace-nowrap shrink-0"
            >
              SIPADU · Ruang Peserta TKA
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={onBackToPortal}
                className="hover:text-[#0B192C] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Beranda Portal
              </button>
              <span className="text-[#0B192C] font-semibold whitespace-nowrap shrink-0">
                Ruang Peserta (/tka)
              </span>
              {onOpenExaminerRoom && (
                <button
                  type="button"
                  onClick={onOpenExaminerRoom}
                  className="text-[#1D4ED8] font-bold hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Ruang Penguji (/tka/penguji)
                </button>
              )}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              {onOpenExaminerRoom && (
                <button
                  type="button"
                  onClick={onOpenExaminerRoom}
                  className="md:hidden px-3 py-2 text-xs font-bold text-[#1D4ED8] border border-[#1D4ED8]/30 bg-blue-50 rounded-lg whitespace-nowrap shrink-0"
                >
                  Ruang Penguji
                </button>
              )}
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Portal Utama</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Info & Adaptive Spec */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#0284C7]">
                  Standar Evaluasi Kemendikdasmen · 40 Soal HOTS Adaptif (C4–C6)
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C] leading-tight text-balance">
                  Ujian TKA Bahasa Indonesia (Literasi) &amp; Matematika (Numerasi)
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Menggabungkan 20 soal TKA Bahasa Indonesia berbasis bacaan/tabel dan 20 soal TKA
                  Matematika berbasis data/grafik dalam tampilan Dual-Panel. Selesai ujian, peserta
                  langsung memperoleh Sertifikat Hasil Simulasi TKA (SHTKA) PDF otomatis.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <h2 className="text-sm font-bold text-[#0B192C] border-b border-slate-100 pb-2.5">
                  Skema Bobot &amp; Struktur Ujian TKA
                </h2>
                <div className="space-y-3 text-xs">
                  {([1, 2, 3, 4] as TkaDifficultyLevel[]).map((lvl) => {
                    const info = TKA_LEVEL_CONFIG[lvl];
                    return (
                      <div
                        key={lvl}
                        className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-[#0B192C]">{info.label}</p>
                          <p className="text-slate-600">{info.description}</p>
                        </div>
                        <span className="font-mono font-bold text-[#0284C7] whitespace-nowrap shrink-0 tabular-nums">
                          {info.weightPoints} poin
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[#0B192C] text-white p-5 space-y-2.5 text-xs">
                <p className="font-bold text-[#D4AF37] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Standar Pengawasan Exam Browser (Anti-Kecurangan)</span>
                </p>
                <ul className="space-y-1.5 text-slate-200 leading-relaxed">
                  <li>· Sistem acak per peserta: soal &amp; posisi opsi A–E diacak sehingga berbeda dari teman sekamar.</li>
                  <li>· Otomatis anti-ulang: jika keluar lalu masuk kembali, sistem langsung memberi paket soal baru.</li>
                  <li>· Wajib mode Layar Penuh (ESC mengunci layar dan mencatat pelanggaran).</li>
                  <li>· Deteksi pindah tab, Alt+Tab, dan split-screen (batas toleransi 3 kali).</li>
                  <li>· Blokir klik kanan, seleksi teks, F12/Inspect Element, serta PrintScreen.</li>
                  <li>· Watermark identitas bergerak (Nama · NISN · Waktu · sipadu.my.id).</li>
                </ul>
              </div>
            </div>

            {/* Right Launch Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={(e) => void handleStartExam(e)}
                className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-white flex items-center justify-center shrink-0">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-[#0B192C]">
                        Identitas Peserta Ujian TKA
                      </h2>
                      <p className="text-xs text-slate-500">
                        40 Soal · 20 Numerasi &amp; 20 Literasi · Durasi 60 Menit
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <label className="block space-y-1.5 sm:col-span-2">
                    <span className="font-semibold text-slate-800">Nama Lengkap Murid *</span>
                    <input
                      type="text"
                      required
                      value={namaMurid}
                      onChange={(e) => setNamaMurid(e.target.value)}
                      placeholder="Contoh: Nadia Putri Lestari"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">NISN / ID Peserta *</span>
                    <input
                      type="text"
                      required
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value)}
                      placeholder="Contoh: 0084912345"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Jenjang Pendidikan *</span>
                    <select
                      value={jenjang}
                      onChange={(e) => setJenjang(e.target.value as TkaJenjang)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B192C]"
                    >
                      <option value="SMA/SMK/MA">SMA / SMK / MA</option>
                      <option value="SMP/MTs">SMP / MTs</option>
                      <option value="SD/MI">SD / MI</option>
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Asal Sekolah / Madrasah</span>
                    <input
                      type="text"
                      value={asalSekolah}
                      onChange={(e) => setAsalSekolah(e.target.value)}
                      placeholder="Contoh: SD/MI Percontohan SIPADU"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">
                      Kode Ruang Penguji (Dari Guru/Penguji)
                    </span>
                    <input
                      type="text"
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      placeholder="Mis. KELAS-12A (kosong = Umum)"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono uppercase focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={paktaChecked}
                    onChange={(e) => setPaktaChecked(e.target.checked)}
                    className="mt-0.5 accent-[#0B192C]"
                  />
                  <span>
                    Saya memahami bahwa ujian TKA ini diawasi secara ketat (wajib layar penuh, anti-pindah
                    tab maksimal 3 kali, blokir salin/screenshot) dan progres saya terpantau oleh
                    Penguji pada Ruang Penguji TKA.
                  </span>
                </label>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={starting}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-sm font-bold transition-colors disabled:opacity-60"
                >
                  {starting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyiapkan Sesi Ujian Adaptif...</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4 shrink-0" />
                      <span>Aktifkan Layar Penuh &amp; Mulai Ujian TKA</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </main>

        <SiteFooter onNavigatePath={onNavigatePath} />
      </div>
    );
  }

  // ==================== STAGE 2: ACTIVE ADAPTIVE EXAM ====================
  if (stage === 'EXAM' && currentQuestion) {
    const answeredCount = Object.keys(answers).length;
    const isLowTime = secondsLeft <= 300;
    const isFrontier = currentNomor === questions.length;
    const isLastOfAll = currentNomor >= TKA_TOTAL_QUESTIONS && questions.length >= TKA_TOTAL_QUESTIONS;

    const stimulusText = currentQuestion.stimulus_text ?? currentQuestion.stimulusPassage;
    const stimulusTable =
      currentQuestion.stimulus_table ??
      (currentQuestion.stimulus_data?.kind === 'table'
        ? currentQuestion.stimulus_data.table
        : currentQuestion.stimulusTable);
    const stimulusChart =
      currentQuestion.stimulus_data?.kind === 'chart'
        ? currentQuestion.stimulus_data.chart
        : currentQuestion.stimulusChart;
    const mataUjiLabel =
      currentQuestion.mataUji ??
      (currentQuestion.domain === 'NUMERASI'
        ? 'TKA Matematika (Numerasi)'
        : 'TKA Bahasa Indonesia (Literasi)');

    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        {/* Clean Single-Row Top Bar */}
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-base font-extrabold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0">
                Ujian TKA Adaptif
              </span>
              <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                ·
              </span>
              <span className="text-xs font-medium text-slate-600 truncate hidden sm:inline">
                {namaMurid} ({nisn}) · Ruang {activeRoomCode}
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <span className="hidden md:inline font-semibold text-slate-700 whitespace-nowrap">
                Soal {currentNomor} / {TKA_TOTAL_QUESTIONS}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold whitespace-nowrap ${
                  isLowTime ? 'text-red-700' : 'text-[#0B192C]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>{formatCountdown(secondsLeft)}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmFinishOpen(true)}
              disabled={finishing}
              className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              Kumpulkan Ujian
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
          <TkaProctoringGuard
            active={stage === 'EXAM'}
            namaMurid={namaMurid}
            nisn={nisn}
            isAdminPreview={false}
            maxViolations={3}
            onViolation={handleProctoringViolation}
            onAutoSubmit={handleAutoSubmitViolation}
          >
            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
              >
                {errorMsg}
              </div>
            )}

            {/* Dual-Panel Exam Workspace: Left Stimulus (6 cols), Right Question & Controls (6 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* PANEL KIRI: STIMULUS (Scroll Independen) */}
              <section
                aria-label="Panel Stimulus Bacaan dan Data"
                className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 flex flex-col lg:h-[calc(100vh-7.5rem)] overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-extrabold ${
                        currentQuestion.domain === 'NUMERASI' ? 'text-[#0284C7]' : 'text-[#059669]'
                      }`}
                    >
                      {currentQuestion.domain === 'NUMERASI' ? (
                        <Calculator className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{mataUjiLabel}</span>
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600 font-medium">{currentQuestion.topik}</span>
                  </div>

                  <span className="text-[11px] font-semibold text-slate-500">
                    Stimulus Soal {currentQuestion.nomorSoal}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Kompetensi HOTS: {currentQuestion.indikatorHots}
                    </p>
                    {currentQuestion.stimulusTitle && (
                      <h2 className="text-base sm:text-lg font-extrabold text-[#0B192C] leading-snug">
                        {currentQuestion.stimulusTitle}
                      </h2>
                    )}
                  </div>

                  {stimulusText && stimulusText.length > 0 && (
                    <div className="space-y-3.5 font-serif text-[15px] leading-[1.75] text-slate-800">
                      {stimulusText.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  )}

                  {stimulusTable && (
                    <div className="space-y-2 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                      <p className="text-xs font-bold text-[#0B192C]">
                        {stimulusTable.title}
                      </p>
                      <table className="w-full text-xs border-collapse border border-slate-300 bg-white">
                        <thead>
                          <tr className="bg-slate-100 text-[#0B192C]">
                            {stimulusTable.headers.map((h) => (
                              <th
                                key={h}
                                className="border border-slate-300 px-3 py-2 text-left font-bold"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {stimulusTable.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="border border-slate-300 px-3 py-2 text-slate-700 tabular-nums"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {stimulusChart && <TkaStimulusChartSvg chart={stimulusChart} />}
                </div>
              </section>

              {/* PANEL KANAN: SOAL, PILIHAN A-E, INDIKATOR 1-40, & NAVIGASI */}
              <section
                aria-label="Panel Soal dan Pilihan Jawaban"
                className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 flex flex-col lg:h-[calc(100vh-7.5rem)] overflow-hidden"
              >
                {/* Header Soal & Indikator Progres */}
                <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-[#0B192C] tabular-nums">
                      Soal Nomor {currentQuestion.nomorSoal} dari {TKA_TOTAL_QUESTIONS}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono font-bold text-[#059669] tabular-nums">
                      {answeredCount}/{TKA_TOTAL_QUESTIONS} Terjawab
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSystemLevelIndicator((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#0B192C] font-medium whitespace-nowrap"
                    title="Indikator level kesulitan dicatat sistem dan opsional ditampilkan"
                  >
                    {showSystemLevelIndicator ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span className="font-mono font-bold text-[#0B192C]">
                          Level {currentQuestion.level} ({currentQuestion.cognitive})
                        </span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Status Adaptif Tercatat</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Body Panel Kanan: Soal + Opsi A-E + Peta Indikator 1-40 */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                  <p className="text-[15px] sm:text-base font-semibold text-[#0B192C] leading-relaxed">
                    {currentQuestion.pertanyaan}
                  </p>

                  {/* Options A-E */}
                  <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban soal">
                    {(['A', 'B', 'C', 'D', 'E'] as TkaOptionKey[]).map((optKey) => {
                      const selected = answers[currentQuestion.nomorSoal] === optKey;
                      return (
                        <button
                          key={optKey}
                          type="button"
                          onClick={() => handleSelectOption(currentQuestion.nomorSoal, optKey)}
                          className={`w-full min-h-[46px] text-left rounded-xl border px-4 py-2.5 flex items-start gap-3 transition-colors ${
                            selected
                              ? 'border-[#0B192C] bg-[#0B192C]/[0.05] text-[#0B192C]'
                              : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                              selected
                                ? 'bg-[#0B192C] text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {optKey}
                          </span>
                          <span className="text-xs sm:text-sm leading-relaxed pt-0.5">
                            {currentQuestion.opsi[optKey]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Indikator Nomor Soal 1-40 */}
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span className="font-bold text-[#0B192C]">Indikator Nomor Soal (1–40)</span>
                      <span className="tabular-nums">
                        Ganjil: Numerasi · Genap: Literasi · Level aktif: {currentLevel}
                      </span>
                    </div>

                    <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5">
                      {Array.from({ length: TKA_TOTAL_QUESTIONS }).map((_, idx) => {
                        const num = idx + 1;
                        const unlocked = num <= questions.length;
                        const isCurrent = num === currentNomor;
                        const isAnswered = Boolean(answers[num]);
                        const isFlagged = flagged.includes(num);

                        return (
                          <button
                            key={num}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => unlocked && setCurrentNomor(num)}
                            title={
                              unlocked
                                ? `Soal ${num} (${
                                    num % 2 === 1
                                      ? 'TKA Matematika / Numerasi'
                                      : 'TKA Bahasa Indonesia / Literasi'
                                  })`
                                : `Soal ${num} terbuka secara adaptif setelah soal sebelumnya`
                            }
                            className={`h-8 rounded-md font-mono text-[11px] font-bold tabular-nums border flex items-center justify-center transition-colors ${
                              isCurrent
                                ? 'bg-[#0B192C] text-white border-[#0B192C]'
                                : !unlocked
                                  ? 'bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed'
                                  : isFlagged
                                    ? 'bg-amber-50 text-amber-900 border-amber-400'
                                    : isAnswered
                                      ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#0B192C]'
                            }`}
                          >
                            {unlocked ? num : <Lock className="w-2.5 h-2.5 text-slate-300" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#0B192C] inline-block" />
                        <span>Dibuka</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 border border-emerald-400 inline-block" />
                        <span>Terjawab</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-100 border border-amber-400 inline-block" />
                        <span>Ragu-ragu</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-slate-100 border border-slate-200 inline-block" />
                        <span>Adaptif Terkunci</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Kontrol Navigasi (Sebelumnya, Ragu-ragu, Selanjutnya) */}
                <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentNomor <= 1}
                      onClick={() => setCurrentNomor((n) => Math.max(1, n - 1))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B192C] disabled:opacity-40 whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Sebelumnya</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleFlag(currentQuestion.nomorSoal)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                        flagged.includes(currentQuestion.nomorSoal)
                          ? 'border-amber-400 bg-amber-50 text-amber-950'
                          : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>
                        {flagged.includes(currentQuestion.nomorSoal) ? 'Ditandai Ragu' : 'Ragu-ragu'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleSaveAndNext()}
                    disabled={advancing}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-xs sm:text-sm font-bold whitespace-nowrap disabled:opacity-60"
                  >
                    {advancing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Menyesuaikan Soal Adaptif...</span>
                      </>
                    ) : isLastOfAll ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Selesai &amp; Kumpulkan Ujian</span>
                      </>
                    ) : isFrontier ? (
                      <>
                        <span>Simpan &amp; Selanjutnya</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <span>Selanjutnya</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </section>
            </div>
          </TkaProctoringGuard>
        </main>

        {/* Confirm Submit Modal */}
        {confirmFinishOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[97] bg-[#0B192C]/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg font-bold text-[#0B192C]">
                Kumpulkan Jawaban Ujian TKA?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Anda telah membuka <strong>{questions.length}</strong> dari{' '}
                <strong>{TKA_TOTAL_QUESTIONS}</strong> soal dan menjawab{' '}
                <strong>{answeredCount}</strong> soal. Setelah dikumpulkan, sistem menghitung skor
                adaptif berbobot secara final.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmFinishOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Lanjutkan Mengerjakan
                </button>
                <button
                  type="button"
                  disabled={finishing}
                  onClick={() => void handleFinishExam()}
                  className="px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {finishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Ya, Kumpulkan Sekarang</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== STAGE 3: RESULTS & GURU/ADMIN REPORT ====================
  if (stage === 'RESULT' && resultReport) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={onBackToPortal}
              className="text-base sm:text-lg font-extrabold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0"
            >
              SIPADU · Laporan Hasil TKA
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B192C] whitespace-nowrap"
              >
                {copiedSummary ? (
                  <Check className="w-3.5 h-3.5 text-[#059669]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedSummary ? 'Laporan Disalin' : 'Salin Laporan'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const certEl = document.getElementById('sertifikat-shtka');
                  if (certEl) {
                    certEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37] bg-[#0B192C] hover:bg-[#162D4D] text-white text-xs font-bold whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Sertifikat SHTKA (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B192C] whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('LOBBY');
                  setResultReport(null);
                  setQuestions([]);
                  setAnswers({});
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ujian Baru</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-6">
          {/* Primary Score Summary Banner */}
          <section
            className={`no-print rounded-2xl border p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
              resultReport.terminatedByViolation
                ? 'bg-red-950 border-red-400 text-white'
                : 'bg-[#0B192C] border-[#D4AF37]/45 text-white'
            }`}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
                <span>No. SHTKA: {resultReport.nomorSertifikat}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {resultReport.namaMurid} ({resultReport.nisn})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {resultReport.jenjang} · {resultReport.asalSekolah}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
                {resultReport.predikat}
              </h1>
              {resultReport.terminatedByViolation && resultReport.terminationReason && (
                <p className="text-xs sm:text-sm text-red-200 font-medium">
                  {resultReport.terminationReason}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-200 font-mono tabular-nums">
                <span>
                  Literasi (0–100): <strong className="text-white">{resultReport.nilaiLiterasiSkala100}</strong> ({resultReport.kategoriLiterasi})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Numerasi (0–100): <strong className="text-white">{resultReport.nilaiNumerasiSkala100}</strong> ({resultReport.kategoriNumerasi})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Level Puncak:{' '}
                  <strong className="text-[#D4AF37]">
                    Level {resultReport.highestLevelReached}
                  </strong>
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/15 px-6 py-4 text-left lg:text-right shrink-0">
              <span className="block text-[11px] font-semibold text-[#D4AF37]">
                Skor Akhir Adaptif Berbobot
              </span>
              <span className="block text-4xl font-mono font-extrabold text-white tabular-nums">
                {resultReport.skorAkhir}
              </span>
              <span className="block text-xs text-slate-300 font-mono tabular-nums">
                Skala 1000 ({resultReport.skorPersenBerbobot}% bobot)
              </span>
            </div>
          </section>

          {/* Sertifikat Hasil Simulasi TKA (SHTKA) A4 Landscape */}
          <TkaCertificateShtka report={resultReport} />

          {/* Numerasi vs Literasi Comparison Grid */}
          <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-6">
            {[resultReport.numerasi, resultReport.literasi].map((dom) => (
              <section
                key={dom.domain}
                className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-[#0B192C] flex items-center gap-2">
                    {dom.domain === 'NUMERASI' ? (
                      <Calculator className="w-4 h-4 text-[#0284C7]" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-[#059669]" />
                    )}
                    <span>
                      Domain {dom.domain === 'NUMERASI' ? 'Numerasi HOTS' : 'Literasi HOTS'}
                    </span>
                  </h2>
                  <span className="font-mono text-lg font-extrabold text-[#0B192C] tabular-nums">
                    {dom.accuracyPercent}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <span className="block text-[11px] text-slate-500 font-sans">Jawaban Benar</span>
                    <span className="text-base font-bold text-[#0B192C]">
                      {dom.correctCount}/{dom.totalQuestions}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <span className="block text-[11px] text-slate-500 font-sans">Poin Berbobot</span>
                    <span className="text-base font-bold text-[#0B192C]">
                      {dom.weightedPoints}/{dom.maxWeightedPoints}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <span className="block text-[11px] text-slate-500 font-sans">Level Puncak</span>
                    <span className="text-base font-bold text-[#0284C7]">
                      Lvl {dom.highestLevelReached}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs pt-1">
                  {([1, 2, 3, 4] as TkaDifficultyLevel[]).map((lvl) => {
                    const stat = dom.byLevel[lvl];
                    const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                    return (
                      <div key={lvl} className="flex items-center justify-between gap-3">
                        <span className="text-slate-600">
                          Level {lvl} ({TKA_LEVEL_CONFIG[lvl].weightPoints} pts)
                        </span>
                        <span className="font-mono font-semibold text-[#0B192C] tabular-nums">
                          {stat.correct} / {stat.total} benar ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Adaptive Level Trajectory Chart & Level Statistics */}
          <section className="no-print rounded-2xl bg-white border border-slate-200 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#0B192C] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#0284C7]" />
                <span>Statistik Pergerakan Level Adaptif &amp; Distribusi Kesulitan</span>
              </h2>
              <span className="text-xs font-mono font-bold text-[#0B192C] tabular-nums">
                Level Tertinggi: Level {resultReport.highestLevelReached}
              </span>
            </div>

            <TkaTrajectoryChartSvg trajectory={resultReport.trajectory} />

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-50 text-[#0B192C]">
                    <th className="border border-slate-200 px-3 py-2 text-left font-bold">
                      Tingkat Kesulitan
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-left font-bold">
                      Taksonomi Kognitif
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-right font-bold">
                      Bobot / Soal
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-right font-bold">
                      Soal Ditemui
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-right font-bold">
                      Dijawab Benar
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resultReport.levelStats.map((row) => (
                    <tr key={row.level}>
                      <td className="border border-slate-200 px-3 py-2 font-semibold text-[#0B192C]">
                        {row.label}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-slate-600">
                        {row.cognitiveRange}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right font-mono tabular-nums">
                        {row.weightPoints} poin
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right font-mono tabular-nums">
                        {row.totalPresented}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right font-mono font-bold text-[#059669] tabular-nums">
                        {row.correctCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Proctoring Violation History Log */}
          <section className="no-print rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#0B192C] flex items-center gap-2">
                {resultReport.violationCount > 0 ? (
                  <ShieldAlert className="w-4 h-4 text-red-700" />
                ) : (
                  <Award className="w-4 h-4 text-[#059669]" />
                )}
                <span>Log Riwayat Pengawasan Proctoring (Tercatat ke Ruang Penguji)</span>
              </h2>
              <span
                className={`text-xs font-mono font-bold tabular-nums ${
                  resultReport.violationCount > 0 ? 'text-red-700' : 'text-[#059669]'
                }`}
              >
                Total Pelanggaran: {resultReport.violationCount} / 3
              </span>
            </div>

            {resultReport.violationLogs.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-950 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                <span>
                  0 pelanggaran tercatat. Peserta menyelesaikan sesi ujian TKA dalam mode layar penuh
                  secara jujur dan tertib.
                </span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-red-50 text-red-950">
                      <th className="border border-slate-200 px-3 py-2 text-left font-bold">Ke-</th>
                      <th className="border border-slate-200 px-3 py-2 text-left font-bold">
                        Waktu Kejadian
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-left font-bold">
                        Jenis Pelanggaran
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-left font-bold">
                        Keterangan Sistem
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultReport.violationLogs.map((log) => (
                      <tr key={`${log.count}-${log.timestamp}`}>
                        <td className="border border-slate-200 px-3 py-2 font-mono font-bold text-red-700 tabular-nums">
                          {log.count}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleTimeString('id-ID')} WIB
                        </td>
                        <td className="border border-slate-200 px-3 py-2 font-mono font-semibold text-[#0B192C]">
                          {log.type}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-slate-700">
                          {log.detail}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Pembahasan Soal HOTS (Hanya Soal yang Dijawab Peserta) */}
          <section className="no-print rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#0B192C]">
                  Pembahasan Soal HOTS &amp; Kunci Jawaban
                </h2>
                <p className="text-xs text-slate-500">
                  Menampilkan khusus {answeredReviewItems.length} soal yang telah dijawab dari{' '}
                  {resultReport.totalQuestions} soal. Soal yang belum dijawab tidak menampilkan kunci
                  maupun pembahasan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                {(
                  [
                    { key: 'ALL', label: `Semua Terjawab (${answeredReviewItems.length})` },
                    { key: 'WRONG', label: 'Jawaban Salah' },
                    { key: 'NUMERASI', label: 'Numerasi' },
                    { key: 'LITERASI', label: 'Literasi' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setReviewFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                      reviewFilter === tab.key
                        ? 'bg-white text-[#0B192C] font-bold shadow-xs'
                        : 'text-slate-600 hover:text-[#0B192C]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredReviewItems.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-6 text-center text-xs text-slate-600">
                {answeredReviewItems.length === 0
                  ? 'Belum ada soal yang dijawab oleh peserta pada sesi ini, sehingga kunci jawaban dan pembahasan tidak ditampilkan.'
                  : 'Tidak ada soal terjawab yang sesuai dengan filter kategori ini.'}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReviewItems.map((item) => (
                  <article
                    key={item.nomorSoal}
                    className="rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#0B192C] tabular-nums">
                          No. {item.nomorSoal}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-semibold text-[#0284C7]">
                          {item.domain}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-600">
                          Level {item.level} ({item.cognitive}) · {item.weightPoints} poin
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          item.isCorrect ? 'text-[#059669]' : 'text-red-700'
                        }`}
                      >
                        {item.isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {item.isCorrect
                            ? `Benar · Pilihan ${item.selectedOption} (+${item.earnedPoints} poin)`
                            : `Salah · Pilihan ${item.selectedOption}, Kunci ${item.kunciJawaban}`}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm font-semibold text-[#0B192C] leading-relaxed">
                      {item.pertanyaan}
                    </p>

                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed space-y-1">
                      <p className="font-bold text-[#0B192C]">
                        Kunci Jawaban {item.kunciJawaban}: {item.opsi[item.kunciJawaban]}
                      </p>
                      <p>{item.pembahasan}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>

        <div className="no-print">
          <SiteFooter onNavigatePath={onNavigatePath} />
        </div>
      </div>
    );
  }

  return null;
};
