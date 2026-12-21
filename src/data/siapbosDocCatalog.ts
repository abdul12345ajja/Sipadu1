export type SiapbosCatalogCategoryId =
  | 'perencanaan_penganggaran'
  | 'penatausahaan_spj'
  | 'pelaporan_pertanggungjawaban';

export interface SiapbosCategoryMeta {
  id: SiapbosCatalogCategoryId;
  title: string;
  shortTitle: string;
  description: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const SIAPBOS_CATEGORIES: SiapbosCategoryMeta[] = [
  {
    id: 'perencanaan_penganggaran',
    title: 'Perencanaan & Penganggaran',
    shortTitle: 'Perencanaan & RKAS',
    description: 'Dokumen rencana kegiatan, anggaran tahunan, dan rincian alokasi per komponen penggunaan dana BOS/BOSP.',
    accentBg: 'bg-blue-50',
    accentText: 'text-[#1E3A8A]',
    accentBorder: 'border-blue-200',
  },
  {
    id: 'penatausahaan_spj',
    title: 'Penatausahaan & Bukti Pengeluaran (SPJ)',
    shortTitle: 'Penatausahaan & SPJ',
    description: 'Pembukuan kas umum, buku pembantu kas/bank/pajak, kuitansi belanja, pemeriksaan kas (BAPK), dan BAST.',
    accentBg: 'bg-emerald-50',
    accentText: 'text-[#059669]',
    accentBorder: 'border-emerald-200',
  },
  {
    id: 'pelaporan_pertanggungjawaban',
    title: 'Pelaporan & Pertanggungjawaban',
    shortTitle: 'Pelaporan & Pajak',
    description: 'SPTJM bermeterai, laporan realisasi penggunaan dana per tahap/tahunan, rekap pajak, dan register penutupan kas.',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    accentBorder: 'border-amber-200',
  },
];

export type SiapbosCatalogDocId =
  | 'rkas'
  | 'alokasi_komponen'
  | 'bku'
  | 'buku_pembantu'
  | 'kuitansi'
  | 'bapk'
  | 'bast'
  | 'sptjm'
  | 'laporan_realisasi'
  | 'rekap_pajak'
  | 'register_penutupan_kas';

export interface SiapbosFieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'select' | 'number';
  options?: string[];
  placeholder?: string;
  colSpan?: 1 | 2;
}

export interface SiapbosCatalogDocMeta {
  id: SiapbosCatalogDocId;
  category: SiapbosCatalogCategoryId;
  title: string;
  shortDesc: string;
  defaultOrientation: 'portrait' | 'landscape';
  hasTaxCalculator?: boolean;
  badgeCode: string;
  fields: SiapbosFieldDef[];
  sampleValues: Record<string, string>;
}

