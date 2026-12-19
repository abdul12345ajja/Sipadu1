import React, { useState } from 'react';
import { Edit3, Eye, ShieldCheck } from 'lucide-react';
import { OfficialPemdaCrestSvg, OfficialSchoolCrestSvg } from './SampleDocumentPreviewModal.tsx';

export type OperatorSampleSubTab =
  | 'all'
  | 'agenda'
  | 'dispensasi'
  | 'skl'
  | 'pindah'
  | 'tugas_guru'
  | 'ket_sekolah'
  | 'spt_tu'
  | 'undangan_rapor';

interface OperatorSamplePackViewProps {
  onUseTemplate?: (subTab: OperatorSampleSubTab) => void;
  defaultSubTab?: OperatorSampleSubTab;
}

const OPERATOR_SAMPLE_TABS: Array<{ id: OperatorSampleSubTab; label: string }> = [
  { id: 'all', label: 'Semua (9 Lembar)' },
  { id: 'agenda', label: 'Buku Agenda' },
  { id: 'dispensasi', label: 'Dispensasi' },
  { id: 'skl', label: 'SKL + Foto 3×4' },
  { id: 'pindah', label: 'Pindah Sekolah' },
  { id: 'tugas_guru', label: 'Surat Tugas Guru' },
  { id: 'ket_sekolah', label: 'Ket. Sekolah' },
  { id: 'spt_tu', label: 'SPT TU (2 Hal.)' },
  { id: 'undangan_rapor', label: 'Undangan Rapor' },
];

const SCHOOL_NAME = 'SD/MI PERCONTOHAN SIPADU';
const SCHOOL_ADDR =
  'Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id · NPSN: 00000000';
const KEPSEK_NAME = 'Nama Kepala Sekolah, S.Pd.';
const KEPSEK_NIP = '19800101 200501 1 001';
const SHEET_CLASS =
  'a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4';

const OfficialKop: React.FC = () => (
  <div className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
    <OfficialPemdaCrestSvg />
    <div className="flex-1 text-center space-y-0.5 leading-tight">
      <p className="text-[10.5px] font-bold uppercase tracking-wide">
        PORTAL ADMINISTRASI SEKOLAH &amp; MADRASAH DIGITAL
      </p>
      <p className="text-[11px] font-bold uppercase tracking-wide">DINAS PENDIDIKAN / KEMENAG</p>
      <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">{SCHOOL_NAME}</p>
      <p className="text-[9.5px] text-slate-600 font-sans">
        {SCHOOL_ADDR} · Email: support@sipadu.my.id
      </p>
    </div>
    <OfficialSchoolCrestSvg />
  </div>
);

const KepsekSignature: React.FC<{
  dateText: string;
  showGreeting?: boolean;
  showPasfoto?: boolean;
  tembusan?: string[];
}> = ({ dateText, showGreeting = false, showPasfoto = false, tembusan }) => (
  <div className="print-avoid-break break-inside-avoid pt-4 text-[11px] font-sans">
    {/* Row 1: Optional Pasfoto 3x4 + Blok Tanda Tangan di sisi kanan */}
    <div className="flex items-end justify-end gap-5">
      {showPasfoto && (
        <div className="w-[78px] h-[104px] border border-dashed border-slate-700 flex flex-col items-center justify-center text-[9px] text-slate-500 text-center px-1 shrink-0">
          <span className="font-semibold text-slate-700">Pasfoto</span>
          <span>3 × 4 cm</span>
          <span className="text-[8px] mt-1">Cap &amp; TTD</span>
        </div>
      )}

      <div className="w-60 text-left shrink-0">
        {!showGreeting && <p>{dateText}</p>}
        {showGreeting && <p>Hormat kami,</p>}
        <p className="font-semibold">Kepala Sekolah,</p>
        <div className="h-12" />
        <p className="font-bold underline">{KEPSEK_NAME}</p>
        <p className="font-mono text-[10px]">NIP. {KEPSEK_NIP}</p>
      </div>
    </div>

    {/* Row 2: Tembusan rata kiri di bawah baris NIP */}
    {tembusan && tembusan.length > 0 && (
      <div className="w-full text-left mt-5 space-y-0.5 text-[10px] leading-snug text-slate-800">
        <p className="font-bold underline">Tembusan:</p>
        <ol className="list-none space-y-0.5 pl-0">
          {tembusan.map((t, idx) => {
            const cleanLine = t.trim();
            const numbered = /^\d+[\.\)]\s+/.test(cleanLine)
              ? cleanLine
              : `${idx + 1}. ${cleanLine}`;
            return <li key={idx}>{numbered}</li>;
          })}
        </ol>
      </div>
    )}
  </div>
);

