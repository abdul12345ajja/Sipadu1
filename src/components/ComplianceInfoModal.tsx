import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  APP_BUSINESS_ADDRESS,
  APP_COPYRIGHT_FULL,
  APP_DEVELOPER_NAME,
  APP_DOMAIN_URL,
  APP_OFFICIAL_NAME,
  APP_SUPPORT_EMAIL,
  APP_SUPPORT_HOURS,
  getWhatsAppSupportPath,
} from '../utils/schoolGovernance.ts';

export type ComplianceTab = 'pricing' | 'terms' | 'privacy' | 'refund' | 'contact';

interface ComplianceInfoModalProps {
  open: boolean;
  activeTab: ComplianceTab;
  onChangeTab: (tab: ComplianceTab) => void;
  onStartFree?: () => void;
  onClose: () => void;
}

const TAB_ITEMS: Array<{
  id: ComplianceTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'pricing', label: 'Skema Lisensi & Biaya', icon: CreditCard },
  { id: 'terms', label: 'Syarat & Ketentuan', icon: FileText },
  { id: 'privacy', label: 'Kebijakan Privasi', icon: ShieldCheck },
  { id: 'refund', label: 'Pengembalian Dana', icon: RotateCcw },
  { id: 'contact', label: 'Kontak Layanan', icon: Headphones },
];

const PACKAGE_PLANS = [
  {
    name: 'Paket Bundling 1 Mata Pelajaran',
    price: 'Rp 60.000',
    billing: 'Sekali Beli',
    summary:
      'Membuka seluruh 13 dokumen perangkat ajar Guru untuk 1 mata pelajaran, 1 nama guru, 1 satuan pendidikan, dan 1 tahun ajaran.',
    features: [
      'Lengkap 13 perangkat ajar Guru (CP s.d. Paket Soal & Wali Kelas)',
      'Ekspor PDF 300 DPI terkunci anti-edit & cetak presisi F4/A4',
      'Berlaku permanen untuk identitas mapel dan guru terdaftar',
    ],
    featured: false,
  },
  {
    name: 'Paket Langganan Guru',
    price: 'Rp 150.000',
    billing: 'Per Tahun (365 Hari)',
    summary:
      'Akses penuh seluruh dokumen Guru sesuai peran (Wali Kelas SD/MI atau Guru Bidang Studi) selama 1 tahun ajaran penuh.',
    features: [
      'Semua perangkat ajar Guru SD/MI, SMP/MTs, atau SMA/SMK/MA',
      'Pembaruan otomatis Ganjil & Genap tanpa biaya tambahan per dokumen',
      'Sinkronisasi data siswa, daftar nilai, dan analisis remedial',
    ],
    featured: false,
  },
  {
    name: 'Paket Administrasi Kepala Sekolah / Madrasah',
    price: 'Rp 170.000',
    billing: 'Per Tahun (365 Hari)',
    summary:
      'Membuka seluruh 9 dokumen manajerial dan strategis Kepala Sekolah/Madrasah termasuk Dokumen 1 KSP/KOM lengkap.',
    features: [
      'RKJM 4 Tahunan, RKT, RKAS Dana BOS, EDS/Rapor Pendidikan, & KSP/KOM',
      'SK Pembagian Tugas, Rekap Kehadiran & Mutasi, Kaldik, & Supervisi PKG',
      'Otomatisasi Kop Surat instansi, Logo Kabupaten, dan Lembar Pengesahan',
    ],
    featured: false,
  },
  {
    name: 'Paket Satu Sekolah / Madrasah (All-in-One)',
    price: 'Rp 2.000.000',
    billing: 'Per Tahun · Unlimited Akun per NPSN',
    summary:
      'Lisensi menyeluruh satu satuan pendidikan untuk Kepala Sekolah, seluruh Guru, dan Operator Sekolah terhubung 1 NPSN resmi.',
    features: [
      'Akses tanpa batas untuk seluruh akun pendidik & tenaga kependidikan per NPSN',
      'Mencakup seluruh 9 dokumen Kepala Sekolah, 13 dokumen Guru, & modul PPDB',
      'Eksklusif akses unduh format Word (.docx) yang dapat disunting lanjutan',
    ],
    featured: true,
  },
] as const;

