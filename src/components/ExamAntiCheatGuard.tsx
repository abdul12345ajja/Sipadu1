import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  EyeOff,
  Loader2,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';

export type ExamViolationType =
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'SCREENSHOT_ATTEMPT'
  | 'DEVTOOLS_SHORTCUT'
  | 'FULLSCREEN_EXIT';

export interface ExamViolationLog {
  count: number;
  maxViolations: number;
  type: ExamViolationType;
  detail: string;
  timestamp: string;
}

export interface ExamAntiCheatGuardProps {
  active: boolean;
  participantName: string;
  participantMeta?: string;
  examLabel?: string;
  isAdminPreview?: boolean;
  maxViolations?: number;
  onViolation?: (
    event: ExamViolationLog
  ) => void | Promise<{ count?: number; terminated?: boolean } | void>;
  onAutoSubmit: (
    reason: string,
    logs: ExamViolationLog[],
    violationCount: number
  ) => void | Promise<void>;
  children: React.ReactNode;
}

export const AUTO_SUBMIT_DISQUALIFICATION_REASON =
  'Diskualifikasi / Selesai Otomatis karena Pelanggaran Batas Pindah Tab';

const CLIPBOARD_WARNING_TEXT =
  'PERINGATAN KEAMANAN SIPADU: Tangkapan layar, salin-tempel, dan perekaman soal ujian CAT CPNS dilarang keras dan tercatat dalam log pelanggaran.';

export function requestExamFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  if (document.fullscreenElement) return Promise.resolve(true);
  const el = document.documentElement;
  if (!el || typeof el.requestFullscreen !== 'function') {
    return Promise.resolve(false);
  }
  return el
    .requestFullscreen()
    .then(() => true)
    .catch(() => false);
}

export function exitExamFullscreen(): void {
  if (typeof document === 'undefined') return;
  if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
    document.exitFullscreen().catch(() => {});
  }
}

function playViolationBeepAlert(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const playPulse = (startOffset: number, freq: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    playPulse(0, 880, 0.16);
    playPulse(0.2, 1046, 0.22);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio context autoplay restrictions cleanly
  }
}

