import React from 'react';
import type { EkstrakurikulerInput, EkstrakurikulerOutput } from '../../types/perangkatAjar.ts';
import type { PaperSize } from '../../types/schoolAdmin.ts';
import {
  formatKepalaSekolahDisplay,
  formatNipLine,
  formatTempatTanggal,
} from '../../utils/curriculum.ts';
import { getRegulationShortLabel, isMadrasahJenjang } from '../../utils/kepka046.ts';
import { supportsWakasek } from '../../utils/schoolGovernance.ts';

export const EKSTRAKURIKULER_TABS = [
  {
    id: 0,
    shortLabel: '1. Sampul & Pengesahan',
    fullTitle: 'Halaman Sampul, Lembar Pengesahan, Kata Pengantar & Daftar Isi',
  },
  {
    id: 1,
    shortLabel: '2. Bab I Pendahuluan',
    fullTitle: 'Bab I — Pendahuluan, Landasan Hukum & Tujuan',
  },
  {
    id: 2,
    shortLabel: '3. Bab II Struktur & Silabus',
    fullTitle: 'Bab II — Struktur Kepengurusan, Silabus & Metode Latihan',
  },
  {
    id: 3,
    shortLabel: '4. Bab III Program & Jadwal',
    fullTitle: 'Bab III — Program Kerja & Matriks Jadwal (Juli–Juni)',
  },
  {
    id: 4,
    shortLabel: '5. Bab IV Sarpras, RAB & Evaluasi',
    fullTitle: 'Bab IV — Sarpras, RAB & Rubrik Penilaian Rapor',
  },
  {
    id: 5,
    shortLabel: '6. Penutup & Lampiran',
    fullTitle: 'Penutup & Lampiran (Daftar Hadir, Jurnal, Tata Tertib & Dokumentasi)',
  },
];

interface EkstrakurikulerViewProps {
  input: EkstrakurikulerInput;
  output: EkstrakurikulerOutput;
  activeTab: number;
  forceShowAll?: boolean;
  paperSize?: PaperSize;
}

const EkskulWatermark: React.FC<{ schoolName: string }> = ({ schoolName }) => (
  <div className="sipadu-security-watermark" aria-hidden="true">
    {Array.from({ length: 12 }).map((_, idx) => (
      <span key={idx}>
        SIPADU • Abdul Patah Haris, S.Pd.I, Gr. • {schoolName || 'Dokumen Resmi Sekolah'}
      </span>
    ))}
  </div>
);

const formatRupiah = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);

const EkskulHeader: React.FC<{
  kode: string;
  judul: string;
  input: EkstrakurikulerInput;
}> = ({ kode, judul, input }) => (
  <header className="border-b-2 border-slate-900 pb-3.5 mb-6">
    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1">
      <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-600">
        Program Tahunan Ekstrakurikuler · {input.satuanPendidikan} ·{' '}
        {getRegulationShortLabel(input.jenjang)}
      </p>
      <p className="text-xs font-mono text-slate-500 tabular-nums">{kode}</p>
    </div>
    <h1 className="doc-title-font text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
      {judul}
    </h1>
    <p className="text-xs text-slate-600 mt-1">
      Ekstrakurikuler: <strong className="text-slate-900">{input.namaEkstrakurikuler}</strong> ·
      Tahun Ajaran <strong className="text-slate-900">{input.tahunAjaran}</strong> · Jadwal:{' '}
      <strong className="text-slate-900">{input.jadwalLatihan}</strong>
    </p>
  </header>
);

