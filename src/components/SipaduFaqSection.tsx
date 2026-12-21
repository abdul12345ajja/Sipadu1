import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

export interface SipaduFaqItem {
  question: string;
  answer: React.ReactNode;
}

export const SIPADU_OFFICIAL_FAQS: SipaduFaqItem[] = [
  {
    question: 'Apa bedanya Operator Manual dengan Operator yang memakai sipadu.my.id?',
    answer: (
      <>
        SIPADU tidak menggantikan operator, tetapi menjadi senjata profesional agar pekerjaan{' '}
        <strong className="font-bold text-[#0B192C]">5x lebih cepat</strong> dan bebas stres.
        Tanpa ketik ulang berkat fitur upload Excel siswa dan guru cukup sekali saja, seluruh
        dokumen memiliki format 100% seragam dan terkunci rapi pada ukuran A4/F4, bahasa baku
        EYD V/PUEBI, Kalkulator Pajak BOS otomatis, serta sistem terpusat sehingga pekerjaan
        administrasi tidak macet apabila operator sedang berhalangan hadir.
      </>
    ),
  },
  {
    question: 'Kenapa kami harus memilih sipadu.my.id dibandingkan aplikasi lain atau AI biasa?',
    answer: (
      <>
        <span className="font-mono font-semibold text-[#0B192C]">sipadu.my.id</span> adalah
        platform All-in-One pertama yang langsung siap cetak sesuai standar dinas di Indonesia.
        Anda tidak perlu menyusun prompt rumit seperti pada AI biasa dan tidak perlu berpindah-pindah
        aplikasi yang terpisah—seluruh kebutuhan Perangkat Ajar, Surat-Menyurat Operator, Laporan
        Kepala Sekolah, hingga SIAP BOS tersedia dalam satu pintu lengkap dengan contoh hasil
        transparan yang dapat diperiksa sebelum membeli.
      </>
    ),
  },
  {
    question:
      'Apakah Perangkat Ajar, Administrasi Operator, dan SIAP BOS sudah sesuai prosedur resmi dan bisa dipertanggungjawabkan?',
    answer: (
      <>
        Ya. Seluruh dokumen mengikuti standar Tata Naskah Dinas Resmi, bahasa baku EYD V/PUEBI,
        tata letak Kop Surat dan posisi Tembusan presisi di bawah baris NIP, pemisahan halaman per
        Bab yang rapi (BAB I, BAB II, BAB III berdiri utuh), serta kelengkapan SPJ/LPJ BOS dan
        Kalkulator Pajak PPN/PPh yang siap dipertanggungjawabkan saat pemeriksaan Pengawas, Dinas
        Pendidikan, Kemenag, maupun Auditor.
      </>
    ),
  },
  {
    question: 'Apakah sistem ini mudah digunakan atau justru membingungkan?',
    answer: (
      <>
        Sangat sederhana, hanya 3 langkah: (1) Pilih Dokumen dari katalog lengkap, (2) Pilih Data
        siswa atau guru yang sudah diunggah, lalu (3) Cetak atau Unduh. Seluruh daftar dokumen dan
        contoh sampelnya dapat dilihat langsung sehingga tidak ada istilah beli kucing dalam karung.
      </>
    ),
  },
  {
    question:
      'Bagaimana jika hasil unduhan (PDF/DOCX) tidak rapi, salah format, atau tidak sesuai harapan?',
    answer: (
      <>
        Kami memberikan{' '}
        <strong className="font-bold text-[#0B192C]">
          Garansi Perbaikan Maksimal 3 x 24 Jam kerja
        </strong>{' '}
        untuk memperbaiki dan menyempurnakan file yang bermasalah sebagai bentuk tanggung jawab
        penuh tim pengembang SIPADU.
      </>
    ),
  },
  {
    question:
      'Apakah SIPADU aman untuk jangka panjang jika domain bermasalah atau situs terbengkalai?',
    answer: (
      <>
        Seluruh file yang sudah Anda unduh tersimpan secara permanen di perangkat Anda sendiri.
        Platform ini dikelola aktif mengikuti pembaruan regulasi, dan apabila di kemudian hari
        terjadi kendala teknis atau perubahan domain{' '}
        <span className="font-mono font-semibold text-[#0B192C]">sipadu.my.id</span>, pelanggan
        aktif mendapatkan jaminan migrasi akses gratis ke domain cadangan resmi.
      </>
    ),
  },
  {
    question: 'Apakah data sekolah, guru, dan siswa dijamin keamanannya?',
    answer: (
      <>
        Tentu. Identitas sensitif instansi seperti Nama Sekolah, NPSN, serta Nama dan NIP Kepala
        Sekolah maupun Guru dikunci khusus agar tidak dapat diubah sembarangan tanpa izin admin
        atau pengembang, serta dilindungi kebijakan privasi resmi.
      </>
    ),
  },
  {
    question:
      'Apa dasar format laporan SIAP BOS dan Administrasi Kepala Sekolah ini? Apakah sesuai format resmi?',
    answer: (
      <>
        Format pembukuan inti kami sepenuhnya mengikuti regulasi resmi terbaru (
        <strong className="font-bold text-[#0B192C]">Permendikdasmen No. 8 Tahun 2025</strong>,{' '}
        <strong className="font-bold text-[#0B192C]">ARKAS 4</strong>, dan{' '}
        <strong className="font-bold text-[#0B192C]">Format BOS K-2 e-RKAM V2 Kemenag</strong>).
        Untuk dokumen pendukung SPJ serta administrasi Kepala Sekolah (RKJM, RKT, KSP/KOM,
        Supervisi/PKG, EDS/KIB, BAST, SPMU, SPTJM, dll.), formatnya disusun mengacu pada{' '}
        <strong className="font-bold text-[#0B192C]">UU No. 20 Tahun 2003</strong>,{' '}
        <strong className="font-bold text-[#0B192C]">
          PP No. 57 Tahun 2021 jo. PP No. 4 Tahun 2022
        </strong>
        , <strong className="font-bold text-[#0B192C]">Permendikbudristek No. 9 Tahun 2022</strong>
        , serta kelaziman pemeriksaan Dinas Pendidikan/Inspektorat. Seluruh template bersifat
        fleksibel sehingga dapat langsung disesuaikan dengan kop, tata naskah dinas, dan aturan
        daerah masing-masing.
      </>
    ),
  },
];