const RETAIL_PRICING_ROWS = [
  {
    item: 'Jadwal Mengajar Guru',
    jenjang: 'SD/MI, SMP/MTs, SMA/SMK/MA',
    price: 'Gratis (Rp 0)',
    highlight: true,
  },
  {
    item: 'Capaian Pembelajaran (CP) Kurikulum Nasional',
    jenjang: 'Fase A – F',
    price: 'Rp 2.000',
    highlight: false,
  },
  {
    item: 'Tujuan Pembelajaran (TP), Program Tahunan (Prota), Program Semester (Promes), Presensi & Daftar Nilai',
    jenjang: 'Per Dokumen / Semester',
    price: 'Rp 3.000',
    highlight: false,
  },
  {
    item: 'Alur Tujuan Pembelajaran (ATP) / Silabus',
    jenjang: 'Lengkap JP & Profil Lulusan',
    price: 'Rp 4.000',
    highlight: false,
  },
  {
    item: 'KKTP/KBM, Jurnal Mengajar Harian, Analisis Hasil Ulangan & Remedial, Administrasi Wali Kelas & BK',
    jenjang: 'Per Dokumen Guru',
    price: 'Rp 8.000',
    highlight: false,
  },
  {
    item: 'Modul Ajar / RPP Pembelajaran Mendalam + LKPD & Kisi-kisi / Paket Soal Ujian',
    jenjang: 'Per Dokumen Lengkap',
    price: 'Rp 15.000',
    highlight: false,
  },
  {
    item: 'Dokumen Manajerial Kepala Sekolah / Madrasah (SK Tugas, Kehadiran & Mutasi, Kaldik, Supervisi/PKG)',
    jenjang: 'Per Dokumen KS',
    price: 'Rp 35.000',
    highlight: false,
  },
  {
    item: 'Dokumen Strategis Kepala Sekolah / Madrasah (RKJM, RKT, RKAS BOS, KSP/KOM 7 Bab + 6 Lampiran, EDS)',
    jenjang: 'Per Dokumen KS',
    price: 'Rp 100.000',
    highlight: false,
  },
] as const;