export const SIAPBOS_CATALOG_DOCS: SiapbosCatalogDocMeta[] = [
  // Kategori 1: Perencanaan & Penganggaran
  {
    id: 'rkas',
    category: 'perencanaan_penganggaran',
    title: 'RKAS (Rencana Kegiatan dan Anggaran Sekolah)',
    shortDesc: 'Matriks perencanaan kegiatan & anggaran dana BOS/BOSP lengkap kode rekening dan pagu per tahap.',
    defaultOrientation: 'landscape',
    badgeCode: 'RKAS',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap / Periode', type: 'select', options: ['Tahap 1 & Tahap 2 (1 Tahun)', 'Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)'] },
      { key: 'nomorDokumen', label: 'Nomor Dokumen RKAS', type: 'text', placeholder: '421.2/001/RKAS/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Pengesahan', type: 'date' },
      { key: 'paguTotal', label: 'Total Pagu Dana BOS (Rp)', type: 'number', placeholder: '126000000' },
      { key: 'jumlahSiswa', label: 'Jumlah Peserta Didik', type: 'number', placeholder: '140' },
      { key: 'uraianUtama', label: 'Catatan / Fokus Program Prioritas', type: 'textarea', placeholder: 'Penguatan literasi, numerasi, pemeliharaan ruang kelas, & digitalisasi.', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 & Tahap 2 (1 Tahun)',
      nomorDokumen: '421.2/001/RKAS-BOSP/I/2026',
      tanggalDokumen: '2026-01-12',
      paguTotal: '126000000',
      jumlahSiswa: '140',
      uraianUtama: 'Prioritas peningkatan mutu literasi/numerasi, asesmen pembelajaran, penyediaan buku teks, dan pemeliharaan ringan ruang belajar.',
    },
  },
  {
    id: 'alokasi_komponen',
    category: 'perencanaan_penganggaran',
    title: 'Rincian Alokasi per Komponen Penggunaan BOS',
    shortDesc: 'Pembagian anggaran berdasarkan komponen resmi BOSP Reguler lengkap persentase realisasi.',
    defaultOrientation: 'landscape',
    badgeCode: 'ALOKASI',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap Dana', type: 'select', options: ['Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)', 'Tahunan (Tahap 1 & 2)'] },
      { key: 'nomorDokumen', label: 'Nomor Dokumen', type: 'text', placeholder: '421.2/004/ALOK/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Dokumen', type: 'date' },
      { key: 'paguTotal', label: 'Total Pagu Alokasi (Rp)', type: 'number', placeholder: '126000000', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahunan (Tahap 1 & 2)',
      nomorDokumen: '421.2/004/ALOK-BOSP/I/2026',
      tanggalDokumen: '2026-01-15',
      paguTotal: '126000000',
    },
  },

  // Kategori 2: Penatausahaan & Bukti Pengeluaran (SPJ)
  {
    id: 'bku',
    category: 'penatausahaan_spj',
    title: 'Buku Kas Umum (BKU)',
    shortDesc: 'Catatan kronologis penerimaan dan pengeluaran kas BOS lengkap nomor bukti, debet, kredit, dan saldo.',
    defaultOrientation: 'landscape',
    badgeCode: 'BKU',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap / Bulan', type: 'select', options: ['Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)', 'Bulan Berjalan'] },
      { key: 'bulanLabel', label: 'Bulan / Periode BKU', type: 'text', placeholder: 'Desember 2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Penutupan BKU', type: 'date' },
      { key: 'saldoAwal', label: 'Saldo Awal Kas (Rp)', type: 'number', placeholder: '15000000', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2 (Jul–Des)',
      bulanLabel: 'Desember 2026',
      tanggalDokumen: '2026-12-31',
      saldoAwal: '12500000',
    },
  },
  {
    id: 'buku_pembantu',
    category: 'penatausahaan_spj',
    title: 'Buku Pembantu Kas, Bank & Pajak',
    shortDesc: 'Rekapitulasi 3 buku pembantu resmi sekaligus: Kas Tunai, Rekening Bank, dan Pungut/Setor Pajak.',
    defaultOrientation: 'landscape',
    badgeCode: 'PEMBANTU',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap', type: 'select', options: ['Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)'] },
      { key: 'jenisBuku', label: 'Tampilkan Buku Pembantu', type: 'select', options: ['Semua (Kas, Bank & Pajak)', 'Buku Pembantu Kas Tunai', 'Buku Pembantu Bank', 'Buku Pembantu Pajak'] },
      { key: 'namaBank', label: 'Nama Bank & No. Rekening', type: 'text', placeholder: 'Bank Daerah / BRI · 1234-01-000123-50-8' },
      { key: 'tanggalDokumen', label: 'Tanggal Cetak', type: 'date', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2 (Jul–Des)',
      jenisBuku: 'Semua (Kas, Bank & Pajak)',
      namaBank: 'Bank Nusantara · Rek. 2100104009876',
      tanggalDokumen: '2026-12-31',
    },
  },
  {
    id: 'kuitansi',
    category: 'penatausahaan_spj',
    title: 'Kuitansi Pembayaran & Bukti Belanja',
    shortDesc: 'Kuitansi dinas resmi lengkap nominal bruto, terbilang otomatis, potongan PPN/PPh, dan 3 penanda tangan.',
    defaultOrientation: 'portrait',
    hasTaxCalculator: true,
    badgeCode: 'KUITANSI',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap', type: 'select', options: ['Tahap 1', 'Tahap 2'] },
      { key: 'nomorBukti', label: 'Nomor Bukti / Kuitansi', type: 'text', placeholder: 'BKU-2026-014' },
      { key: 'tanggalDokumen', label: 'Tanggal Pembayaran', type: 'date' },
      { key: 'kodeRekening', label: 'Kode Rekening Belanja', type: 'text', placeholder: '5.1.02.01.01.0024' },
      { key: 'rekanan', label: 'Nama Penerima / Toko / Rekanan', type: 'text', placeholder: 'CV Mitra Aksara' },
      { key: 'uraianTransaksi', label: 'Untuk Pembayaran (Uraian Belanja)', type: 'textarea', placeholder: 'Pengadaan kertas HVS A4, tinta printer, dan ATK administrasi sekolah.', colSpan: 2 },
      { key: 'nominalBruto', label: 'Nominal Bruto (Rp)', type: 'number', placeholder: '3330000' },
      { key: 'ppnMode', label: 'PPN 11%', type: 'select', options: ['Tanpa PPN', 'Termasuk PPN 11%'] },
      { key: 'pphMode', label: 'Pajak Penghasilan (PPh)', type: 'select', options: ['Tanpa PPh', 'PPh 22 (1,5% Barang)', 'PPh 23 (2% Jasa)', 'PPh 21 (5% Honor)'] },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2',
      nomorBukti: 'BKU-2026-014',
      tanggalDokumen: '2026-12-19',
      kodeRekening: '5.1.02.01.01.0024',
      rekanan: 'CV Mitra Aksara',
      uraianTransaksi: 'Pembayaran pengadaan 6 dus kertas HVS A4 70gr, 4 set tinta printer original, dan perlengkapan arsip SPJ semester ganjil.',
      nominalBruto: '3330000',
      ppnMode: 'Termasuk PPN 11%',
      pphMode: 'PPh 22 (1,5% Barang)',
    },
  },
  {
    id: 'bapk',
    category: 'penatausahaan_spj',
    title: 'Berita Acara Pemeriksaan Kas (BAPK)',
    shortDesc: 'Pemeriksaan fisik uang tunai, saldo bank, dan kesesuaian saldo buku oleh Kepala Sekolah & Bendahara.',
    defaultOrientation: 'portrait',
    badgeCode: 'BAPK',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap', type: 'select', options: ['Tahap 1', 'Tahap 2'] },
      { key: 'nomorDokumen', label: 'Nomor BAPK', type: 'text', placeholder: '900/012/BAPK/XII/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Pemeriksaan', type: 'date' },
      { key: 'saldoTunai', label: 'Kas Tunai Fisik (Rp)', type: 'number', placeholder: '1450000' },
      { key: 'saldoBank', label: 'Saldo Rekening Bank (Rp)', type: 'number', placeholder: '8650000' },
      { key: 'saldoBuku', label: 'Saldo Menurut BKU (Rp)', type: 'number', placeholder: '10100000', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2',
      nomorDokumen: '900/012/BAPK/XII/2026',
      tanggalDokumen: '2026-12-31',
      saldoTunai: '1450000',
      saldoBank: '8650000',
      saldoBuku: '10100000',
    },
  },
  {
    id: 'bast',
    category: 'penatausahaan_spj',
    title: 'Berita Acara Serah Terima Barang/Jasa (BAST)',
    shortDesc: 'Bukti serah terima resmi barang/jasa antara penyedia (rekanan) dan Kepala Sekolah dalam kondisi baik.',
    defaultOrientation: 'portrait',
    badgeCode: 'BAST',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap', type: 'select', options: ['Tahap 1', 'Tahap 2'] },
      { key: 'nomorDokumen', label: 'Nomor BAST', type: 'text', placeholder: '027/014/BAST/XII/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Serah Terima', type: 'date' },
      { key: 'rekanan', label: 'Nama Toko / Penyedia', type: 'text', placeholder: 'CV Mitra Aksara' },
      { key: 'pemilikRekanan', label: 'Nama Pemilik / Direktur', type: 'text', placeholder: 'H. Hendra Wijaya' },
      { key: 'uraianTransaksi', label: 'Uraian Pengadaan Barang / Jasa', type: 'textarea', placeholder: 'Pengadaan ATK, kertas HVS, dan tinta printer semester ganjil.', colSpan: 2 },
      { key: 'nominalBruto', label: 'Total Nilai Pengadaan (Rp)', type: 'number', placeholder: '3330000', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2',
      nomorDokumen: '027/014/BAST/XII/2026',
      tanggalDokumen: '2026-12-19',
      rekanan: 'CV Mitra Aksara',
      pemilikRekanan: 'H. Hendra Wijaya',
      uraianTransaksi: 'Pengadaan 6 dus Kertas HVS A4 70gr, 4 set Tinta Printer Epson 003 Original, dan 1 paket Spidol/Map Arsip SPJ.',
      nominalBruto: '3330000',
    },
  },

  // Kategori 3: Pelaporan & Pertanggungjawaban
  {
    id: 'sptjm',
    category: 'pelaporan_pertanggungjawaban',
    title: 'Surat Pernyataan Tanggung Jawab Mutlak (SPTJM)',
    shortDesc: 'Pernyataan tanggung jawab penuh bermeterai Kepala Sekolah atas penggunaan dana BOS/BOSP sesuai juknis.',
    defaultOrientation: 'portrait',
    badgeCode: 'SPTJM',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap Pelaporan', type: 'select', options: ['Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)', 'Tahunan (Tahap 1 & 2)'] },
      { key: 'nomorDokumen', label: 'Nomor SPTJM', type: 'text', placeholder: '900/020/SPTJM/XII/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Pernyataan', type: 'date' },
      { key: 'jumlahDana', label: 'Total Dana Diterima / Digunakan (Rp)', type: 'number', placeholder: '63000000' },
      { key: 'saldoSisa', label: 'Sisa Saldo Akhir Periode (Rp)', type: 'number', placeholder: '10100000' },
      { key: 'jabatanKepsek', label: 'Jabatan Penanda Tangan', type: 'text', placeholder: 'Kepala UPTD SD Negeri', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2 (Jul–Des)',
      nomorDokumen: '900/020/SPTJM/XII/2026',
      tanggalDokumen: '2026-12-31',
      jumlahDana: '63000000',
      saldoSisa: '10100000',
      jabatanKepsek: 'Kepala Sekolah',
    },
  },
  {
    id: 'laporan_realisasi',
    category: 'pelaporan_pertanggungjawaban',
    title: 'Laporan Realisasi Penggunaan Dana BOS',
    shortDesc: 'Perbandingan pagu RKAS vs realisasi belanja per komponen serta sisa anggaran per tahap dan tahunan.',
    defaultOrientation: 'landscape',
    badgeCode: 'REALISASI',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Periode Laporan', type: 'select', options: ['Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)', 'Tahunan (Tahap 1 & 2)'] },
      { key: 'nomorDokumen', label: 'Nomor Laporan', type: 'text', placeholder: '900/025/LAP-BOSP/XII/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Laporan', type: 'date' },
      { key: 'paguTotal', label: 'Total Pagu Anggaran (Rp)', type: 'number', placeholder: '126000000' },
      { key: 'realisasiTotal', label: 'Total Realisasi Belanja (Rp)', type: 'number', placeholder: '115900000' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahunan (Tahap 1 & 2)',
      nomorDokumen: '900/025/LAP-BOSP/XII/2026',
      tanggalDokumen: '2026-12-31',
      paguTotal: '126000000',
      realisasiTotal: '115900000',
    },
  },
  {
    id: 'rekap_pajak',
    category: 'pelaporan_pertanggungjawaban',
    title: 'Rekapitulasi Pemungutan & Penyetoran Pajak',
    shortDesc: 'Daftar lengkap pungutan PPN, PPh 21, PPh 22, PPh 23 beserta status setor NTPN / kode billing.',
    defaultOrientation: 'landscape',
    badgeCode: 'PAJAK',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'tahap', label: 'Tahap / Periode', type: 'select', options: ['Tahap 1 (Jan–Jun)', 'Tahap 2 (Jul–Des)', 'Tahunan'] },
      { key: 'nomorDokumen', label: 'Nomor Rekap', type: 'text', placeholder: '900/027/PAJAK/XII/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Rekap', type: 'date' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 2 (Jul–Des)',
      nomorDokumen: '900/027/PAJAK/XII/2026',
      tanggalDokumen: '2026-12-31',
    },
  },
  {
    id: 'register_penutupan_kas',
    category: 'pelaporan_pertanggungjawaban',
    title: 'Register Penutupan Kas',
    shortDesc: 'Ringkasan penutupan kas bulanan/tahunan lengkap rincian pecahan uang kertas, logam, dan selisih kas.',
    defaultOrientation: 'portrait',
    badgeCode: 'TUTUP KAS',
    fields: [
      { key: 'tahunAnggaran', label: 'Tahun Anggaran', type: 'text', placeholder: '2026' },
      { key: 'bulanLabel', label: 'Bulan Penutupan', type: 'text', placeholder: 'Desember 2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Penutupan', type: 'date' },
      { key: 'saldoBuku', label: 'Saldo Buku Kas Umum (Rp)', type: 'number', placeholder: '10100000' },
      { key: 'saldoBank', label: 'Saldo Rekening Bank (Rp)', type: 'number', placeholder: '8650000' },
      { key: 'saldoTunai', label: 'Saldo Uang Tunai Fisik (Rp)', type: 'number', placeholder: '1450000' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      bulanLabel: 'Desember 2026',
      tanggalDokumen: '2026-12-31',
      saldoBuku: '10100000',
      saldoBank: '8650000',
      saldoTunai: '1450000',
    },
  },
];

export function getSiapbosCatalogDoc(id: SiapbosCatalogDocId): SiapbosCatalogDocMeta {
  return SIAPBOS_CATALOG_DOCS.find((d) => d.id === id) ?? SIAPBOS_CATALOG_DOCS[0];
}
