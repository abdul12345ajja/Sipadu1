import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  Download,
  FileCheck2,
  Landmark,
  MailCheck,
  Printer,
  X,
} from 'lucide-react';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';

export type SampleDocKind = 'ksp' | 'modul' | 'jadwal' | 'siapbos' | 'operator';

interface SampleDocumentPreviewModalProps {
  open: boolean;
  initialSample?: SampleDocKind;
  onStartFree: () => void;
  onClose: () => void;
}

export const OfficialPemdaCrestSvg: React.FC<{ className?: string }> = ({
  className = 'w-12 h-14 shrink-0',
}) => (
  <svg
    viewBox="0 0 64 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Lambang Pemerintah Kabupaten"
  >
    <path
      d="M32 4L56 12V34C56 50.5 45.2 61.8 32 68C18.8 61.8 8 50.5 8 34V12L32 4Z"
      fill="#F8FAFC"
      stroke="#0B192C"
      strokeWidth="2.5"
    />
    <path
      d="M32 9L51 15.5V33.5C51 47 42 56.5 32 62C22 56.5 13 47 13 33.5V15.5L32 9Z"
      fill="#EFF6FF"
      stroke="#1E3A8A"
      strokeWidth="1.2"
    />
    <polygon
      points="32,14 34.2,20.2 40.8,20.2 35.5,24 37.5,30.2 32,26.5 26.5,30.2 28.5,24 23.2,20.2 29.8,20.2"
      fill="#D4AF37"
      stroke="#0B192C"
      strokeWidth="0.9"
    />
    <path d="M21 36H43V46C43 50 38 54 32 56C26 54 21 50 21 46V36Z" fill="#0B192C" />
    <path d="M24 39H40V42H24V39Z" fill="#D4AF37" />
    <path d="M26 45H38V48H26V45Z" fill="#10B981" />
    <path
      d="M17 31C15 39 18 48 25 54M47 31C49 39 46 48 39 54"
      stroke="#059669"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const OfficialSchoolCrestSvg: React.FC<{ className?: string }> = ({
  className = 'w-12 h-14 shrink-0',
}) => (
  <svg
    viewBox="0 0 64 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Lambang Pendidikan Tut Wuri Handayani"
  >
    <polygon
      points="32,4 58,20 50,58 32,68 14,58 6,20"
      fill="#FFFFFF"
      stroke="#059669"
      strokeWidth="2.4"
    />
    <polygon
      points="32,9 53,22 46,54 32,62 18,54 11,22"
      fill="#ECFDF5"
      stroke="#0B192C"
      strokeWidth="1.1"
    />
    <path
      d="M21 29C25 27 29 28 32 31C35 28 39 27 43 29V45C39 43 35 44 32 47C29 44 25 43 21 45V29Z"
      fill="#FFFFFF"
      stroke="#0B192C"
      strokeWidth="1.6"
    />
    <path d="M32 31V47" stroke="#0B192C" strokeWidth="1.5" />
    <path d="M32 15L35 24H29L32 15Z" fill="#D4AF37" stroke="#0B192C" strokeWidth="1" />
    <path
      d="M19 50C24 53 40 53 45 50"
      stroke="#059669"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

export const SAMPLE_TABS: Array<{
  id: SampleDocKind;
  label: string;
  paperNote: string;
  fileTitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'modul',
    label: 'Sampel 1 · Modul Ajar + LKPD',
    paperNote: 'F4 / A4 · Untuk Wakasek Kurikulum & Guru',
    fileTitle: 'Sampel_Modul_Ajar_Kurikulum_Merdeka_SIPADU',
    icon: BookOpenCheck,
  },
  {
    id: 'siapbos',
    label: 'Sampel 2 · Bundel SPJ SIAPBOS',
    paperNote: 'F4 · Untuk Bendahara (Kuitansi–SPPD)',
    fileTitle: 'Sampel_Bundel_SPJ_BOSP_SIAPBOS_SIPADU',
    icon: Landmark,
  },
  {
    id: 'operator',
    label: 'Sampel 3 · Buku Agenda & Surat Operator',
    paperNote: 'F4 · Untuk Operator Sekolah (Auto-Sync)',
    fileTitle: 'Sampel_Buku_Agenda_Surat_Operator_SIPADU',
    icon: MailCheck,
  },
  {
    id: 'ksp',
    label: 'Dokumen 1 KSP / KOM',
    paperNote: 'F4 · Tata Naskah Dinas Lengkap',
    fileTitle: 'Sampel_Dokumen_1_KSP_KOM_SIPADU',
    icon: FileCheck2,
  },
  {
    id: 'jadwal',
    label: 'Jadwal Mengajar (Gratis Rp 0)',
    paperNote: 'F4 · Matriks Senin–Sabtu Anti-Bentrok',
    fileTitle: 'Sampel_Jadwal_Mengajar_SIPADU',
    icon: CalendarDays,
  },
];

export const SampleSheetDocumentContent: React.FC<{ kind: SampleDocKind }> = ({ kind }) => {
  if (kind === 'modul') {
    return (
      <div className="space-y-6">
        {/* Lembar 1: Modul Ajar Pembelajaran Mendalam */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide">
                PEMERINTAH KABUPATEN SERDANG BEDAGAI · DINAS PENDIDIKAN
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SMP NEGERI 2 PERBAUNGAN
              </p>
              <p className="text-[10px] text-slate-600 font-sans">
                Jl. Lintas Sumatera KM 38, Perbaungan 20986 · NPSN: 10209384 ·
                smpn2perbaungan@disdik.serdangbedagaikab.go.id
              </p>
            </div>
            <OfficialSchoolCrestSvg />
          </div>

          <div className="text-center space-y-0.5 pt-1">
            <p className="font-bold uppercase text-sm text-[#0B192C]">
              MODUL AJAR KURIKULUM MERDEKA (PEMBELAJARAN MENDALAM)
            </p>
            <p className="text-[11px] font-sans text-slate-600">
              Nomor Dokumen: 421.3/018/MA-MTK/SMPN2/2026 · Mengacu Keputusan Kepala BSKAP No.
              046/H/KR/2025
            </p>
          </div>

          <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
            <tbody>
              <tr>
                <td className="border border-slate-800 px-2.5 py-1.5 font-semibold w-44 bg-slate-50">
                  Nama Penyusun / NIP
                </td>
                <td className="border border-slate-800 px-2.5 py-1.5">
                  Rahmawati Siregar, S.Pd., Gr. · NIP. 19890614 201903 2 008
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                  Mata Pelajaran / Fase
                </td>
                <td className="border border-slate-800 px-2.5 py-1.5">
                  Matematika / Fase D (Kelas VII SMP) · Semester Genap TA 2025/2026
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                  Topik &amp; Alokasi Waktu
                </td>
                <td className="border border-slate-800 px-2.5 py-1.5">
                  Rasio, Proporsi, dan Aritmetika Sosial Kontekstual · 2 × 40 Menit (Pertemuan ke-1)
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                  Dimensi Profil Lulusan
                </td>
                <td className="border border-slate-800 px-2.5 py-1.5">
                  Penalaran Kritis, Kreativitas, Kolaborasi, dan Kemandirian Finansial
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2.5 py-1.5 font-semibold bg-slate-50">
                  Model &amp; Sarana Belajar
                </td>
                <td className="border border-slate-800 px-2.5 py-1.5">
                  Problem Based Learning (PBL) · Katalog Promo Koperasi, Kalkulator, LKPD Cetak
                </td>
              </tr>
            </tbody>
          </table>

          <div className="space-y-1.5 font-sans text-[11.5px]">
            <p className="font-bold text-[#0B192C]">
              A. Capaian Pembelajaran (CP) &amp; Tujuan Pembelajaran (TP)
            </p>
            <p className="text-slate-700">
              <strong>Pemahaman Bermakna:</strong> Perbandingan rasio dan persentase bukan sekadar
              hitungan angka, melainkan alat ambil keputusan cermat dalam belanja keluarga dan
              pengelolaan kas kelas.
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Peserta didik mampu memodelkan masalah rasio senilai serta menghitung diskon dan
                bonus barang secara akurat dari data penawaran nyata.
              </li>
              <li>
                Peserta didik mampu membandingkan dua skema harga dan mempresentasikan rekomendasi
                pilihan paling hemat dengan argumentasi matematis.
              </li>
            </ol>
          </div>

          <div className="space-y-1.5 font-sans text-[11.5px]">
            <p className="font-bold text-[#0B192C]">
              B. Langkah Kegiatan Pembelajaran (Memahami · Mengaplikasi · Merefleksi)
            </p>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1.5 text-left w-32">Tahap</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left">
                    Skenario Pembelajaran Terstruktur
                  </th>
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-16">Waktu</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold align-top">
                    1. Memahami (Berkesadaran)
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5">
                    Guru membuka dengan salam, doa, cek kehadiran, dan pemantik dua brosur ATK
                    koperasi: <em>Diskon 10%</em> vs <em>Beli 4 Gratis 1</em>. Murid mengidentifikasi
                    informasi diketahui &amp; ditanyakan.
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
                    15 mnt
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold align-top">
                    2. Mengaplikasi (Bermakna)
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5">
                    Murid bekerja dalam 6 kelompok heterogen menyelesaikan kasus pengadaan 20 pack
                    kertas HVS dan 10 kotak spidol pada LKPD. Guru memberi scaffolding berbeda sesuai
                    kesiapan belajar kelompok.
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
                    50 mnt
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold align-top">
                    3. Merefleksi (Menggembirakan)
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5">
                    Dua kelompok mempresentasikan hasil selisih penghematan Rp 36.000, kelompok lain
                    menanggapi, dilanjutkan kuis keluar 2 menit dan refleksi strategi belanja bijak.
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
                    15 mnt
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 font-sans text-[11px]">
            <p className="font-bold text-[#0B192C]">
              C. Rubrik Asesmen Formatif &amp; KKTP (Skala Ketercapaian)
            </p>
            <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-left w-32">Kriteria</th>
                  <th className="border border-slate-800 px-2 py-1 text-left">
                    Deskripsi Capaian Peserta Didik
                  </th>
                  <th className="border border-slate-800 px-2 py-1 text-center w-24">Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-2 py-1 font-semibold">
                    Perlu Bimbingan (0–64)
                  </td>
                  <td className="border border-slate-800 px-2 py-1">
                    Belum tepat menghitung nilai persentase diskon maupun konversi bonus unit.
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">
                    Pendampingan ulang
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1 font-semibold">Cukup (65–74)</td>
                  <td className="border border-slate-800 px-2 py-1">
                    Mampu menghitung harga bruto dengan benar tetapi keliru menentukan potongan.
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">Latihan terbimbing</td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1 font-semibold">Cakap (75–87)</td>
                  <td className="border border-slate-800 px-2 py-1">
                    Menghitung kedua skema toko secara tepat dan menyimpulkan selisih harga benar.
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">Tuntas KKTP</td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1 font-semibold">Mahir (88–100)</td>
                  <td className="border border-slate-800 px-2 py-1">
                    Menyajikan pembuktian cepat dan merumuskan skenario kombinasi dua toko lebih hemat.
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">Pengayaan HOTS</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Lembar 2: LKPD Siap Cetak + Kunci Rubrik */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="border-b-2 border-[#0B192C] pb-2.5 flex items-center justify-between font-sans text-xs">
            <span className="font-bold uppercase text-[#0B192C]">
              LAMPIRAN: LEMBAR KERJA PESERTA DIDIK (LKPD) &amp; PEDOMAN PENSKORAN
            </span>
            <span className="font-mono text-[11px] text-slate-600">
              Matematika · Kelas VII-B
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-sans border border-slate-300 p-3 bg-slate-50">
            <div>
              <strong>Kelompok / Kelas:</strong> Kelompok 3 · Kelas VII-B
            </div>
            <div>
              <strong>Tanggal:</strong> Rabu, 04 Maret 2026
            </div>
            <div className="sm:col-span-2">
              <strong>Anggota Kelompok:</strong> 1. Dinda Kartika · 2. Rafi Pratama · 3. Salsabila
              Putri · 4. Dimas Saputra
            </div>
          </div>

          <div className="space-y-2.5 font-sans text-[11.5px]">
            <p className="font-bold text-[#0B192C]">
              Tugas Proyek Kontekstual: Analisis Pengadaan Alat Tulis Koperasi Sekolah
            </p>
            <p>
              Pengurus OSIS membutuhkan <strong>20 pack kertas HVS</strong> (harga satuan Rp
              32.000/pack) dan <strong>10 kotak spidol</strong> (harga satuan Rp 28.000/kotak)
              dengan anggaran maksimal Rp 1.000.000. Toko A memberi <strong>diskon 10%</strong> dari
              total belanja, sedangkan Toko B memberi promo{' '}
              <strong>Beli 4 Gratis 1 khusus kertas HVS</strong> (spidol harga normal).
            </p>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1.5 text-left">Pilihan Rekanan</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right">
                    Total Harga Normal
                  </th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right">
                    Potongan / Nilai Bonus
                  </th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right">
                    Total Wajib Dibayar
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                <tr>
                  <td className="border border-slate-800 px-2 py-2 font-sans font-medium">
                    Toko A (Diskon 10% Total)
                  </td>
                  <td className="border border-slate-800 px-2 py-2 text-right">Rp 920.000</td>
                  <td className="border border-slate-800 px-2 py-2 text-right">Rp 92.000</td>
                  <td className="border border-slate-800 px-2 py-2 text-right font-bold">
                    Rp 828.000
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-2 font-sans font-medium">
                    Toko B (Beli 4 Gratis 1 Kertas)
                  </td>
                  <td className="border border-slate-800 px-2 py-2 text-right">Rp 920.000</td>
                  <td className="border border-slate-800 px-2 py-2 text-right">
                    Rp 128.000 (4 pack)
                  </td>
                  <td className="border border-slate-800 px-2 py-2 text-right font-bold text-[#059669]">
                    Rp 792.000
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="border border-slate-300 bg-slate-50 p-3 space-y-1.5 text-[11px]">
              <p>
                <strong>Kesimpulan &amp; Analisis Kunci (Terlampir untuk Guru):</strong> Toko B
                lebih hemat dengan selisih penghematan sebesar{' '}
                <strong className="font-mono">Rp 36.000</strong> dibanding Toko A (cukup membayar 16
                pack HVS = Rp 512.000 + 10 kotak spidol = Rp 280.000).
              </p>
              <p>
                <strong>Soal Pengayaan (Skor Maks 20):</strong> Apabila koperasi boleh memecah
                pembelian antara Toko A dan Toko B, hitung total biaya minimum yang mungkin dicapai!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[11px] font-sans">
            <div>
              <p>Mengetahui,</p>
              <p>Kepala SMP Negeri 2 Perbaungan</p>
              <div className="h-12" />
              <p className="font-bold underline">Drs. H. Ridwan Lubis, M.Pd.</p>
              <p className="font-mono text-[10px]">NIP. 19690412 199412 1 002</p>
            </div>
            <div>
              <p>Perbaungan, 04 Maret 2026</p>
              <p>Guru Mata Pelajaran</p>
              <div className="h-12" />
              <p className="font-bold underline">Rahmawati Siregar, S.Pd., Gr.</p>
              <p className="font-mono text-[10px]">NIP. 19890614 201903 2 008</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'siapbos') {
    return (
      <div className="space-y-6">
        {/* Lembar 1: Kuitansi Dinas BOSP & SPK */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
          <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide">
                PEMERINTAH KABUPATEN SERDANG BEDAGAI · DINAS PENDIDIKAN
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SD NEGERI NO. 101929 PERBAUNGAN
              </p>
              <p className="text-[10px] text-slate-600 font-sans">
                Jl. Kabupaten No. 14, Kec. Perbaungan 20986 · NPSN: 10209188 · Pengelola Dana BOSP
                Reguler
              </p>
            </div>
            <OfficialSchoolCrestSvg />
          </div>

          {/* 1. Kuitansi Dinas */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-2 text-[11px] font-sans">
              <p className="font-bold uppercase text-sm text-[#0B192C] font-serif">
                1. KUITANSI DINAS / BUKTI PENGELUARAN KAS DANA BOSP
              </p>
              <div className="text-right font-mono tabular-nums text-[10px]">
                <div>Kode Rekening: 5.1.02.01.01.0024</div>
                <div>No. Bukti: BKU-2026-014/BOSP · Tgl: 14 Feb 2026</div>
              </div>
            </div>

            <table className="w-full text-[11px] font-sans border-collapse">
              <tbody>
                <tr>
                  <td className="py-1 w-36 font-semibold align-top">Sudah terima dari</td>
                  <td className="py-1 w-4 align-top">:</td>
                  <td className="py-1">Bendahara Dana BOSP SD Negeri No. 101929 Perbaungan</td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold align-top">Uang sejumlah</td>
                  <td className="py-1 align-top">:</td>
                  <td className="py-1 font-bold italic bg-slate-50 px-2 border border-slate-200">
                    Tiga Juta Tiga Ratus Tiga Puluh Ribu Rupiah
                  </td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold align-top">Untuk pembayaran</td>
                  <td className="py-1 align-top">:</td>
                  <td className="py-1">
                    Pengadaan Kertas HVS, Tinta Printer, dan Perlengkapan ATK Administrasi Sekolah
                    Tahap I TA 2026 sesuai SPK No. 027/014/SDN-101929/II/2026
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="border border-slate-800 p-2.5 text-[11px] font-mono tabular-nums grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50">
              <div>
                <span className="block text-[10px] text-slate-500 font-sans">Nilai Bruto</span>
                <strong>Rp 3.330.000</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 font-sans">PPN (11%)</span>
                <strong>Rp 330.000</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 font-sans">PPh 22 (1,5%)</span>
                <strong>Rp 45.000</strong>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 font-sans">Dibayar Netto</span>
                <strong className="text-[#0B192C]">Rp 2.955.000</strong>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2 text-center text-[10px] font-sans">
              <div>
                <p>Mengetahui / Setuju Dibayar,</p>
                <p className="font-semibold">Kepala Sekolah</p>
                <div className="h-9" />
                <p className="font-bold underline">Abdul Patah Haris, S.Pd.I, Gr.</p>
                <p className="font-mono text-[9.5px]">NIP. 19820711 201001 1 012</p>
              </div>
              <div>
                <p>Lunas Dibayar, 14 Feb 2026</p>
                <p className="font-semibold">Bendahara BOSP</p>
                <div className="h-9" />
                <p className="font-bold underline">Rina Kartika, S.E.</p>
                <p className="font-mono text-[9.5px]">NIP. 19900321 202012 2 007</p>
              </div>
              <div>
                <p>Yang Menerima,</p>
                <p className="font-semibold">CV Mitra Aksara Edukasi</p>
                <div className="h-9" />
                <p className="font-bold underline">H. Hendra Wijaya</p>
                <p className="text-[9.5px]">Direktur / NPWP: 71.402.881.3-125</p>
              </div>
            </div>
          </div>

          {/* 2. Surat Pesanan / SPK */}
          <div className="pt-4 border-t-2 border-dashed border-slate-300 space-y-2 font-sans text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                2. SURAT PESANAN / SURAT PERINTAH KERJA (SPK)
              </p>
              <span className="font-mono text-[10px] text-slate-700">
                No. Surat (Auto-Sync Operator): 027/014/SDN-101929/II/2026
              </span>
            </div>
            <p>
              Memerintahkan kepada rekanan <strong>CV Mitra Aksara Edukasi</strong> untuk
              menyediakan barang/jasa operasional berikut paling lambat 3 hari kerja:
            </p>
            <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-center w-8">No</th>
                  <th className="border border-slate-800 px-2 py-1 text-left">
                    Uraian Barang &amp; Spesifikasi
                  </th>
                  <th className="border border-slate-800 px-2 py-1 text-center w-16">Vol</th>
                  <th className="border border-slate-800 px-2 py-1 text-right">Harga Satuan</th>
                  <th className="border border-slate-800 px-2 py-1 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                <tr>
                  <td className="border border-slate-800 px-2 py-1 text-center">1</td>
                  <td className="border border-slate-800 px-2 py-1 font-sans">
                    Kertas HVS A4 70gr Bola Dunia (1 Dus = 5 Rim)
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">6 Dus</td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 265.000</td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 1.590.000</td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1 text-center">2</td>
                  <td className="border border-slate-800 px-2 py-1 font-sans">
                    Tinta Printer Epson 003 Original (Set 4 Warna)
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">4 Set</td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 360.000</td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 1.440.000</td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1 text-center">3</td>
                  <td className="border border-slate-800 px-2 py-1 font-sans">
                    Spidol Snowman Whiteboard &amp; Map Ordner Arsip SPJ
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-center">1 Pkt</td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 300.000</td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 300.000</td>
                </tr>
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={4} className="border border-slate-800 px-2 py-1 text-right font-sans">
                    TOTAL NILAI PENGADAAN (TERMASUK PAJAK)
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-right">Rp 3.330.000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Lembar 2: BAPB + BAST + Surat Tugas / SPPD */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
          <div className="border-b-2 border-[#0B192C] pb-2 flex items-center justify-between font-sans text-xs">
            <span className="font-bold uppercase text-[#0B192C]">
              MINI BUNDEL SPJ SIAPBOS — SD NEGERI NO. 101929 PERBAUNGAN
            </span>
            <span className="font-mono text-[10px] text-slate-600">
              BAPB · BAST · ST/SPPD · Cek BKU
            </span>
          </div>

          <div className="space-y-1.5 font-sans text-[11px]">
            <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
              3. BERITA ACARA PEMERIKSAAN BARANG (BAPB) — NO. 027/015/BAPB/II/2026
            </p>
            <p>
              Pada hari Jumat tanggal <strong>14 Februari 2026</strong>, Pengurus Barang Sekolah (
              <strong>Siti Rahmawati, S.Pd.</strong>) telah memeriksa fisik seluruh item pengadaan
              senilai <strong>Rp 3.330.000</strong> dari CV Mitra Aksara Edukasi dengan hasil:{' '}
              <strong>100% Baru, Segel Utuh, Jumlah Lengkap, dan Sesuai SPK</strong>.
            </p>
          </div>

          <div className="space-y-2 font-sans text-[11px] pt-2 border-t border-slate-200">
            <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
              4. BERITA ACARA SERAH TERIMA (BAST) — NO. 027/016/BAST/II/2026
            </p>
            <p>
              Pihak Pertama (H. Hendra Wijaya / CV Mitra Aksara Edukasi) telah menyerahkan seluruh
              barang dalam kondisi baik kepada Pihak Kedua (Kepala Sekolah Penerima BOSP) untuk
              dimanfaatkan dalam kegiatan pembelajaran.
            </p>
            <div className="grid grid-cols-2 gap-6 pt-2 text-center text-[10px]">
              <div>
                <p>Pihak Pertama (Yang Menyerahkan),</p>
                <div className="h-8" />
                <p className="font-bold underline">H. Hendra Wijaya</p>
                <p>CV Mitra Aksara Edukasi</p>
              </div>
              <div>
                <p>Pihak Kedua (Yang Menerima),</p>
                <div className="h-8" />
                <p className="font-bold underline">Abdul Patah Haris, S.Pd.I, Gr.</p>
                <p className="font-mono">NIP. 19820711 201001 1 012</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 font-sans text-[11px] pt-3 border-t-2 border-dashed border-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                5. SURAT TUGAS &amp; SPPD (OTOMATIS MASUK REGISTER SURAT OPERATOR)
              </p>
              <span className="font-mono text-[10px] text-slate-700">
                No. SPPD: 094/017/SDN-101929/II/2026
              </span>
            </div>
            <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold w-44 bg-slate-50">
                    Pegawai Ditugaskan
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5">
                    Siti Rahmawati, S.Pd. · Penata Muda Tk.I (III/b) · Operator &amp; Pengurus Barang
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold bg-slate-50">
                    Maksud &amp; Tujuan
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5">
                    Verifikasi SPJ BOSP Tahap I &amp; Rekonsiliasi ARKAS di Dinas Pendidikan Kab.
                    Serdang Bedagai
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold bg-slate-50">
                    Biaya Perjalanan Dinas
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                    Uang Harian Rp 150.000 + Transport PP Rp 100.000 = <strong>Rp 250.000</strong>{' '}
                    (Lunas)
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold bg-slate-50">
                    Status Kelengkapan Audit
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#059669]">
                    Terverifikasi: BKU, Pembantu Pajak, BA Kas &amp; SPTJM sinkron otomatis 100%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'operator') {
    return (
      <div className="space-y-6">
        {/* Lembar 1: Buku Agenda Surat Masuk & Keluar Terintegrasi */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
          <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide">
                PEMERINTAH KABUPATEN SERDANG BEDAGAI · DINAS PENDIDIKAN
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SD NEGERI NO. 101929 PERBAUNGAN
              </p>
              <p className="text-[10px] text-slate-600 font-sans">
                Jl. Kabupaten No. 14, Kec. Perbaungan 20986 · NPSN: 10209188 · Buku Agenda Persuratan
                Cloud
              </p>
            </div>
            <OfficialSchoolCrestSvg />
          </div>

          <div className="text-center space-y-0.5">
            <p className="font-bold uppercase text-sm text-[#0B192C]">
              BUKU AGENDA SURAT MASUK &amp; SURAT KELUAR TERINTEGRASI
            </p>
            <p className="text-[11px] font-sans text-slate-600">
              Periode Laporan: Triwulan I Tahun 2026 (Januari – Maret 2026) · Auto-Sync Nomor
              SIAPBOS
            </p>
          </div>

          <table className="w-full border-collapse border border-slate-800 text-[10.5px] font-sans">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-800 px-2 py-1.5 text-center w-9">No</th>
                <th className="border border-slate-800 px-2 py-1.5 text-left w-20">Jenis</th>
                <th className="border border-slate-800 px-2 py-1.5 text-left">
                  Nomor &amp; Tanggal Surat
                </th>
                <th className="border border-slate-800 px-2 py-1.5 text-left">Asal / Tujuan</th>
                <th className="border border-slate-800 px-2 py-1.5 text-left">
                  Perihal &amp; Sumber Data
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">001</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                  027/014/SDN-101929/II/2026
                  <div className="text-[9.5px] text-slate-500">14 Feb 2026</div>
                </td>
                <td className="border border-slate-800 px-2 py-1.5">CV Mitra Aksara Edukasi</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  SPK Pengadaan Kertas HVS &amp; Tinta BOSP
                  <div className="text-[9.5px] font-semibold text-[#059669]">
                    Auto-Sync dari SIAPBOS
                  </div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">002</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                  094/017/SDN-101929/II/2026
                  <div className="text-[9.5px] text-slate-500">18 Feb 2026</div>
                </td>
                <td className="border border-slate-800 px-2 py-1.5">Dinas Pendidikan Kab. Sergai</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  Surat Tugas &amp; SPPD Verifikasi ARKAS/BOSP
                  <div className="text-[9.5px] font-semibold text-[#059669]">
                    Auto-Sync dari SIAPBOS
                  </div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">003</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold text-amber-800">
                  MASUK
                </td>
                <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                  421.2/118/DISDIK/2026
                  <div className="text-[9.5px] text-slate-500">21 Feb 2026</div>
                </td>
                <td className="border border-slate-800 px-2 py-1.5">Bidang Pembinaan SD Dinas</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  Edaran Persiapan ANBK &amp; Pemutakhiran Dapodik
                  <div className="text-[9.5px] text-slate-600">Disposisi: Kepala Sekolah</div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">004</td>
                <td className="border border-slate-800 px-2 py-1.5 font-semibold text-[#1D4ED8]">
                  KELUAR
                </td>
                <td className="border border-slate-800 px-2 py-1.5 font-mono tabular-nums">
                  421.2/018/SDN-101929/III/2026
                  <div className="text-[9.5px] text-slate-500">03 Mar 2026</div>
                </td>
                <td className="border border-slate-800 px-2 py-1.5">Orang Tua / Wali Siswa</td>
                <td className="border border-slate-800 px-2 py-1.5">
                  Surat Keterangan Aktif Sekolah (Template Cepat)
                  <div className="text-[9.5px] text-slate-600">Dicetak Operator · Terarsip</div>
                </td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-4 text-center text-[11px] font-sans">
            <div>
              <p>Mengetahui,</p>
              <p>Kepala SD Negeri No. 101929 Perbaungan</p>
              <div className="h-10" />
              <p className="font-bold underline">Abdul Patah Haris, S.Pd.I, Gr.</p>
              <p className="font-mono text-[10px]">NIP. 19820711 201001 1 012</p>
            </div>
            <div>
              <p>Perbaungan, 03 Maret 2026</p>
              <p>Operator Administrasi Sekolah</p>
              <div className="h-10" />
              <p className="font-bold underline">Siti Rahmawati, S.Pd.</p>
              <p className="font-mono text-[10px]">NUPTK. 4541768669130012</p>
            </div>
          </div>
        </div>

        {/* Lembar 2: Surat Keterangan Aktif Sekolah Siap Cetak */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
          <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide">
                PEMERINTAH KABUPATEN SERDANG BEDAGAI · DINAS PENDIDIKAN
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SD NEGERI NO. 101929 PERBAUNGAN
              </p>
              <p className="text-[10px] text-slate-600 font-sans">
                Jl. Kabupaten No. 14, Kec. Perbaungan 20986 · NPSN: 10209188
              </p>
            </div>
            <OfficialSchoolCrestSvg />
          </div>

          <div className="text-center space-y-0.5">
            <p className="font-bold uppercase underline text-sm">
              SURAT KETERANGAN AKTIF PESERTA DIDIK
            </p>
            <p className="font-mono text-xs">Nomor: 421.2/018/SDN-101929/III/2026</p>
          </div>

          <div className="space-y-3 text-justify font-sans text-[11.5px]">
            <p>
              Yang bertanda tangan di bawah ini Kepala SD Negeri No. 101929 Perbaungan Kabupaten
              Serdang Bedagai, menerangkan dengan sesungguhnya bahwa:
            </p>
            <table className="w-full text-[11.5px]">
              <tbody>
                <tr>
                  <td className="py-1 w-44 font-semibold">Nama Peserta Didik</td>
                  <td className="py-1 w-4">:</td>
                  <td className="py-1 font-semibold">Muhammad Fathan Al-Farizi</td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold">NIS / NISN</td>
                  <td className="py-1">:</td>
                  <td className="py-1 font-mono tabular-nums">1924 / 0138472910</td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold">Tempat, Tanggal Lahir</td>
                  <td className="py-1">:</td>
                  <td className="py-1">Serdang Bedagai, 12 Mei 2014</td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold">Kelas / Rombel</td>
                  <td className="py-1">:</td>
                  <td className="py-1">Kelas VI-A (Tahun Pelajaran 2025/2026)</td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold">Nama Orang Tua / Wali</td>
                  <td className="py-1">:</td>
                  <td className="py-1">Bapak Ahmad Fauzi Nasution</td>
                </tr>
                <tr>
                  <td className="py-1 font-semibold">Keperluan Surat</td>
                  <td className="py-1">:</td>
                  <td className="py-1">Persyaratan Administrasi Beasiswa PIP &amp; BPJS</td>
                </tr>
              </tbody>
            </table>
            <p>
              Adalah benar peserta didik aktif terdaftar pada Dapodik SD Negeri No. 101929
              Perbaungan dan berkelakuan baik. Demikian surat keterangan ini diterbitkan untuk dapat
              dipergunakan sebagaimana mestinya.
            </p>
          </div>

          <div className="flex justify-end pt-4 text-[11px] font-sans">
            <div className="w-64 text-center">
              <p>Ditetapkan di Perbaungan, 03 Maret 2026</p>
              <p className="font-semibold">Kepala SD Negeri No. 101929 Perbaungan</p>
              <div className="h-12" />
              <p className="font-bold underline">Abdul Patah Haris, S.Pd.I, Gr.</p>
              <p className="font-mono text-[10px]">NIP. 19820711 201001 1 012</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'ksp') {
    return (
      <div className="space-y-6">
        {/* Lembar 1: Lembar Pengesahan Resmi 4 Pejabat */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
          <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide">
                PEMERINTAH KABUPATEN SERDANG BEDAGAI · DINAS PENDIDIKAN
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SD NEGERI NO. 101929 PERBAUNGAN
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-600 font-sans">
                Jl. Kabupaten No. 14, Kec. Perbaungan · NPSN: 10209188 · Terakreditasi A
              </p>
            </div>
            <OfficialSchoolCrestSvg />
          </div>

          <div className="text-center space-y-1 pt-1">
            <p className="font-bold uppercase text-sm text-[#0B192C]">
              LEMBAR PENETAPAN &amp; PENGESAHAN
            </p>
            <p className="font-bold uppercase text-sm">
              KURIKULUM SATUAN PENDIDIKAN (KSP) TAHUN PELAJARAN 2025/2026
            </p>
            <p className="text-[11px] font-sans text-slate-600">
              SK Pemberlakuan No: 421.2/001/KSP/SDN-101929/VII/2025
            </p>
          </div>

          <p className="text-justify font-sans text-[11.5px]">
            Setelah memperhatikan pertimbangan Komite Sekolah, hasil evaluasi Rapor Pendidikan
            Tahun 2025, serta verifikasi Tim Pengembang Kurikulum bersama Pengawas Pembina, dengan
            ini Kurikulum Satuan Pendidikan (KSP) SD Negeri No. 101929 Perbaungan ditetapkan berlaku
            efektif mulai Tahun Pelajaran 2025/2026 mengacu Permendikbudristek No. 12 Tahun 2024 dan
            Kepka BSKAP No. 046/H/KR/2025.
          </p>

          <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-3 text-[11px] font-sans">
            <div>
              <p>Menyetujui,</p>
              <p>Ketua Komite Sekolah</p>
              <div className="h-11" />
              <p className="font-bold underline">H. Zulkifli Saragih, S.H.</p>
              <p className="text-[10px] text-slate-600">SK Komite No. 012/KM/2024</p>
            </div>
            <div>
              <p>Ditetapkan di Perbaungan, 14 Juli 2025</p>
              <p>Kepala SD Negeri No. 101929 Perbaungan</p>
              <div className="h-11" />
              <p className="font-bold underline">Abdul Patah Haris, S.Pd.I, Gr.</p>
              <p className="font-mono text-[10px]">NIP. 19820711 201001 1 012</p>
            </div>
            <div>
              <p>Memverifikasi,</p>
              <p>Pengawas Pembina SD Wilayah II</p>
              <div className="h-11" />
              <p className="font-bold underline">Dra. Hj. Nurhayati, M.Pd.</p>
              <p className="font-mono text-[10px]">NIP. 19680817 199303 2 005</p>
            </div>
            <div>
              <p>Mengesahkan,</p>
              <p>Kepala Dinas Pendidikan Kab. Serdang Bedagai</p>
              <div className="h-11" />
              <p className="font-bold underline">Suwanto Nasution, S.Pd., M.Si.</p>
              <p className="font-mono text-[10px]">NIP. 19671109 199203 1 004</p>
            </div>
          </div>
        </div>

        {/* Lembar 2: Struktur BAB I–III & Pengorganisasian Pembelajaran */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="text-center space-y-0.5 border-b border-slate-300 pb-2">
            <p className="font-bold uppercase text-sm">BAB I – BAB III</p>
            <p className="font-bold uppercase text-xs text-[#0B192C]">
              KARAKTERISTIK, VISI-MISI, &amp; STRUKTUR KURIKULUM SATUAN PENDIDIKAN
            </p>
          </div>

          <div className="space-y-2 text-justify font-sans text-[11.5px]">
            <p className="font-bold text-[#0B192C]">
              A. Analisis Konteks &amp; Capaian Rapor Pendidikan
            </p>
            <p>
              SD Negeri No. 101929 Perbaungan memiliki 12 rombongan belajar dengan 318 peserta didik
              dan 18 pendidik tersertifikasi/terlatih. Berdasarkan Rapor Pendidikan 2025, kemampuan{' '}
              <strong>Literasi mencapai 89,4% (Baik)</strong> dan{' '}
              <strong>Numerasi 85,2% (Baik)</strong>, dengan program penguatan pembiasaan membaca 15
              menit dan praktik numerasi berbasis koperasi kelas.
            </p>
            <p className="font-bold text-[#0B192C] pt-1">
              B. Pengorganisasian Pembelajaran Kelas IV (Fase B — 1 Tahun)
            </p>
          </div>

          <table className="w-full border-collapse border border-slate-800 text-[10.5px] font-sans">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-800 px-2 py-1 text-center w-8">No</th>
                <th className="border border-slate-800 px-2 py-1 text-left">Mata Pelajaran</th>
                <th className="border border-slate-800 px-2 py-1 text-center w-24">
                  Intrakurikuler
                </th>
                <th className="border border-slate-800 px-2 py-1 text-center w-24">Kokurikuler</th>
                <th className="border border-slate-800 px-2 py-1 text-center w-24">Total/Tahun</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              <tr>
                <td className="border border-slate-800 px-2 py-1 text-center">1</td>
                <td className="border border-slate-800 px-2 py-1 font-sans">
                  Pendidikan Agama &amp; Budi Pekerti
                </td>
                <td className="border border-slate-800 px-2 py-1 text-center">108 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">36 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">144 JP</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1 text-center">2</td>
                <td className="border border-slate-800 px-2 py-1 font-sans">Pendidikan Pancasila</td>
                <td className="border border-slate-800 px-2 py-1 text-center">144 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">36 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">180 JP</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1 text-center">3</td>
                <td className="border border-slate-800 px-2 py-1 font-sans">Bahasa Indonesia</td>
                <td className="border border-slate-800 px-2 py-1 text-center">216 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">36 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">252 JP</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1 text-center">4</td>
                <td className="border border-slate-800 px-2 py-1 font-sans">Matematika</td>
                <td className="border border-slate-800 px-2 py-1 text-center">180 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">36 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">216 JP</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1 text-center">5</td>
                <td className="border border-slate-800 px-2 py-1 font-sans">
                  IPAS, PJOK, Seni &amp; Bahasa Inggris
                </td>
                <td className="border border-slate-800 px-2 py-1 text-center">396 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">108 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">504 JP</td>
              </tr>
              <tr className="bg-slate-50 font-bold">
                <td colSpan={2} className="border border-slate-800 px-2 py-1 text-right font-sans">
                  TOTAL ALOKASI PEMBELAJARAN KELAS IV (1 TAHUN)
                </td>
                <td className="border border-slate-800 px-2 py-1 text-center">1.044 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">252 JP</td>
                <td className="border border-slate-800 px-2 py-1 text-center">1.296 JP</td>
              </tr>
            </tbody>
          </table>

          <p className="text-[10.5px] font-sans text-slate-600">
            Catatan: Dokumen lengkap yang diunduh mencakup Cover Resmi, Kata Pengantar, Daftar Isi,
            BAB I–VII (termasuk Muatan Lokal, Bimbingan Konseling, Kriteria Kenaikan/Kelulusan),
            serta 6 Lampiran SK TPK, Undangan, Notulen, Daftar Hadir &amp; Lembar Validasi Dinas.
          </p>
        </div>
      </div>
    );
  }

  // kind === 'jadwal'
  return (
    <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
      <div className="border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
        <OfficialPemdaCrestSvg />
        <div className="flex-1 text-center space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wide">
            PEMERINTAH KABUPATEN SERDANG BEDAGAI · DINAS PENDIDIKAN
          </p>
          <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
            SMP NEGERI 2 PERBAUNGAN
          </p>
          <p className="text-[10px] text-slate-600 font-sans">
            Jl. Lintas Sumatera KM 38, Perbaungan 20986 · NPSN: 10209384
          </p>
        </div>
        <OfficialSchoolCrestSvg />
      </div>

      <div className="text-center space-y-0.5">
        <p className="font-bold uppercase text-sm text-[#0B192C]">
          JADWAL MENGAJAR PENDIDIK · SEMESTER GENAP TA 2025/2026
        </p>
        <p className="text-[11px] font-sans font-semibold text-[#059669]">
          Lampiran SK Pembagian Tugas Mengajar · Fitur Gratis (Rp 0) Anti-Bentrok
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-sans border border-slate-300 p-3 bg-slate-50">
        <div>
          <strong>Nama Guru:</strong> Rahmawati Siregar, S.Pd., Gr. (Kode: G-07)
        </div>
        <div>
          <strong>NIP:</strong> <span className="font-mono">19890614 201903 2 008</span>
        </div>
        <div>
          <strong>Mapel Ampuan:</strong> Matematika (Fase D)
        </div>
        <div>
          <strong>Total Beban Kerja:</strong>{' '}
          <span className="font-mono font-bold text-[#059669]">24 JP Tatap Muka + 2 JP Wali</span>
        </div>
      </div>

      <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-800 px-2 py-1.5 text-left w-20">Hari</th>
            <th className="border border-slate-800 px-2 py-1.5 text-center w-16">Jam Ke-</th>
            <th className="border border-slate-800 px-2 py-1.5 text-center w-28">Waktu (WIB)</th>
            <th className="border border-slate-800 px-2 py-1.5 text-center w-24">Kelas</th>
            <th className="border border-slate-800 px-2 py-1.5 text-left">
              Kegiatan / Mata Pelajaran
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-800 px-2 py-1.5 font-semibold">Senin</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">2 – 4</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
              08.00 – 10.00
            </td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">VII-B</td>
            <td className="border border-slate-800 px-2 py-1.5">
              Matematika (Rasio &amp; Aritmetika Sosial · 3 JP)
            </td>
          </tr>
          <tr>
            <td className="border border-slate-800 px-2 py-1.5 font-semibold">Selasa</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">1 – 3</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
              07.30 – 09.30
            </td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">VII-A</td>
            <td className="border border-slate-800 px-2 py-1.5">
              Matematika (Rasio &amp; Perbandingan · 3 JP)
            </td>
          </tr>
          <tr>
            <td className="border border-slate-800 px-2 py-1.5 font-semibold">Rabu</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">4 – 6</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
              10.15 – 12.15
            </td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">VII-C</td>
            <td className="border border-slate-800 px-2 py-1.5">
              Matematika (Persamaan Linear · 3 JP)
            </td>
          </tr>
          <tr>
            <td className="border border-slate-800 px-2 py-1.5 font-semibold">Kamis</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">1 – 5</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
              07.30 – 11.15
            </td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">
              VII-A / B
            </td>
            <td className="border border-slate-800 px-2 py-1.5">
              Matematika Lanjutan + Kokurikuler Numerasi (5 JP)
            </td>
          </tr>
          <tr>
            <td className="border border-slate-800 px-2 py-1.5 font-semibold">Jumat</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">2 – 5</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
              08.00 – 10.45
            </td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">VIII-A</td>
            <td className="border border-slate-800 px-2 py-1.5">
              Matematika (Teorema Pythagoras · 4 JP)
            </td>
          </tr>
          <tr>
            <td className="border border-slate-800 px-2 py-1.5 font-semibold">Sabtu</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">1 – 6</td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums">
              07.30 – 11.45
            </td>
            <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold">
              VIII-B / VII-B
            </td>
            <td className="border border-slate-800 px-2 py-1.5">
              Matematika (4 JP) + Pembinaan Wali Kelas VII-B (2 JP)
            </td>
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-2 gap-8 pt-4 text-center text-[11px] font-sans">
        <div>
          <p>Mengetahui,</p>
          <p>Kepala SMP Negeri 2 Perbaungan</p>
          <div className="h-10" />
          <p className="font-bold underline">Drs. H. Ridwan Lubis, M.Pd.</p>
          <p className="font-mono text-[10px]">NIP. 19690412 199412 1 002</p>
        </div>
        <div>
          <p>Perbaungan, 05 Januari 2026</p>
          <p>Guru Bersangkutan</p>
          <div className="h-10" />
          <p className="font-bold underline">Rahmawati Siregar, S.Pd., Gr.</p>
          <p className="font-mono text-[10px]">NIP. 19890614 201903 2 008</p>
        </div>
      </div>
    </div>
  );
};

export const SampleDocumentPreviewModal: React.FC<SampleDocumentPreviewModalProps> = ({
  open,
  initialSample = 'modul',
  onStartFree,
  onClose,
}) => {
  const [activeSample, setActiveSample] = useState<SampleDocKind>(initialSample);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const sheetViewportRef = useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (open) {
      setActiveSample(initialSample);
      setPdfNotice(null);
    }
  }, [open, initialSample]);

  if (!open) return null;

  const currentTab = SAMPLE_TABS.find((t) => t.id === activeSample) ?? SAMPLE_TABS[0];

  const handlePrintSample = () => {
    setPdfNotice(null);
    printSchoolDocument(sheetViewportRef.current, currentTab.fileTitle, 'F4', (msg) =>
      setPdfNotice(msg)
    );
  };

  const handleDownloadPdfSample = async () => {
    if (!sheetViewportRef.current || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfNotice(null);
    try {
      await downloadSchoolDocumentPdf(sheetViewportRef.current, currentTab.fileTitle, 'F4');
      setPdfNotice('File PDF sampel berhasil diunduh ke perangkat Anda (tanpa perlu login).');
    } catch {
      setPdfNotice(
        'Gagal menyusun PDF otomatis. Gunakan tombol Cetak F4 lalu pilih Simpan sebagai PDF.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-preview-title"
      className="no-print fixed inset-0 z-[88] flex items-center justify-center bg-[#0B192C]/80 backdrop-blur-[2px] p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Header with Back, Title, Direct PDF & Print */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-[#0B192C] text-white flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-white/10">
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
              <h2 id="sample-preview-title" className="text-sm sm:text-base font-bold truncate">
                Pratinjau &amp; Unduh Sampel Dokumen Resmi (Gratis Tanpa Login)
              </h2>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                {currentTab.paperNote} · Contoh dokumen lengkap siap cetak tanpa kolom kosong
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrintSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Cetak F4</span>
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => void handleDownloadPdfSample()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{downloadingPdf ? 'Menyusun PDF...' : 'Unduh PDF Gratis'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau contoh dokumen"
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sample Switcher */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div role="tablist" aria-label="Pilih contoh dokumen" className="flex flex-wrap gap-1.5">
            {SAMPLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSample === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveSample(tab.id);
                    setPdfNotice(null);
                  }}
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
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Printer className="w-3.5 h-3.5 text-[#059669]" />
            <span>{currentTab.paperNote}</span>
          </span>
        </div>

        {pdfNotice && (
          <div className="px-5 sm:px-6 py-2 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-900 font-medium">
            {pdfNotice}
          </div>
        )}

        {/* Simulated Official Paper Sheet Viewport */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 flex-1">
          <div ref={sheetViewportRef}>
            <SampleSheetDocumentContent kind={activeSample} />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-600">
            Seluruh identitas di atas otomatis terisi sesuai NPSN &amp; data sekolah Anda saat masuk
            workspace.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartFree();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Buka Aplikasi SIPADU</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
