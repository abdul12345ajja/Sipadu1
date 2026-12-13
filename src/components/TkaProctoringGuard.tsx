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

export type TkaViolationType =
  | 'FULLSCREEN_EXIT'
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'SCREENSHOT_ATTEMPT'
  | 'DEVTOOLS_SHORTCUT'
  | 'ALT_TAB_ATTEMPT';

export interface TkaViolationLog {
  count: number;
  maxViolations: number;
  type: TkaViolationType;
  detail: string;
  timestamp: string;
}

export interface TkaProctoringGuardProps {
  active: boolean;
  namaMurid: string;
  nisn: string;
  isAdminPreview?: boolean;
  maxViolations?: number;
  onViolation?: (
    entry: TkaViolationLog
  ) => void | Promise<{ count?: number; terminated?: boolean } | void>;
  onAutoSubmit: (
    reason: string,
    logs: TkaViolationLog[],
    violationCount: number
  ) => void | Promise<void>;
  children: React.ReactNode;
}

const CLIPBOARD_BLOCK_MSG =
  'PERINGATAN PROCTORING SIPADU.MY.ID: Penyalinan dan tangkapan layar soal Ujian TKA dilarang keras.';

export const TKA_AUTO_SUBMIT_REASON =
  'Ujian TKA dihentikan otomatis dan jawaban dikumpulkan karena pelanggaran proctoring mencapai batas maksimal 3 kali.';

export function requestTkaFullscreen(): Promise<boolean> {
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

export function exitTkaFullscreen(): void {
  if (typeof document === 'undefined') return;
  if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
    document.exitFullscreen().catch(() => {});
  }
}

function playTkaBeepAlert(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const tone = (offset: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + offset);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + dur);
    };
    tone(0, 880, 0.15);
    tone(0.18, 1046, 0.22);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore browser audio autoplay block
  }
}

