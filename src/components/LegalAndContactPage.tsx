import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  APP_BUSINESS_ADDRESS,
  APP_MERCHANT_NAME,
  APP_MERCHANT_SUPPORT_EMAIL,
  APP_SUPPORT_HOURS,
  getWhatsAppSupportPath,
} from '../utils/schoolGovernance.ts';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';

export type LegalOrContactPageKind = 'privacy' | 'terms' | 'contact';

interface LegalAndContactPageProps {
  pageKind: LegalOrContactPageKind;
  onGoHome: () => void;
  onNavigatePath: (path: FooterTargetPath, hash?: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const LegalAndContactPage: React.FC<LegalAndContactPageProps> = ({
  pageKind,
  onGoHome,
  onNavigatePath,
  onOpenAuth,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setConfirmationMsg(null);

    setSubmitting(true);
    try {
      const res = await fetch('/api/store/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { confirmationMessage?: string };
      };
      if (!res.ok || !json.ok || !json.data?.confirmationMessage) {
        throw new Error(json.error || 'Gagal mengirim pesan dukungan.');
      }
      setConfirmationMsg(json.data.confirmationMessage);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim pesan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="text-base font-extrabold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0"
            >
              SIPADU
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => onNavigatePath('/paket')}
              className="hover:text-[#0B192C] hover:underline whitespace-nowrap"
            >
              Katalog Paket
            </button>
            <button
              type="button"
              onClick={() => onNavigatePath('/privacy-policy')}
              className={`hover:underline whitespace-nowrap ${
                pageKind === 'privacy' ? 'text-[#0B192C] font-bold underline' : ''
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigatePath('/terms')}
              className={`hover:underline whitespace-nowrap ${
                pageKind === 'terms' ? 'text-[#0B192C] font-bold underline' : ''
              }`}
            >
              Terms &amp; Refund
            </button>
            <button
              type="button"
              onClick={() => onNavigatePath('/contact')}
              className={`hover:underline whitespace-nowrap ${
                pageKind === 'contact' ? 'text-[#0B192C] font-bold underline' : ''
              }`}
            >
              Contact Us
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg whitespace-nowrap shrink-0"
          >
            Masuk / Daftar
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
        {pageKind === 'privacy' && (
          <article className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 space-y-6">
            <div className="border-b border-slate-200 pb-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#059669] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Dokumen Kebijakan Privasi Resmi · sipadu.my.id</span>
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B192C]">
                Kebijakan Privasi (Privacy Policy)
              </h1>
              <p className="text-xs text-slate-500">
                Pengelola Layanan: {APP_MERCHANT_NAME} · Pembaruan Terakhir: Desember 2026
              </p>
            </div>

            <div className="space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">1. Ruang Lingkup &amp; Pengelola</h2>
                <p>
                  Kebijakan Privasi ini menjelaskan bagaimana <strong>{APP_MERCHANT_NAME}</strong>{' '}
                  selaku pengelola platform web <strong>sipadu.my.id</strong> mengumpulkan,
                  menggunakan, menyimpan, dan melindungi data pribadi pengguna layanan Simulasi CAT
                  CPNS (SKD &amp; SKB Adaptif) maupun Workspace Perangkat Pembelajaran Guru dan
                  Administrasi Sekolah.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">
                  2. Data yang Dikumpulkan Saat Pendaftaran &amp; Checkout
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Identitas Akun &amp; Peserta:</strong> Nama lengkap, NPSN sekolah (untuk
                    workspace guru/kepala sekolah), jabatan/formasi CPNS yang dipilih, alamat email
                    aktif, dan nomor WhatsApp/telepon.
                  </li>
                  <li>
                    <strong>Data Penagihan (Billing Details):</strong> Nama depan dan belakang
                    pemesan, alamat lengkap, kota/kabupaten, provinsi, kode pos, paket yang dipilih,
                    serta kode invoice transaksi.
                  </li>
                  <li>
                    <strong>Data Aktivitas Ujian &amp; Pengamanan CAT:</strong> Jawaban ujian, skor
                    evaluasi, waktu pengerjaan, dan log integritas ujian (deteksi pindah tab/layar
                    penuh) guna menjaga akurasi hasil simulasi.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">
                  3. Tujuan Penggunaan &amp; Keamanan Pembayaran
                </h2>
                <p>
                  Data Anda semata-mata digunakan untuk menerbitkan tagihan resmi (invoice),
                  memverifikasi status transaksi pembayaran melalui mitra gateway Duitku atau transfer
                  bank manual, mengaktifkan token akses layanan digital, dan mengirim dukungan
                  teknis. <strong>{APP_MERCHANT_NAME}</strong> tidak pernah memperjualbelikan atau
                  menyewakan data pribadi pelanggan kepada pihak ketiga.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">
                  4. Penyimpanan Sesi &amp; Hak Pengguna
                </h2>
                <p>
                  Kredensial kata sandi dienkripsi dengan algoritma kriptografi searah pada server,
                  sementara invoice transaksi diamankan dengan tanda tangan digital HMAC. Pengguna
                  berhak meminta pembaruan atau penghapusan data akun dan riwayat penagihan melalui
                  email resmi{' '}
                  <a
                    href={`mailto:${APP_MERCHANT_SUPPORT_EMAIL}`}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    {APP_MERCHANT_SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </section>
            </div>
          </article>
        )}

        {pageKind === 'terms' && (
          <article className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 space-y-6">
            <div className="border-b border-slate-200 pb-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#1D4ED8] flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>Syarat &amp; Ketentuan Layanan · sipadu.my.id</span>
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B192C]">
                Syarat, Ketentuan &amp; Kebijakan Pengembalian Dana (Refund Policy)
              </h1>
              <p className="text-xs text-slate-500">
                Pengelola Layanan: {APP_MERCHANT_NAME} · Berlaku Efektif Tahun 2026
              </p>
            </div>

            <div className="space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">
                  1. Ketentuan Umum Layanan Digital
                </h2>
                <p>
                  Layanan pada platform <strong>sipadu.my.id</strong> merupakan produk perangkat
                  lunak pendidikan dan simulasi try out CAT CPNS berbasis web. Dengan melakukan
                  pemesanan paket di halaman checkout, pengguna dianggap telah membaca dan
                  menyetujui seluruh ketentuan yang berlaku.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">
                  2. Harga Paket, Promo Akhir Tahun 2026 &amp; Mata Uang
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Seluruh tarif transaksi ditetapkan secara transparan dalam mata uang{' '}
                    <strong>Rupiah Indonesia (IDR)</strong> tanpa biaya layanan tersembunyi (Biaya
                    Layanan Rp 0).
                  </li>
                  <li>
                    <strong>Promo Akhir Tahun 2026:</strong> Tarif potongan 50% (Paket SKD Rp
                    25.000, Paket SKB HOTS Rp 35.000, Paket Bundling Lengkap Rp 50.000) berlaku
                    mulai tanggal publikasi hingga <strong>31 Desember 2026 pukul 23.59 WIB</strong>.
                  </li>
                  <li>
                    Terhitung mulai <strong>1 Januari 2027 pukul 00.00 WIB</strong>, sistem secara
                    otomatis memberlakukan tarif normal resmi (Rp 50.000, Rp 70.000, dan Rp 100.000).
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-[#0B192C]">
                  3. Integritas Ujian CAT &amp; Lisensi Penggunaan
                </h2>
                <p>
                  Akses simulasi CAT CPNS dan perangkat ajar bersifat personal/institusional untuk
                  pembeli terdaftar. Pengguna dilarang menyebarluaskan bank soal atau menduplikasi
                  kode sumber sistem untuk kepentingan komersial pihak lain. Selama sesi ujian
                  berlangsung, peserta wajib mematuhi pengawasan ujian (layar penuh dan larangan
                  berpindah tab).
                </p>
              </section>

              <section className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-5">
                <h2 className="text-base font-bold text-[#0B192C]">
                  4. Kebijakan Pengembalian Dana (Refund Policy)
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Karena produk bersifat <strong>akses layanan digital instan</strong> yang aktif
                    begitu token/lisensi diterbitkan, dana transaksi yang telah berhasil digunakan
                    untuk memulai sesi simulasi atau mengunduh/mencetak dokumen pada umumnya tidak
                    dapat dibatalkan sepihak.
                  </li>
                  <li>
                    <strong>Hak Refund Penuh (100%)</strong> diberikan apabila terjadi: (a)
                    pembayaran ganda (double debit) untuk satu kode invoice yang sama, (b) kesalahan
                    nominal kelebihan transfer yang terverifikasi mutasi rekening, atau (c) kegagalan
                    aktivasi teknis dari sisi server SIPADU yang tidak terselesaikan dalam waktu 2x24
                    jam kerja.
                  </li>
                  <li>
                    Pengajuan refund dikirimkan melalui halaman{' '}
                    <button
                      type="button"
                      onClick={() => onNavigatePath('/contact')}
                      className="font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Hubungi Kami
                    </button>{' '}
                    atau email ke{' '}
                    <a
                      href={`mailto:${APP_MERCHANT_SUPPORT_EMAIL}`}
                      className="font-semibold text-[#1D4ED8] hover:underline"
                    >
                      {APP_MERCHANT_SUPPORT_EMAIL}
                    </a>{' '}
                    dengan menyertakan Kode Pesanan (INV-SIP-...) serta bukti transfer. Proses
                    pengembalian dana dilakukan dalam 3–5 hari kerja ke rekening asal pengirim.
                  </li>
                </ul>
              </section>
            </div>
          </article>
        )}

        {pageKind === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Info Card */}
            <section className="lg:col-span-5 rounded-2xl bg-[#0B192C] text-white p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[#D4AF37]">
                  Pusat Bantuan Pelanggan
                </p>
                <h1 className="text-2xl font-extrabold leading-snug">
                  Hubungi {APP_MERCHANT_NAME}
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Tim layanan pengguna kami siap membantu kendala pembayaran, konfirmasi aktivasi
                  invoice, pengajuan pengembalian dana, maupun pertanyaan seputar paket CPNS &amp;
                  perangkat ajar.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/15 text-xs">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-bold text-white">Email Support Resmi</span>
                    <a
                      href={`mailto:${APP_MERCHANT_SUPPORT_EMAIL}`}
                      className="text-slate-200 hover:text-[#D4AF37] hover:underline"
                    >
                      {APP_MERCHANT_SUPPORT_EMAIL}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <span className="block font-bold text-white">WhatsApp Layanan Pelanggan</span>
                    <p className="text-slate-300">
                      Konsultasi langsung dengan admin verifikasi transaksi &amp; aktivasi token.
                    </p>
                    <a
                      href={getWhatsAppSupportPath(
                        'Halo Admin SIPADU Digital Pendidikan, saya ingin berkonsultasi mengenai pesanan di sipadu.my.id.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-emerald-600 text-white font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Buka WhatsApp Support</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-bold text-white">Jam Operasional</span>
                    <span className="text-slate-300">{APP_SUPPORT_HOURS}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-bold text-white">Alamat Kantor Operasional</span>
                    <span className="text-slate-300 leading-relaxed">{APP_BUSINESS_ADDRESS}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Right Interactive Ticket Form */}
            <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-xl font-bold text-[#0B192C]">
                  Formulir Pesan &amp; Tiket Bantuan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sertakan Kode Pesanan (INV-SIP-...) jika pertanyaan Anda terkait transaksi atau
                  konfirmasi transfer manual.
                </p>
              </div>

              {confirmationMsg && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3 text-xs text-emerald-950"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">Pesan Berhasil Dikirim</p>
                    <p>{confirmationMsg}</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-900"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={(e) => void handleContactSubmit(e)} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Nama Lengkap *</span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama Anda"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Email Aktif *</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@domain.com"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">No. WhatsApp (Opsional)</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Subjek Pertanyaan *</span>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Contoh: Konfirmasi Pembayaran Invoice INV-..."
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="font-semibold text-slate-800">Isi Pesan *</span>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tuliskan pertanyaan, detail kendala, atau kode invoice pesanan Anda secara jelas..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengirim Pesan...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Kirim Pesan ke Support</span>
                    </>
                  )}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      <SiteFooter onNavigatePath={onNavigatePath} />
    </div>
  );
};