export const OperatorSamplePackView: React.FC<OperatorSamplePackViewProps> = ({
  onUseTemplate,
  defaultSubTab = 'dispensasi',
}) => {
  const [subTab, setSubTab] = useState<OperatorSampleSubTab>(defaultSubTab);
  const show = (id: OperatorSampleSubTab) => subTab === 'all' || subTab === id;

  return (
    <div className="space-y-5">
      {/* Trust-first banner: preview finished documents first, fill data later */}
      <div className="no-print max-w-[720px] mx-auto rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#0B192C]">
              Lihat Dulu Hasil Jadinya — Tanpa Isi Data Sekolah Asli
            </p>
            <p className="text-[11px] text-slate-600 leading-snug">
              Semua contoh di bawah memakai data simulasi. Pastikan formatnya cocok dulu, baru isi
              data Anda jika sudah yakin.
            </p>
          </div>
        </div>
        {onUseTemplate && (
          <button
            type="button"
            onClick={() => onUseTemplate(subTab)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>
              {subTab === 'all' || subTab === 'agenda'
                ? 'Isi Data & Buat Surat →'
                : 'Pakai Format Ini →'}
            </span>
          </button>
        )}
      </div>

      {/* Sub-navigation bar inside Operator sample preview */}
      <div className="no-print max-w-[720px] mx-auto flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-2">
        <span className="inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-slate-500">
          <Eye className="w-3.5 h-3.5" />
          <span>Pilih:</span>
        </span>
        {OPERATOR_SAMPLE_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0B192C] text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Buku Agenda Terintegrasi */}
      {show('agenda') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />
          <div className="text-center space-y-0.5">
            <p className="font-bold uppercase text-sm text-[#0B192C]">
              BUKU AGENDA SURAT MASUK &amp; SURAT KELUAR TERINTEGRASI
            </p>
            <p className="text-[11px] font-sans text-slate-600">
              Periode: Semester Ganjil TA 2026/2027 · Register Otomatis &amp; Auto-Sync SIAPBOS
            </p>
          </div>

          <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-800 px-1.5 py-1.5 text-center w-8">No</th>
                <th className="border border-slate-800 px-1.5 py-1.5 text-left w-16">Jenis</th>
                <th className="border border-slate-800 px-1.5 py-1.5 text-left">
                  Nomor &amp; Tanggal
                </th>
                <th className="border border-slate-800 px-1.5 py-1.5 text-left">Asal / Tujuan</th>
                <th className="border border-slate-800 px-1.5 py-1.5 text-left">Perihal Surat</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">001</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  422/011/SD-SIPADU/XII/2026
                  <div className="text-[9px] text-slate-500">04 Des 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Guru Kelas &amp; Panitia</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Surat Dispensasi Lomba OSN, O2SN &amp; Futsal
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">002</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  422/012/SD-SIPADU/VI/2026
                  <div className="text-[9px] text-slate-500">12 Jun 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Panitia SPMB / Ortu</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Surat Keterangan Lulus (SKL) + Nilai &amp; Foto 3×4
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">003</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  422/013/SD-SIPADU/XII/2026
                  <div className="text-[9px] text-slate-500">19 Des 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Kepala SDN Tujuan</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Surat Keterangan Pindah Sekolah (Mutasi Dapodik)
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">004</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  094/014/SD-SIPADU/XII/2026
                  <div className="text-[9px] text-slate-500">10 Des 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Guru Kelas V / KKG</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Surat Tugas Rapat Gugus &amp; KKG{' '}
                  <span className="text-[#059669] font-semibold">(Auto-Sync SIAPBOS)</span>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">005</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  800/015/SD-SIPADU/VII/2026
                  <div className="text-[9px] text-slate-500">15 Jul 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Staf TU, Keamanan &amp; Kebersihan</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Surat Perintah Tugas (SPT) Tendik + Lampiran 3 Tabel
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">006</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  005/016/SD-SIPADU/XII/2026
                  <div className="text-[9px] text-slate-500">19 Des 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Orang Tua / Wali Murid</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Undangan Rapat Pembagian Rapor Semester Ganjil
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">007</td>
                <td className="border border-slate-800 px-1.5 py-1 font-semibold text-amber-800">
                  MASUK
                </td>
                <td className="border border-slate-800 px-1.5 py-1 font-mono tabular-nums">
                  421.2/118/DISDIK/2026
                  <div className="text-[9px] text-slate-500">02 Des 2026</div>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">Dinas Pendidikan Sergai</td>
                <td className="border border-slate-800 px-1.5 py-1">
                  Edaran Jadwal Pembagian Rapor &amp; Pemutakhiran Dapodik
                </td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-3 text-center text-[11px] font-sans">
            <div>
              <p>Mengetahui,</p>
              <p>Kepala Sekolah</p>
              <div className="h-10" />
              <p className="font-bold underline">{KEPSEK_NAME}</p>
              <p className="font-mono text-[10px]">NIP. {KEPSEK_NIP}</p>
            </div>
            <div>
              <p>Kota Pendidikan, 19 Desember 2026</p>
              <p>Operator Administrasi Sekolah</p>
              <div className="h-10" />
              <p className="font-bold underline">Siti Rahmawati, S.Pd.</p>
              <p className="font-mono text-[10px]">NUPTK. 4541768669130012</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Surat Dispensasi Siswa */}
      {show('dispensasi') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />
          <div className="text-center space-y-0.5 pt-1">
            <p className="font-bold uppercase underline text-sm text-[#0B192C]">
              SURAT DISPENSASI
            </p>
            <p className="font-mono text-xs">Nomor: 422/011/SD-SIPADU/XII/2026</p>
          </div>

          <p className="text-justify font-sans text-[11.5px]">
            Yang bertanda tangan di bawah ini, Kepala {SCHOOL_NAME}, dengan ini memberikan
            dispensasi (izin meninggalkan kegiatan belajar mengajar) kepada peserta didik berikut:
          </p>

          <table className="w-full border-collapse border border-slate-800 text-[10.5px] font-sans">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-800 px-2 py-1.5 text-center w-8">No</th>
                <th className="border border-slate-800 px-2 py-1.5 text-left">Nama Siswa</th>
                <th className="border border-slate-800 px-2 py-1.5 text-center w-28">NISN</th>
                <th className="border border-slate-800 px-2 py-1.5 text-center w-16">Kelas</th>
                <th className="border border-slate-800 px-2 py-1.5 text-left">
                  Kegiatan / Cabang
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">1</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold">
                  Aisyah Putri Ramadhani
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
                  0142839102
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center">V A</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  OSN Matematika &amp; FLS2N Menyanyi Solo
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">2</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold">
                  Muhammad Rizky Pratama
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
                  0139472611
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center">VI B</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  O2SN Atletik / Pramuka Penggalang
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">3</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold">
                  Dimas Arya Saputra
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
                  0148201934
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center">V B</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  Pertandingan Futsal Antarsekolah
                </td>
              </tr>
            </tbody>
          </table>

          <div className="space-y-2 font-sans text-[11.5px]">
            <p>Untuk tidak mengikuti pelajaran di kelas pada:</p>
            <table className="w-full text-[11.5px]">
              <tbody>
                <tr>
                  <td className="py-0.5 w-44">1. Hari / Tanggal</td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-medium">Senin – Selasa, 07 – 08 Desember 2026</td>
                </tr>
                <tr>
                  <td className="py-0.5">2. Waktu</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Pukul 07.30 WIB s.d. selesai</td>
                </tr>
                <tr>
                  <td className="py-0.5">3. Tempat</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">
                    Aula Dinas Pendidikan &amp; Lapangan Korwil Kecamatan Kota Pendidikan
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5">4. Guru Pendamping</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-medium">Hendra Gunawan, S.Pd. (Guru PJOK)</td>
                </tr>
              </tbody>
            </table>

            <p className="text-justify pt-1">
              Sehubungan dengan hal tersebut, Bapak/Ibu Guru mata pelajaran maupun guru kelas
              dimohon mencatat kehadiran siswa yang bersangkutan sebagai dispensasi (bukan alpa)
              serta memberikan kesempatan susulan apabila terdapat tugas atau penilaian harian pada
              jam pelajaran tersebut.
            </p>
            <p className="text-justify">
              Demikian surat dispensasi ini dibuat untuk dipergunakan sebagaimana mestinya.
            </p>
          </div>

          <KepsekSignature
            dateText="Kota Pendidikan, 04 Desember 2026"
            tembusan={[
              '1. Guru Kelas / Guru Mata Pelajaran terkait',
              '2. Arsip sekolah',
            ]}
          />
        </div>
      )}

      {/* 3. Surat Keterangan Lulus (SKL) */}
      {show('skl') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />
          <div className="text-center space-y-0.5 pt-1">
            <p className="font-bold uppercase underline text-sm text-[#0B192C]">
              SURAT KETERANGAN LULUS
            </p>
            <p className="font-mono text-xs">Nomor: 422/012/SD-SIPADU/VI/2026</p>
          </div>

          <div className="space-y-2.5 font-sans text-[11.5px]">
            <p className="text-justify">
              Yang bertanda tangan di bawah ini, Kepala {SCHOOL_NAME}, Kecamatan Kota Pendidikan,
              Kabupaten Serdang Bedagai, Provinsi Sumatera Utara, menerangkan bahwa:
            </p>
            <table className="w-full text-[11px]">
              <tbody>
                <tr>
                  <td className="py-0.5 w-48">1. Nama Lengkap</td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-bold">Nadia Khairunnisa Lubis</td>
                </tr>
                <tr>
                  <td className="py-0.5">2. Tempat, Tanggal Lahir</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Serdang Bedagai, 18 Mei 2014</td>
                </tr>
                <tr>
                  <td className="py-0.5">3. Nama Orang Tua / Wali</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Ahmad Syukri Lubis</td>
                </tr>
                <tr>
                  <td className="py-0.5">4. Nomor Induk Siswa (NIS)</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono tabular-nums">1842</td>
                </tr>
                <tr>
                  <td className="py-0.5">5. Nomor Induk Siswa Nasional</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono tabular-nums">0147382915</td>
                </tr>
              </tbody>
            </table>

            <p className="text-justify">
              Berdasarkan Keputusan Kepala {SCHOOL_NAME} Nomor 422/009/SD-SIPADU/VI/2026 tanggal
              08 Juni 2026 tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran 2025/2026,
              peserta didik tersebut di atas dinyatakan:
            </p>

            <p className="text-center font-extrabold text-base tracking-[0.35em] text-[#0B192C] py-1">
              L U L U S
            </p>

            <p>dengan daftar nilai hasil belajar sebagai berikut:</p>

            <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-center w-9">No</th>
                  <th className="border border-slate-800 px-2 py-1 text-left">Mata Pelajaran</th>
                  <th className="border border-slate-800 px-2 py-1 text-center w-24">Nilai</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['1', 'Pendidikan Agama dan Budi Pekerti', '90,00'],
                  ['2', 'Pendidikan Pancasila', '88,00'],
                  ['3', 'Bahasa Indonesia', '89,00'],
                  ['4', 'Matematika', '84,00'],
                  ['5', 'Ilmu Pengetahuan Alam dan Sosial (IPAS)', '87,00'],
                  ['6', 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', '91,00'],
                  ['7', 'Seni dan Budaya', '88,00'],
                  ['8', 'Bahasa Inggris', '85,00'],
                  ['9', 'Muatan Lokal (Bahasa Daerah / Budaya Melayu)', '86,00'],
                ].map(([no, mapel, nilai]) => (
                  <tr key={no}>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">
                      {no}
                    </td>
                    <td className="border border-slate-800 px-2 py-1">{mapel}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono tabular-nums">
                      {nilai}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td className="border border-slate-800 px-2 py-1" colSpan={2}>
                    Rata-rata
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center font-mono tabular-nums">
                    87,56
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-justify pt-1">
              Surat keterangan lulus ini bersifat sementara sampai diterbitkannya ijazah asli dan
              diberikan untuk keperluan pendaftaran Sistem Penerimaan Murid Baru (SPMB) ke jenjang
              SMP/MTs atau sederajat.
            </p>
          </div>

          <KepsekSignature dateText="Kota Pendidikan, 12 Juni 2026" showPasfoto />
        </div>
      )}

      {/* 4. Surat Keterangan Pindah Sekolah */}
      {show('pindah') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />
          <div className="text-center space-y-0.5 pt-1">
            <p className="font-bold uppercase underline text-sm text-[#0B192C]">
              SURAT KETERANGAN PINDAH SEKOLAH
            </p>
            <p className="font-mono text-xs">Nomor: 422/013/SD-SIPADU/XII/2026</p>
          </div>

          <div className="space-y-2.5 font-sans text-[11px]">
            <p className="text-justify">
              Yang bertanda tangan di bawah ini, Kepala {SCHOOL_NAME}, Kecamatan Kota Pendidikan,
              Kabupaten Serdang Bedagai, Provinsi Sumatera Utara, menerangkan bahwa:
            </p>

            <table className="w-full text-[11px]">
              <tbody>
                {[
                  ['1. Nama', 'Farhan Hakim Siregar'],
                  ['2. Tempat / Tgl Lahir', 'Medan, 24 Maret 2016'],
                  ['3. Jenis Kelamin', 'Laki-laki'],
                  ['4. NIS / NISN', '2015 / 0164829104'],
                  ['5. Kelas', 'V (Lima) / Semester Ganjil Tahun Ajaran 2026/2027'],
                  ['6. Nama Orang Tua', 'Bapak Irwan Siregar'],
                  ['7. Pekerjaan Orang Tua', 'Pegawai Swasta'],
                  ['8. Alamat Orang Tua', 'Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id'],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="py-0.5 w-44">{label}</td>
                    <td className="py-0.5 w-3">:</td>
                    <td className="py-0.5 font-medium">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="text-justify">
              Berdasarkan surat permohonan pindah sekolah dari orang tua/wali tertanggal 14
              Desember 2026 serta surat keterangan bersedia menerima dari sekolah tujuan Nomor
              421.2/088/SDN-105298/XII/2026 tanggal 16 Desember 2026, peserta didik tersebut di
              atas pindah sekolah (mutasi keluar) dengan rincian berikut:
            </p>

            <table className="w-full text-[11px]">
              <tbody>
                {[
                  ['1. Sekolah Tujuan', 'UPTD SD Negeri No. 105298 Lubuk Pakam'],
                  ['2. NPSN Sekolah Tujuan', '10200482'],
                  [
                    '3. Alamat Sekolah Tujuan',
                    'Jl. Tengku Raja Muda No. 7, Kec. Lubuk Pakam, Deli Serdang, Sumut',
                  ],
                  ['4. Alasan Pindah', 'Mengikuti kepindahan tugas dan domisili orang tua'],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="py-0.5 w-44">{label}</td>
                    <td className="py-0.5 w-3">:</td>
                    <td className="py-0.5 font-medium">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="text-justify">
              Bersama surat ini kami sertakan Buku Laporan Hasil Belajar (Rapor) asli peserta didik
              yang bersangkutan. Setelah tanggal surat ini diterbitkan, peserta didik tersebut
              tidak lagi terdaftar sebagai peserta didik aktif pada {SCHOOL_NAME} dan data
              mutasinya akan diproses pada aplikasi Dapodik.
            </p>
            <p className="text-justify">
              Demikian surat keterangan pindah sekolah ini dibuat dengan sebenarnya untuk dapat
              dipergunakan sebagaimana mestinya.
            </p>
          </div>

          <KepsekSignature
            dateText="Kota Pendidikan, 19 Desember 2026"
            tembusan={[
              '1. Kepala Dinas Pendidikan Kabupaten Serdang Bedagai (u.p. Bidang Pembinaan SD)',
              '2. Koordinator Wilayah Bidang Pendidikan Kecamatan Kota Pendidikan',
              '3. Orang tua/wali peserta didik yang bersangkutan',
              '4. Arsip sekolah',
            ]}
          />
        </div>
      )}

      {/* 5. Surat Tugas Guru */}
      {show('tugas_guru') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />
          <div className="text-center space-y-0.5 pt-1">
            <p className="font-bold uppercase underline text-sm text-[#0B192C]">SURAT TUGAS</p>
            <p className="font-mono text-xs">Nomor: 094/014/SD-SIPADU/XII/2026</p>
          </div>

          <div className="space-y-3 font-sans text-[11.5px]">
            <p>Yang bertanda tangan di bawah ini:</p>
            <table className="w-full text-[11.5px]">
              <tbody>
                {[
                  ['1. Nama', KEPSEK_NAME],
                  ['2. NIP', KEPSEK_NIP],
                  ['3. Pangkat / Gol', 'Pembina / IV.a'],
                  ['4. Jabatan', 'Kepala Sekolah'],
                  ['5. Unit Kerja', SCHOOL_NAME],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="py-0.5 w-44">{label}</td>
                    <td className="py-0.5 w-3">:</td>
                    <td className="py-0.5 font-medium">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p>Dengan ini menugaskan kepada:</p>
            <table className="w-full text-[11.5px]">
              <tbody>
                {[
                  ['1. Nama', 'Rahmawati Siregar, S.Pd., Gr.'],
                  ['2. NIP / NI PPPK', '19900412 202221 2 008'],
                  ['3. Pangkat / Gol', 'Penata Muda / Golongan IX (PPPK)'],
                  ['4. Jabatan', 'Guru Kelas V'],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="py-0.5 w-44">{label}</td>
                    <td className="py-0.5 w-3">:</td>
                    <td className="py-0.5 font-medium">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="text-justify">
              Untuk melaksanakan tugas menghadiri kegiatan Rapat Gugus / Kelompok Kerja Guru (KKG)
              Gugus II Kecamatan Kota Pendidikan, yang dilaksanakan pada:
            </p>
            <table className="w-full text-[11.5px]">
              <tbody>
                {[
                  ['1. Hari / Tanggal', 'Sabtu, 12 Desember 2026'],
                  ['2. Waktu', 'Pukul 08.00 WIB s.d. selesai'],
                  ['3. Tempat', 'Aula SDN Inti No. 101930, Jl. Serdang No. 4 Kota Pendidikan'],
                  ['4. Agenda', 'Penyusunan Perangkat Ajar & Evaluasi Pembelajaran Semester'],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="py-0.5 w-44">{label}</td>
                    <td className="py-0.5 w-3">:</td>
                    <td className="py-0.5">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="text-justify pt-1">
              Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab serta
              menyampaikan laporan hasil kegiatan secara tertulis kepada Kepala Sekolah.
            </p>
          </div>

          <KepsekSignature dateText="Kota Pendidikan, 10 Desember 2026" />
        </div>
      )}

      {/* 6. Surat Keterangan Sekolah / Aktif */}
      {show('ket_sekolah') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />
          <div className="text-center space-y-0.5 pt-1">
            <p className="font-bold uppercase underline text-sm text-[#0B192C]">
              SURAT KETERANGAN SEKOLAH
            </p>
            <p className="font-mono text-xs">Nomor: 422/018/SD-SIPADU/VI/2026</p>
          </div>

          <div className="space-y-3 font-sans text-[11.5px]">
            <p>Yang bertanda tangan di bawah ini, saya:</p>
            <table className="w-full text-[11.5px]">
              <tbody>
                <tr>
                  <td className="py-0.5 w-44">NAMA</td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-bold">{KEPSEK_NAME}</td>
                </tr>
                <tr>
                  <td className="py-0.5">NIP</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono tabular-nums">{KEPSEK_NIP}</td>
                </tr>
                <tr>
                  <td className="py-0.5">JABATAN</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Kepala {SCHOOL_NAME}</td>
                </tr>
              </tbody>
            </table>

            <p>Menerangkan dengan sebenarnya bahwa peserta didik:</p>
            <table className="w-full text-[11.5px]">
              <tbody>
                <tr>
                  <td className="py-0.5 w-44">Nama Lengkap</td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-bold">Muhammad Fathan Al-Farizi</td>
                </tr>
                <tr>
                  <td className="py-0.5">NISN</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono tabular-nums">0138472910</td>
                </tr>
                <tr>
                  <td className="py-0.5">Tempat, Tanggal Lahir</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Serdang Bedagai, 12 Mei 2014</td>
                </tr>
                <tr>
                  <td className="py-0.5">Alamat (sesuai KK)</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">
                    Jl. Merdeka Dusun III, Desa Tualang, Kec. Kota Pendidikan
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5">Alamat Tempat Tinggal</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">
                    Jl. Merdeka Dusun III, Desa Tualang, Kec. Kota Pendidikan
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-justify pt-1">
              adalah siswa yang benar-benar bersekolah dan terdaftar aktif di {SCHOOL_NAME} mulai
              kelas I (satu) sampai dengan VI (enam).
            </p>
            <p className="text-justify">
              Demikian surat keterangan ini saya buat dengan sebenarnya untuk digunakan sebagai
              syarat pendaftaran SPMB SMP/MTs Negeri Tahun Ajaran 2026/2027.
            </p>
          </div>

          <KepsekSignature dateText="Kota Pendidikan, 12 Juni 2026" />
        </div>
      )}

      {/* 7 & 8. Surat Perintah Tugas (SPT) Tendik / TU — 2 Halaman + Lampiran */}
      {show('spt_tu') && (
        <>
          <div className={SHEET_CLASS}>
            <OfficialKop />
            <div className="text-center space-y-0.5 pt-1">
              <p className="font-bold uppercase underline text-sm text-[#0B192C]">
                SURAT PERINTAH TUGAS
              </p>
              <p className="font-mono text-xs">Nomor: 800/015/SD-SIPADU/VII/2026</p>
            </div>

            <div className="space-y-3 font-sans text-[11.5px]">
              <div className="flex gap-2">
                <span className="w-20 font-semibold shrink-0">Dasar</span>
                <span className="shrink-0">:</span>
                <ol className="list-decimal pl-4 space-y-1 text-justify">
                  <li>Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;</li>
                  <li>
                    Peraturan Pemerintah Nomor 57 Tahun 2021 jo. PP Nomor 4 Tahun 2022 tentang
                    Standar Nasional Pendidikan;
                  </li>
                  <li>
                    Peraturan Menteri Pendidikan Nasional RI Nomor 24 Tahun 2008 tentang Standar
                    Tenaga Administrasi Sekolah/Madrasah.
                  </li>
                </ol>
              </div>

              <p className="text-center font-extrabold tracking-[0.22em] text-sm text-[#0B192C] py-1">
                MENUGASKAN
              </p>

              <div className="flex gap-2">
                <span className="w-20 font-semibold shrink-0">Kepada</span>
                <span className="shrink-0">:</span>
                <table className="w-full text-[11px]">
                  <tbody>
                    <tr>
                      <td className="w-36 py-0.5">Nama</td>
                      <td className="w-3">:</td>
                      <td>(terlampir / lebih dari 1 orang)</td>
                    </tr>
                    <tr>
                      <td className="py-0.5">Pangkat / Gol. Ruang</td>
                      <td>:</td>
                      <td>(terlampir / lebih dari 1 orang)</td>
                    </tr>
                    <tr>
                      <td className="py-0.5">NIP / NUPTK</td>
                      <td>:</td>
                      <td>(terlampir / lebih dari 1 orang)</td>
                    </tr>
                    <tr>
                      <td className="py-0.5">Jabatan</td>
                      <td>:</td>
                      <td>(terlampir / lebih dari 1 orang)</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex gap-2">
                <span className="w-20 font-semibold shrink-0">Untuk</span>
                <span className="shrink-0">:</span>
                <ol className="list-decimal pl-4 space-y-1 text-justify">
                  <li>
                    Melaksanakan tugas sebagai Tenaga Administrasi / Tenaga Keamanan / Tenaga
                    Kebersihan *) di {SCHOOL_NAME}, Dinas Pendidikan Kabupaten Serdang Bedagai;
                  </li>
                  <li>
                    Melaksanakan Surat Perintah Tugas ini dengan saksama dan penuh tanggung jawab;
                  </li>
                  <li>Surat Perintah Tugas ini berlaku mulai sejak tanggal dikeluarkan.</li>
                </ol>
              </div>
            </div>

            <KepsekSignature dateText="Kota Pendidikan, 15 Juli 2026" />

            <div className="border-t border-slate-200 pt-2 text-[10.5px] font-sans text-slate-700 space-y-0.5">
              <p className="font-semibold">Catatan:</p>
              <p>*) Pilihan pengisian jabatan staf sesuai lampiran:</p>
              <ul className="list-disc pl-5">
                <li>Tenaga Administrasi (Koordinator Tenaga Administrasi / Anggota)</li>
                <li>Tenaga Keamanan (Koordinator Tenaga Keamanan / Anggota)</li>
                <li>Tenaga Kebersihan (Koordinator Tenaga Kebersihan / Anggota)</li>
              </ul>
            </div>
          </div>

          {/* Halaman 2: Lampiran SPT TU */}
          <div className={SHEET_CLASS}>
            <OfficialKop />
            <div className="space-y-1 text-[11px] font-sans border-b border-slate-300 pb-2">
              <p className="font-bold uppercase text-xs text-[#0B192C]">
                Lampiran Surat Perintah Tugas
              </p>
              <p>{SCHOOL_NAME} · Kabupaten Serdang Bedagai</p>
              <p className="font-mono text-[10.5px]">
                Nomor: 800/015/SD-SIPADU/VII/2026 · Tanggal: 15 Juli 2026
              </p>
            </div>

            {[
              {
                title: 'A. Tenaga Administrasi',
                rows: [
                  ['1', 'Siti Rahmawati, S.Pd.', 'NUPTK 4541768669130012 / Non-ASN', 'Koordinator Tenaga Administrasi'],
                  ['2', 'Budi Santoso, A.Md.', '19930510 202221 1 004 / VII', 'Anggota Tenaga Administrasi'],
                ],
              },
              {
                title: 'B. Tenaga Keamanan',
                rows: [
                  ['1', 'Zulkifli Harahap', 'NIK 1218020504810002 / Non-ASN', 'Koordinator Tenaga Keamanan'],
                  ['2', 'Rizal Efendi', 'NIK 1218021409880005 / Non-ASN', 'Anggota Tenaga Keamanan'],
                ],
              },
              {
                title: 'C. Tenaga Kebersihan',
                rows: [
                  ['1', 'Suryani', 'NIK 1218025107790001 / Non-ASN', 'Koordinator Tenaga Kebersihan'],
                  ['2', 'Arman Nasution', 'NIK 1218022201900003 / Non-ASN', 'Anggota Tenaga Kebersihan'],
                ],
              },
            ].map((grp) => (
              <div key={grp.title} className="space-y-1.5 font-sans">
                <p className="text-xs font-bold text-[#0B192C]">{grp.title}</p>
                <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-800 px-2 py-1 text-center w-9">NO</th>
                      <th className="border border-slate-800 px-2 py-1 text-left w-44">NAMA</th>
                      <th className="border border-slate-800 px-2 py-1 text-left">
                        NIP / PANGKAT / NUPTK
                      </th>
                      <th className="border border-slate-800 px-2 py-1 text-left w-48">
                        JABATAN STAF
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {grp.rows.map(([no, nama, nip, jabatan]) => (
                      <tr key={no}>
                        <td className="border border-slate-800 px-2 py-1 text-center font-mono">
                          {no}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 font-semibold">{nama}</td>
                        <td className="border border-slate-800 px-2 py-1 font-mono text-[10px]">
                          {nip}
                        </td>
                        <td className="border border-slate-800 px-2 py-1">{jabatan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

            <KepsekSignature dateText="Kota Pendidikan, 15 Juli 2026" />
          </div>
        </>
      )}

      {/* 9. Undangan Rapat Pembagian Rapor Semester Ganjil */}
      {show('undangan_rapor') && (
        <div className={SHEET_CLASS}>
          <OfficialKop />

          <div className="flex justify-between items-start text-[11.5px] font-sans pt-1">
            <table>
              <tbody>
                <tr>
                  <td className="pr-3 py-0.5">Nomor</td>
                  <td className="pr-2">:</td>
                  <td className="font-mono font-semibold">005/016/SD-SIPADU/XII/2026</td>
                </tr>
                <tr>
                  <td className="pr-3 py-0.5">Lampiran</td>
                  <td className="pr-2">:</td>
                  <td>-</td>
                </tr>
                <tr>
                  <td className="pr-3 py-0.5 align-top">Perihal</td>
                  <td className="pr-2 align-top">:</td>
                  <td className="font-bold">Undangan Rapat Pembagian Rapor Semester Ganjil</td>
                </tr>
              </tbody>
            </table>
            <p className="text-right shrink-0">Kota Pendidikan, 19 Desember 2026</p>
          </div>

          <div className="text-[11.5px] font-sans space-y-0.5 pt-2">
            <p>Yth. Bapak/Ibu Orang Tua/Wali Murid</p>
            <p>Kelas I s.d. VI</p>
            <p>di Tempat</p>
          </div>

          <div className="space-y-3 text-[11.5px] font-sans text-justify pt-1">
            <p>Dengan hormat,</p>
            <p>
              Sehubungan dengan berakhirnya kegiatan pembelajaran Semester Ganjil Tahun Ajaran
              2026/2027, kami mengundang Bapak/Ibu untuk hadir pada rapat sekaligus pengambilan
              laporan hasil belajar peserta didik yang akan dilaksanakan pada:
            </p>
            <table className="w-full text-[11.5px]">
              <tbody>
                <tr>
                  <td className="py-0.5 w-40">1. Hari, tanggal</td>
                  <td className="py-0.5 w-3">:</td>
                  <td className="py-0.5 font-medium">Sabtu, 26 Desember 2026</td>
                </tr>
                <tr>
                  <td className="py-0.5">2. Waktu</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Pukul 08.30 – 11.00 WIB</td>
                </tr>
                <tr>
                  <td className="py-0.5">3. Tempat</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Ruang Kelas masing-masing</td>
                </tr>
                <tr>
                  <td className="py-0.5">4. Agenda</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">Evaluasi pembelajaran dan pembagian rapor semester ganjil</td>
                </tr>
              </tbody>
            </table>
            <p>
              Mengingat pentingnya acara tersebut, kami mengharapkan kehadiran Bapak/Ibu tepat
              waktu. Apabila berhalangan hadir, mohon diwakilkan oleh wali yang ditunjuk dengan
              membawa surat pemberitahuan.
            </p>
            <p>
              Demikian surat undangan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu,
              kami ucapkan terima kasih.
            </p>
          </div>

          <KepsekSignature dateText="Kota Pendidikan, 19 Desember 2026" showGreeting />
        </div>
      )}
    </div>
  );
};
