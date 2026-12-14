import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Crown,
  Database,
  Info,
  Landmark,
  Layers,
  LogOut,
  School,
  ShieldCheck,
} from 'lucide-react';
import type {
  AuthUserSession,
  SchoolSettings,
  UserRole,
  VerifiedPaymentReceipt,
} from '../types/schoolAdmin.ts';
import { APP_OFFICIAL_NAME } from '../utils/schoolGovernance.ts';
import {
  doesSubscriptionCoverScope,
  getSubscriptionDaysRemaining,
  isSubscriptionActive,
  TIER_INFO,
} from '../utils/schoolPricing.ts';
import type { ComplianceTab } from './ComplianceInfoModal.tsx';
import { SiteFooter } from './SiteFooter.tsx';

interface RoleSelectionPageProps {
  authUser: AuthUserSession;
  schoolSettings: SchoolSettings;
  teacherCount: number;
  studentCount: number;
  ppdbCount: number;
  subscriptions: VerifiedPaymentReceipt[];
  onSelectRole: (role: UserRole) => void;
  onBackToPortal: () => void;
  onOpenSubscriptionModal: () => void;
  onOpenAboutModal: () => void;
  onOpenCompliance: (tab: ComplianceTab) => void;
  onLogout: () => void;
}

export const RoleSelectionPage: React.FC<RoleSelectionPageProps> = ({
  authUser,
  schoolSettings,
  teacherCount,
  studentCount,
  ppdbCount,
  subscriptions,
  onSelectRole,
  onBackToPortal,
  onOpenSubscriptionModal,
  onOpenAboutModal,
  onOpenCompliance,
  onLogout,
}) => {
  const activeSubs = subscriptions.filter((s) => isSubscriptionActive(s));
  const hasSchoolAllInOne = activeSubs.some((s) => s.sku === 'SCHOOL_ALL_IN_ONE');
  const hasKepsekSub = activeSubs.some((s) => doesSubscriptionCoverScope(s, 'principal'));
  const hasTeacherSub = activeSubs.some((s) => doesSubscriptionCoverScope(s, 'teacher'));
  const primaryActiveSub =
    activeSubs.find((s) => s.sku === 'SCHOOL_ALL_IN_ONE') ?? activeSubs[0] ?? null;
  const subDays = getSubscriptionDaysRemaining(primaryActiveSub);

  const schoolDisplay = schoolSettings.namaSekolah.trim()
    ? `${schoolSettings.namaSekolah}${schoolSettings.npsn ? ` · NPSN ${schoolSettings.npsn}` : ''}`
    : schoolSettings.npsn
      ? `NPSN ${schoolSettings.npsn} (Lengkapi profil sekolah di dalam dashboard)`
      : 'Profil sekolah belum diisi — tarik via NPSN atau impor Dapodik/EMIS di dashboard';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky 3-Zone Institutional Header with "← Kembali" & Clickable Logo */}
      <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-slate-800 px-5 sm:px-8 lg:px-12 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={onBackToPortal}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
            >
              <div className="w-9 h-9 rounded-lg bg-[#D4AF37] text-[#0B192C] flex items-center justify-center shrink-0">
                <School className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap block">
                  SIPADU
                </span>
                <p className="text-[11px] text-slate-300 truncate">{schoolDisplay}</p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAboutModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>Hak Cipta</span>
            </button>
            <button
              type="button"
              onClick={onOpenSubscriptionModal}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSubs.length > 0
                  ? 'bg-emerald-600/20 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-600/30'
                  : 'bg-amber-500 text-[#0F294A] hover:bg-amber-400'
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>
                {hasSchoolAllInOne
                  ? `All-in-One Aktif (${subDays} Hari)`
                  : activeSubs.length > 0 && primaryActiveSub
                    ? primaryActiveSub.sku === 'BUNDLE_MAPEL_TEACHER'
                      ? `${TIER_INFO[primaryActiveSub.sku].badgeLabel} Aktif`
                      : `${TIER_INFO[primaryActiveSub.sku].badgeLabel} (${subDays}h)`
                    : 'Paket Lisensi Sekolah'}
              </span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Keluar ({authUser.namaLengkap.split(',')[0]})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Role Selection Portal */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-10 py-10 sm:py-12">
        <div className="w-full max-w-7xl space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold text-amber-700">
                Selamat datang, {authUser.namaLengkap} · Pilih ruang kerja administrasi
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F294A] text-balance leading-tight">
                Pilih Peran Akses Administrasi Sekolah Digital
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Profil sekolah dari NPSN tersimpan terpusat dan otomatis menyinkronkan Kepala
                Sekolah, Guru, dan Operator Sekolah tanpa data fiktif.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs space-y-1 shrink-0">
              <div className="flex items-center gap-2 font-semibold text-[#0F294A]">
                <Layers className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Ringkasan Master Data Aktif</span>
              </div>
              <p className="text-slate-600 font-mono tabular-nums">
                {teacherCount} Pendidik · {studentCount} Siswa · {ppdbCount} Pendaftar PPDB
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
            {/* Card 1: Kepala Sekolah */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-all duration-150 hover:border-[#0F294A]">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#0F294A] text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">
                    {hasKepsekSub ? 'Bundling KS Aktif' : '9 Dokumen KS'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    Masuk sebagai Kepala Sekolah
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Khusus administrasi manajerial &amp; strategis Kepala Sekolah (tanpa bercampur
                    dengan perangkat ajar guru).
                  </p>
                </div>

                <ul className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Strategis:</strong> RKJM 4 Tahunan, RKT, RKAS Dana BOS Dinamis, Dokumen 1
                      KSP/KOM (7 Bab + 6 Lampiran), &amp; EDS/Rapor Pendidikan
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Manajerial:</strong> SK Pembagian Tugas + Struktur Org, Rekap
                      Kehadiran Guru &amp; Mutasi Siswa L/P, Kaldik &amp; Jadwal Induk
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Supervisi:</strong> Instrumen Supervisi Klinis &amp; PKG + Opsi TTD
                      Pengawas/Komite + PPDB
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectRole('principal')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Masuk sebagai Kepala Sekolah</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Card 2: Guru */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-all duration-150 hover:border-amber-600">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                    <BookOpenCheck className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">
                    {hasTeacherSub ? 'Langganan Guru Aktif' : '13 Dokumen Guru'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-[#0F294A]">Masuk sebagai Guru</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Menyusun 13 perangkat pembelajaran Kurikulum Merdeka per Bab/Unit, matriks
                    Promes, paket soal, dan administrasi wali kelas.
                  </p>
                </div>

                <ul className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Perencanaan:</strong> CP, TP, ATP/Silabus, Prota (Minggu Efektif),
                      Promes (Matriks 5 Minggu), Modul Ajar/RPP + LKPD, &amp; KKTP
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Pelaksanaan &amp; Asesmen:</strong> Jadwal Mengajar, Jurnal Harian,
                      Presensi &amp; Nilai, Paket Soal 4 Bagian, &amp; Analisis Remedial
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Wali Kelas &amp; BK:</strong> Denah Tempat Duduk Dinamis, Buku
                      Inventaris Kelas, &amp; Catatan BK Siswa
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectRole('teacher')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Masuk sebagai Guru</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Card 3: Operator Sekolah (Khusus Tugas Tata Usaha, Master Data, Surat & PPDB) */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-all duration-150 hover:border-emerald-700">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <Database className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">
                    Persuratan, Master &amp; PPDB
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    Masuk sebagai Operator Sekolah
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Ruang khusus tugas Operator Sekolah: Surat Masuk &amp; Surat Keluar, Master
                    Data NPSN/Dapodik, Kop Surat, &amp; PPDB Siswa Baru.
                  </p>
                </div>

                <ul className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Surat Masuk &amp; Surat Keluar:</strong> Buku Agenda digital, nomor
                      surat otomatis lintas modul, filter bulan/tahun, &amp; cetak PDF/Excel
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Master Data &amp; Kop Surat:</strong> Tarik profil NPSN, impor Excel
                      Dapodik / EMIS, kelola PTK/Siswa &amp; Kop Surat instansi
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>PPDB Siswa Baru:</strong> Formulir pendaftaran, verifikasi berkas,
                      cetak bukti PPDB, &amp; transfer ke Master Siswa
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectRole('operator')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Masuk sebagai Operator Sekolah</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Card 4: SIAPBOS (Ruang Kerja Terpisah Khusus Kepala Sekolah & Bendahara BOSP) */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-all duration-150 hover:border-sky-800">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-sky-800 text-amber-300 flex items-center justify-center shrink-0">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-sky-800">
                    Kendali BOSP Anti-Pusing
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    Masuk ke SIAPBOS (Dana BOSP)
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Beranda ringkas untuk Kepala Sekolah &amp; Bendahara: 1x catat belanja otomatis
                    menyiapkan pajak, BKU, cek kesiapan audit, dan 15+ berkas SPJ siap cetak.
                  </p>
                </div>

                <ul className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Beranda Kepala Sekolah &amp; Demo 1-Klik:</strong> Langsung lihat status
                      kesiapan audit Inspektorat atau muat contoh data sekolah tanpa ketik
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Paket Belanja Cepat &amp; Auto-Pilot Pajak:</strong> Hitung PPN 11%,
                      PPh 21, PPh 22 (&gt;2jt), dan PPh 23 otomatis tanpa rumus manual
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>1-Klik Bundel SPJ F4/A4:</strong> Cetak Kuitansi, SPK, BAPB, BAST, BKU,
                      SPTJM &amp; otomatis catat nomor ke Surat Keluar Operator
                    </span>
                  </li>
                </ul>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectRole('siapbos')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Buka Beranda SIAPBOS</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Updated Retail Tiers & 4 Field-Locked License Packages Overview */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-bold text-[#0F294A]">
                  Tarif Eceran Terjangkau &amp; 4 Paket Lisensi Resmi (Verifikasi QRIS Dinamis Real-Time)
                </p>
                <p className="text-slate-600 leading-relaxed">
                  <strong>Guru:</strong> <strong className="text-emerald-700">Jadwal Mengajar GRATIS</strong> ·
                  Eceran <span className="font-mono">Rp 2rb</span> (CP),{' '}
                  <span className="font-mono">Rp 3rb</span> (TP/Prota/Promes/Absensi),{' '}
                  <span className="font-mono">Rp 4rb</span> (ATP),{' '}
                  <span className="font-mono">Rp 8rb</span> (KKTP/Jurnal/Remedial/BK),{' '}
                  <span className="font-mono">Rp 15rb</span> (Modul Ajar/Paket Soal), atau{' '}
                  <strong className="text-amber-700">Paket 1 Mapel Rp 60.000</strong> ·{' '}
                  <strong className="text-amber-700">Guru Tahunan Rp 150.000/thn</strong> ·{' '}
                  <strong>Kepala Sekolah/Madrasah:</strong>{' '}
                  <span className="font-mono">Rp 35rb</span> (Manajerial),{' '}
                  <span className="font-mono">Rp 100rb</span> (Strategis &amp; KSP/KOM), atau{' '}
                  <strong className="text-[#0F294A]">Bundling KS Rp 170.000/thn</strong> ·{' '}
                  <strong className="text-emerald-800">All-in-One Sekolah Rp 2.000.000/thn (+ .docx)</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSubscriptionModal}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>{activeSubs.length > 0 ? 'Kelola Lisensi Aktif' : 'Pilih Paket Lisensi'}</span>
            </button>
          </div>
        </div>
      </main>

      <SiteFooter variant="light" />
    </div>
  );
};
