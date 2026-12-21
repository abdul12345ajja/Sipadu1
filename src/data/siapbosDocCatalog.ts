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
      { key: 'nomorDokumen', label: 'Nomor Dokumen RKAS', type: 'text', placeholder: 'RKAS-BOSP/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Pengesahan', type: 'date' },
      { key: 'paguTotal', label: 'Total Pagu Dana BOS (Rp)', type: 'number', placeholder: '171000000' },
      { key: 'jumlahSiswa', label: 'Jumlah Murid (Dapodik 31 Agt)', type: 'number', placeholder: '180' },
      { key: 'jumlahRombel', label: 'Jumlah Rombel', type: 'number', placeholder: '6' },
      { key: 'satuanBiaya', label: 'Satuan Biaya / Murid / Tahun (Rp)', type: 'number', placeholder: '950000' },
      { key: 'uraianUtama', label: 'Catatan / Fokus Program Prioritas', type: 'textarea', placeholder: 'Mengacu Permendikdasmen Nomor 8 Tahun 2026.', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 & Tahap 2 (1 Tahun)',
      nomorDokumen: 'RKAS-BOSP/2026 (Acuan Permendikdasmen No. 8/2026)',
      tanggalDokumen: '2026-12-21',
      paguTotal: '171000000',
      jumlahSiswa: '180',
      jumlahRombel: '6',
      satuanBiaya: '950000',
      uraianUtama: 'Pengembangan Perpustakaan 11,0% (min. 10% = Rp17.100.000), Pemeliharaan Sarpras 15,0% (maks. 20% = Rp34.200.000), Honor Non-ASN 16,0% (maks. 20% negeri = Rp34.200.000; swasta maks. 40%). Satuan biaya Rp950.000/murid/tahun (Kepmendikdasmen No. 1/P/2026).',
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
      { key: 'nomorDokumen', label: 'Nomor Dokumen', type: 'text', placeholder: 'ALOKASI-BOSP/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Dokumen', type: 'date' },
      { key: 'jumlahSiswa', label: 'Jumlah Murid', type: 'number', placeholder: '180' },
      { key: 'jumlahRombel', label: 'Jumlah Rombel', type: 'number', placeholder: '6' },
      { key: 'satuanBiaya', label: 'Satuan Biaya / Murid (Rp/Thn)', type: 'number', placeholder: '950000' },
      { key: 'paguTotal', label: 'Total Pagu Alokasi (Rp)', type: 'number', placeholder: '171000000' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahunan (Tahap 1 & 2)',
      nomorDokumen: 'ALOKASI-BOSP/2026 (10 Komponen)',
      tanggalDokumen: '2026-12-21',
      jumlahSiswa: '180',
      jumlahRombel: '6',
      satuanBiaya: '950000',
      paguTotal: '171000000',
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
      { key: 'bulanLabel', label: 'Bulan / Periode BKU', type: 'text', placeholder: 'Januari 2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Penutupan BKU', type: 'date' },
      { key: 'saldoAwal', label: 'Saldo Awal Kas (Rp)', type: 'number', placeholder: '0', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 (Jan–Jun)',
      bulanLabel: 'Januari 2026',
      tanggalDokumen: '2026-01-31',
      saldoAwal: '0',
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
      { key: 'namaBank', label: 'Nama Bank & No. Rekening', type: 'text', placeholder: 'Bank Pembangunan Daerah (Rek. Giro BOS)' },
      { key: 'tanggalDokumen', label: 'Tanggal Cetak', type: 'date', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 (Jan–Jun)',
      jenisBuku: 'Semua (Kas, Bank & Pajak)',
      namaBank: 'Bank Pembangunan Daerah (Rek. Giro BOS)',
      tanggalDokumen: '2026-01-31',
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
      { key: 'nomorBukti', label: 'Nomor Bukti / Kuitansi', type: 'text', placeholder: 'BPU-05' },
      { key: 'tanggalDokumen', label: 'Tanggal Pembayaran', type: 'date' },
      { key: 'kodeRekening', label: 'Kode Rekening Belanja', type: 'text', placeholder: '5.2.05.01.01.0001' },
      { key: 'rekanan', label: 'Nama Penerima / Toko / Rekanan', type: 'text', placeholder: 'CV Pustaka Edukasi Mandiri' },
      { key: 'uraianTransaksi', label: 'Untuk Pembayaran (Uraian Belanja)', type: 'textarea', placeholder: 'Pengadaan Buku Teks Utama Kurikulum Nasional sebanyak 180 eksemplar @ Rp52.000.', colSpan: 2 },
      { key: 'nominalBruto', label: 'Nominal Bruto (Rp)', type: 'number', placeholder: '9360000' },
      { key: 'ppnMode', label: 'PPN 11%', type: 'select', options: ['Tanpa PPN', 'Termasuk PPN 11%'] },
      { key: 'pphMode', label: 'Pajak Penghasilan (PPh)', type: 'select', options: ['Tanpa PPh', 'PPh 22 (1,5% Barang)', 'PPh 23 (2% Jasa)', 'PPh 21 (5% Honor)'] },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1',
      nomorBukti: 'BPU-05',
      tanggalDokumen: '2026-01-22',
      kodeRekening: '5.2.05.01.01.0001',
      rekanan: 'CV Pustaka Edukasi Mandiri',
      uraianTransaksi: 'Pengadaan Buku Teks Utama Kurikulum Nasional sebanyak 180 eksemplar @ Rp52.000 sesuai Nota/Faktur Nomor INV/2026/01/042 tanggal 22 Januari 2026 (Komponen Pengembangan Perpustakaan, PPN dibebaskan).',
      nominalBruto: '9360000',
      ppnMode: 'Tanpa PPN',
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
      { key: 'nomorDokumen', label: 'Nomor BAPK', type: 'text', placeholder: '421.2/028/BAPK-BOS/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Pemeriksaan', type: 'date' },
      { key: 'saldoTunai', label: 'Kas Tunai Fisik (Rp)', type: 'number', placeholder: '3167500' },
      { key: 'saldoBank', label: 'Saldo Rekening Bank (Rp)', type: 'number', placeholder: '60000000' },
      { key: 'saldoBuku', label: 'Saldo Menurut BKU (Rp)', type: 'number', placeholder: '63167500', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1',
      nomorDokumen: '421.2/028/BAPK-BOS/2026',
      tanggalDokumen: '2026-01-31',
      saldoTunai: '3167500',
      saldoBank: '60000000',
      saldoBuku: '63167500',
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
      { key: 'nomorDokumen', label: 'Nomor BAST', type: 'text', placeholder: '421.2/014/BAST-BARANG/BOS/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Serah Terima', type: 'date' },
      { key: 'rekanan', label: 'Nama Toko / Penyedia', type: 'text', placeholder: 'CV Pustaka Edukasi Mandiri' },
      { key: 'pemilikRekanan', label: 'Nama Pemilik / Direktur', type: 'text', placeholder: 'Direktur CV Pustaka Edukasi Mandiri' },
      { key: 'uraianTransaksi', label: 'Uraian Pengadaan Barang / Jasa', type: 'textarea', placeholder: 'Pengadaan 180 eksemplar Buku Teks Utama Kurikulum Nasional (B. Indonesia, Matematika, IPAS & Pendidikan Pancasila).', colSpan: 2 },
      { key: 'nominalBruto', label: 'Total Nilai Pengadaan (Rp)', type: 'number', placeholder: '9360000', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1',
      nomorDokumen: '421.2/014/BAST-BARANG/BOS/2026',
      tanggalDokumen: '2026-01-22',
      rekanan: 'CV Pustaka Edukasi Mandiri',
      pemilikRekanan: 'Direktur CV Pustaka Edukasi Mandiri',
      uraianTransaksi: 'Pengadaan 180 eksemplar Buku Teks Utama Kurikulum Nasional @ Rp52.000 (60 B. Indonesia, 60 Matematika, 60 IPAS & Pendidikan Pancasila) berdasarkan Faktur INV/2026/01/042 (BPU-05).',
      nominalBruto: '9360000',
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
      { key: 'nomorDokumen', label: 'Nomor SPTJM', type: 'text', placeholder: '421.2/032/SPTJM-BOS/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Pernyataan', type: 'date' },
      { key: 'jumlahDana', label: 'Penerimaan Tahap I (Rp)', type: 'number', placeholder: '85500000' },
      { key: 'saldoSisa', label: 'Saldo Akhir Kas per 31 Jan (Rp)', type: 'number', placeholder: '63167500' },
      { key: 'jabatanKepsek', label: 'Jabatan Penanda Tangan', type: 'text', placeholder: 'Kepala SD Negeri Harapan Nusantara', colSpan: 2 },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 (Jan–Jun)',
      nomorDokumen: '421.2/032/SPTJM-BOS/2026',
      tanggalDokumen: '2026-01-31',
      jumlahDana: '85500000',
      saldoSisa: '63167500',
      jabatanKepsek: 'Kepala SD Negeri Harapan Nusantara',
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
      { key: 'nomorDokumen', label: 'Nomor Laporan', type: 'text', placeholder: 'LAP-REALISASI/BOSP/I/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Laporan', type: 'date' },
      { key: 'paguTotal', label: 'Pagu Tahap I (Rp)', type: 'number', placeholder: '85500000' },
      { key: 'realisasiTotal', label: 'Realisasi s.d. 31 Jan (Rp)', type: 'number', placeholder: '22332500' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 (Jan–Jun)',
      nomorDokumen: 'LAP-REALISASI/BOSP/I/2026',
      tanggalDokumen: '2026-01-31',
      paguTotal: '85500000',
      realisasiTotal: '22332500',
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
      { key: 'nomorDokumen', label: 'Nomor Rekap', type: 'text', placeholder: 'REKAP-PAJAK/BOSP/I/2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Rekap', type: 'date' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      tahap: 'Tahap 1 (Jan–Jun)',
      nomorDokumen: 'REKAP-PAJAK/BOSP/I/2026 (MAP 411122-910)',
      tanggalDokumen: '2026-01-31',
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
      { key: 'bulanLabel', label: 'Bulan Penutupan', type: 'text', placeholder: 'Januari 2026' },
      { key: 'tanggalDokumen', label: 'Tanggal Penutupan', type: 'date' },
      { key: 'saldoBuku', label: 'Saldo Buku Kas Umum (Rp)', type: 'number', placeholder: '63167500' },
      { key: 'saldoBank', label: 'Saldo Rekening Bank (Rp)', type: 'number', placeholder: '60000000' },
      { key: 'saldoTunai', label: 'Saldo Uang Tunai Fisik (Rp)', type: 'number', placeholder: '3167500' },
    ],
    sampleValues: {
      tahunAnggaran: '2026',
      bulanLabel: 'Januari 2026',
      tanggalDokumen: '2026-01-31',
      saldoBuku: '63167500',
      saldoBank: '60000000',
      saldoTunai: '3167500',
    },
  },
];

export function getSiapbosCatalogDoc(id: SiapbosCatalogDocId): SiapbosCatalogDocMeta {
  return SIAPBOS_CATALOG_DOCS.find((d) => d.id === id) ?? SIAPBOS_CATALOG_DOCS[0];
}