export const ComplianceInfoModal: React.FC<ComplianceInfoModalProps> = ({
  open,
  activeTab,
  onChangeTab,
  onStartFree,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compliance-modal-title"
      className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-[#0B192C]/75 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Modal Header with "← Kembali" */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between gap-4 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <div className="min-w-0">
              <h2 id="compliance-modal-title" className="text-sm sm:text-base font-bold truncate">
                Skema Lisensi, Kebijakan Resmi &amp; Layanan Pelanggan SIPADU
              </h2>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">{APP_DOMAIN_URL}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela skema lisensi dan informasi legal"
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Pilih skema lisensi, dokumen legal, atau informasi kontak"
          className="px-5 sm:px-6 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap gap-1.5 shrink-0"
        >
          {TAB_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0B192C] text-white'
                    : 'text-slate-700 hover:bg-slate-200/70 hover:text-[#0B192C]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-[#D4AF37]' : 'text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed flex-1 bg-white">
          {activeTab === 'pricing' && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#B68D18]">
                  Transparansi Tarif &amp; Lisensi Resmi (IDR)
                </p>
                <h3 className="text-base sm:text-xl font-bold text-[#0B192C]">
                  Skema Lisensi &amp; Biaya Layanan SIPADU
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Pengguna dapat mencoba penyusunan dokumen dan mengunduh Jadwal Mengajar secara{' '}
                  <strong className="text-[#059669]">Gratis (Rp 0)</strong>. Untuk pencetakan penuh
                  F4/A4, PDF 300 DPI terkunci anti-edit, atau Word (.docx), tersedia pilihan eceran
                  mulai <strong className="text-[#0B192C]">Rp 2.000</strong> maupun paket berlangganan
                  tahunan resmi melalui pembayaran instan <strong>QRIS Resmi BRImerchant</strong>.
                </p>
              </div>

              {/* 4 Subscription / Bundling Packages */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PACKAGE_PLANS.map((plan) => (
                  <div
                    key={plan.name}
                    className={`rounded-xl border p-5 flex flex-col justify-between space-y-3 ${
                      plan.featured
                        ? 'border-[#0B192C] bg-[#0B192C] text-white'
                        : 'border-slate-200 bg-[#F8FAFC] text-slate-900'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <p
                        className={`text-[11px] font-semibold ${
                          plan.featured ? 'text-[#D4AF37]' : 'text-[#9A740F]'
                        }`}
                      >
                        {plan.billing}
                      </p>
                      <div className="flex items-baseline justify-between gap-3 border-b border-current/15 pb-2.5">
                        <h4
                          className={`text-sm font-bold leading-snug ${
                            plan.featured ? 'text-white' : 'text-[#0B192C]'
                          }`}
                        >
                          {plan.name}
                        </h4>
                        <span className="font-mono tabular-nums text-base sm:text-lg font-bold whitespace-nowrap shrink-0">
                          {plan.price}
                        </span>
                      </div>
                      <p
                        className={`text-xs leading-relaxed ${
                          plan.featured ? 'text-slate-200' : 'text-slate-600'
                        }`}
                      >
                        {plan.summary}
                      </p>
                      <ul className="space-y-1.5 text-xs">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check
                              className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                plan.featured ? 'text-[#D4AF37]' : 'text-[#059669]'
                              }`}
                            />
                            <span className={plan.featured ? 'text-slate-100' : 'text-slate-700'}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>

              {/* Retail Price Table */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-[#0B192C]">
                  Daftar Tarif Dokumen Eceran Satuan (Mulai Rp 0 – Rp 100.000)
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-slate-200 text-[#0B192C]">
                        <th className="py-2.5 px-3.5 font-bold">Jenis Dokumen</th>
                        <th className="py-2.5 px-3.5 font-bold">Cakupan</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Tarif Resmi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {RETAIL_PRICING_ROWS.map((row) => (
                        <tr key={row.item}>
                          <td className="py-2.5 px-3.5 font-medium text-slate-900">{row.item}</td>
                          <td className="py-2.5 px-3.5 text-slate-600">{row.jenjang}</td>
                          <td
                            className={`py-2.5 px-3.5 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              row.highlight ? 'text-[#059669]' : 'text-[#0B192C]'
                            }`}
                          >
                            {row.price}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 3-Step Payment Flow */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-[#0B192C]">
                  Alur Transaksi Digital Otomatis via QRIS Resmi (Nominal + Kode Unik)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                    <p className="font-mono font-bold text-[#9A740F]">01. Pilih Peran &amp; Paket</p>
                    <p className="text-slate-600">
                      Masuk sebagai Kepala Sekolah, Wali Kelas, Guru Bidang Studi, atau Operator,
                      lalu pilih dokumen satuan atau paket lisensi.
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                    <p className="font-mono font-bold text-[#9A740F]">
                      02. Pindai QRIS Dinamis
                    </p>
                    <p className="text-slate-600">
                      Pindai QRIS Dinamis BRImerchant dengan nominal &amp; 3 digit kode unik
                      terkunci otomatis melalui aplikasi bank/e-wallet mana saja.
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                    <p className="font-mono font-bold text-[#9A740F]">
                      03. Unduh F4/A4 Otomatis
                    </p>
                    <p className="text-slate-600">
                      Setelah sistem memverifikasi mutasi QRIS otomatis dalam hitungan detik, akses
                      cetak F4/A4, PDF 300 DPI, atau Word (.docx) langsung aktif.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                  Syarat &amp; Ketentuan Penggunaan Layanan (Terms &amp; Conditions)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Berlaku untuk seluruh pengguna layanan {APP_OFFICIAL_NAME}
                </p>
              </div>

              <div className="space-y-3">
                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">
                    1. Ruang Lingkup Layanan &amp; Lisensi Per Akun / NPSN
                  </h4>
                  <p>
                    SIPADU menyediakan platform penyusunan dokumen administrasi sekolah/madrasah dan
                    perangkat ajar Kurikulum Nasional secara digital. Setiap pembelian dokumen
                    eceran maupun paket lisensi terikat secara resmi pada identitas akun, nama
                    pendidik, mata pelajaran (untuk Paket 1 Mapel), atau Nomor Pokok Sekolah
                    Nasional (NPSN) satuan pendidikan terdaftar guna menjamin keabsahan dokumen.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">
                    2. Hak Kekayaan Intelektual &amp; Larangan Penggandaan / Komersialisasi Ulang
                  </h4>
                  <p>
                    Seluruh struktur sistem, perangkat lunak, formulir terpadu, tata letak cetak
                    F4/A4, serta template dokumen pada SIPADU merupakan karya cipta resmi milik{' '}
                    <strong>{APP_DEVELOPER_NAME}</strong>. Pengguna hanya diberikan hak pakai untuk
                    keperluan internal satuan pendidikan/pendidik bersangkutan.{' '}
                    <strong>
                      Dilarang keras menggandakan secara massal, menjual kembali, mengkloning,
                      mengalihkan lisensi ke sekolah/pihak lain, atau melakukan komersialisasi
                      ulang dokumen dan sistem milik {APP_DEVELOPER_NAME}
                    </strong>{' '}
                    tanpa persetujuan tertulis dari pengembang.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">
                    3. Ketentuan Masa Aktif Paket &amp; Pembayaran
                  </h4>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong>Dokumen Eceran Satuan Guru &amp; Kepala Sekolah:</strong> Aktif untuk
                      dokumen dan identitas sekolah/mapel yang dipilih sejak verifikasi pembayaran
                      berhasil.
                    </li>
                    <li>
                      <strong>Paket Bundling 1 Mata Pelajaran (Rp 60.000):</strong> Sistem sekali
                      beli untuk 13 dokumen Guru pada 1 mata pelajaran, 1 nama guru, 1 sekolah, dan
                      1 tahun ajaran terkunci.
                    </li>
                    <li>
                      <strong>Paket Langganan Tahunan:</strong> Paket Guru Tahunan (Rp 150.000/tahun),
                      Paket Administrasi Kepala Sekolah/Madrasah (Rp 170.000/tahun), dan Paket Satu
                      Sekolah All-in-One Unlimited Akun per NPSN (Rp 2.000.000/tahun) berlaku selama{' '}
                      <strong>365 hari kalender</strong> terhitung sejak tanggal aktivasi resmi.
                    </li>
                    <li>
                      Seluruh transaksi pembayaran diproses secara sah melalui pembayaran instan{' '}
                      <strong>QRIS Resmi BRImerchant</strong> dalam mata uang Rupiah (IDR).
                    </li>
                  </ul>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                  Kebijakan Privasi &amp; Perlindungan Data (Privacy Policy)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Komitmen kerahasiaan data sekolah, pendidik, dan transaksi di SIPADU
                </p>
              </div>

              <div className="space-y-3">
                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">1. Data yang Dikumpulkan</h4>
                  <p>
                    SIPADU hanya memproses data yang diperlukan untuk penyusunan dokumen resmi
                    satuan pendidikan, meliputi: identitas akun (nama lengkap dan kontak email/WhatsApp),
                    identitas satuan pendidikan (Nama Sekolah/Madrasah, NPSN, alamat, kop surat, dan
                    logo), data pendidik/PTK, serta data peserta didik yang diinput atau diimpor oleh
                    pengguna terotorisasi.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">
                    2. Perlindungan Identitas Sekolah, NPSN &amp; Data Pendidik
                  </h4>
                  <p>
                    Seluruh data identitas sekolah, NPSN, NIP/NIK pendidik, serta data administratif
                    lainnya dijaga kerahasiaannya dan <strong>tidak pernah dijual, disewakan, atau
                    dibagikan kepada pihak ketiga untuk kepentingan komersial</strong>. Kata sandi
                    akun pengguna disimpan menggunakan kriptografi hash aman pada server terverifikasi.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">3. Keamanan Transaksi Pembayaran</h4>
                  <p>
                    Seluruh proses otorisasi pembayaran dilakukan secara aman melalui standar QRIS
                    Nasional (<strong>QRIS Resmi BRImerchant</strong>). SIPADU tidak pernah meminta,
                    mengumpulkan, atau menyimpan data PIN perbankan, nomor kartu, maupun kredensial
                    dompet digital milik pengguna.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">4. Hak Akses &amp; Pembaruan Data</h4>
                  <p>
                    Pengguna dapat memperbarui profil sekolah, data guru, maupun mengajukan permintaan
                    penghapusan akun melalui Kontak Layanan Pelanggan resmi di{' '}
                    <a
                      href={`mailto:${APP_SUPPORT_EMAIL}`}
                      className="font-semibold text-[#0B192C] underline"
                    >
                      {APP_SUPPORT_EMAIL}
                    </a>
                    .
                  </p>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'refund' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                  Kebijakan Pengembalian Dana (Refund Policy)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Ketentuan pembatalan, garansi perbaikan, dan klaim kendala transaksi
                </p>
              </div>

              <div className="space-y-3">
                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">1. Sifat Produk Digital SIPADU</h4>
                  <p>
                    Seluruh dokumen dan paket lisensi pada {APP_OFFICIAL_NAME} merupakan produk
                    layanan digital yang diaktifkan serta dapat langsung diakses secara instan
                    setelah pembayaran terverifikasi. Oleh karena itu,{' '}
                    <strong>
                      produk digital atau paket langganan yang telah berhasil diaktifkan, dicetak,
                      atau diunduh tidak dapat dibatalkan maupun dimintakan pengembalian dana
                    </strong>{' '}
                    dengan alasan perubahan preferensi pengguna.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">
                    2. Garansi 100% Perbaikan Sistem &amp; Aktivasi Ulang
                  </h4>
                  <p>
                    Kami memberikan <strong>jaminan layanan 100% perbaikan dan aktivasi ulang</strong>{' '}
                    apabila terjadi kondisi berikut:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      Pembayaran telah terdebet/berhasil pada kanal QRIS Resmi BRImerchant,
                      namun status lisensi atau dokumen belum terbuka otomatis pada akun pengguna.
                    </li>
                    <li>
                      Terjadi duplikasi pembayaran (double debit) pada nomor referensi atau pesanan
                      yang sama.
                    </li>
                    <li>
                      Terjadi kendala teknis sistem yang menyebabkan dokumen gagal dicetak atau
                      diunduh dalam format F4/A4, PDF, atau Word (.docx) sesuai cakupan paket.
                    </li>
                  </ul>
                </section>

                <section className="space-y-1">
                  <h4 className="font-bold text-[#0B192C]">
                    3. Prosedur Pengajuan Klaim &amp; Penyelesaian
                  </h4>
                  <p>
                    Pelanggan dapat melaporkan kendala transaksi maksimal 3×24 jam setelah pembayaran
                    dengan melampirkan bukti transfer/referensi pembayaran dan NPSN/email akun melalui{' '}
                    <a
                      href={getWhatsAppSupportPath(
                        'Halo Admin SIPADU, saya ingin mengajukan konfirmasi transaksi/kendala layanan.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#0B192C] underline"
                    >
                      Hubungi WhatsApp Admin
                    </a>{' '}
                    atau email{' '}
                    <a
                      href={`mailto:${APP_SUPPORT_EMAIL}`}
                      className="font-semibold text-[#0B192C] underline"
                    >
                      {APP_SUPPORT_EMAIL}
                    </a>
                    . Verifikasi dan aktivasi ulang diproses pada hari kerja yang sama (maksimal
                    1×24 jam), atau pengembalian dana ke rekening asal dalam 3×24 jam hari kerja
                    apabila kendala sistem tidak dapat diselesaikan.
                  </p>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                  Kontak Layanan Pelanggan Resmi (Customer Support)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Bantuan aktivasi lisensi sekolah, kendala pembayaran QRIS Resmi, dan konsultasi teknis
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="border border-slate-200 rounded-xl p-4 bg-[#F8FAFC] space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#0B192C]">
                    <Mail className="w-4 h-4 text-[#9A740F] shrink-0" />
                    <span>Email Layanan Pelanggan</span>
                  </div>
                  <p className="font-mono text-xs sm:text-sm text-slate-900 break-all">
                    {APP_SUPPORT_EMAIL}
                  </p>
                  <a
                    href={`mailto:${APP_SUPPORT_EMAIL}?subject=Layanan%20Pelanggan%20SIPADU`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B192C] hover:underline pt-1"
                  >
                    <span>Kirim Email Sekarang</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="border border-emerald-200 rounded-xl p-4 bg-emerald-50/50 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-[#0B192C]">
                    <MessageCircle className="w-4 h-4 text-[#059669] shrink-0" />
                    <span>Layanan Pelanggan WhatsApp</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    Konsultasi cepat aktivasi lisensi sekolah, bantuan token, dan konfirmasi
                    pembayaran resmi SIPADU &amp; CAT CPNS.
                  </p>
                  <a
                    href={getWhatsAppSupportPath(
                      'Halo Admin SIPADU, saya ingin berkonsultasi mengenai layanan dan aktivasi paket SIPADU.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold transition-colors mt-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Chat Layanan Pelanggan (WhatsApp)</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>

                <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#0B192C]">
                    <Clock className="w-4 h-4 text-[#0B192C] shrink-0" />
                    <span>Jam Operasional Layanan</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{APP_SUPPORT_HOURS}</p>
                </div>

                <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#0B192C]">
                    <MapPin className="w-4 h-4 text-[#0B192C] shrink-0" />
                    <span>Domisili Usaha &amp; Pengembang</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900">{APP_DEVELOPER_NAME}</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{APP_BUSINESS_ADDRESS}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-600">{APP_COPYRIGHT_FULL}</span>
          <div className="flex items-center gap-2">
            {onStartFree && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartFree();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Mulai Buat Perangkat Gratis</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
