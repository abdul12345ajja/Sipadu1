import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  getJenjangOptionsForJabatan,
  isGuruFormasi,
  resolveSkbBidangStudiOptions,
  SKB_KISI_KISI_CATALOG,
} from '../../shared/skbKisiKisi.ts';
import { loadCpnsParticipantSession } from '../utils/cpnsSessionStorage.ts';
import { APP_COPYRIGHT_FULL } from '../utils/schoolGovernance.ts';

export interface AdminBypassSessionState {
  bypassToken: string;
  expiresAt: string;
}

interface PackageOptionGroup {
  groupLabel: string;
  items: Array<{
    sku: string;
    label: string;
    detail: string;
  }>;
}

interface GeneratedGiftTokenResult {
  token: string;
  tokenType: 'CPNS2026' | 'SIPADU';
  sku: string;
  packageName: string;
  merchantOrderId: string;
  amount: number;
  quotaTotal?: number;
  userId?: string;
  documentId?: string;
  createdAt: string;
}

interface RuangAdminPageProps {
  session: AdminBypassSessionState | null;
  onAuthenticated: (nextSession: AdminBypassSessionState) => void;
  onLockSession: () => void;
  onEnterCpnsVip: () => void;
  onEnterSkbVip: (preset: {
    jabatan: string;
    jenjang: string;
    bidangStudi: string;
    targetSoal: 80 | 100;
  }) => void;
  onEnterAllDocsVip: () => void;
  onBackToPortal: () => void;
}

const PACKAGE_OPTION_GROUPS: PackageOptionGroup[] = [
  {
    groupLabel: 'Simulasi CAT SKD CPNS 2026 (Token Instan Aktif)',
    items: [
      { sku: 'CPNS_INTENSIF', label: 'Paket Intensif CPNS 2026', detail: '3x Try Out · Rp 35.000' },
      { sku: 'CPNS_HEMAT', label: 'Paket Hemat CPNS 2026', detail: '2x Try Out · Rp 25.000' },
      { sku: 'CPNS_REGULER', label: 'Paket Reguler CPNS 2026', detail: '1x Try Out · Rp 15.000' },
    ],
  },
  {
    groupLabel: 'Lisensi Paket Lengkap Dokumen SIPADU',
    items: [
      { sku: 'SCHOOL_ALL_IN_ONE', label: 'Satu Sekolah All-in-One (.docx + PDF)', detail: '365 hari · Rp 200.000' },
      { sku: 'BUNDLE_KEPSEK', label: 'Bundel Kepala Sekolah (21 Dokumen)', detail: '365 hari · Rp 150.000' },
      { sku: 'TEACHER_YEARLY', label: 'Paket Pro Guru (1 Tahun Penuh)', detail: '365 hari · Rp 99.000' },
      { sku: 'BUNDLE_MAPEL_TEACHER', label: 'Paket Guru 1 Mapel Lengkap', detail: '365 hari · Rp 75.000' },
    ],
  },
  {
    groupLabel: 'Token Satuan Dokumen / Modul Administrasi',
    items: [
      { sku: 'TIER_100K', label: 'Tier Strategis (RKT/RKJM/EDS)', detail: 'Rp 100.000' },
      { sku: 'TIER_35K', label: 'Tier Bundel (KSP/Kurikulum)', detail: 'Rp 35.000' },
      { sku: 'TIER_15K', label: 'Tier Proyek (Modul P5 / P5RA)', detail: 'Rp 15.000' },
      { sku: 'TIER_8K', label: 'Tier Manajerial (SKP / Supervisi)', detail: 'Rp 8.000' },
      { sku: 'TIER_4K', label: 'Tier Perangkat (Modul Ajar / ATP)', detail: 'Rp 4.000' },
      { sku: 'TIER_3K', label: 'Tier Evaluasi (Bank Soal HOTS)', detail: 'Rp 3.000' },
      { sku: 'TIER_2K', label: 'Tier Pelengkap (Daftar Hadir / Jurnal)', detail: 'Rp 2.000' },
    ],
  },
];