function formatLiveTimestamp(d: Date): string {
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const TkaProctoringGuard: React.FC<TkaProctoringGuardProps> = ({
  active,
  namaMurid,
  nisn,
  isAdminPreview = false,
  maxViolations = 3,
  onViolation,
  onAutoSubmit,
  children,
}) => {
  const strictEnabled = active && !isAdminPreview;

  const [violationCount, setViolationCount] = useState(0);
  const [violationLogs, setViolationLogs] = useState<TkaViolationLog[]>([]);
  const [warningModal, setWarningModal] = useState<TkaViolationLog | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [fullscreenHint, setFullscreenHint] = useState<string | null>(null);
  const [fullscreenUnsupported, setFullscreenUnsupported] = useState(false);
  const [windowFocused, setWindowFocused] = useState(true);
  const [screenshotBlanked, setScreenshotBlanked] = useState(false);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [liveClock, setLiveClock] = useState(() => formatLiveTimestamp(new Date()));

  const countRef = useRef(0);
  const logsRef = useRef<TkaViolationLog[]>([]);
  const lastViolationMsRef = useRef(0);
  const terminatedRef = useRef(false);
  const screenshotTimerRef = useRef<number | null>(null);
  const wasFullscreenRef = useRef(false);

  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;
  const onAutoSubmitRef = useRef(onAutoSubmit);
  onAutoSubmitRef.current = onAutoSubmit;

  useEffect(() => {
    if (!active) {
      countRef.current = 0;
      logsRef.current = [];
      lastViolationMsRef.current = 0;
      terminatedRef.current = false;
      wasFullscreenRef.current = false;
      setViolationCount(0);
      setViolationLogs([]);
      setWarningModal(null);
      setWindowFocused(true);
      setScreenshotBlanked(false);
      setAutoSubmitting(false);
      setFullscreenHint(null);
      setFullscreenUnsupported(false);
      if (screenshotTimerRef.current) {
        window.clearTimeout(screenshotTimerRef.current);
        screenshotTimerRef.current = null;
      }
      return;
    }

    if (strictEnabled) {
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fsActive);
      wasFullscreenRef.current = fsActive;
      setWindowFocused(document.hasFocus());
      if (!fsActive) {
        void requestTkaFullscreen().then((entered) => {
          if (entered) {
            setIsFullscreen(true);
            wasFullscreenRef.current = true;
          }
        });
      }
    }
  }, [active, strictEnabled]);

  // Moving watermark live clock (1s)
  useEffect(() => {
    if (!active) return;
    setLiveClock(formatLiveTimestamp(new Date()));
    const timer = window.setInterval(() => {
      setLiveClock(formatLiveTimestamp(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const triggerScreenshotScreenBlank = useCallback(() => {
    setScreenshotBlanked(true);
    try {
      navigator.clipboard?.writeText?.(CLIPBOARD_BLOCK_MSG).catch(() => {});
    } catch {
      // Ignore clipboard write restrictions
    }
    if (screenshotTimerRef.current) {
      window.clearTimeout(screenshotTimerRef.current);
    }
    screenshotTimerRef.current = window.setTimeout(() => {
      setScreenshotBlanked(false);
      screenshotTimerRef.current = null;
    }, 3000);
  }, []);

  const recordViolation = useCallback(
    async (type: TkaViolationType, detail: string) => {
      if (!strictEnabled || terminatedRef.current) return;

      const nowMs = Date.now();
      // Debounce simultaneous blur + visibilitychange or repeated key hold
      const minGap = type === 'SCREENSHOT_ATTEMPT' ? 550 : 900;
      if (nowMs - lastViolationMsRef.current < minGap) {
        return;
      }
      lastViolationMsRef.current = nowMs;

      const nextCount = countRef.current + 1;
      countRef.current = nextCount;

      const entry: TkaViolationLog = {
        count: nextCount,
        maxViolations,
        type,
        detail,
        timestamp: new Date().toISOString(),
      };
      const nextLogs = [...logsRef.current, entry];
      logsRef.current = nextLogs;

      setViolationCount(nextCount);
      setViolationLogs(nextLogs);
      playTkaBeepAlert();

      if (nextCount < maxViolations) {
        setWarningModal(entry);
      }

      let resolvedCount = nextCount;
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
          // Local strict guard proceeds even if network request fails
        }
      }

      if ((resolvedCount >= maxViolations || backendTerminated) && !terminatedRef.current) {
        terminatedRef.current = true;
        setWarningModal(null);
        setAutoSubmitting(true);
        exitTkaFullscreen();
        try {
          await onAutoSubmitRef.current(
            TKA_AUTO_SUBMIT_REASON,
            logsRef.current,
            resolvedCount
          );
        } finally {
          setAutoSubmitting(false);
        }
      }
    },
    [strictEnabled, maxViolations]
  );

  // Fullscreen exit monitor: records FULLSCREEN_EXIT violation & locks exam until re-entered
  useEffect(() => {
    if (!strictEnabled) return;

    const handleFullscreenChange = () => {
      const nowFs = Boolean(document.fullscreenElement);
      setIsFullscreen(nowFs);
      if (nowFs) {
        wasFullscreenRef.current = true;
        setFullscreenHint(null);
      } else if (wasFullscreenRef.current && !terminatedRef.current) {
        void recordViolation(
          'FULLSCREEN_EXIT',
          'Keluar dari mode Layar Penuh (ESC) saat Ujian TKA sedang berlangsung.'
        );
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [strictEnabled, recordViolation]);

  // Strict browser locks: visibilitychange, window.onblur/focus, shortcuts, contextmenu, PrintScreen
  useEffect(() => {
    if (!strictEnabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setWindowFocused(false);
        void recordViolation(
          'TAB_SWITCH',
          'Membuka tab browser lain atau menyembunyikan jendela ujian TKA.'
        );
      } else {
        setWindowFocused(document.hasFocus());
      }
    };

    const handleWindowBlur = () => {
      setWindowFocused(false);
      if (!document.hasFocus()) {
        void recordViolation(
          'WINDOW_BLUR',
          'Jendela ujian kehilangan fokus (pindah aplikasi, split-screen, atau Alt+Tab).'
        );
      }
    };

    const handleWindowFocus = () => {
      setWindowFocused(true);
    };

    const prevOnBlur = window.onblur;
    window.onblur = handleWindowBlur;

    const preventEvent = (e: Event) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = (e.key || '').toLowerCase();

      // PrintScreen or OS snipping shortcuts
      if (
        e.key === 'PrintScreen' ||
        ((e.metaKey || e.ctrlKey) && e.shiftKey && key === 's')
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerScreenshotScreenBlank();
        void recordViolation(
          'SCREENSHOT_ATTEMPT',
          'Percobaan tangkapan layar (PrintScreen / Shortcut Screenshot) terdeteksi.'
        );
        return;
      }

      // Block Alt+Tab / Alt shortcuts
      if (e.altKey && key === 'tab') {
        e.preventDefault();
        e.stopPropagation();
        void recordViolation(
          'ALT_TAB_ATTEMPT',
          'Kombinasi tombol Alt+Tab untuk berpindah jendela terdeteksi.'
        );
        return;
      }

      // Block DevTools (F12, Ctrl+Shift+I/J/C, Cmd+Opt+I/J/C)
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const isDevTools =
        e.key === 'F12' ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key));

      if (isDevTools) {
        e.preventDefault();
        e.stopPropagation();
        void recordViolation(
          'DEVTOOLS_SHORTCUT',
          'Percobaan membuka Inspect Element / Developer Tools (F12 / Ctrl+Shift+I).'
        );
        return;
      }

      // Block Copy, Paste, Cut, Select All, Save, Print, View Source
      const isBlockedCombo =
        isCtrlOrMeta && ['c', 'v', 'x', 'a', 's', 'p', 'u'].includes(key);
      if (isBlockedCombo || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        triggerScreenshotScreenBlank();
        void recordViolation(
          'SCREENSHOT_ATTEMPT',
          'Tombol PrintScreen terdeteksi selama Ujian TKA aktif.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('contextmenu', preventEvent);
    document.addEventListener('copy', preventEvent);
    document.addEventListener('cut', preventEvent);
    document.addEventListener('paste', preventEvent);
    document.addEventListener('dragstart', preventEvent);
    document.addEventListener('selectstart', preventEvent);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      window.onblur = prevOnBlur;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('contextmenu', preventEvent);
      document.removeEventListener('copy', preventEvent);
      document.removeEventListener('cut', preventEvent);
      document.removeEventListener('paste', preventEvent);
      document.removeEventListener('dragstart', preventEvent);
      document.removeEventListener('selectstart', preventEvent);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, [strictEnabled, recordViolation, triggerScreenshotScreenBlank]);

  const handleEnterFullscreen = async () => {
    const entered = await requestTkaFullscreen();
    if (entered || document.fullscreenElement) {
      setIsFullscreen(true);
      wasFullscreenRef.current = true;
      setFullscreenHint(null);
      return;
    }
    if (!document.fullscreenEnabled) {
      setFullscreenUnsupported(true);
      return;
    }
    setFullscreenHint(
      'Browser menahan permintaan layar penuh. Pastikan jendela aktif dan klik tombol Kembali ke Layar Penuh.'
    );
  };

  const watermarkText = useMemo(() => {
    const student = namaMurid.trim() || 'PESERTA TKA';
    const idNum = nisn.trim() || 'NISN';
    return `${student} · ${idNum} · ${liveClock} · sipadu.my.id`;
  }, [namaMurid, nisn, liveClock]);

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
          <span className="inline-flex items-center gap-2 font-semibold">
            <ShieldOff className="w-4 h-4 text-[#0B192C] shrink-0" />
            <span>Mode Pratinjau Guru/Admin TKA Aktif</span>
          </span>
          <span className="text-[11px] text-slate-600">
            Pengawasan layar penuh dan diskualifikasi otomatis dinonaktifkan selama pratinjau admin.
          </span>
        </div>
        {children}
      </div>
    );
  }

  const mustBlockForFullscreen =
    strictEnabled && !isFullscreen && !fullscreenUnsupported && !autoSubmitting;
  const shouldObscureContent =
    screenshotBlanked || !windowFocused || mustBlockForFullscreen;

  return (
    <div
      className="tka-proctoring-surface relative"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Clean Single-Line Proctoring Telemetry Bar */}
      <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-[#0B192C]">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Pengawasan Ketat Ujian TKA Aktif · Layar Penuh &amp; Anti-Screenshot</span>
        </span>
        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className={violationCount > 0 ? 'font-bold text-red-700' : 'font-semibold text-[#059669]'}>
            Pelanggaran: {violationCount} / {maxViolations}
          </span>
          {violationLogs.length > 0 && (
            <span className="text-slate-500 hidden sm:inline">
              · Terakhir: {violationLogs[violationLogs.length - 1]?.type}
            </span>
          )}
        </div>
      </div>

      {/* Protected Exam Surface (instant blur when unfocused, exited fullscreen, or PrintScreen detected) */}
      <div
        className={`relative transition duration-100 ${
          shouldObscureContent ? 'blur-[24px] opacity-20 pointer-events-none select-none' : ''
        }`}
      >
        {children}
      </div>

      {/* Moving Repeating Transparent Security Watermark (Nama Murid · NISN · Timestamp · sipadu.my.id) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-30 overflow-hidden opacity-[0.065]"
      >
        <div className="tka-watermark-drift w-full h-full grid grid-cols-2 lg:grid-cols-3 gap-14 p-10">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-center text-center font-mono text-xs font-bold text-[#0B192C] whitespace-nowrap"
            >
              {watermarkText}
            </div>
          ))}
        </div>
      </div>

      {/* PrintScreen Anti-Screenshot Blank Notice */}
      {screenshotBlanked && (
        <div
          role="alert"
          className="fixed inset-0 z-[88] bg-[#0B192C]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl bg-red-950 border border-red-400 text-white p-6 text-center space-y-3 shadow-2xl">
            <EyeOff className="w-10 h-10 text-red-300 mx-auto" />
            <h3 className="text-lg font-bold">Proteksi Anti-Screenshot Aktif</h3>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed">
              Tombol tangkapan layar terdeteksi. Tampilan soal disamarkan sementara, papan klip
              dibersihkan, dan pelanggaran dicatat ke laporan guru/admin sipadu.my.id.
            </p>
          </div>
        </div>
      )}

      {/* Hard Red Violation Warning Modal (Strike 1 & 2 of 3) */}
      {warningModal && warningModal.count < maxViolations && !autoSubmitting && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[94] bg-red-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-red-700 border border-red-300 text-white p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-amber-200" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono font-semibold text-red-100">
                  Log Pengawasan Ujian TKA · sipadu.my.id
                </p>
                <h3 className="text-base sm:text-lg font-bold leading-snug">
                  PERINGATAN PELANGGARAN KE-{warningModal.count} DARI {maxViolations}: Dilarang
                  meninggalkan ruang ujian!
                </h3>
              </div>
            </div>

            <div className="rounded-xl bg-red-900/75 border border-red-400/50 p-3.5 text-xs text-red-50 space-y-1.5">
              <p className="font-semibold">Pelanggaran Terdeteksi: {warningModal.detail}</p>
              <p>
                Batas toleransi maksimal adalah 3 pelanggaran. Pada pelanggaran ke-{maxViolations},
                sistem otomatis menghentikan ujian dan mengumpulkan jawaban Anda.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setWarningModal(null);
                setWindowFocused(true);
                void handleEnterFullscreen();
              }}
              className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-white text-red-800 hover:bg-red-50 font-bold text-xs sm:text-sm transition-colors"
            >
              Saya Mengerti &amp; Kembali ke Layar Penuh
            </button>
          </div>
        </div>
      )}

      {/* Mandatory Fullscreen Lock Overlay */}
      {mustBlockForFullscreen && !warningModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[96] bg-[#0B192C]/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
              <Maximize2 className="w-6 h-6 text-red-700" />
            </div>
            <h3 className="text-lg font-bold text-[#0B192C]">
              Mode Layar Penuh Wajib Aktif
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Ujian TKA dikunci apabila browser keluar dari mode layar penuh. Klik tombol di bawah
              untuk kembali ke mode layar penuh dan membuka soal ujian.
            </p>
            {fullscreenHint && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950 flex items-start gap-2 text-left">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{fullscreenHint}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleEnterFullscreen()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Kembali ke Layar Penuh</span>
            </button>
          </div>
        </div>
      )}

      {/* Auto-Submit Forced Termination Modal */}
      {autoSubmitting && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[99] bg-red-950/95 text-white flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-red-900 border border-red-300 p-6 text-center space-y-3 shadow-2xl">
            <Loader2 className="w-9 h-9 animate-spin text-amber-300 mx-auto" />
            <h3 className="text-base sm:text-lg font-bold">
              Batas Pelanggaran ({maxViolations}/{maxViolations}) Terlampaui
            </h3>
            <p className="text-xs sm:text-sm text-red-100 leading-relaxed">
              {TKA_AUTO_SUBMIT_REASON} Mengirim jawaban ujian sekarang...
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