interface SipaduFaqSectionProps {
  id?: string;
  compact?: boolean;
  className?: string;
}

export const SipaduFaqSection: React.FC<SipaduFaqSectionProps> = ({
  id = 'faq',
  compact = false,
  className = '',
}) => {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`scroll-mt-24 ${compact ? '' : 'space-y-6'} ${className}`}
    >
      <div className={compact ? 'space-y-5' : 'space-y-6'}>
        <div className="text-center space-y-2">
          <p className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Tanya Jawab (FAQ)</span>
          </p>
          <h2
            id={`${id}-heading`}
            className={`${
              compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
            } font-extrabold tracking-tight text-[#0B192C]`}
          >
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Penjelasan transparan mengenai manfaat SIPADU bagi operator dan sekolah, kesesuaian
            Tata Naskah Dinas, garansi perbaikan, serta perlindungan data.
          </p>
        </div>

        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          {SIPADU_OFFICIAL_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `${id}-panel-${idx}`;
            const buttonId = `${id}-btn-${idx}`;

            return (
              <div
                key={item.question}
                className={isOpen ? 'bg-slate-50/70' : 'bg-white'}
              >
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-start justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-[#0B192C] text-[#D4AF37]'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-[#0B192C] leading-snug">
                      {item.question}
                    </span>
                  </span>

                  <ChevronDown
                    className={`w-4 h-4 sm:w-5 sm:h-5 text-slate-500 shrink-0 mt-1 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#0B192C]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="px-5 sm:px-6 pb-5 sm:pb-6 pl-14 sm:pl-15 text-xs sm:text-sm text-slate-700 leading-relaxed"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