export const RuangAdminPage: React.FC<RuangAdminPageProps> = ({
  session,
  onAuthenticated,
  onLockSession,
  onEnterCpnsVip,
  onEnterSkbVip,
  onEnterAllDocsVip,
  onBackToPortal,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [skbPresetJabatan, setSkbPresetJabatan] = useState<string>(() => {
    const stored = loadCpnsParticipantSession();
    return (
      stored?.jabatan ||
      SKB_KISI_KISI_CATALOG[0]?.namaJabatan ||
      'Guru Ahli Pertama'
    );
  });
  const [skbPresetJenjang, setSkbPresetJenjang] = useState<string>(() => {
    const stored = loadCpnsParticipantSession();
    const initialJab = stored?.jabatan || SKB_KISI_KISI_CATALOG[0]?.namaJabatan || 'Guru Ahli Pertama';
    const allowed = getJenjangOptionsForJabatan(initialJab);
    if (stored?.jenjang && allowed.includes(stored.jenjang)) {
      return stored.jenjang;
    }
    return allowed[0] || 'SD';
  });
  const [skbPresetBidangStudi, setSkbPresetBidangStudi] = useState<string>(() => {
    const stored = loadCpnsParticipantSession();
    const initialJab = stored?.jabatan || SKB_KISI_KISI_CATALOG[0]?.namaJabatan || 'Guru Ahli Pertama';
    const allowedJenjang = getJenjangOptionsForJabatan(initialJab);
    const initialJenjang =
      stored?.jenjang && allowedJenjang.includes(stored.jenjang)
        ? stored.jenjang
        : allowedJenjang[0] || 'SD';
    const opts = resolveSkbBidangStudiOptions(initialJab, initialJenjang);
    if (stored?.bidangStudi && opts.some((o) => o.label === stored.bidangStudi)) {
      return stored.bidangStudi;
    }
    return opts[0]?.label || '';
  });
  const [skbPresetTargetSoal, setSkbPresetTargetSoal] = useState<80 | 100>(() => {
    const stored = loadCpnsParticipantSession();
    return stored?.targetSoal === 80 ? 80 : 100;
  });

  const adminJenjangOptions = getJenjangOptionsForJabatan(skbPresetJabatan);
  const adminBidangStudiOptions = resolveSkbBidangStudiOptions(
    skbPresetJabatan,
    skbPresetJenjang
  );

  const [selectedSku, setSelectedSku] = useState<string>('CPNS_INTENSIF');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetName, setTargetName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatorError, setGeneratorError] = useState<string | null>(null);
  const [generatedList, setGeneratedList] = useState<GeneratedGiftTokenResult[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!pinInput.trim()) {
      setLoginError('Masukkan PIN Master Admin terlebih dahulu.');
      return;
    }

    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin-bypass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', pin: pinInput }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          authenticated?: boolean;
          bypassToken?: string;
          expiresAt?: string;
        };
      };

      if (!res.ok || !json.ok || !json.data?.bypassToken) {
        setLoginError(json.error || 'PIN Rahasia Salah');
        return;
      }

      setPinInput('');
      onAuthenticated({
        bypassToken: json.data.bypassToken,
        expiresAt:
          json.data.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
    } catch {
      setLoginError('Gagal terhubung ke server verifikasi admin.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGenerateInstantToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.bypassToken) return;
    setGeneratorError(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/admin-bypass', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Bypass': `Bearer ${session.bypassToken}`,
        },
        body: JSON.stringify({
          action: 'generate-token',
          sku: selectedSku,
          targetEmail: targetEmail.trim() || undefined,
          targetName: targetName.trim() || undefined,
          schoolName: schoolName.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: GeneratedGiftTokenResult;
      };

      if (res.status === 401) {
        setGeneratorError(json.error || 'Sesi Ruang Admin telah berakhir. Silakan login ulang.');
        onLockSession();
        return;
      }

      if (!res.ok || !json.ok || !json.data) {
        setGeneratorError(json.error || 'Gagal membuat token gratis instan.');
        return;
      }

      setGeneratedList((prev) => [json.data!, ...prev].slice(0, 12));
    } catch {
      setGeneratorError('Koneksi terputus saat membuat token gratis.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyToken = (tokenCode: string) => {
    if (!navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(tokenCode)
      .then(() => {
        setCopiedToken(tokenCode);
        window.setTimeout(() => {
          setCopiedToken((prev) => (prev === tokenCode ? null : prev));
        }, 2000);
      })
      .catch(() => {});
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B192C] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
            <span className="text-xs font-mono text-slate-400">PORTAL INTERNAL</span>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-7 shadow-[0_14px_38px_-14px_rgba(11,25,44,0.12)] space-y-6">
            <div className="space-y-2 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#0B192C] text-[#D4AF37] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#0B192C]">
                Ruang Rahasia Admin SIPADU
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                Akses privat Master Admin untuk melewati gerbang pembayaran QRIS secara sah serta
                menerbitkan token aktif instan.
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-900 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-master-pin"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  PIN Master Admin
                </label>
                <input
                  id="admin-master-pin"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN Master Admin"
                  className="w-full px-3.5 py-3 text-sm font-mono tracking-widest border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi PIN...</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4 text-[#D4AF37]" />
                    <span>Buka Akses Tanpa Bayar</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-[11px] text-slate-500">
          {APP_COPYRIGHT_FULL}
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                Ruang Rahasia Admin SIPADU
              </h1>
              <p className="text-[11px] text-[#D4AF37] truncate font-mono tabular-nums">
                Sesi VIP Aktif hingga{' '}
                {new Date(session.expiresAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                WIB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLockSession}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-white/10 hover:bg-red-600/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Kunci Sesi</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Status Banner */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-emerald-950">
          <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0" />
          <p className="leading-relaxed">
            <strong>Mode Master Bypass Aktif:</strong> Seluruh validasi pembayaran QRIS dilewati
            otomatis pada sesi browser ini. Token sesi bertanda tangan HMAC disimpan hanya di memori
            sementara.
          </p>
        </div>

        {/* Shortcut Cards: 1-Click VIP Access */}
        <section aria-labelledby="vip-shortcuts-heading" className="space-y-3">
          <h2 id="vip-shortcuts-heading" className="text-sm font-extrabold text-[#0B192C]">
            Akses Pintas Mode VIP (Bebas Bayar)
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-[#D4AF37] flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-[#0B192C]">
                  Simulasi CAT SKD CPNS 2026
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Buka seluruh paket Try Out (Reguler, Hemat, Intensif) dan mulai ujian 110 soal
                  secara langsung tanpa QRIS atau tunggu 30 detik.
                </p>
              </div>
              <button
                type="button"
                onClick={onEnterCpnsVip}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Masuk Simulasi CAT CPNS (Mode VIP)</span>
              </button>
            </div>

            <div className="bg-white border-2 border-[#D4AF37]/70 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-[0_10px_28px_-14px_rgba(11,25,44,0.14)]">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#B45309] flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#B45309]">
                    Bypass SKD &amp; Token
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-[#0B192C]">
                    Ruang CAT SKB CPNS Adaptif
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pratinjau langsung soal SKB HOTS sesuai formasi tanpa lulus SKD terlebih dahulu.
                    Hasil terisolasi dari peringkat peserta reguler.
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <div>
                    <label
                      htmlFor="admin-skb-formasi"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      1. Formasi Jabatan Pratinjau
                    </label>
                    <select
                      id="admin-skb-formasi"
                      value={skbPresetJabatan}
                      onChange={(e) => {
                        const nextJab = e.target.value;
                        setSkbPresetJabatan(nextJab);
                        const nextAllowedJenjang = getJenjangOptionsForJabatan(nextJab);
                        const matched = SKB_KISI_KISI_CATALOG.find(
                          (item) => item.namaJabatan === nextJab
                        );
                        const nextJenjang = isGuruFormasi(nextJab)
                          ? nextAllowedJenjang[0] || 'SD'
                          : matched?.jenjang && nextAllowedJenjang.includes(matched.jenjang)
                            ? matched.jenjang
                            : nextAllowedJenjang[0] || 'Ahli Pertama';
                        setSkbPresetJenjang(nextJenjang);
                        const nextOpts = resolveSkbBidangStudiOptions(nextJab, nextJenjang);
                        setSkbPresetBidangStudi(nextOpts[0]?.label || '');
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#0B192C] bg-[#F8FAFC] border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B192C]"
                    >
                      {SKB_KISI_KISI_CATALOG.map((item) => (
                        <option key={item.id} value={item.namaJabatan}>
                          {item.namaJabatan}
                        </option>
                      ))}
                      {!SKB_KISI_KISI_CATALOG.some(
                        (item) => item.namaJabatan === skbPresetJabatan
                      ) && (
                        <option value={skbPresetJabatan}>{skbPresetJabatan}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-skb-jenjang"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      2. {isGuruFormasi(skbPresetJabatan) ? 'Jenjang Sekolah' : 'Jenjang Jabatan'}
                    </label>
                    <select
                      id="admin-skb-jenjang"
                      value={skbPresetJenjang}
                      onChange={(e) => {
                        const nextJ = e.target.value;
                        setSkbPresetJenjang(nextJ);
                        const nextOpts = resolveSkbBidangStudiOptions(skbPresetJabatan, nextJ);
                        setSkbPresetBidangStudi(nextOpts[0]?.label || '');
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#0B192C] bg-[#F8FAFC] border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B192C]"
                    >
                      {adminJenjangOptions.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-skb-bidang-studi"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      3. Bidang Studi / Spesialisasi
                    </label>
                    <select
                      id="admin-skb-bidang-studi"
                      value={skbPresetBidangStudi}
                      onChange={(e) => setSkbPresetBidangStudi(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold text-[#0B192C] bg-[#F8FAFC] border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B192C]"
                    >
                      {adminBidangStudiOptions.map((opt) => (
                        <option key={opt.id} value={opt.label}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] pt-1">
                    <span className="font-bold text-slate-700">Jumlah Target Soal:</span>
                    <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden bg-white">
                      {([100, 80] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSkbPresetTargetSoal(cnt)}
                          className={`px-2.5 py-1 font-mono font-bold transition-colors ${
                            skbPresetTargetSoal === cnt
                              ? 'bg-[#0B192C] text-white'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onEnterSkbVip({
                    jabatan: skbPresetJabatan,
                    jenjang: skbPresetJenjang,
                    bidangStudi: skbPresetBidangStudi,
                    targetSoal: skbPresetTargetSoal,
                  });
                }}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-400 rounded-xl transition-colors"
              >
                <Unlock className="w-4 h-4 shrink-0" />
                <span>Masuk Langsung ke Ruang SKB (Bypass SKD)</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#059669] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-[#0B192C]">
                  Workspace Dokumen &amp; Modul Sekolah
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Masuk ke workspace Kepala Sekolah, Guru, &amp; Operator dengan seluruh dokumen
                  cetak, PDF, ekspor Word (.docx), PPDB, dan P5 terbuka penuh.
                </p>
              </div>
              <button
                type="button"
                onClick={onEnterAllDocsVip}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
              >
                <Unlock className="w-4 h-4 shrink-0" />
                <span>Akses Semua Dokumen &amp; Modul (Bebas Bayar)</span>
              </button>
            </div>
          </div>
        </section>

        {/* Generator Token Gratis Instan */}
        <section
          aria-labelledby="instant-token-heading"
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#0B192C]">
              <KeyRound className="w-5 h-5 text-[#D4AF37]" />
              <h2 id="instant-token-heading" className="text-base font-extrabold">
                Generator Token Gratis Instan
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              Terbitkan kode token berstempel HMAC-SHA256 yang langsung berstatus{' '}
              <strong>AKTIF</strong> seketika (tanpa menunggu timer 30 detik), siap dibagikan untuk
              kerabat atau keperluan uji coba.
            </p>
          </div>

          {generatorError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-900 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
              <span>{generatorError}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleGenerateInstantToken(e)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="gift-package-sku"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Pilih Paket / Layanan
                </label>
                <select
                  id="gift-package-sku"
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B192C]"
                >
                  {PACKAGE_OPTION_GROUPS.map((group) => (
                    <optgroup key={group.groupLabel} label={group.groupLabel}>
                      {group.items.map((item) => (
                        <option key={item.sku} value={item.sku}>
                          {item.label} ({item.detail})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="gift-target-email"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Email Penerima (Opsional — kosongkan untuk bebas pakai)
                </label>
                <input
                  id="gift-target-email"
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="kerabat@email.com (opsional)"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="gift-target-name"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Nama Penerima / Catatan (Opsional)
                </label>
                <input
                  id="gift-target-name"
                  type="text"
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  placeholder="Contoh: Uji Coba / Pak Budi"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>

              <div>
                <label
                  htmlFor="gift-school-name"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Nama Sekolah / Instansi (Opsional)
                </label>
                <input
                  id="gift-school-name"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Contoh: SDN 01 Nusantara"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0B192C]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-extrabold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menerbitkan Token Aktif...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-[#D4AF37]" />
                  <span>Buat Token Gratis Aktif Sekarang</span>
                </>
              )}
            </button>
          </form>

          {generatedList.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-bold text-slate-700">
                Token Gratis Aktif Terbit ({generatedList.length})
              </p>
              <div className="space-y-2.5">
                {generatedList.map((item) => (
                  <div
                    key={item.merchantOrderId}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-bold text-[#059669]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>AKTIF INSTAN</span>
                        </span>
                        <span className="font-semibold text-[#0B192C]">{item.packageName}</span>
                        {item.quotaTotal ? (
                          <span className="font-mono text-slate-600 tabular-nums">
                            · {item.quotaTotal}x Percobaan
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-sm font-extrabold text-[#0B192C] break-all select-all">
                        {item.token}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        Ref: {item.merchantOrderId}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyToken(item.token)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0B192C] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedToken === item.token ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#059669]" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin Kode Token</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-[11px] text-slate-500">
        {APP_COPYRIGHT_FULL}
      </footer>
    </div>
  );
};
