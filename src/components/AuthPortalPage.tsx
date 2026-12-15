import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileCheck2,
  Landmark,
  Loader2,
  Lock,
  MessageCircle,
  Printer,
  School,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import type { AuthUserSession, UserRole } from '../types/schoolAdmin.ts';
import {
  APP_COPYRIGHT_FULL,
  APP_OFFICIAL_NAME,
  getWhatsAppSupportPath,
} from '../utils/schoolGovernance.ts';
import { loadCredentialProof, saveCredentialProof } from '../utils/schoolStorage.ts';
import type { ComplianceTab } from './ComplianceInfoModal.tsx';
import { SiteFooter } from './SiteFooter.tsx';

interface AuthPortalPageProps {
  initialMode?: 'register' | 'login';
  initialPrimaryRole?: UserRole;
  onBackToHome?: () => void;
  onOpenCompliance?: (tab: ComplianceTab) => void;
  onQuickAccess?: (role: UserRole) => void;
  onAuthenticated: (payload: { user: AuthUserSession; sessionToken: string }) => void;
}

export const AuthPortalPage: React.FC<AuthPortalPageProps> = ({
  initialMode = 'register',
  initialPrimaryRole = 'principal',
  onBackToHome,
  onOpenCompliance,
  onQuickAccess,
  onAuthenticated,
}) => {
  const {
    schoolSettings,
    teacherRoleInput,
    updateSchoolSettings,
    updateTeacherRoleInput,
    fetchAndSyncByNpsn,
  } = useSchoolContext();

  const [mode, setMode] = useState<'register' | 'login'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
  const [namaLengkap, setNamaLengkap] = useState('');
  const [kontak, setKontak] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [primaryRole, setPrimaryRole] = useState<UserRole>(initialPrimaryRole);

  useEffect(() => {
    setPrimaryRole(initialPrimaryRole);
  }, [initialPrimaryRole]);
  const [npsn, setNpsn] = useState('');

  const [npsnChecking, setNpsnChecking] = useState(false);
  const [npsnPreview, setNpsnPreview] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validation = useMemo(() => {
    const cleanKontak = kontak.trim().toLowerCase().replace(/\s+/g, '');
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanKontak);
    const digits = cleanKontak.replace(/[^\d]/g, '');
    const isPhone =
      /^(\+?62|0)8\d{7,12}$/.test(cleanKontak) || (digits.length >= 9 && digits.length <= 15);

    return {
      namaError:
        namaLengkap.trim().length > 0 && namaLengkap.trim().length < 3
          ? 'Nama lengkap dan gelar minimal 3 karakter.'
          : '',
      kontakError:
        kontak.trim().length > 0 && !isEmail && !isPhone
          ? 'Gunakan format Email valid atau Nomor WhatsApp aktif (08xx / 628xx).'
          : '',
      passwordError:
        password.length > 0 && password.length < 8
          ? 'Kata sandi minimal 8 karakter.'
          : '',
      npsnError:
        npsn.length > 0 && !/^\d{8}$/.test(npsn)
          ? 'NPSN harus tepat 8 digit angka.'
          : '',
      isRegisterReady:
        namaLengkap.trim().length >= 3 &&
        (isEmail || isPhone) &&
        password.length >= 8 &&
        /^\d{8}$/.test(npsn),
      isLoginReady: cleanKontak.length >= 5 && password.length >= 8,
    };
  }, [kontak, namaLengkap, npsn, password]);

  const handleCheckNpsn = async () => {
    if (!/^\d{8}$/.test(npsn)) {
      setNpsnPreview({ tone: 'warn', text: 'Masukkan tepat 8 digit angka NPSN sekolah.' });
      return;
    }
    setNpsnChecking(true);
    setNpsnPreview(null);
    try {
      const result = await fetchAndSyncByNpsn(npsn);
      setNpsnPreview({
        tone: result.found ? 'ok' : 'warn',
        text: result.message,
      });
    } catch (err) {
      setNpsnPreview({
        tone: 'warn',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal memeriksa NPSN. Anda tetap dapat mendaftar dan melengkapi data sekolah di dalam.',
      });
    } finally {
      setNpsnChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ namaLengkap: true, kontak: true, password: true, npsn: true });
    setServerError(null);

    if (mode === 'register' && !validation.isRegisterReady) {
      setServerError('Lengkapi seluruh kolom pendaftaran sesuai format yang diminta.');
      return;
    }
    if (mode === 'login' && !validation.isLoginReady) {
      setServerError('Masukkan Email/No. WhatsApp dan kata sandi (minimal 8 karakter).');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            namaLengkap: namaLengkap.trim(),
            kontak: kontak.trim(),
            password,
            primaryRole,
            npsn,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: {
            user: AuthUserSession;
            sessionToken: string;
            credentialProof: string;
          };
          error?: string;
        };

        if (!res.ok || !json.ok || !json.data) {
          throw new Error(json.error || 'Pendaftaran gagal diproses.');
        }

        saveCredentialProof(json.data.user.kontak, json.data.credentialProof);

        // Hydrate NPSN if not yet fetched & apply user's registered name without dummy data
        if (schoolSettings.npsn !== json.data.user.npsn || !schoolSettings.namaSekolah) {
          try {
            await fetchAndSyncByNpsn(json.data.user.npsn);
          } catch {
            updateSchoolSettings({ ...schoolSettings, npsn: json.data.user.npsn });
          }
        }
        if (json.data.user.primaryRole === 'principal') {
          if (!schoolSettings.namaKepalaSekolah) {
            updateSchoolSettings({
              ...schoolSettings,
              npsn: json.data.user.npsn,
              namaKepalaSekolah: json.data.user.namaLengkap,
            });
          }
        } else if (json.data.user.primaryRole === 'teacher') {
          if (!teacherRoleInput.namaGuru) {
            updateTeacherRoleInput({
              ...teacherRoleInput,
              namaGuru: json.data.user.namaLengkap,
            });
          }
        }

        onAuthenticated({
          user: json.data.user,
          sessionToken: json.data.sessionToken,
        });
        return;
      }

      // Login mode
      const credentialProof = loadCredentialProof(kontak);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kontak: kontak.trim(),
          password,
          credentialProof,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          user: AuthUserSession;
          sessionToken: string;
        };
        error?: string;
      };

      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || 'Gagal masuk ke akun SIPADU.');
      }

      if (json.data.user.npsn && schoolSettings.npsn !== json.data.user.npsn) {
        try {
          await fetchAndSyncByNpsn(json.data.user.npsn);
        } catch {
          // Non-blocking
        }
      }

      onAuthenticated({
        user: json.data.user,
        sessionToken: json.data.sessionToken,
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Terjadi kendala saat otentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {onBackToHome && (
        <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-white/10 px-4 sm:px-8 h-14 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={onBackToHome}
              className="text-sm font-extrabold tracking-tight text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
            >
              SIPADU
            </button>
          </div>
          <span className="text-xs text-slate-300 truncate hidden sm:inline">
            Akses Masuk &amp; Pendaftaran Akun Sekolah/Madrasah
          </span>
        </header>
      )}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Column: Corporate EdTech Institutional Showcase */}
      <aside className="lg:col-span-5 xl:col-span-6 bg-[#0B192C] text-white px-6 py-10 sm:px-10 lg:px-14 lg:py-14 flex flex-col justify-between gap-10">
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
              <School className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block">SIPADU</span>
              <span className="text-xs text-[#D4AF37]">
                Kurikulum Nasional · SD/MI, SMP/MTs, SMA/SMK/MA
              </span>
            </div>
          </div>

          <div className="space-y-4 max-w-xl">
            <p className="text-xs font-semibold tracking-wide text-[#D4AF37] leading-relaxed">
              {APP_OFFICIAL_NAME}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance">
              Tata Kelola Sekolah &amp; Perangkat Ajar Resmi dalam Satu Ruang Kerja Terintegrasi
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Daftarkan akun satuan pendidikan Anda menggunakan NPSN resmi untuk menyinkronkan
              profil sekolah, menyusun 9 dokumen manajerial Kepala Sekolah dan 13 perangkat ajar
              Guru, serta mencetak dokumen F4/A4 siap tanda tangan.
            </p>
          </div>

          {/* Feature Mechanisms (Zero decorative dots, crisp hairline structure) */}
          <div className="space-y-4 pt-4 border-t border-white/15 max-w-xl">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Sinkronisasi Otomatis NPSN &amp; Impor Dapodik / EMIS
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Tarik profil sekolah via 8 digit NPSN dan impor data Kepala Sekolah, Guru/PTK,
                  serta Siswa per rombel langsung dari berkas Excel Dapodik/EMIS.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Pemisahan Peran Tegas: 9 Dokumen Kepala Sekolah &amp; 13 Dokumen Guru
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  RKJM &amp; RKT terpisah, RKAS BOS interaktif, Dokumen 1 KSP/KOM 7 Bab + 6
                  Lampiran, Promes matriks, hingga Paket Soal &amp; Catatan BK dengan Kop Surat
                  mandiri.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Mesin Cetak Presisi F4/A4 &amp; PDF 300 DPI Anti-Edit
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Dokumen rapi tanpa terpotong di baris tabel atau kolom pengesahan, didukung
                  verifikasi pembayaran QRIS Dinamis otomatis real-time.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Tanpa Data Fiktif · Input Riil Satuan Pendidikan</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>Jenjang PAUD, SD/MI, SMP/MTs, SMA/MA/SMK</span>
        </div>
      </aside>

      {/* Right Column: Registration & Login Form Card */}
      <main className="lg:col-span-7 xl:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {onBackToHome && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F294A] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Kembali ke Beranda Portal SIPADU</span>
              </button>
            </div>
          )}

          {onQuickAccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-emerald-950">
                    Masuk Sekali Klik Tanpa Daftar Ulang
                  </p>
                  <p className="text-[11px] text-emerald-900 mt-0.5 leading-relaxed">
                    Tidak wajib mengisi Nama Lengkap, Email, atau Kata Sandi untuk langsung masuk
                    fitur. Sesi akan tersimpan otomatis di perangkat ini.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onQuickAccess(primaryRole)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
              >
                <span>
                  {primaryRole === 'siapbos'
                    ? 'Langsung Masuk Ruang SIAPBOS'
                    : primaryRole === 'operator'
                      ? 'Langsung Masuk Ruang Operator'
                      : 'Langsung Masuk Workspace SIPADU'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          )}

          {/* Program Mitra Uji Coba Gratis (1 Semester untuk 5 Sekolah Pertama) & Garansi 100% */}
          <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-[#0B192C]">
                Program Mitra Uji Coba Penuh — Gratis 1 Semester
              </span>
              <span className="font-mono tabular-nums font-bold text-[#059669]">
                Tersisa 3 dari 5 kuota
              </span>
            </div>
            <p className="text-[11px] text-slate-700 leading-relaxed">
              Ingin aktivasi akun penuh GRATIS selama 1 semester untuk 5 guru, bendahara, atau
              sekolah mitra pertama? Atau aktivasi pribadi mulai{' '}
              <strong>Rp 35.000/semester</strong> dengan{' '}
              <strong>Garansi Uang Kembali 100% Tanpa Potongan (7 Hari)</strong>.
            </p>
            <a
              href={getWhatsAppSupportPath(
                'Halo Admin SIPADU, saya sudah membuka halaman daftar/aktivasi akun dan ingin mengajukan Program Mitra Uji Coba Penuh GRATIS 1 Semester.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B192C] hover:text-[#059669] hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span>Ajukan Aktivasi Mitra Uji Coba via WhatsApp →</span>
            </a>
          </div>

          {/* Segmented Tab Toggle */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#0F294A]">
                {mode === 'register' ? 'Daftar Akun Sekolah' : 'Masuk ke Workspace SIPADU'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === 'register'
                  ? 'Buat akun resmi operator/pendidik terhubung dengan NPSN.'
                  : 'Masuk menggunakan Email/WhatsApp dan kata sandi terdaftar.'}
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Pilih mode autentikasi"
              className="inline-flex rounded-lg bg-slate-100 p-1 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setServerError(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-[#0F294A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setServerError(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-[#0F294A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk
              </button>
            </div>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs" noValidate>
            {mode === 'register' && (
              <label className="block space-y-1.5">
                <span className="font-semibold text-slate-800">Nama Lengkap &amp; Gelar *</span>
                <input
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, namaLengkap: true }))}
                  placeholder="Contoh: Siti Rahmawati, S.Pd."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F294A]"
                />
                {touched.namaLengkap && validation.namaError && (
                  <p className="text-[11px] text-red-700 font-medium">{validation.namaError}</p>
                )}
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="font-semibold text-slate-800">Email atau No. WhatsApp Aktif *</span>
              <input
                type="text"
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, kontak: true }))}
                placeholder="nama@sekolah.sch.id atau 0812xxxxxxxx"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F294A]"
              />
              {touched.kontak && validation.kontakError && (
                <p className="text-[11px] text-red-700 font-medium">{validation.kontakError}</p>
              )}
            </label>

            <div className="space-y-1.5">
              <label htmlFor="auth-password-input" className="block font-semibold text-slate-800">
                Kata Sandi (Minimal 8 Karakter) *
              </label>
              <div className="relative">
                <input
                  id="auth-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="Minimal 8 karakter"
                  className="w-full px-3.5 py-2.5 pr-10 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F294A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {touched.password && validation.passwordError && (
                <p className="text-[11px] text-red-700 font-medium">{validation.passwordError}</p>
              )}
            </div>

            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <span className="block font-semibold text-slate-800">Pilihan Peran Utama *</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPrimaryRole('principal')}
                      className={`p-3 rounded-lg border text-left transition-colors flex items-start gap-2 ${
                        primaryRole === 'principal'
                          ? 'border-[#0F294A] bg-[#0F294A]/[0.04] text-[#0F294A]'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <Building2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="block font-bold">Kepala Sekolah</span>
                        <span className="block text-[11px] text-slate-500">
                          9 Dok. Manajerial
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrimaryRole('teacher')}
                      className={`p-3 rounded-lg border text-left transition-colors flex items-start gap-2 ${
                        primaryRole === 'teacher'
                          ? 'border-amber-600 bg-amber-50 text-[#0F294A]'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <BookOpenCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="block font-bold">Guru</span>
                        <span className="block text-[11px] text-slate-500">
                          13 Perangkat Ajar
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrimaryRole('operator')}
                      className={`p-3 rounded-lg border text-left transition-colors flex items-start gap-2 ${
                        primaryRole === 'operator'
                          ? 'border-emerald-700 bg-emerald-50 text-[#0F294A]'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <Database className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="block font-bold">Operator Sekolah</span>
                        <span className="block text-[11px] text-slate-500">
                          Surat, Master &amp; PPDB
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrimaryRole('siapbos')}
                      className={`p-3 rounded-lg border text-left transition-colors flex items-start gap-2 ${
                        primaryRole === 'siapbos'
                          ? 'border-sky-800 bg-sky-50 text-[#0F294A]'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <Landmark className="w-4 h-4 text-sky-800 shrink-0 mt-0.5" />
                      <div>
                        <span className="block font-bold">SIAPBOS (BOSP)</span>
                        <span className="block text-[11px] text-slate-500">
                          SPJ, Pajak &amp; BKU
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-npsn-input" className="block font-semibold text-slate-800">
                    NPSN Sekolah (8 Digit Angka) *
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="auth-npsn-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={npsn}
                      onChange={(e) => setNpsn(e.target.value.replace(/\D+/g, '').slice(0, 8))}
                      onBlur={() => setTouched((t) => ({ ...t, npsn: true }))}
                      placeholder="Masukkan 8 digit NPSN"
                      className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0F294A]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCheckNpsn()}
                      disabled={npsnChecking || npsn.length !== 8}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#0F294A] bg-slate-100 border border-slate-300 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 shrink-0"
                    >
                      {npsnChecking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      <span>Cek NPSN</span>
                    </button>
                  </div>
                  {touched.npsn && validation.npsnError && (
                    <p className="text-[11px] text-red-700 font-medium">{validation.npsnError}</p>
                  )}
                  {npsnPreview && (
                    <p
                      className={`text-[11px] rounded-md px-3 py-2 border ${
                        npsnPreview.tone === 'ok'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-950'
                      }`}
                    >
                      {npsnPreview.text}
                    </p>
                  )}
                </div>
              </>
            )}

            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
              >
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses Autentikasi...</span>
                </>
              ) : (
                <>
                  <span>
                    {mode === 'register'
                      ? 'Daftar & Masuk ke Dashboard SIPADU'
                      : 'Masuk ke Dashboard SIPADU'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Kata sandi terenkripsi scrypt · Sesi terverifikasi server</span>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Gratis Daftar</span>
            </span>
          </div>

          {onOpenCompliance && (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#0B192C] font-medium">
              <button
                type="button"
                onClick={() => onOpenCompliance('pricing')}
                className="hover:underline"
              >
                Skema Lisensi &amp; Biaya
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => onOpenCompliance('terms')}
                className="hover:underline"
              >
                Syarat &amp; Ketentuan
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => onOpenCompliance('privacy')}
                className="hover:underline"
              >
                Kebijakan Privasi
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => onOpenCompliance('refund')}
                className="hover:underline"
              >
                Pengembalian Dana
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => onOpenCompliance('contact')}
                className="hover:underline"
              >
                Kontak Layanan
              </button>
            </div>
          )}

          <p className="text-[11px] text-center text-slate-500 pt-1">{APP_COPYRIGHT_FULL}</p>
        </div>
      </main>
      </div>
      <SiteFooter variant="light" />
    </div>
  );
};
