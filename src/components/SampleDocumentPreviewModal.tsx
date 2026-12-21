import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  FileCheck2,
  Landmark,
  Lock,
  MailCheck,
  X,
} from 'lucide-react';
import {
  NEUTRAL_SCHOOL_IDENTITY,
  PRINCIPAL_SAMPLE_PACK,
} from '../data/principalSamplePack.ts';
import {
  SIAPBOS_CATALOG_DOCS,
  type SiapbosCatalogDocId,
} from '../data/siapbosDocCatalog.ts';
import { OperatorSamplePackView } from './OperatorSamplePackView.tsx';
import { PrincipalOfficialDocSheets } from './PrincipalOfficialSheetRenderer.tsx';
import { ProtectedSamplePreview } from './ProtectedSamplePreview.tsx';
import { SiapBosSampleDocPreview } from './SiapBosSampleDocPreview.tsx';
import {
  SIAPBOS_BAST_JASA_ITEMS,
  SIAPBOS_BPU01_ITEMS,
  SIAPBOS_BPU05_ITEMS,
  SIAPBOS_COMPONENTS_10_2026,
  SIAPBOS_PAJAK_TOTAL_DPP_JAN_2026,
  SIAPBOS_PECAHAN_FISIK_JAN_2026,
  SIAPBOS_SAMPLE_IDENTITY,
} from '../data/siapbosSample2026.ts';

export type SampleDocKind = 'ksp' | 'modul' | 'jadwal' | 'siapbos' | 'operator';

interface SampleDocumentPreviewModalProps {
  open: boolean;
  initialSample?: SampleDocKind;
  onStartFree: () => void;
  onGoToPackages?: () => void;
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
    label: 'Sampel 3 · 8+ Surat & Agenda Operator',
    paperNote: 'F4 · Dispensasi, SKL, Pindah, Tugas, SPT TU & Undangan',
    fileTitle: 'Sampel_Surat_Menyurat_Operator_SIPADU',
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
          <div className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide">
                PORTAL ADMINISTRASI SEKOLAH &amp; MADRASAH DIGITAL
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SD NEGERI NUSANTARA
              </p>
              <p className="text-[10px] text-slate-600 font-sans">
                Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id · NPSN: 1020XXXX ·
                support@sipadu.my.id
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