const EkskulThreeSignatures: React.FC<{ input: EkstrakurikulerInput }> = ({ input }) => {
  const isMadrasah = isMadrasahJenjang(input.jenjang);
  const hasWakasek = supportsWakasek(input.jenjang);
  const kepalaLabel = isMadrasah
    ? `Kepala Madrasah (${input.satuanPendidikan})`
    : `Kepala Sekolah (${input.satuanPendidikan})`;
  const wakaLabel = isMadrasah ? 'Waka Bidang Kesiswaan' : 'Wakasek Bidang Kesiswaan';

  if (!hasWakasek) {
    return (
      <footer className="print-avoid-break pt-6 mt-8 border-t border-slate-200 text-xs text-slate-800 space-y-4">
        <p className="text-right font-medium">
          {formatTempatTanggal(input.kotaPembuatan, input.tanggalPembuatan)}
        </p>
        <div className="grid grid-cols-2 gap-8">
          <div>
            <p className="text-slate-600">Mengetahui / Mengesahkan,</p>
            <p className="font-semibold mb-14">{kepalaLabel}</p>
            <p className="font-bold underline">
              {formatKepalaSekolahDisplay(input.namaKepalaSekolah)}
            </p>
            <p className="font-mono text-[11px] text-slate-700 mt-0.5">
              {formatNipLine(input.nipKepalaSekolah)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-slate-600">Disusun oleh,</p>
            <p className="font-semibold mb-14">Pembina {input.namaEkstrakurikuler}</p>
            <p className="font-bold underline">{input.namaPembina}</p>
            <p className="font-mono text-[11px] text-slate-700 mt-0.5">
              {formatNipLine(input.nipPembina)}
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="print-avoid-break pt-6 mt-8 border-t border-slate-200 text-xs text-slate-800 space-y-6">
      <p className="text-right font-medium">
        {formatTempatTanggal(input.kotaPembuatan, input.tanggalPembuatan)}
      </p>

      <div className="grid grid-cols-2 gap-8">
        <div>
          <p className="text-slate-600">Menyetujui,</p>
          <p className="font-semibold mb-14">{wakaLabel}</p>
          <p className="font-bold underline">{input.namaWakaKesiswaan}</p>
          <p className="font-mono text-[11px] text-slate-700 mt-0.5">
            {formatNipLine(input.nipWakaKesiswaan)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-slate-600">Disusun oleh,</p>
          <p className="font-semibold mb-14">Pembina {input.namaEkstrakurikuler}</p>
          <p className="font-bold underline">{input.namaPembina}</p>
          <p className="font-mono text-[11px] text-slate-700 mt-0.5">
            {formatNipLine(input.nipPembina)}
          </p>
        </div>
      </div>

      <div className="text-center pt-2">
        <p className="text-slate-600">Mengetahui / Mengesahkan,</p>
        <p className="font-semibold mb-14">{kepalaLabel}</p>
        <p className="font-bold underline">{formatKepalaSekolahDisplay(input.namaKepalaSekolah)}</p>
        <p className="font-mono text-[11px] text-slate-700 mt-0.5">
          {formatNipLine(input.nipKepalaSekolah)}
        </p>
      </div>
    </footer>
  );
};

export const EkstrakurikulerView: React.FC<EkstrakurikulerViewProps> = ({
  input,
  output,
  activeTab,
  forceShowAll = false,
  paperSize = 'F4',
}) => {
  const hasWakasek = supportsWakasek(input.jenjang);
  const sheetClass = `a4-sheet doc-body-font ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} text-slate-900`;
  const {
    halamanDepan,
    bab1Pendahuluan,
    bab2StrukturDanMateri,
    bab3ProgramDanJadwal,
    bab4SarprasRabEvaluasi,
    penutupDanLampiran,
  } = output;

  const totalRab = (bab4SarprasRabEvaluasi.rencanaAnggaranBiaya ?? []).reduce(
    (sum, item) => sum + (Number(item.jumlahBiaya) || 0),
    0
  );

  const attendanceRows = React.useMemo(() => {
    if (input.daftarSiswa && input.daftarSiswa.length > 0) {
      return input.daftarSiswa;
    }
    const targetCount = Math.min(20, Math.max(10, Number(input.estimasiAnggota) || 15));
    return Array.from({ length: targetCount }, (_, idx) => ({
      no: idx + 1,
      nisn: '',
      namaSiswa: '',
      jenisKelamin: '',
    }));
  }, [input.daftarSiswa, input.estimasiAnggota]);

  const show0 = forceShowAll || activeTab === 0;
  const show1 = forceShowAll || activeTab === 1;
  const show2 = forceShowAll || activeTab === 2;
  const show3 = forceShowAll || activeTab === 3;
  const show4 = forceShowAll || activeTab === 4;
  const show5 = forceShowAll || activeTab === 5;

  return (
    <div className="space-y-8">
      {/* SHEET 1: SAMPUL RESMI, LEMBAR PENGESAHAN, KATA PENGANTAR & DAFTAR ISI */}
      {show0 && (
        <article className={sheetClass}>
          <EkskulWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-8">
          {/* Formal Cover Block */}
          <section className="border-2 border-slate-900 rounded-md p-6 sm:p-8 text-center space-y-5 bg-slate-50/40">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-600">
              Dokumen Resmi Administrasi Pengembangan Diri Siswa
            </p>
            <h1 className="doc-title-font text-2xl sm:text-3xl font-bold text-slate-900 leading-tight uppercase">
              {halamanDepan.judulProgram}
            </h1>
            <p className="text-sm font-semibold text-blue-900">{halamanDepan.subjudulSekolah}</p>

            {/* Bingkai Logo Sekolah / Madrasah */}
            <div className="mx-auto w-32 h-32 border-2 border-dashed border-slate-400 rounded-md flex flex-col items-center justify-center bg-white text-slate-500 px-3">
              <svg
                viewBox="0 0 48 48"
                className="w-10 h-10 text-slate-400 mb-1.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M24 6L8 14v10c0 9.5 6.8 18.2 16 20 9.2-1.8 16-10.5 16-20V14L24 6z" />
                <path d="M18 24l4 4 8-8" />
              </svg>
              <span className="text-[10px] font-medium leading-tight">
                Bingkai Logo {input.satuanPendidikan}
              </span>
            </div>

            <div className="max-w-md mx-auto text-xs border border-slate-300 bg-white rounded-md p-4 space-y-1.5 text-left">
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Jenis Kegiatan</span>
                <span className="font-semibold text-slate-900">{input.jenisEkstrakurikuler}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Nama Pembina</span>
                <span className="font-semibold text-slate-900">{input.namaPembina}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Jadwal Latihan</span>
                <span className="font-semibold text-slate-900">{input.jadwalLatihan}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Target Peserta</span>
                <span className="font-semibold text-slate-900">{input.targetPeserta}</span>
              </div>
            </div>

            <div className="pt-2 text-xs font-bold uppercase tracking-wider text-slate-800">
              <p>{input.satuanPendidikan}</p>
              <p className="text-slate-600 font-semibold mt-0.5">
                Tahun Pelajaran {input.tahunAjaran}
              </p>
            </div>
          </section>

          {/* Lembar Pengesahan 3 Tanda Tangan */}
          <section className="print-avoid-break">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide text-center border-b border-slate-300 pb-2 mb-2">
              Lembar Pengesahan Program Kerja Tahunan
            </h2>
            <p className="text-xs text-slate-700 text-center">
              Program Kerja Tahunan Ekstrakurikuler <strong>{input.namaEkstrakurikuler}</strong>{' '}
              Tahun Pelajaran {input.tahunAjaran} ini telah diperiksa dan disahkan untuk
              dilaksanakan di {input.satuanPendidikan}.
            </p>
            <EkskulThreeSignatures input={input} />
          </section>

          {/* Kata Pengantar & Daftar Isi */}
          <section className="grid grid-cols-1 gap-5 pt-4 border-t border-slate-200">
            <div className="print-avoid-break">
              <h2 className="text-sm font-bold text-slate-900 mb-2">Kata Pengantar</h2>
              <p className="text-sm font-serif leading-relaxed text-slate-800 border border-slate-200 bg-slate-50/70 rounded-md p-4">
                {halamanDepan.kataPengantar}
              </p>
            </div>

            <div className="print-avoid-break">
              <h2 className="text-sm font-bold text-slate-900 mb-2">Daftar Isi</h2>
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th className="w-[24%]">Bagian / Bab</th>
                    <th className="w-[76%]">Pokok Bahasan</th>
                  </tr>
                </thead>
                <tbody>
                  {(halamanDepan.daftarIsi ?? []).map((item, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold text-blue-950">{item.bagian}</td>
                      <td className="text-slate-800">{item.judulBab}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          </div>
        </article>
      )}

      {/* SHEET 2: BAB I PENDAHULUAN */}
      {show1 && (
        <article className={sheetClass}>
          <EkskulWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <EkskulHeader
            kode="EKSKUL / BAB I"
            judul="BAB I — Pendahuluan, Landasan Hukum, Tujuan & Sasaran"
            input={input}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">A. Latar Belakang</h2>
            <div className="space-y-3 text-sm font-serif leading-relaxed text-slate-800 border border-slate-200 bg-slate-50/50 rounded-md p-4">
              {(bab1Pendahuluan.latarBelakang ?? []).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">B. Landasan Hukum</h2>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-md p-4">
              {(bab1Pendahuluan.landasanHukum ?? []).map((hukum, idx) => (
                <li key={idx} className="leading-relaxed">
                  {hukum}
                </li>
              ))}
            </ol>
          </section>

          <section className="grid grid-cols-1 gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">C. Tujuan Umum</h2>
              <p className="text-sm text-slate-800 border border-slate-200 bg-blue-50/40 rounded-md p-3.5 leading-relaxed">
                {bab1Pendahuluan.tujuanUmum}
              </p>
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">D. Tujuan Khusus</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-800 border border-slate-200 rounded-md p-4">
                {(bab1Pendahuluan.tujuanKhusus ?? []).map((t, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">E. Sasaran Peserta Didik</h2>
              <p className="text-xs text-slate-800 border border-slate-200 bg-slate-50/70 rounded-md p-3.5 leading-relaxed">
                {bab1Pendahuluan.sasaranPeserta}
              </p>
            </div>
          </section>
        </div>
        </article>
      )}

      {/* SHEET 3: BAB II STRUKTUR ORGANISASI & SILABUS MATERI */}
      {show2 && (
        <article className={sheetClass}>
          <EkskulWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <EkskulHeader
            kode="EKSKUL / BAB II"
            judul="BAB II — Struktur Kepengurusan, Silabus Materi & Metode Pelaksanaan"
            input={input}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              A. Struktur Pembinaan &amp; Kepengurusan Ekstrakurikuler
            </h2>
            <table className="doc-table text-xs mb-4">
              <tbody>
                <tr>
                  <th className="w-[32%] bg-slate-100/80 text-left">Penanggung Jawab</th>
                  <td className="font-semibold text-slate-900">
                    {bab2StrukturDanMateri.strukturKepengurusan.penanggungJawab}
                  </td>
                </tr>
                {hasWakasek && (
                  <tr>
                    <th className="bg-slate-100/80 text-left">
                      Koordinator ({isMadrasahJenjang(input.jenjang) ? 'Waka Kesiswaan' : 'Wakasek Kesiswaan'})
                    </th>
                    <td className="font-semibold text-slate-900">
                      {bab2StrukturDanMateri.strukturKepengurusan.koordinatorKesiswaan}
                    </td>
                  </tr>
                )}
                <tr>
                  <th className="bg-slate-100/80 text-left">Pembina Ekstrakurikuler</th>
                  <td className="font-semibold text-blue-950">
                    {bab2StrukturDanMateri.strukturKepengurusan.pembina}
                  </td>
                </tr>
                <tr>
                  <th className="bg-slate-100/80 text-left">Pelatih / Pendamping</th>
                  <td className="text-slate-800">
                    {bab2StrukturDanMateri.strukturKepengurusan.pelatihPendamping}
                  </td>
                </tr>
              </tbody>
            </table>

            <h3 className="text-xs font-bold text-slate-800 mb-1.5">
              Rincian Tugas Pengurus Harian Siswa
            </h3>
            <table className="doc-table text-xs">
              <thead>
                <tr>
                  <th className="w-[6%] text-center">No</th>
                  <th className="w-[30%]">Jabatan Pengurus Siswa</th>
                  <th className="w-[64%]">Tugas Pokok &amp; Tanggung Jawab</th>
                </tr>
              </thead>
              <tbody>
                {(bab2StrukturDanMateri.strukturKepengurusan.pengurusSiswa ?? []).map((p, idx) => (
                  <tr key={idx}>
                    <td className="text-center font-mono tabular-nums">{idx + 1}</td>
                    <td className="font-semibold text-slate-900">{p.jabatan}</td>
                    <td className="text-slate-700">{p.tugasPokok}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              B. Silabus Materi Latihan Berjenjang (Dasar — Menengah — Lanjutan/Prestasi)
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-[11px]">
                <thead>
                  <tr>
                    <th className="w-[5%] text-center">No</th>
                    <th className="w-[15%]">Tingkatan</th>
                    <th className="w-[22%]">Materi Pokok</th>
                    <th className="w-[26%]">Kompetensi Target</th>
                    <th className="w-[20%]">Metode Latihan</th>
                    <th className="w-[12%] text-center">Pertemuan</th>
                  </tr>
                </thead>
                <tbody>
                  {(bab2StrukturDanMateri.silabusMateri ?? []).map((row, idx) => (
                    <tr key={`${row.no}-${idx}`}>
                      <td className="text-center font-mono tabular-nums">{row.no}</td>
                      <td className="font-semibold text-blue-950">{row.tingkat}</td>
                      <td className="font-semibold text-slate-900">{row.materiPokok}</td>
                      <td className="text-slate-700">{row.kompetensiTarget}</td>
                      <td className="text-slate-700">{row.metodePelaksanaan}</td>
                      <td className="text-center font-mono text-slate-700">
                        {row.alokasiPertemuan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="print-avoid-break">
            <h2 className="text-sm font-bold text-slate-900 mb-2">C. Metode Pelaksanaan Kegiatan</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-800 border border-slate-200 bg-slate-50/60 rounded-md p-4">
              {(bab2StrukturDanMateri.metodePelaksanaan ?? []).map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          </section>
          </div>
        </article>
      )}

      {/* SHEET 4: BAB III PROGRAM KERJA & MATRIKS JADWAL 1 TAHUN */}
      {show3 && (
        <article className={sheetClass}>
          <EkskulWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <EkskulHeader
            kode="EKSKUL / BAB III"
            judul="BAB III — Program Kerja & Matriks Jadwal Pelaksanaan (Juli – Juni)"
            input={input}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              A. Program Kerja Jangka Pendek, Menengah &amp; Panjang
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-[11px]">
                <thead>
                  <tr>
                    <th className="w-[16%]">Kategori Jangka</th>
                    <th className="w-[20%]">Nama Program</th>
                    <th className="w-[24%]">Tujuan Program</th>
                    <th className="w-[14%]">Sasaran</th>
                    <th className="w-[12%]">Waktu</th>
                    <th className="w-[14%]">Indikator Sukses</th>
                  </tr>
                </thead>
                <tbody>
                  {(bab3ProgramDanJadwal.programKerjaList ?? []).map((prog, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold text-blue-950">{prog.jangkaWaktu}</td>
                      <td className="font-semibold text-slate-900">{prog.namaProgram}</td>
                      <td className="text-slate-700">{prog.tujuanProgram}</td>
                      <td className="text-slate-700">{prog.sasaran}</td>
                      <td className="font-mono text-[10px] text-slate-700">
                        {prog.waktuPelaksanaan}
                      </td>
                      <td className="text-slate-700">{prog.indikatorKeberhasilan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="print-avoid-break">
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              B. Matriks Jadwal Pelaksanaan Kegiatan 1 Tahun (Time Schedule Juli – Juni)
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-[10px]">
                <thead>
                  <tr>
                    <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                      No
                    </th>
                    <th rowSpan={2} className="w-[28%] align-middle px-2">
                      Kegiatan Utama
                    </th>
                    <th rowSpan={2} className="w-[14%] align-middle px-1.5">
                      PJ
                    </th>
                    <th colSpan={6} className="text-center bg-blue-50/70 px-1">
                      Semester Ganjil ({input.tahunAjaran})
                    </th>
                    <th colSpan={6} className="text-center bg-emerald-50/70 px-1">
                      Semester Genap ({input.tahunAjaran})
                    </th>
                  </tr>
                  <tr>
                    {['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'].map(
                      (bln) => (
                        <th key={bln} className="text-center font-mono px-0.5 min-w-[24px]">
                          {bln}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(bab3ProgramDanJadwal.matriksJadwalTahunan ?? []).map((row, idx) => {
                    const m = row.bulanAktif;
                    const checks = [
                      m.jul,
                      m.agu,
                      m.sep,
                      m.okt,
                      m.nov,
                      m.des,
                      m.jan,
                      m.feb,
                      m.mar,
                      m.apr,
                      m.mei,
                      m.jun,
                    ];
                    return (
                      <tr key={`${row.no}-${idx}`}>
                        <td className="text-center font-mono tabular-nums px-1">{row.no}</td>
                        <td className="font-medium text-slate-900 px-2">{row.kegiatanUtama}</td>
                        <td className="text-slate-700 px-1.5">{row.penanggungJawab}</td>
                        {checks.map((active, mIdx) => (
                          <td
                            key={mIdx}
                            className={`text-center font-mono font-bold px-0.5 ${
                              active ? 'bg-blue-100/70 text-blue-900' : 'text-slate-300'
                            }`}
                          >
                            {active ? '✓' : '·'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          </div>
        </article>
      )}

      {/* SHEET 5: BAB IV SARPRAS, RAB & SISTEM EVALUASI */}
      {show4 && (
        <article className={sheetClass}>
          <EkskulWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <EkskulHeader
            kode="EKSKUL / BAB IV"
            judul="BAB IV — Sarana Prasarana, Rencana Anggaran Biaya (RAB) & Evaluasi"
            input={input}
          />

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              A. Inventaris Sarana, Prasarana &amp; Kebutuhan Pengadaan
            </h2>
            <table className="doc-table text-xs">
              <thead>
                <tr>
                  <th className="w-[6%] text-center">No</th>
                  <th className="w-[34%]">Nama Alat / Perlengkapan</th>
                  <th className="w-[18%] text-center">Jumlah Tersedia</th>
                  <th className="w-[16%] text-center">Kondisi</th>
                  <th className="w-[26%]">Rencana Kebutuhan Baru</th>
                </tr>
              </thead>
              <tbody>
                {(bab4SarprasRabEvaluasi.inventarisSarpras ?? []).map((item, idx) => (
                  <tr key={`${item.no}-${idx}`}>
                    <td className="text-center font-mono tabular-nums">{item.no}</td>
                    <td className="font-medium text-slate-900">{item.namaAlatBahan}</td>
                    <td className="text-center font-mono">{item.jumlahTersedia}</td>
                    <td className="text-center font-semibold text-slate-800">
                      {item.kondisiSaatIni}
                    </td>
                    <td className="text-slate-700">{item.kebutuhanBaru}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              B. Rencana Anggaran Biaya (RAB) Kegiatan 1 Tahun Ajaran
            </h2>
            <div className="overflow-x-auto">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th className="w-[5%] text-center">No</th>
                    <th className="w-[28%]">Uraian Kebutuhan</th>
                    <th className="w-[22%]">Kategori</th>
                    <th className="w-[15%] text-center">Volume / Satuan</th>
                    <th className="w-[15%] text-right">Harga Satuan</th>
                    <th className="w-[15%] text-right">Jumlah Biaya</th>
                  </tr>
                </thead>
                <tbody>
                  {(bab4SarprasRabEvaluasi.rencanaAnggaranBiaya ?? []).map((rab, idx) => (
                    <tr key={`${rab.no}-${idx}`}>
                      <td className="text-center font-mono tabular-nums">{rab.no}</td>
                      <td className="font-medium text-slate-900">{rab.uraianKebutuhan}</td>
                      <td className="text-slate-700">{rab.kategori}</td>
                      <td className="text-center font-mono">{rab.volumeSatuan}</td>
                      <td className="text-right font-mono tabular-nums">
                        {formatRupiah(rab.hargaSatuan)}
                      </td>
                      <td className="text-right font-mono font-semibold tabular-nums text-slate-900">
                        {formatRupiah(rab.jumlahBiaya)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={5} className="text-right">
                      Total Estimasi Rencana Anggaran Biaya (RAB)
                    </td>
                    <td className="text-right font-mono tabular-nums text-blue-900">
                      {formatRupiah(totalRab)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section className="print-avoid-break space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              C. Sistem Evaluasi &amp; Rubrik Penilaian Rapor Ekstrakurikuler
            </h2>
            <p className="text-xs text-slate-800 border border-slate-200 bg-slate-50/70 rounded-md p-3.5 leading-relaxed">
              {bab4SarprasRabEvaluasi.sistemEvaluasiDeskripsi}
            </p>
            <table className="doc-table text-xs">
              <thead>
                <tr>
                  <th className="w-[16%]">Predikat Rapor</th>
                  <th className="w-[14%] text-center">Rentang Nilai</th>
                  <th className="w-[34%]">Indikator Ketercapaian</th>
                  <th className="w-[36%]">Contoh Deskripsi Rapor Siswa</th>
                </tr>
              </thead>
              <tbody>
                {(bab4SarprasRabEvaluasi.rubrikPenilaianRapor ?? []).map((rub, idx) => (
                  <tr key={idx}>
                    <td className="font-bold text-blue-950">{rub.predikat}</td>
                    <td className="text-center font-mono tabular-nums">{rub.rentangNilai}</td>
                    <td className="text-slate-700">{rub.indikatorCapaian}</td>
                    <td className="text-slate-800 bg-slate-50/40 italic">
                      “{rub.contohDeskripsiRapor}”
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          </div>
        </article>
      )}

      {/* SHEET 6: PENUTUP & LAMPIRAN ADMINISTRASI */}
      {show5 && (
        <article className={sheetClass}>
          <EkskulWatermark schoolName={input.satuanPendidikan} />
          <div className="doc-sheet-content space-y-6">
          <EkskulHeader
            kode="EKSKUL / PENUTUP & LAMPIRAN"
            judul="Penutup & Lampiran Administrasi Pembina Ekstrakurikuler"
            input={input}
          />

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">A. Penutup (Kesimpulan &amp; Saran)</h2>
            <p className="text-sm font-serif leading-relaxed text-slate-800 border border-slate-200 bg-slate-50/60 rounded-md p-4">
              {penutupDanLampiran.kesimpulan}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-800">
              {(penutupDanLampiran.saran ?? []).map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </section>

          <EkskulThreeSignatures input={input} />

          {/* Lampiran 1: Daftar Hadir Anggota */}
          <section className="pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <h2 className="text-sm font-bold text-slate-900">
                Lampiran 1: Daftar Hadir Anggota {input.namaEkstrakurikuler}
              </h2>
              {input.daftarSiswa && input.daftarSiswa.length > 0 && (
                <span className="text-[11px] font-medium text-blue-900">
                  Disinkronkan dari Daftar Siswa ({attendanceRows.length} anggota)
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="doc-table text-[10px]">
                <thead>
                  <tr>
                    <th className="w-[5%] text-center">No</th>
                    <th className="w-[14%]">NISN / Kelas</th>
                    <th className="w-[31%]">Nama Anggota</th>
                    <th className="w-[6%] text-center">L/P</th>
                    {Array.from({ length: 8 }, (_, i) => i + 1).map((p) => (
                      <th key={p} className="text-center font-mono w-[4.5%]">
                        P{p}
                      </th>
                    ))}
                    <th className="w-[8%] text-center">Ket.</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceRows.map((s, idx) => (
                    <tr key={`${s.no}-${idx}`}>
                      <td className="text-center font-mono tabular-nums">{s.no}</td>
                      <td className="font-mono text-slate-600">{s.nisn || ''}</td>
                      <td className="font-medium text-slate-900">{s.namaSiswa}</td>
                      <td className="text-center font-mono text-slate-700">{s.jenisKelamin || ''}</td>
                      {Array.from({ length: 8 }, (_, pIdx) => (
                        <td key={pIdx} className="text-center text-slate-300">
                          {' '}
                        </td>
                      ))}
                      <td className="text-center text-slate-300"> </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Lampiran 2: Format Jurnal Harian Pembina */}
          <section className="print-avoid-break">
            <h2 className="text-sm font-bold text-slate-900 mb-2">
              Lampiran 2: Format Jurnal Kegiatan Harian Pembina
            </h2>
            <table className="doc-table text-xs">
              <thead>
                <tr>
                  <th className="w-[6%] text-center">No</th>
                  <th className="w-[16%]">Hari / Tanggal</th>
                  <th className="w-[34%]">Materi / Kegiatan Latihan</th>
                  <th className="w-[16%] text-center">Jumlah Hadir</th>
                  <th className="w-[28%]">Kendala, Solusi &amp; Paraf Pembina</th>
                </tr>
              </thead>
              <tbody>
                {(penutupDanLampiran.formatJurnalPembinaContoh ?? []).map((j, idx) => (
                  <tr key={idx}>
                    <td className="text-center font-mono tabular-nums">{idx + 1}</td>
                    <td className="text-slate-700">{j.tanggal}</td>
                    <td className="text-slate-800">{j.materiKegiatan}</td>
                    <td className="text-center font-mono">{j.jumlahHadir}</td>
                    <td className="text-slate-700">{j.kendalaDanSolusi}</td>
                  </tr>
                ))}
                {[1, 2, 3].map((blankNo) => (
                  <tr key={`blank-${blankNo}`}>
                    <td className="text-center font-mono tabular-nums text-slate-400">
                      {(penutupDanLampiran.formatJurnalPembinaContoh?.length ?? 0) + blankNo}
                    </td>
                    <td className="py-3 text-slate-300">..................</td>
                    <td className="text-slate-300">....................................</td>
                    <td className="text-center text-slate-300">.... / ....</td>
                    <td className="text-slate-300">................................</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Lampiran 3 & 4: Tata Tertib & Dokumentasi Kegiatan */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70">
              <h3 className="text-xs font-bold text-slate-900 mb-2">
                Lampiran 3: Tata Tertib Anggota
              </h3>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-800">
                {(penutupDanLampiran.tataTertibAnggota ?? []).map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ol>
            </div>
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">
                Lampiran 4: Dokumentasi Kegiatan
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                {(penutupDanLampiran.panduanDokumentasiKegiatan ?? []).map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="h-20 border border-dashed border-slate-400 rounded bg-white flex items-center justify-center text-[10px] text-slate-500 text-center px-2">
                  Tempel Foto Latihan Rutin / Briefing
                </div>
                <div className="h-20 border border-dashed border-slate-400 rounded bg-white flex items-center justify-center text-[10px] text-slate-500 text-center px-2">
                  Tempel Foto Lomba / Panen Prestasi
                </div>
              </div>
            </div>
          </section>
          </div>
        </article>
      )}
    </div>
  );
};
