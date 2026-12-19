import React from 'react';
import { CheckCircle2, Clock, Globe, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';

interface SipaduGuaranteeSectionProps {
  compact?: boolean;
}

const COMPARISON_ROWS: Array<{
  aspect: string;
  others: string;
  sipadu: string;
}> = [
  {
    aspect: 'Ekosistem Fitur',
    others: 'Terpisah-pisah (harus langganan banyak aplikasi)',
    sipadu: 'All-in-One: CAT SKD/SKB anti-curang + Perangkat Ajar + Surat-Menyurat + SIAP BOS',
  },
  {
    aspect: 'Kesiapan Cetak A4 / F4 Folio',
    others: 'Berantakan, tabel terpotong & wajib edit ulang di Word',
    sipadu: 'Siap cetak A4/F4 Folio & ekspor PDF/DOCX/XLSX tanpa perlu edit ulang',
  },
  {
    aspect: 'Tata Naskah Dinas Resmi',
    others: 'Tembusan sering sejajar atau salah tempat, BAB menumpuk',
    sipadu: 'Tembusan tepat di bawah NIP, tiap BAB halaman baru tegas & anti-terpotong',
  },
  {
    aspect: 'Keamanan Identitas Sekolah',
    others: 'Rawan salah ketik atau diubah sembarangan oleh pengguna',
    sipadu: 'Nama sekolah, NPSN, Kepsek & Bendahara terkunci aman (ubah khusus Admin)',
  },
];

export const SipaduGuaranteeSection: React.FC<SipaduGuaranteeSectionProps> = ({
  compact = false,
}) => {
  return (
    <section
      id="keunggulan-jaminan"
      className={
        compact
          ? 'rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8'
          : 'bg-white border-t border-slate-200 py-14 sm:py-18 scroll-mt-20'
      }
    >
      <div className={compact ? 'space-y-8' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10'}>
        {/* Heading */}
        <div className="max-w-3xl space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Komitmen Mutu &amp; Perlindungan Pelanggan</span>
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C] text-balance">
            Keunggulan &amp; Jaminan Resmi SIPADU
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Dirancang agar sekolah, madrasah, guru, bendahara, dan peserta ujian merasa aman penuh
            sejak pratinjau pertama hingga pengarsipan jangka panjang.
          </p>
        </div>

        {/* Comparison Table: SIPADU vs AI Biasa / Aplikasi Lain */}
        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
          <div className="bg-[#0B192C] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold">
              Perbandingan Keunggulan: SIPADU vs AI Biasa / Aplikasi Lain
            </h3>
            <span className="text-[11px] text-emerald-300 font-semibold">
              Siap Audit &amp; Siap Cetak Resmi
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="px-4 py-3 font-bold w-48 sm:w-56">Aspek Penilaian</th>
                  <th className="px-4 py-3 font-bold text-slate-500">AI Biasa / Aplikasi Lain</th>
                  <th className="px-4 py-3 font-bold text-[#059669] bg-emerald-50/50">
                    SIPADU (sipadu.my.id)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.aspect} className="align-top">
                    <td className="px-4 py-3.5 font-semibold text-[#0B192C]">{row.aspect}</td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <span className="inline-flex items-start gap-2">
                        <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <span>{row.others}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#0B192C] bg-emerald-50/40">
                      <span className="inline-flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                        <span>{row.sipadu}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3 Official Guarantee Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          <article className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#0B192C]">
              Garansi Perbaikan 3×24 Jam
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Jika ditemukan file/dokumen yang tidak rapi, salah format, tidak sesuai standar, atau
              bermasalah, tim pengembang SIPADU berkomitmen penuh melakukan perbaikan maksimal dalam
              waktu <strong className="text-[#0B192C]">3 x 24 jam</strong> kerja sebagai bentuk
              tanggung jawab kami.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#1D4ED8] flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#0B192C]">
              Jaminan Keberlanjutan &amp; Anti-Terbengkalai
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              SIPADU dikelola dan dirawat secara aktif mengikuti pembaruan regulasi terbaru
              (KemenPAN-RB, Kemendikdasmen, &amp; Kemenag) dengan dukungan kontak support resmi
              yang responsif.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#059669] flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#0B192C]">
              Jaminan Keamanan Akses &amp; Domain
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Seluruh dokumen yang sudah dibuat dan diunduh pengguna (PDF/DOCX/XLSX) tersimpan
              secara <strong className="text-[#0B192C]">permanen di perangkat Anda</strong>.
              Apabila di masa mendatang terjadi kendala teknis atau perubahan domain{' '}
              <span className="font-mono text-[#0B192C]">sipadu.my.id</span>, seluruh pelanggan
              aktif tetap mendapatkan jaminan migrasi akses gratis ke domain cadangan resmi tanpa
              kehilangan hak akses maupun uang yang sudah dibayarkan.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
};
