import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Eye,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  OctagonX,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { TKA_LEVEL_CONFIG } from '../../shared/tkaQuestionBank.ts';
import type {
  TkaExamResultReport,
  TkaExaminerRoomPublic,
  TkaRoomParticipantMonitorEntry,
} from '../../server/tkaService.ts';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';
import { TkaTrajectoryChartSvg } from './TkaChartVisual.tsx';

interface TkaExaminerRoomViewProps {
  onBackToPortal: () => void;
  onOpenParticipantRoom: (roomCode?: string) => void;
  onNavigatePath?: (path: FooterTargetPath, hash?: string) => void;
}

interface DashboardPayload {
  room: TkaExaminerRoomPublic;
  stats: {
    totalParticipants: number;
    activeCount: number;
    completedCount: number;
    terminatedCount: number;
    averageScore: number;
    totalViolations: number;
  };
  participants: TkaRoomParticipantMonitorEntry[];
}

type ParticipantDetailPayload = TkaExamResultReport & {
  liveMonitor: TkaRoomParticipantMonitorEntry;
};

const PENGUJI_TOKEN_STORAGE_KEY = 'sipadu_tka_penguji_token_v1';

export const TkaExaminerRoomView: React.FC<TkaExaminerRoomViewProps> = ({
  onBackToPortal,
  onOpenParticipantRoom,
  onNavigatePath,
}) => {
  const [pengujiToken, setPengujiToken] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.sessionStorage.getItem(PENGUJI_TOKEN_STORAGE_KEY) || '';
  });
  const [authTab, setAuthTab] = useState<'create' | 'login'>('create');

  // Create room form
  const [namaPenguji, setNamaPenguji] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [roomTitle, setRoomTitle] = useState('');
  const [createRoomCode, setCreateRoomCode] = useState('');
  const [createPin, setCreatePin] = useState('');

  // Login room form
  const [loginRoomCode, setLoginRoomCode] = useState('');
  const [loginPin, setLoginPin] = useState('');

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard state
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Participant detail & force-stop modal
  const [detailData, setDetailData] = useState<ParticipantDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmTerminateTarget, setConfirmTerminateTarget] =
    useState<TkaRoomParticipantMonitorEntry | null>(null);
  const [terminating, setTerminating] = useState(false);

  const handleLogout = useCallback(() => {
    setPengujiToken('');
    setDashboard(null);
    setDetailData(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(PENGUJI_TOKEN_STORAGE_KEY);
    }
  }, []);

  const fetchDashboard = useCallback(
    async (silent = false) => {
      if (!pengujiToken) return;
      if (!silent) setLoadingDash(true);
      setDashError(null);
      try {
        const res = await fetch('/api/tka/penguji/dashboard', {
          method: 'GET',
          headers: { Authorization: `Bearer ${pengujiToken}` },
          cache: 'no-store',
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: DashboardPayload;
        };
        if (res.status === 401) {
          handleLogout();
          setAuthError(json.error || 'Sesi Ruang Penguji berakhir. Silakan masuk kembali.');
          return;
        }
        if (!res.ok || !json.ok || !json.data) {
          throw new Error(json.error || 'Gagal memuat data pemantauan Ruang Penguji.');
        }
        setDashboard(json.data);
      } catch (err) {
        setDashError(err instanceof Error ? err.message : 'Kendala koneksi saat memuat dashboard.');
      } finally {
        if (!silent) setLoadingDash(false);
      }
    },
    [pengujiToken, handleLogout]
  );

  useEffect(() => {
    if (!pengujiToken) return;
    void fetchDashboard(false);
  }, [pengujiToken, fetchDashboard]);

  useEffect(() => {
    if (!pengujiToken || !autoRefresh) return;
    const id = window.setInterval(() => {
      void fetchDashboard(true);
    }, 4000);
    return () => window.clearInterval(id);
  }, [pengujiToken, autoRefresh, fetchDashboard]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/tka/penguji/create-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaPenguji: namaPenguji.trim(),
          asalSekolah: asalSekolah.trim(),
          roomTitle: roomTitle.trim(),
          roomCode: createRoomCode.trim() || undefined,
          pinPenguji: createPin.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { pengujiToken: string; room: TkaExaminerRoomPublic };
      };
      if (!res.ok || !json.ok || !json.data?.pengujiToken) {
        throw new Error(json.error || 'Gagal membuat Ruang Penguji TKA.');
      }
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(PENGUJI_TOKEN_STORAGE_KEY, json.data.pengujiToken);
      }
      setPengujiToken(json.data.pengujiToken);
      setCreatePin('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal membuat ruang.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLoginRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/tka/penguji/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: loginRoomCode.trim(),
          pinPenguji: loginPin.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { pengujiToken: string; room: TkaExaminerRoomPublic };
      };
      if (!res.ok || !json.ok || !json.data?.pengujiToken) {
        throw new Error(json.error || 'Kode Ruang atau PIN Penguji salah.');
      }
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(PENGUJI_TOKEN_STORAGE_KEY, json.data.pengujiToken);
      }
      setPengujiToken(json.data.pengujiToken);
      setLoginPin('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk ke Ruang Penguji.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOpenDetail = async (sessionId: string) => {
    if (!pengujiToken) return;
    setDetailLoading(true);
    try {
      const res = await fetch(
        `/api/tka/penguji/participant?sessionId=${encodeURIComponent(sessionId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${pengujiToken}` },
          cache: 'no-store',
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: ParticipantDetailPayload;
      };
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || 'Gagal memuat detail peserta.');
      }
      setDetailData(json.data);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Gagal membuka detail peserta.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmTerminate = async () => {
    if (!pengujiToken || !confirmTerminateTarget) return;
    setTerminating(true);
    try {
      const res = await fetch('/api/tka/penguji/terminate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pengujiToken}`,
        },
        body: JSON.stringify({
          sessionId: confirmTerminateTarget.sessionId,
          reason: `Sesi dihentikan langsung oleh Penguji (${dashboard?.room.namaPenguji || 'Pengawas'}) melalui Ruang Penguji.`,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menghentikan sesi peserta.');
      }
      setConfirmTerminateTarget(null);
      await fetchDashboard(true);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'Gagal menghentikan sesi peserta.');
    } finally {
      setTerminating(false);
    }
  };

  const handleCopyInvite = () => {
    if (!dashboard?.room.roomCode || !navigator.clipboard?.writeText) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sipadu.my.id';
    const inviteUrl = `${origin}/tka?ruang=${encodeURIComponent(dashboard.room.roomCode)}`;
    const text = `Undangan Ujian TKA Adaptif\nRuang: ${dashboard.room.roomTitle}\nKode Ruang Peserta: ${dashboard.room.roomCode}\nLink Langsung Peserta: ${inviteUrl}`;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedInvite(true);
        window.setTimeout(() => setCopiedInvite(false), 2200);
      })
      .catch(() => {});
  };

  // ==================== STAGE 1: AUTH GATE RUANG PENGUJI ====================
  if (!pengujiToken) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToPortal}
              className="text-lg font-extrabold tracking-tight text-[#0B192C] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              SIPADU · Ruang Penguji TKA
            </button>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenParticipantRoom()}
                className="px-3.5 py-2 text-xs font-bold text-[#1D4ED8] border border-[#1D4ED8]/30 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap"
              >
                Pindah ke Ruang Peserta
              </button>
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                Ruang Penguji Mandiri · Terpisah dari Ruang Peserta &amp; Pengembang
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C] leading-tight">
                Ruang Penguji &amp; Pemantauan Live Ujian TKA
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Guru, proktor, atau penguji kelas mengelola sesi ujian secara mandiri tanpa akses
                pengembang. Buat Kode Ruang sendiri dan bagikan ke peserta agar progres soal, level
                adaptif, dan pelanggaran proctoring terpantau real-time di ruangan ini.
              </p>

              <div className="rounded-2xl bg-[#0B192C] text-white p-5 space-y-2.5 text-xs">
                <p className="font-bold text-[#D4AF37] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Pemisahan Ruang &amp; Privasi Pengawasan</span>
                </p>
                <ul className="space-y-1.5 text-slate-200 leading-relaxed">
                  <li>· Ruang Penguji (/tka/penguji) terpisah penuh dari Ruang Peserta (/tka).</li>
                  <li>· Tidak menggunakan konsol pengembang; akses memakai Kode Ruang &amp; PIN Penguji.</li>
                  <li>· Penguji dapat memantau level adaptif, pelanggaran, dan menghentikan peserta.</li>
                  <li>· Pembahasan &amp; kunci jawaban hanya muncul pada soal yang dijawab peserta.</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('create');
                      setAuthError(null);
                    }}
                    className={`py-2.5 rounded-lg transition-colors ${
                      authTab === 'create'
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-600 hover:text-[#0B192C]'
                    }`}
                  >
                    Buat Ruang Penguji Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setAuthError(null);
                    }}
                    className={`py-2.5 rounded-lg transition-colors ${
                      authTab === 'login'
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-600 hover:text-[#0B192C]'
                    }`}
                  >
                    Masuk Ruang yang Sudah Ada
                  </button>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {authTab === 'create' ? (
                  <form onSubmit={(e) => void handleCreateRoom(e)} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="font-semibold text-slate-800">Nama Penguji / Guru *</span>
                        <input
                          type="text"
                          required
                          value={namaPenguji}
                          onChange={(e) => setNamaPenguji(e.target.value)}
                          placeholder="Contoh: Ibu Rahmawati, S.Pd."
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <span className="font-semibold text-slate-800">Asal Sekolah / Instansi</span>
                        <input
                          type="text"
                          value={asalSekolah}
                          onChange={(e) => setAsalSekolah(e.target.value)}
                          placeholder="Contoh: SMAN 1 Nusantara"
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                        />
                      </label>

                      <label className="block space-y-1.5 sm:col-span-2">
                        <span className="font-semibold text-slate-800">Judul Sesi / Kelas Ujian</span>
                        <input
                          type="text"
                          value={roomTitle}
                          onChange={(e) => setRoomTitle(e.target.value)}
                          placeholder="Contoh: Ujian TKA Kelas XII IPA 1 - Gelombang 1"
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <span className="font-semibold text-slate-800">
                          Kode Ruang (Opsional, Otomatis Jika Kosong)
                        </span>
                        <input
                          type="text"
                          value={createRoomCode}
                          onChange={(e) => setCreateRoomCode(e.target.value.toUpperCase())}
                          placeholder="Contoh: KELAS-12A"
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono uppercase focus:outline-none focus:border-[#0B192C]"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <span className="font-semibold text-slate-800">
                          Buat PIN Penguji (Min. 4 Karakter) *
                        </span>
                        <input
                          type="password"
                          required
                          minLength={4}
                          value={createPin}
                          onChange={(e) => setCreatePin(e.target.value)}
                          placeholder="PIN rahasia ruang Anda"
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-sm font-bold transition-colors disabled:opacity-60"
                    >
                      {authLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <KeyRound className="w-4 h-4 text-[#D4AF37]" />
                      )}
                      <span>Buat &amp; Buka Ruang Pemantauan Penguji</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleLoginRoom(e)} className="space-y-4 text-xs">
                    <label className="block space-y-1.5">
                      <span className="font-semibold text-slate-800">Kode Ruang Penguji *</span>
                      <input
                        type="text"
                        required
                        value={loginRoomCode}
                        onChange={(e) => setLoginRoomCode(e.target.value.toUpperCase())}
                        placeholder="Masukkan Kode Ruang (mis. KELAS-12A)"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono uppercase focus:outline-none focus:border-[#0B192C]"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="font-semibold text-slate-800">PIN Penguji *</span>
                      <input
                        type="password"
                        required
                        value={loginPin}
                        onChange={(e) => setLoginPin(e.target.value)}
                        placeholder="Masukkan PIN Penguji"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-sm font-bold transition-colors disabled:opacity-60"
                    >
                      {authLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#D4AF37]" />
                      )}
                      <span>Masuk Ruang Penguji</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </main>

        <SiteFooter onNavigatePath={onNavigatePath} />
      </div>
    );
  }

  // ==================== STAGE 2: LIVE EXAMINER MONITORING DASHBOARD ====================
  const room = dashboard?.room;
  const stats = dashboard?.stats;
  const participants = dashboard?.participants ?? [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-40 bg-[#0B192C] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
              Ruang Penguji TKA · {room?.roomTitle || 'Pemantauan Kelas'}
            </h1>
            <p className="text-[11px] text-[#D4AF37] font-mono truncate">
              Kode Ruang: {room?.roomCode || '—'} · Penguji: {room?.namaPenguji || '—'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#D4AF37] hover:bg-amber-300 text-[#0B192C] text-xs font-extrabold whitespace-nowrap"
            >
              {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
              <span>{copiedInvite ? 'Link Tersalin' : 'Salin Link Peserta'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenParticipantRoom(room?.roomCode)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold whitespace-nowrap"
            >
              <span>Ruang Peserta</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rekap</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
        {/* Room Sharing Banner */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#1D4ED8] uppercase tracking-wider">
              Instruksi untuk Peserta Ujian
            </p>
            <p className="text-xs sm:text-sm text-slate-700">
              Minta peserta membuka halaman <strong>Ruang Peserta (/tka)</strong> dan memasukkan{' '}
              <strong>Kode Ruang:</strong>{' '}
              <span className="font-mono font-extrabold text-[#0B192C] bg-slate-100 px-2 py-0.5 rounded">
                {room?.roomCode || '—'}
              </span>{' '}
              agar seluruh aktivitas ujian muncul langsung di dashboard penguji ini.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 no-print">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="accent-[#0B192C]"
              />
              <span>Live Auto-Refresh (4d)</span>
            </label>
            <button
              type="button"
              onClick={() => void fetchDashboard(false)}
              disabled={loadingDash}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B192C]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
          </div>
        </section>

        {dashError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
          >
            {dashError}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#0B192C]" />
              <span>Total Peserta Terpantau</span>
            </span>
            <p className="text-2xl font-mono font-extrabold text-[#0B192C] tabular-nums">
              {stats?.totalParticipants ?? 0}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#0284C7]" />
              <span>Sedang Mengerjakan</span>
            </span>
            <p className="text-2xl font-mono font-extrabold text-[#0284C7] tabular-nums">
              {stats?.activeCount ?? 0}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#059669]" />
              <span>Rata-rata Skor Selesai</span>
            </span>
            <p className="text-2xl font-mono font-extrabold text-[#059669] tabular-nums">
              {stats?.averageScore ?? 0}{' '}
              <span className="text-xs font-normal text-slate-500">/ 1000</span>
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-red-700" />
              <span>Total Pelanggaran / Diskualifikasi</span>
            </span>
            <p className="text-2xl font-mono font-extrabold text-red-700 tabular-nums">
              {stats?.totalViolations ?? 0}{' '}
              <span className="text-xs font-normal text-slate-500">
                ({stats?.terminatedCount ?? 0} berhenti)
              </span>
            </p>
          </div>
        </section>

        {/* Live Participant Table */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-extrabold text-[#0B192C]">
              Daftar Peserta Ruang {room?.roomCode}
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {participants.length} peserta tercatat
            </span>
          </div>

          {participants.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#0B192C]">
                Belum Ada Peserta Masuk ke Ruang {room?.roomCode}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Bagikan link atau Kode Ruang di atas kepada murid. Begitu peserta memulai ujian di
                Ruang Peserta, progres soal, level adaptif, dan pelanggaran akan tampil di sini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[#0B192C] border-b border-slate-200">
                    <th className="px-4 py-3 text-left font-bold">Peserta</th>
                    <th className="px-4 py-3 text-left font-bold">Jenjang / Sekolah</th>
                    <th className="px-4 py-3 text-center font-bold">Progres</th>
                    <th className="px-4 py-3 text-center font-bold">Level Adaptif</th>
                    <th className="px-4 py-3 text-center font-bold">Pelanggaran</th>
                    <th className="px-4 py-3 text-center font-bold">Status</th>
                    <th className="px-4 py-3 text-right font-bold">Skor Akhir</th>
                    <th className="px-4 py-3 text-right font-bold no-print">Aksi Penguji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {participants.map((p) => (
                    <tr key={p.sessionId} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0B192C]">{p.namaMurid}</p>
                        <p className="font-mono text-[11px] text-slate-500">{p.nisn}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p className="font-semibold">{p.jenjang}</p>
                        <p className="text-[11px] text-slate-500">{p.asalSekolah}</p>
                      </td>
                      <td className="px-4 py-3 text-center font-mono tabular-nums">
                        <span className="font-bold text-[#0B192C]">
                          {p.answeredCount}/{p.totalQuestions}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          Soal #{p.currentNomorSoal}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono tabular-nums">
                        <span className="font-bold text-[#0284C7]">Level {p.currentLevel}</span>
                        <span className="block text-[11px] text-slate-500">
                          Puncak Lvl {p.highestLevelReached}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-bold tabular-nums">
                        <span
                          className={
                            p.violationCount >= 3
                              ? 'text-red-700'
                              : p.violationCount > 0
                                ? 'text-amber-700'
                                : 'text-[#059669]'
                          }
                        >
                          {p.violationCount} / {p.maxViolations}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">
                        {p.status === 'ACTIVE' ? (
                          <span className="text-[#0284C7]">Mengerjakan</span>
                        ) : p.status === 'COMPLETED' ? (
                          <span className="text-[#059669]">Selesai</span>
                        ) : (
                          <span className="text-red-700">
                            {p.terminatedByExaminer ? 'Dihentikan Penguji' : 'Diskualifikasi'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-[#0B192C] tabular-nums">
                        {typeof p.skorAkhir === 'number' ? p.skorAkhir : '—'}
                      </td>
                      <td className="px-4 py-3 text-right no-print">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleOpenDetail(p.sessionId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-[#0B192C]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          {p.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() => setConfirmTerminateTarget(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-[11px] font-bold text-red-800"
                            >
                              <OctagonX className="w-3.5 h-3.5" />
                              <span>Hentikan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Participant Detail Modal */}
      {(detailLoading || detailData) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[95] bg-[#0B192C]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-[#0B192C]">
                  {detailData ? `${detailData.namaMurid} (${detailData.nisn})` : 'Memuat Detail...'}
                </h3>
                {detailData && (
                  <p className="text-xs text-slate-500 font-mono">
                    Sesi {detailData.sessionId} · Skor: {detailData.skorAkhir}/1000 · Terjawab:{' '}
                    {detailData.answeredCount}/{detailData.totalQuestions}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailData(null)}
                aria-label="Tutup detail peserta"
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {detailLoading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memuat rekaman ujian peserta...</span>
                </div>
              ) : (
                detailData && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                        <span className="font-bold text-[#0284C7] flex items-center gap-1.5">
                          <Calculator className="w-4 h-4" />
                          <span>Numerasi HOTS</span>
                        </span>
                        <p className="font-mono text-lg font-extrabold text-[#0B192C]">
                          {detailData.numerasi.correctCount}/{detailData.numerasi.totalQuestions} benar (
                          {detailData.numerasi.accuracyPercent}%)
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                        <span className="font-bold text-[#059669] flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4" />
                          <span>Literasi HOTS</span>
                        </span>
                        <p className="font-mono text-lg font-extrabold text-[#0B192C]">
                          {detailData.literasi.correctCount}/{detailData.literasi.totalQuestions} benar (
                          {detailData.literasi.accuracyPercent}%)
                        </p>
                      </div>
                    </div>

                    <TkaTrajectoryChartSvg trajectory={detailData.trajectory} />

                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B192C]">
                        Log Pelanggaran ({detailData.violationCount})
                      </h4>
                      {detailData.violationLogs.length === 0 ? (
                        <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                          <span>Tidak ada pelanggaran tercatat.</span>
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {detailData.violationLogs.map((log) => (
                            <div
                              key={`${log.count}-${log.timestamp}`}
                              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
                            >
                              <span className="font-mono font-bold text-red-900">
                                #{log.count} · {log.type}
                              </span>
                              <span className="text-red-800">{log.detail}</span>
                              <span className="font-mono text-[11px] text-red-700">
                                {new Date(log.timestamp).toLocaleTimeString('id-ID')} WIB
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B192C]">
                        Rekap Soal yang Telah Dijawab ({detailData.reviewItems.length} Soal)
                      </h4>
                      {detailData.reviewItems.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Peserta belum mengirimkan jawaban pada soal mana pun.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {detailData.reviewItems.map((item) => (
                            <div
                              key={item.nomorSoal}
                              className="rounded-lg border border-slate-200 p-3 text-xs space-y-1"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono font-bold text-[#0B192C]">
                                  No. {item.nomorSoal} · {item.domain} · Level {item.level}
                                </span>
                                <span
                                  className={`font-bold ${
                                    item.isCorrect ? 'text-[#059669]' : 'text-red-700'
                                  }`}
                                >
                                  {item.isCorrect
                                    ? `Benar (${item.selectedOption})`
                                    : `Salah (Pilih ${item.selectedOption}, Kunci ${item.kunciJawaban})`}
                                </span>
                              </div>
                              <p className="font-medium text-slate-800">{item.pertanyaan}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Force-Stop Modal */}
      {confirmTerminateTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[98] bg-[#0B192C]/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-red-700">
              <OctagonX className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-extrabold">Hentikan Sesi Ujian Peserta?</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Anda akan menghentikan paksa ujian atas nama{' '}
              <strong>{confirmTerminateTarget.namaMurid}</strong> ({confirmTerminateTarget.nisn}).
              Sesi peserta akan langsung dikunci dan dikumpulkan.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTerminateTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={terminating}
                onClick={() => void handleConfirmTerminate()}
                className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                {terminating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Ya, Hentikan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter onNavigatePath={onNavigatePath} />
    </div>
  );
};