          <div className="print-avoid-break break-inside-avoid grid grid-cols-2 gap-8 pt-6 text-center text-[11px] font-sans">
            <div>
              <p>Mengetahui,</p>
              <p>Kepala SD Negeri Nusantara</p>
              <div className="h-12" />
              <p className="font-bold underline">Nama Kepala Sekolah, S.Pd.</p>
              <p className="font-mono text-[10px]">NIP. 19800101 200501 1 001</p>
            </div>
            <div>
              <p>Nusantara, 04 Maret 2026</p>
              <p>Guru Mata Pelajaran</p>
              <div className="h-12" />
              <p className="font-bold underline">Nama Guru Penyusun, S.Pd.</p>
              <p className="font-mono text-[10px]">NIP. 19900101 201501 2 001</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'siapbos') {
    const id = SIAPBOS_SAMPLE_IDENTITY;
    const fmtRp = (n: number) => `Rp${n.toLocaleString('id-ID')}`;
    return (
      <div className="space-y-6">
        {/* Lembar 1: Kuitansi BPU-05 & BPU-01 */}
        <div className="a4-sheet paper-f4 max-w-[760px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-9 py-7 sm:py-9 text-slate-900 font-serif text-[11.5px] sm:text-[12px] leading-relaxed space-y-5">
          <div className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wide">{id.pemdaHeader}</p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                {id.namaSekolah}
              </p>
              <p className="text-[9.5px] text-slate-600 font-sans">
                {id.alamat} · NPSN: {id.npsn} · NPWP: {id.npwpSekolah}
              </p>
              <p className="text-[9.5px] text-emerald-800 font-sans font-semibold">
                {id.jumlahMurid} Murid × {fmtRp(id.satuanBiaya)} = Pagu {fmtRp(id.totalPaguTahunan)} (Tahap I: {fmtRp(id.paguTahap1)}) · Acuan {id.regulasiAcuan}
              </p>
            </div>
            <OfficialSchoolCrestSvg />
          </div>

          {/* 1. Kuitansi BPU-05 */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-1.5 text-[10.5px] font-sans">
              <p className="font-bold uppercase text-xs sm:text-sm text-[#0B192C] font-serif">
                1. KUITANSI / BPU-05 — PENGADAAN BUKU TEKS UTAMA
              </p>
              <div className="text-right font-mono tabular-nums text-[10px]">
                <div>Kode Kegiatan: 05.02.03 · Rek: 5.2.05.01.01.0001</div>
                <div>Tgl: 22 Januari 2026 · Faktur: {id.nomorDokumen.fakturBpu05}</div>
              </div>
            </div>

            <table className="w-full text-[11px] font-sans border-collapse">
              <tbody>
                <tr>
                  <td className="py-0.5 w-36 font-semibold align-top">Sudah terima dari</td>
                  <td className="py-0.5 w-4 align-top">:</td>
                  <td className="py-0.5">Bendahara BOSP Reguler {id.namaSekolah}</td>
                </tr>
                <tr>
                  <td className="py-0.5 font-semibold align-top">Uang sebanyak</td>
                  <td className="py-0.5 align-top">:</td>
                  <td className="py-0.5 font-bold italic bg-slate-50 px-2 border border-slate-200">
                    Sembilan juta tiga ratus enam puluh ribu rupiah
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 font-semibold align-top">Untuk pembayaran</td>
                  <td className="py-0.5 align-top">:</td>
                  <td className="py-0.5">
                    Pengadaan Buku Teks Utama Kurikulum Nasional sebanyak 180 eksemplar @ Rp52.000
                    sesuai Faktur {id.nomorDokumen.fakturBpu05} tanggal 22 Januari 2026 (PPN dibebaskan).
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="border border-slate-800 p-2 text-[10.5px] font-mono tabular-nums grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50">
              <div>
                <span className="block text-[9.5px] text-slate-500 font-sans">Jumlah Kotor</span>
                <strong>Rp9.360.000</strong>
              </div>
              <div>
                <span className="block text-[9.5px] text-slate-500 font-sans">PPN</span>
                <strong>Dibebaskan</strong>
              </div>
              <div>
                <span className="block text-[9.5px] text-slate-500 font-sans">PPh 22 (1,5%)</span>
                <strong>Rp140.400</strong>
              </div>
              <div>
                <span className="block text-[9.5px] text-slate-500 font-sans">Dibayar Bersih</span>
                <strong className="text-[#059669]">Rp9.219.600</strong>
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-center w-8">No</th>
                  <th className="border border-slate-800 px-2 py-1 text-left">Nama Barang / Judul Buku</th>
                  <th className="border border-slate-800 px-2 py-1 text-center w-16">Vol</th>
                  <th className="border border-slate-800 px-2 py-1 text-right w-24">Harga Satuan</th>
                  <th className="border border-slate-800 px-2 py-1 text-right w-24">Jumlah</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {SIAPBOS_BPU05_ITEMS.map((item) => (
                  <tr key={item.no}>
                    <td className="border border-slate-800 px-2 py-1 text-center">{item.no}</td>
                    <td className="border border-slate-800 px-2 py-1 font-sans">{item.nama}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center">{item.vol}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right">{item.harga.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right">{item.jumlah.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={4} className="border border-slate-800 px-2 py-1 text-right font-sans">
                    TOTAL NILAI FAKTUR (PJK-01 &amp; PJK-02 per 31 Jan 2026)
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-right">9.360.000</td>
                </tr>
              </tbody>
            </table>

            <div className="print-avoid-break break-inside-avoid grid grid-cols-3 gap-4 pt-1.5 text-center text-[10px] font-sans">
              <div>
                <p>Mengetahui / Menyetujui,</p>
                <p className="font-semibold">Kepala Sekolah</p>
                <div className="h-8" />
                <p className="font-bold underline">(.............................)</p>
                <p className="font-mono text-[9px]">NIP. .........................</p>
              </div>
              <div>
                <p>Lunas Dibayar, 22 Jan 2026</p>
                <p className="font-semibold">Bendahara Sekolah</p>
                <div className="h-8" />
                <p className="font-bold underline">(.............................)</p>
                <p className="font-mono text-[9px]">NIP. .........................</p>
              </div>
              <div>
                <p>Yang Menerima (Meterai Rp10.000)</p>
                <p className="font-semibold">{id.penyediaUtama.nama}</p>
                <div className="h-8" />
                <p className="font-bold underline">(.............................)</p>
                <p className="text-[9px]">NPWP: {id.penyediaUtama.npwp}</p>
              </div>
            </div>
          </div>

          {/* 2. Kuitansi BPU-01 */}
          <div className="print-avoid-break break-inside-avoid pt-3 border-t-2 border-dashed border-slate-300 space-y-2 font-sans text-[10.5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
                2. BPU-01 — BELANJA KERTAS HVS (NOTA {id.penyediaAtk.nota} · 18 JANUARI 2026)
              </p>
              <span className="font-mono text-[9.5px] text-slate-700">
                Kode: 06.05.08 · Rek: 5.1.02.01.01.0024 · {id.penyediaAtk.nama}
              </span>
            </div>
            <table className="w-full border-collapse border border-slate-800 text-[10px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-center w-8">No</th>
                  <th className="border border-slate-800 px-2 py-1 text-left">Rincian Barang</th>
                  <th className="border border-slate-800 px-2 py-1 text-center w-16">Vol</th>
                  <th className="border border-slate-800 px-2 py-1 text-right w-24">Harga</th>
                  <th className="border border-slate-800 px-2 py-1 text-right w-24">Jumlah</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {SIAPBOS_BPU01_ITEMS.map((item) => (
                  <tr key={item.no}>
                    <td className="border border-slate-800 px-2 py-1 text-center">{item.no}</td>
                    <td className="border border-slate-800 px-2 py-1 font-sans">{item.nama}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center">{item.vol}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right">{item.harga.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right">{item.jumlah.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={4} className="border border-slate-800 px-2 py-1 text-right font-sans">
                    TOTAL BELANJA BPU-01 (LUNAS 18-01-2026)
                  </td>
                  <td className="border border-slate-800 px-2 py-1 text-right">3.850.000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Lembar 2: BKU Ringkasan, BAST Barang & Jasa, BAPK/RPK, Realisasi 10 Komponen & SPTJM */}
        <div className="a4-sheet doc-chapter-break print:break-before-page paper-f4 max-w-[760px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-9 py-7 sm:py-9 text-slate-900 font-serif text-[11.5px] leading-relaxed space-y-4">
          <div className="border-b-2 border-[#0B192C] pb-2 flex flex-wrap items-center justify-between gap-2 font-sans text-xs">
            <span className="font-bold uppercase text-[#0B192C]">
              RINGKASAN 9 DOKUMEN SIAP BOS SINKRON — {id.namaSekolah}
            </span>
            <span className="font-mono text-[10px] text-slate-600">
              {id.periodeContoh} · Penutupan {id.tanggalPenutupanLabel}
            </span>
          </div>

          {/* 3. BKU + Pembantu + BAPK/RPK */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-sans text-[10px] tabular-nums">
            <div className="rounded border border-slate-300 bg-slate-50 p-2">
              <span className="block text-slate-500">Penerimaan BKU</span>
              <strong className="font-mono text-xs text-slate-900">{fmtRp(id.totalPenerimaanBku)}</strong>
              <span className="block text-[9px] text-slate-500">T1 Rp85,5jt + PPh 22 Rp140,4rb</span>
            </div>
            <div className="rounded border border-slate-300 bg-slate-50 p-2">
              <span className="block text-slate-500">Pengeluaran BKU</span>
              <strong className="font-mono text-xs text-slate-900">{fmtRp(id.totalPengeluaranBku)}</strong>
              <span className="block text-[9px] text-slate-500">BPU-01..10 + Setor PPh 22</span>
            </div>
            <div className="rounded border border-emerald-300 bg-emerald-50 p-2">
              <span className="block text-emerald-800">Saldo Akhir BKU</span>
              <strong className="font-mono text-xs text-emerald-900">{fmtRp(id.saldoAkhirBku)}</strong>
              <span className="block text-[9px] text-emerald-700">Bank Rp60jt + Tunai Rp3.167.500</span>
            </div>
            <div className="rounded border border-amber-300 bg-amber-50 p-2">
              <span className="block text-amber-900">Pajak (MAP {id.kodeMapPph22})</span>
              <strong className="font-mono text-xs text-amber-950">Saldo Rp0 (Nihil)</strong>
              <span className="block text-[9px] text-amber-800">DPP {fmtRp(SIAPBOS_PAJAK_TOTAL_DPP_JAN_2026)} · Setor Rp140.400</span>
            </div>
          </div>

          {/* 4. BAST Barang & Jasa */}
          <div className="space-y-1.5 font-sans text-[10.5px]">
            <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
              3. BAST BARANG ({id.nomorDokumen.bastBarang}) &amp; BAST JASA ({id.nomorDokumen.bastJasa})
            </p>
            <p className="text-[10.5px]">
              • <strong>BAST Barang (22 Jan 2026, Faktur {id.nomorDokumen.fakturBpu05}):</strong>{' '}
              180 eks Buku Teks Utama senilai <strong>Rp9.360.000</strong> dari <strong>{id.penyediaUtama.nama}</strong>.
            </p>
            <p className="text-[10.5px]">
              • <strong>BAST Jasa Contoh Template (29 Jan 2026, SPK {id.nomorDokumen.spkJasa}):</strong>{' '}
              {id.penyediaJasa.nama} — {SIAPBOS_BAST_JASA_ITEMS.map((i) => `${i.uraian.split(' ')[0]} ${i.vol}`).join(', ')}{' '}
              = <strong>Rp1.800.000</strong> (catatan PPh Pasal 23 2%).
            </p>
          </div>

          {/* 5. Laporan Realisasi 10 Komponen */}
          <div className="space-y-1 font-sans text-[9.5px]">
            <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
              4. REALISASI PENGGUNAAN DANA TAHAP I (JANUARI 2026 — {id.serapanTahap1Persen})
            </p>
            <table className="w-full border-collapse border border-slate-800 tabular-nums">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-1.5 py-1 text-center w-6">No</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-left">Komponen BOS Reguler</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-right">Pagu T1</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-right">Realisasi Jan</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-right">Sisa T1</th>
                  <th className="border border-slate-800 px-1.5 py-1 text-center w-12">Serap</th>
                </tr>
              </thead>
              <tbody>
                {SIAPBOS_COMPONENTS_10_2026.map((c) => (
                  <tr key={c.no}>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-center">{c.no}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5">{c.komponen}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-right font-mono">{c.tahap1.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-right font-mono">{c.realisasiJan.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-right font-mono">{(c.tahap1 - c.realisasiJan).toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-1.5 py-0.5 text-center font-mono font-semibold">{c.serapLabel}</td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold">
                  <td colSpan={2} className="border border-slate-800 px-1.5 py-1 text-right">TOTAL TAHAP I</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-right font-mono">85.500.000</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-right font-mono text-[#059669]">22.332.500</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-right font-mono">63.167.500</td>
                  <td className="border border-slate-800 px-1.5 py-1 text-center font-mono">26,1%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 6. BAPK, RPK & SPTJM */}
          <div className="print-avoid-break break-inside-avoid pt-2 border-t border-slate-200 font-sans text-[10px] space-y-1.5">
            <p className="font-bold uppercase text-xs text-[#0B192C] font-serif">
              5. BAPK ({id.nomorDokumen.bapk}), RPK ({id.nomorDokumen.rpk}) &amp; SPTJM ({id.nomorDokumen.sptjm})
            </p>
            <p>
              Pecahan fisik tunai per Sabtu, {id.tanggalPenutupanLabel}:{' '}
              {SIAPBOS_PECAHAN_FISIK_JAN_2026.map((p) => `${p.qty}×${p.nominal >= 1000 ? `${p.nominal / 1000}rb` : p.nominal}`).join(', ')}{' '}
              = <strong>Rp3.167.500</strong> + Saldo Bank <strong>Rp60.000.000</strong> = <strong>Rp63.167.500</strong> (Selisih <strong>Rp0 / Nihil</strong>).
            </p>
            <p className="text-emerald-800 font-semibold">
              Seluruh 9 dokumen contoh + RKAS &amp; Rincian Alokasi 10 Komponen ({fmtRp(id.totalPaguTahunan)}) sinkron 100% mengacu {id.regulasiAcuan}.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'operator') {
    return <OperatorSamplePackView />;
  }

  if (kind === 'ksp') {
    return (
      <div className="space-y-6">
        {/* Lembar 1: Lembar Pengesahan Resmi 4 Pejabat */}
        {/* Lembar 1: Cover & Lembar Pengesahan 4 Pihak */}
        <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
          <div className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
            <OfficialPemdaCrestSvg />
            <div className="flex-1 text-center space-y-0.5">
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide">
                PORTAL ADMINISTRASI SEKOLAH &amp; MADRASAH DIGITAL
              </p>
              <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
                SD NEGERI NUSANTARA
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-600 font-sans">
                Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id · NPSN: 1020XXXX · Terakreditasi A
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
              SK Pemberlakuan No: 421.2/001/KSP/SD-SIPADU/VII/2025
            </p>
          </div>

          <p className="text-justify font-sans text-[11.5px]">
            Setelah memperhatikan pertimbangan Komite Sekolah, hasil evaluasi Rapor Pendidikan
            Tahun 2025, serta verifikasi Tim Pengembang Kurikulum bersama Pengawas Pembina, dengan
            ini Kurikulum Satuan Pendidikan (KSP) SD Negeri Nusantara ditetapkan berlaku
            efektif mulai Tahun Pelajaran 2025/2026 mengacu Permendikbudristek No. 12 Tahun 2024 dan
            Kepka BSKAP No. 046/H/KR/2025.
          </p>

          <div className="print-avoid-break break-inside-avoid grid grid-cols-2 gap-x-8 gap-y-6 pt-3 text-[11px] font-sans">
            <div>
              <p>Menyetujui,</p>
              <p>Ketua Komite Sekolah</p>
              <div className="h-11" />
              <p className="font-bold underline">Nama Ketua Komite, S.H.</p>
              <p className="text-[10px] text-slate-600">SK Komite No. 001/KM/2025</p>
            </div>
            <div>
              <p>Ditetapkan di Nusantara, 14 Juli 2025</p>
              <p>Kepala SD Negeri Nusantara</p>
              <div className="h-11" />
              <p className="font-bold underline">Nama Kepala Sekolah, S.Pd.</p>
              <p className="font-mono text-[10px]">NIP. 19800101 200501 1 001</p>
            </div>
            <div>
              <p>Memverifikasi,</p>
              <p>Pengawas Pembina</p>
              <div className="h-11" />
              <p className="font-bold underline">Nama Pengawas Pembina, M.Pd.</p>
              <p className="font-mono text-[10px]">NIP. 19700101 199501 2 001</p>
            </div>
            <div>
              <p>Mengesahkan,</p>
              <p>Kepala Dinas Pendidikan / Kemenag</p>
              <div className="h-11" />
              <p className="font-bold underline">Nama Kepala Dinas, M.Si.</p>
              <p className="font-mono text-[10px]">NIP. 19680101 199301 1 001</p>
            </div>
          </div>
        </div>

        {/* Lembar 2: Daftar Isi (Terpisah Tegas) */}
        <div className="a4-sheet doc-chapter-break print:break-before-page paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="text-center space-y-0.5 border-b border-slate-300 pb-2">
            <p className="font-bold uppercase text-sm text-[#0B192C]">DAFTAR ISI</p>
            <p className="font-sans text-[10.5px] text-slate-500">
              Dokumen 1 Kurikulum Satuan Pendidikan (KSP) — SD Negeri Nusantara
            </p>
          </div>
          <div className="space-y-1.5 text-[11.5px] font-sans print-avoid-break break-inside-avoid">
            {[
              ['Lembar Penetapan & Pengesahan 4 Pihak', 'i'],
              ['Kata Pengantar & Daftar Isi', 'ii'],
              ['BAB I. PENDAHULUAN & KARAKTERISTIK SATUAN PENDIDIKAN', '1'],
              ['BAB II. VISI, MISI, DAN TUJUAN SEKOLAH/MADRASAH', '4'],
              ['BAB III. PENGORGANISASIAN PEMBELAJARAN & STRUKTUR KURIKULUM', '6'],
              ['BAB IV. KALENDER PENDIDIKAN & HARI EFEKTIF', '10'],
              ['LAMPIRAN — SK TPK, Notulen, Daftar Hadir & Validasi', '14'],
            ].map(([label, pg]) => (
              <div key={label} className="flex items-end gap-2">
                <span className={label.startsWith('BAB') || label.startsWith('LAMPIRAN') ? 'font-bold text-[#0B192C]' : ''}>{label}</span>
                <span className="flex-1 border-b border-dotted border-slate-400 mb-1" />
                <span className="font-mono text-[11px] font-semibold">{pg}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lembar 3: BAB I (Halaman Baru Tersendiri) */}
        <div className="a4-sheet doc-chapter-break print:break-before-page paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="text-center space-y-0.5 border-b border-slate-300 pb-2">
            <p className="font-bold uppercase text-sm text-[#0B192C]">BAB I</p>
            <p className="font-bold uppercase text-xs text-[#0B192C]">
              PENDAHULUAN &amp; KARAKTERISTIK SATUAN PENDIDIKAN
            </p>
          </div>
          <div className="print-avoid-break break-inside-avoid rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-justify font-sans text-[11.5px]">
            <p className="font-bold text-[#0B192C]">A. Analisis Konteks &amp; Capaian Rapor Pendidikan</p>
            <p>
              SD Negeri Nusantara (NPSN 1020XXXX) menyelenggarakan 12 rombongan belajar dengan
              318 peserta didik dan 18 pendidik terlatih. Berdasarkan Rapor Pendidikan 2025, capaian{' '}
              <strong>Literasi mencapai 89,4% (Baik)</strong> dan{' '}
              <strong>Numerasi 85,2% (Baik)</strong>, dengan fokus penguatan pembiasaan literasi
              harian 15 menit dan numerasi kontekstual.
            </p>
          </div>
        </div>

        {/* Lembar 4: BAB II (Halaman Baru Tersendiri) */}
        <div className="a4-sheet doc-chapter-break print:break-before-page paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="text-center space-y-0.5 border-b border-slate-300 pb-2">
            <p className="font-bold uppercase text-sm text-[#0B192C]">BAB II</p>
            <p className="font-bold uppercase text-xs text-[#0B192C]">
              VISI, MISI, DAN TUJUAN SATUAN PENDIDIKAN
            </p>
          </div>
          <div className="print-avoid-break break-inside-avoid rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-justify font-sans text-[11.5px]">
            <div>
              <p className="font-bold text-[#0B192C]">A. Visi Sekolah / Madrasah</p>
              <p className="italic mt-0.5">
                &ldquo;Terwujudnya peserta didik yang berakhlak mulia, unggul dalam literasi-numerasi,
                berwawasan digital, dan peduli lingkungan.&rdquo;
              </p>
            </div>
            <div>
              <p className="font-bold text-[#0B192C]">B. Misi Satuan Pendidikan</p>
              <ol className="list-decimal pl-5 space-y-1 mt-0.5">
                <li>Menumbuhkan pembiasaan karakter dan penguatan Profil Pelajar Pancasila.</li>
                <li>Melaksanakan pembelajaran mendalam berdiferensiasi berbasis Rapor Pendidikan.</li>
                <li>Mengintegrasikan teknologi pendidikan yang aman dan terukur.</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Lembar 5: BAB III (Halaman Baru Tersendiri) */}
        <div className="a4-sheet doc-chapter-break print:break-before-page paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-4">
          <div className="text-center space-y-0.5 border-b border-slate-300 pb-2">
            <p className="font-bold uppercase text-sm text-[#0B192C]">BAB III</p>
            <p className="font-bold uppercase text-xs text-[#0B192C]">
              PENGORGANISASIAN PEMBELAJARAN &amp; STRUKTUR KURIKULUM
            </p>
          </div>
          <p className="font-bold text-[#0B192C] font-sans text-[11.5px]">
            Struktur Alokasi Jam Pembelajaran Kelas IV (Fase B — 1 Tahun)
          </p>

          <table className="print-avoid-break break-inside-avoid w-full border-collapse border border-slate-800 text-[10.5px] font-sans">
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
            Catatan: Setiap BAB (I–VII), Daftar Isi, dan 6 Lampiran SK TPK selalu dimulai di
            halaman baru secara tegas (`break-before: page`) agar tidak menumpuk atau terpotong
            saat dicetak A4/F4 Folio maupun diekspor ke PDF/DOCX.
          </p>
        </div>
      </div>
    );
  }

  // kind === 'jadwal'
  return (
    <div className="a4-sheet paper-f4 max-w-[720px] mx-auto bg-white border border-slate-300 shadow-[0_12px_36px_-12px_rgba(11,25,44,0.14)] px-6 sm:px-10 py-8 sm:py-10 text-slate-900 font-serif text-[12px] sm:text-[13px] leading-relaxed space-y-5">
      <div className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-3 flex items-center gap-4">
        <OfficialPemdaCrestSvg />
        <div className="flex-1 text-center space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wide">
            PORTAL ADMINISTRASI SEKOLAH &amp; MADRASAH DIGITAL
          </p>
          <p className="text-sm sm:text-base font-bold uppercase text-[#0B192C]">
            SD NEGERI NUSANTARA
          </p>
          <p className="text-[10px] text-slate-600 font-sans">
            Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id · NPSN: 1020XXXX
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

      <div className="print-avoid-break break-inside-avoid grid grid-cols-2 gap-8 pt-4 text-center text-[11px] font-sans">
        <div>
          <p>Mengetahui,</p>
          <p>Kepala SD Negeri Nusantara</p>
          <div className="h-10" />
          <p className="font-bold underline">Nama Kepala Sekolah, S.Pd.</p>
          <p className="font-mono text-[10px]">NIP. 19800101 200501 1 001</p>
        </div>
        <div>
          <p>Nusantara, 05 Januari 2026</p>
          <p>Guru Bersangkutan</p>
          <div className="h-10" />
          <p className="font-bold underline">Nama Guru Penyusun, S.Pd.</p>
          <p className="font-mono text-[10px]">NIP. 19900101 201501 2 001</p>
        </div>
      </div>
    </div>
  );
};

type CatalogPreviewSelection =
  | { group: 'kepsek'; templateId: string }
  | { group: 'siapbos'; docId: SiapbosCatalogDocId }
  | { group: 'lainnya'; kind: 'modul' | 'operator' | 'jadwal' };

function mapInitialSampleToSelection(sample: SampleDocKind): CatalogPreviewSelection {
  if (sample === 'ksp') return { group: 'kepsek', templateId: 'ks-kosp' };
  if (sample === 'siapbos') return { group: 'siapbos', docId: 'bku' };
  if (sample === 'operator') return { group: 'lainnya', kind: 'operator' };
  if (sample === 'jadwal') return { group: 'lainnya', kind: 'jadwal' };
  return { group: 'lainnya', kind: 'modul' };
}

export const SampleDocumentPreviewModal: React.FC<SampleDocumentPreviewModalProps> = ({
  open,
  initialSample = 'modul',
  onStartFree,
  onGoToPackages,
  onClose,
}) => {
  const [selection, setSelection] = useState<CatalogPreviewSelection>(() =>
    mapInitialSampleToSelection(initialSample)
  );

  React.useEffect(() => {
    if (open) {
      setSelection(mapInitialSampleToSelection(initialSample));
    }
  }, [open, initialSample]);

  const activeKsDoc = useMemo(() => {
    if (selection.group !== 'kepsek') return null;
    return (
      PRINCIPAL_SAMPLE_PACK.find((d) => d.templateId === selection.templateId) ??
      PRINCIPAL_SAMPLE_PACK[0]
    );
  }, [selection]);

  const activeSiapbosDoc = useMemo(() => {
    if (selection.group !== 'siapbos') return null;
    return (
      SIAPBOS_CATALOG_DOCS.find((d) => d.id === selection.docId) ?? SIAPBOS_CATALOG_DOCS[0]
    );
  }, [selection]);

  if (!open) return null;

  const handleGoPackages = () => {
    onClose();
    if (onGoToPackages) {
      onGoToPackages();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sipadu:navigate', { detail: { path: '/paket' } }));
    } else {
      onStartFree();
    }
  };

  let headerTitle = 'Katalog Sampel Dokumen Resmi SIPADU';
  let headerSubtitle = 'Pratinjau terbatas ber-watermark · Seluruh dokumen lengkap terbuka setelah aktivasi paket';
  let previewKey = 'sample-default';
  let previewNode: React.ReactNode = null;
  let lockedLabel = 'Halaman inti, tabel lengkap, dan file editable (.DOCX / .XLSX / .PDF tanpa watermark)';
  let lockedCount = 4;

  if (selection.group === 'kepsek' && activeKsDoc) {
    headerTitle = `${activeKsDoc.code} · ${activeKsDoc.fullTitle}`;
    headerSubtitle = `Administrasi Kepala Sekolah · Pratinjau halaman awal dari ${activeKsDoc.pages.length} halaman`;
    previewKey = `modal-ks-${activeKsDoc.templateId}`;
    lockedCount = Math.max(2, activeKsDoc.pages.length - 2);
    lockedLabel = `${Math.max(1, activeKsDoc.pages.length - 2)} halaman inti (${activeKsDoc.shortTitle}), tabel lengkap & file editable tanpa watermark`;
    const previewDoc = {
      ...activeKsDoc,
      pages: activeKsDoc.pages.slice(0, 2),
    };
    previewNode = (
      <PrincipalOfficialDocSheets doc={previewDoc} identity={NEUTRAL_SCHOOL_IDENTITY} />
    );
  } else if (selection.group === 'siapbos' && activeSiapbosDoc) {
    headerTitle = `${activeSiapbosDoc.badgeCode} · ${activeSiapbosDoc.title}`;
    headerSubtitle = 'SIAP BOS Reguler TA 2026 · Data sinkron SD Negeri Harapan Nusantara (Contoh)';
    previewKey = `modal-siapbos-${activeSiapbosDoc.id}`;
    lockedCount = 3;
    lockedLabel = `Isi penuh ${activeSiapbosDoc.title}, seluruh baris transaksi, lampiran tanda tangan & file editable (.XLSX / .PDF tanpa watermark)`;
    previewNode = <SiapBosSampleDocPreview docId={activeSiapbosDoc.id} />;
  } else if (selection.group === 'lainnya') {
    const labelMap = {
      modul: {
        title: 'Modul Ajar Pembelajaran Mendalam + LKPD',
        sub: 'Perangkat Ajar Guru · Pratinjau bagian awal ber-watermark',
        locked: 'Skenario lengkap, LKPD penuh, rubrik asesmen KKTP & file editable (.DOCX / .PDF tanpa watermark)',
      },
      operator: {
        title: '8+ Surat Resmi & Buku Agenda Operator',
        sub: 'Tata Usaha & Persuratan · Pratinjau lembar awal ber-watermark',
        locked: 'Seluruh 8+ surat resmi (Dispensasi, SKL, Pindah, Tugas, SPT TU, Undangan) & format siap edit',
      },
      jadwal: {
        title: 'Jadwal Mengajar Guru (Gratis Rp 0)',
        sub: 'Matriks Senin–Sabtu Anti-Bentrok · Contoh tata letak resmi',
        locked: 'Versi siap cetak tanpa watermark & sinkronisasi otomatis profil sekolah Anda',
      },
    }[selection.kind];
    headerTitle = labelMap.title;
    headerSubtitle = labelMap.sub;
    previewKey = `modal-other-${selection.kind}`;
    lockedCount = 3;
    lockedLabel = labelMap.locked;
    previewNode = <SampleSheetDocumentContent kind={selection.kind} />;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-preview-title"
      className="fixed inset-0 z-[88] flex items-center justify-center bg-[#0B192C]/80 backdrop-blur-[2px] p-2 sm:p-4 print:hidden"
    >
      <div className="w-full max-w-[1320px] h-[94vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Header — Zero free download / print buttons */}
        <div className="sticky top-0 z-10 px-4 sm:px-6 py-3.5 bg-[#0B192C] text-white flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-white/10">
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
                {headerTitle}
              </h2>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">{headerSubtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGoPackages}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Lihat Paket &amp; Harga</span>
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

        {/* Body: Left Full Document Catalog + Right Protected Preview */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Complete Categorized Sample Document Sidebar */}
          <aside className="bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 lg:w-80 shrink-0 max-h-52 lg:max-h-none overflow-y-auto p-3 space-y-4">
            {/* Group 1: Administrasi Kepala Sekolah (9 Dokumen) */}
            <div className="space-y-1.5">
              <p className="px-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                <span>Administrasi Kepala Sekolah ({PRINCIPAL_SAMPLE_PACK.length})</span>
              </p>
              <div className="space-y-1">
                {PRINCIPAL_SAMPLE_PACK.map((doc) => {
                  const active =
                    selection.group === 'kepsek' && selection.templateId === doc.templateId;
                  return (
                    <button
                      key={doc.templateId}
                      type="button"
                      onClick={() => setSelection({ group: 'kepsek', templateId: doc.templateId })}
                      className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[#0B192C] border-[#0B192C] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="truncate">
                        <span
                          className={`font-mono text-[10px] font-bold mr-1.5 ${
                            active ? 'text-[#D4AF37]' : 'text-slate-500'
                          }`}
                        >
                          {doc.code}
                        </span>
                        <span className="font-semibold">{doc.shortTitle}</span>
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                          active ? 'bg-white/15 text-amber-200' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {doc.pages.length}h
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 2: SIAP BOS Reguler TA 2026 (11 Dokumen) */}
            <div className="space-y-1.5">
              <p className="px-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>SIAP BOS Reguler ({SIAPBOS_CATALOG_DOCS.length})</span>
              </p>
              <div className="space-y-1">
                {SIAPBOS_CATALOG_DOCS.map((doc) => {
                  const active =
                    selection.group === 'siapbos' && selection.docId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelection({ group: 'siapbos', docId: doc.id })}
                      className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[#0B192C] border-[#0B192C] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="truncate font-semibold">{doc.title}</span>
                      <span
                        className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          active ? 'bg-white/15 text-amber-200' : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {doc.badgeCode}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 3: Perangkat Guru & Operator */}
            <div className="space-y-1.5">
              <p className="px-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-1.5">
                <BookOpenCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>Guru &amp; Operator (3)</span>
              </p>
              <div className="space-y-1">
                {[
                  { kind: 'modul' as const, label: 'Modul Ajar + LKPD', Icon: BookOpenCheck },
                  { kind: 'operator' as const, label: '8+ Surat & Agenda Operator', Icon: MailCheck },
                  { kind: 'jadwal' as const, label: 'Jadwal Mengajar (Gratis Rp 0)', Icon: CalendarDays },
                ].map(({ kind, label, Icon }) => {
                  const active = selection.group === 'lainnya' && selection.kind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setSelection({ group: 'lainnya', kind })}
                      className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition-colors flex items-center gap-2 ${
                        active
                          ? 'bg-[#0B192C] border-[#0B192C] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-[#D4AF37]' : 'text-slate-500'
                        }`}
                      />
                      <span className="font-semibold truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Protected Sample Preview Viewport */}
          <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 flex-1">
            <ProtectedSamplePreview
              sampleKey={previewKey}
              visiblePages={previewNode}
              lockedSectionCount={lockedCount}
              lockedLabel={lockedLabel}
              onGoToPackages={handleGoPackages}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] sm:text-xs text-slate-600">
            Seluruh 23 sampel dokumen ({PRINCIPAL_SAMPLE_PACK.length} Kepsek +{' '}
            {SIAPBOS_CATALOG_DOCS.length} SIAP BOS + 3 Guru/Operator) menggunakan data simulasi
            netral dan dilindungi watermark anti-salin.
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
              onClick={handleGoPackages}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Beli Paket Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