function formatWatermarkTimestamp(date: Date): string {
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const ExamAntiCheatGuard: React.FC<ExamAntiCheatGuardProps> = ({
  active,
  participantName,
  participantMeta,
  examLabel = 'CAT CPNS SIPADU',
  isAdminPreview = false,
  maxViolations = 3,
  onViolation,
  onAutoSubmit,
  children,
}) => {
  const proctoringEnabled = active && !isAdminPreview;

  const [violationCount, setViolationCount] = useState(0);
  const [violationLogs, setViolationLogs] = useState<ExamViolationLog[]>([]);
  const [warningModal, setWarningModal] = useState<ExamViolationLog | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [fullscreenFallbackAllowed, setFullscreenFallbackAllowed] = useState(false);
  const [fullscreenErrorHint, setFullscreenErrorHint] = useState<string | null>(null);
  const [screenshotBlurActive, setScreenshotBlurActive] = useState(false);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [nowTimestamp, setNowTimestamp] = useState<string>(() =>
    formatWatermarkTimestamp(new Date())
  );

  const countRef = useRef(0);
  const logsRef = useRef<ExamViolationLog[]>([]);
  const lastViolationMsRef = useRef(0);
  const terminatedRef = useRef(false);
  const blurTimerRef = useRef<number | null>(null);
  const initialFullscreenCheckRef = useRef(false);

  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;
  const onAutoSubmitRef = useRef(onAutoSubmit);
  onAutoSubmitRef.current = onAutoSubmit;

  // Reset guard state whenever exam activates/deactivates
  useEffect(() => {
    if (!active) {
      countRef.current = 0;
      logsRef.current = [];
      lastViolationMsRef.current = 0;
      terminatedRef.current = false;
      initialFullscreenCheckRef.current = false;
      setViolationCount(0);
      setViolationLogs([]);
      setWarningModal(null);
      setScreenshotBlurActive(false);
      setAutoSubmitting(false);
      setFullscreenFallbackAllowed(false);
      setFullscreenErrorHint(null);
      if (blurTimerRef.current) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
      return;
    }

    if (proctoringEnabled && !initialFullscreenCheckRef.current) {
      initialFullscreenCheckRef.current = true;
      setIsFullscreen(Boolean(document.fullscreenElement));
      if (!document.fullscreenElement) {
        void requestExamFullscreen().then((entered) => {
          if (entered) {
            setIsFullscreen(true);
          }
        });
      }
    }
  }, [active, proctoringEnabled]);

  // Real-time timestamp ticker for anti-camera watermark
  useEffect(() => {
    if (!proctoringEnabled) return;
    setNowTimestamp(formatWatermarkTimestamp(new Date()));
    const timer = window.setInterval(() => {
      setNowTimestamp(formatWatermarkTimestamp(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [proctoringEnabled]);

  const triggerScreenshotProtection = useCallback(() => {
    setScreenshotBlurActive(true);
    try {
      navigator.clipboard?.writeText?.(CLIPBOARD_WARNING_TEXT).catch(() => {});
    } catch {
      // Ignore clipboard write restriction
    }
    if (blurTimerRef.current) {
      window.clearTimeout(blurTimerRef.current);
    }
    blurTimerRef.current = window.setTimeout(() => {
      setScreenshotBlurActive(false);
      blurTimerRef.current = null;
    }, 3000);
  }, []);

  const recordViolation = useCallback(
    async (type: ExamViolationType, detail: string) => {
      if (!proctoringEnabled || terminatedRef.current) return;

      const nowMs = Date.now();
      // Debounce rapid visibilitychange + window.blur pairs for single tab/app switch
      if (type !== 'SCREENSHOT_ATTEMPT' && nowMs - lastViolationMsRef.current < 900) {
        return;
      }
      if (type === 'SCREENSHOT_ATTEMPT' && nowMs - lastViolationMsRef.current < 500) {
        return;
      }
      lastViolationMsRef.current = nowMs;

      const nextLocalCount = countRef.current + 1;
      countRef.current = nextLocalCount;

      const entry: ExamViolationLog = {
        count: nextLocalCount,
        maxViolations,
        type,
        detail,
        timestamp: new Date().toISOString(),
      };
      const nextLogs = [...logsRef.current, entry];
      logsRef.current = nextLogs;

      setViolationCount(nextLocalCount);
      setViolationLogs(nextLogs);
      playViolationBeepAlert();

      if (nextLocalCount < maxViolations) {
        setWarningModal(entry);
      }

      let resolvedCount = nextLocalCount;
      let backendTerminated = false;

      if (onViolationRef.current) {
        try {
          const outcome = await onViolationRef.current(entry);
          if (outcome && typeof outcome === 'object') {
            if (typeof outcome.count === 'number' && outcome.count > resolvedCount) {
              resolvedCount = outcome.count;
              countRef.current = resolvedCount;
              setViolationCount(resolvedCount);
            }
            if (outcome.terminated) {
              backendTerminated = true;
            }
          }
        } catch {
          // Local count still enforces strict anti-cheat even if network is offline
        }
      }

      if ((resolvedCount >= maxViolations || backendTerminated) && !terminatedRef.current) {
        terminatedRef.current = true;
        setWarningModal(null);
        setAutoSubmitting(true);
        exitExamFullscreen();
        try {
          await onAutoSubmitRef.current(
            AUTO_SUBMIT_DISQUALIFICATION_REASON,
            logsRef.current,
            resolvedCount
          );
        } finally {
          setAutoSubmitting(false);
        }
      }
    },
    [proctoringEnabled, maxViolations]
  );

  // Fullscreen listener
  useEffect(() => {
    if (!proctoringEnabled) return;

    const handleFullscreenChange = () => {
      const activeFs = Boolean(document.fullscreenElement);
      setIsFullscreen(activeFs);
      if (activeFs) {
        setFullscreenErrorHint(null);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [proctoringEnabled]);

  // Strict proctoring listeners: visibilitychange, blur, clipboard, drag/select, shortcuts, PrintScreen
  useEffect(() => {
    if (!proctoringEnabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        void recordViolation(
          'TAB_SWITCH',
          'Meninggalkan halaman ujian atau berpindah ke tab browser lain.'
        );
      }
    };

    const handleWindowBlur = () => {
      if (!document.hasFocus()) {
        void recordViolation(
          'WINDOW_BLUR',
          'Jendela ujian kehilangan fokus (berpindah aplikasi atau mode split-screen).'
        );
      }
    };

    const handlePrevent = (e: Event) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = (e.key || '').toLowerCase();

      // Detect PrintScreen & OS Screenshot shortcuts (Meta+Shift+S / Ctrl+Shift+S)
      if (
        e.key === 'PrintScreen' ||
        ((e.metaKey || e.ctrlKey) && e.shiftKey && key === 's')
      ) {
        e.preventDefault();
        triggerScreenshotProtection();
        void recordViolation(
          'SCREENSHOT_ATTEMPT',
          'Terdeteksi upaya tangkapan layar (PrintScreen / Shortcut Screenshot).'
        );
        return;
      }

      // Block DevTools & Copy/Paste/Save/Print/ViewSource + Mac Cmd combos
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const isDevToolsShortcut =
        e.key === 'F12' ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key));
      const isBlockedActionShortcut =
        isCtrlOrMeta && ['c', 'v', 'x', 'a', 's', 'p', 'u'].includes(key);

      if (isDevToolsShortcut || isBlockedActionShortcut || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        triggerScreenshotProtection();
        void recordViolation(
          'SCREENSHOT_ATTEMPT',
          'Tombol PrintScreen terdeteksi selama sesi ujian aktif.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('contextmenu', handlePrevent);
    document.addEventListener('copy', handlePrevent);
    document.addEventListener('cut', handlePrevent);
    document.addEventListener('paste', handlePrevent);
    document.addEventListener('dragstart', handlePrevent);
    document.addEventListener('selectstart', handlePrevent);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('contextmenu', handlePrevent);
      document.removeEventListener('copy', handlePrevent);
      document.removeEventListener('cut', handlePrevent);
      document.removeEventListener('paste', handlePrevent);
      document.removeEventListener('dragstart', handlePrevent);
      document.removeEventListener('selectstart', handlePrevent);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, [proctoringEnabled, recordViolation, triggerScreenshotProtection]);

  const handleReturnToFullscreen = async () => {
    const ok = await requestExamFullscreen();
    if (ok || document.fullscreenElement) {
      setIsFullscreen(true);
      setFullscreenErrorHint(null);
      return;
    }

    if (!document.fullscreenEnabled) {
      setFullscreenFallbackAllowed(true);
      return;
    }

    setFullscreenErrorHint(
      'Browser menahan permintaan layar penuh. Pastikan jendela browser aktif dan klik tombol Kembali ke Layar Penuh sekali lagi.'
    );
  };

  const watermarkLabel = useMemo(() => {
    const cleanName = participantName.trim() || 'PESERTA CAT CPNS';
    const meta = participantMeta?.trim() ? ` · ${participantMeta.trim()}` : '';
    return `${cleanName}${meta} · ${nowTimestamp} · ${examLabel}`;
  }, [participantName, participantMeta, nowTimestamp, examLabel]);

  // 5. Exemption Notice when Admin Secret Mode is active
  if (!active) {
    return <>{children}</>;
  }

  if (isAdminPreview) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs text-slate-800 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2 font-bold">
            <ShieldOff className="w-4 h-4 text-[#0B192C] shrink-0" />
            <span>Mode Pengawasan Anti-Kecurangan Dinonaktifkan Khusus Admin</span>
          </span>
          <span className="text-[11px] text-slate-600">
            Layar penuh, blokir salin-tempel, deteksi pindah tab, dan diskualifikasi otomatis tidak
            diterapkan pada sesi pratinjau Admin.
          </span>
        </div>
        {children}
      </div>
    );
  }

  const mustForceFullscreenModal =
    proctoringEnabled && !isFullscreen && !fullscreenFallbackAllowed && !autoSubmitting;

  return (
    <div
      className="relative select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Compact Active Proctoring Status Strip */}
      <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-2 font-bold text-[#0B192C]">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Mode Pengawasan Ketat CAT Aktif (Layar Penuh &amp; Anti-Screenshot)</span>
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span
            className={`font-extrabold tabular-nums ${
              violationCount > 0 ? 'text-red-700' : 'text-[#059669]'
            }`}
          >
            Pelanggaran Tercatat: {violationCount} / {maxViolations}
          </span>
          {violationLogs.length > 0 && (
            <span className="text-slate-500 hidden sm:inline">
              Terakhir: {violationLogs[violationLogs.length - 1]?.type}
            </span>
          )}
        </div>
      </div>

      {/* Protected Exam Content (blurs 20px for 3 seconds on screenshot trigger) */}
      <div
        className={`relative select-none transition duration-150 ${
          screenshotBlurActive ? 'blur-[20px] pointer-events-none' : ''
        }`}
      >
        {children}
      </div>

      {/* Repeating Diagonal Transparent Participant Identity + Live Timestamp Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-30 overflow-hidden opacity-[0.06] grid grid-cols-2 md:grid-cols-3 gap-12 p-8 -rotate-24 scale-125"
      >
        {Array.from({ length: 12 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-center text-center font-mono text-xs sm:text-sm font-extrabold text-[#0B192C] tracking-wide whitespace-nowrap"
          >
            {watermarkLabel}
          </div>
        ))}
      </div>

      {/* 3-Second Anti-Screenshot Blur Overlay Notice */}
      {screenshotBlurActive && (
        <div
          role="alert"
          className="fixed inset-0 z-[85] bg-[#0B192C]/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl bg-red-950 border-2 border-red-400 text-white p-6 text-center space-y-3 shadow-2xl">
            <EyeOff className="w-10 h-10 text-red-300 mx-auto" />
            <h3 className="text-base sm:text-lg font-extrabold">
              Anti-Screenshot Aktif — Layar Soal Disamarkan
            </h3>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed">
              Tombol tangkapan layar terdeteksi. Soal disamarkan selama 3 detik, clipboard
              dibersihkan, dan kejadian dicatat sebagai pelanggaran ujian.
            </p>
          </div>
        </div>
      )}

      {/* Red Violation Warning Modal (1 & 2 of 3) */}
      {warningModal && warningModal.count < maxViolations && !autoSubmitting && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[92] bg-red-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-red-700 border-2 border-red-300 text-white p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-amber-200" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-red-100">
                  Log Pelanggaran Sistem Proctoring
                </p>
                <h3 className="text-base sm:text-lg font-extrabold leading-snug">
                  PERINGATAN PELANGGARAN KE-{warningModal.count} DARI {maxViolations}: Dilarang
                  meninggalkan halaman ujian atau membuka tab lain!
                </h3>
              </div>
            </div>

            <div className="rounded-xl bg-red-900/70 border border-red-400/50 p-3.5 text-xs text-red-50 space-y-1">
              <p className="font-bold">Deteksi Sistem: {warningModal.detail}</p>
              <p>
                Jika pelanggaran mencapai{' '}
                <strong>
                  {maxViolations} dari {maxViolations}
                </strong>
                , sistem akan otomatis menghentikan sesi, mengirim jawaban yang ada, dan menetapkan
                status diskualifikasi.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setWarningModal(null);
                void handleReturnToFullscreen();
              }}
              className="w-full py-3 px-4 rounded-xl bg-white text-red-800 hover:bg-red-50 font-extrabold text-xs sm:text-sm transition-colors"
            >
              Saya Mengerti &amp; Kembali ke Layar Penuh
            </button>
          </div>
        </div>
      )}

      {/* Mandatory Fullscreen Blocking Modal (covers all questions if ESC / exited fullscreen) */}
      {mustForceFullscreenModal && !warningModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[95] bg-[#0B192C]/95 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border-2 border-red-400 p-6 sm:p-7 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
              <Maximize2 className="w-6 h-6 text-red-700" />
            </div>
            <h3 className="text-lg font-extrabold text-[#0B192C]">
              Mode Layar Penuh Diwajibkan
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Anda keluar dari mode layar penuh (ESC). Untuk menjaga integritas simulasi CAT CPNS
              BKN, soal ujian disembunyikan sementara sampai Anda masuk kembali ke layar penuh.
            </p>
            {fullscreenErrorHint && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-950 flex items-start gap-2 text-left">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{fullscreenErrorHint}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleReturnToFullscreen()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-xs sm:text-sm font-extrabold transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Kembali ke Layar Penuh</span>
            </button>
          </div>
        </div>
      )}

      {/* Auto-Submit Forced Disqualification Overlay */}
      {autoSubmitting && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[99] bg-red-950/95 text-white flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-red-900 border-2 border-red-300 p-6 text-center space-y-3 shadow-2xl">
            <Loader2 className="w-9 h-9 animate-spin text-amber-300 mx-auto" />
            <h3 className="text-base sm:text-lg font-extrabold">
              Batas Pelanggaran ({maxViolations}/{maxViolations}) Tercapai
            </h3>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed">
              {AUTO_SUBMIT_DISQUALIFICATION_REASON}. Mengirim dan mengunci seluruh jawaban ujian
              secara otomatis...
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
