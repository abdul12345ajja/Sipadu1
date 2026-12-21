/**
 * Single source of truth for the official synchronized SIAP BOS /
 * Penatausahaan BOSP Reguler TA 2026 sample set (SD Negeri Harapan Nusantara).
 * All figures match the 11 reference PDFs under /public/assets/aistudio/.
 */

export const SIAPBOS_SAMPLE_IDENTITY = {
  pemdaHeader: 'PEMERINTAH KABUPATEN / KOTA (CONTOH) — DINAS PENDIDIKAN',
  namaSekolah: 'SD Negeri Harapan Nusantara',
  statusSekolah: 'Sekolah Negeri',
  npsn: '00000000 (Contoh)',
  npwpSekolah: '00.000.000.0-000.000 (Contoh)',
  alamat: 'Jl. Pendidikan Nusantara No. 1 (Contoh)',
  jumlahMurid: 180,
  satuanBiaya: 950_000,
  kepmendikdasmenRef: 'Kepmendikdasmen No. 1/P/2026',
  totalPaguTahunan: 171_000_000,
  paguTahap1: 85_500_000,
  paguTahap2: 85_500_000,
  tahunAnggaran: 2026,
  regulasiAcuan: 'Permendikdasmen Nomor 8 Tahun 2026',
  periodeContoh: 'Bulan Januari 2026',
  tanggalPenutupan: '2026-01-31',
  tanggalPenutupanLabel: '31 Januari 2026',
  hariPenutupan: 'Sabtu',
  penutupanLaluLabel: '31 Desember 2025 (Saldo Akhir Tahun Lalu: Rp0)',
  namaBank: 'Bank Pembangunan Daerah (Rek. Giro BOS)',
  saldoBankAkhir: 60_000_000,
  saldoTunaiAkhir: 3_167_500,
  saldoAkhirBku: 63_167_500,
  totalPenerimaanBku: 85_640_400,
  totalPengeluaranBku: 22_472_900,
  totalRealisasiBelanjaJan: 22_332_500,
  serapanTahap1Persen: '26,1%',
  pph22Total: 140_400,
  kodeMapPph22: '411122-910',
  tarikTunaiJan: 25_500_000,
  tanggalPengesahanRkas: '21 Desember 2026',
  nomorDokumen: {
    bapk: '421.2/028/BAPK-BOS/2026',
    rpk: '421.2/029/RPK-BOS/2026',
    sptjm: '421.2/032/SPTJM-BOS/2026',
    bastBarang: '421.2/014/BAST-BARANG/BOS/2026',
    bastJasa: '421.2/021/BAST-JASA/BOS/2026',
    spkJasa: '421.2/019/SPK-BOS/2026',
    fakturBpu05: 'INV/2026/01/042',
    notaBpu01: 'NT/018/2026',
  },
  penyediaUtama: {
    nama: 'CV Pustaka Edukasi Mandiri',
    jabatan: 'Direktur CV Pustaka Edukasi Mandiri',
    alamat: 'Jl. Pendidikan No. 45 (Contoh)',
    npwp: '01.234.567.8-901.000 (Contoh)',
  },
  penyediaAtk: {
    nama: 'Toko ATK Sinar Jaya',
    nota: 'NT/018/2026',
  },
  penyediaJasa: {
    nama: 'CV Teknik Mandiri Sejahtera',
    alamat: 'CV Teknik Mandiri Sejahtera (Contoh)',
    spk: '421.2/019/SPK-BOS/2026',
    spkTanggal: '26 Januari 2026',
    tanggalBast: '29 Januari 2026',
  },
} as const;

export interface SiapbosComponent2026 {
  no: number;
  kode: string;
  rek: string;
  komponen: string;
  uraianSingkat: string;
  porsi: number;
  tahap1: number;
  tahap2: number;
  tahunan: number;
  realisasiJan: number;
  serapLabel: string;
  keteranganJan: string;
}

export const SIAPBOS_COMPONENTS_10_2026: SiapbosComponent2026[] = [
  {
    no: 1,
    kode: '01.01',
    rek: '5.1.02.01.01.0026',
    komponen: 'Penerimaan Murid Baru',
    uraianSingkat: 'Penggandaan formulir, spanduk informasi, dan pelaksanaan masa pengenalan lingkungan sekolah',
    porsi: 2.0,
    tahap1: 1_710_000,
    tahap2: 1_710_000,
    tahunan: 3_420_000,
    realisasiJan: 0,
    serapLabel: '0,0%',
    keteranganJan: 'Formulir, spanduk, dan MPLS dijadwalkan menjelang tahun ajaran baru',
  },
  {
    no: 2,
    kode: '05.02.03',
    rek: '5.2.05.01.01.0001',
    komponen: 'Pengembangan Perpustakaan',
    uraianSingkat: 'Pengadaan buku teks utama dan buku pengayaan literasi serta numerasi (minimal 10% pagu)',
    porsi: 11.0,
    tahap1: 9_405_000,
    tahap2: 9_405_000,
    tahunan: 18_810_000,
    realisasiJan: 9_360_000,
    serapLabel: '99,5%',
    keteranganJan: 'BPU-05: Pengadaan 180 eks Buku Teks Utama Kurikulum Nasional',
  },
  {
    no: 3,
    kode: '03.03.06',
    rek: '5.1.02.01.01.0012',
    komponen: 'Pembelajaran dan Ekstrakurikuler',
    uraianSingkat: 'Alat peraga praktik kelas, bahan proyek kokurikuler, Pramuka, dan olahraga',
    porsi: 14.0,
    tahap1: 11_970_000,
    tahap2: 11_970_000,
    tahunan: 23_940_000,
    realisasiJan: 4_350_000,
    serapLabel: '36,3%',
    keteranganJan: 'BPU-08: Alat peraga matematika, IPAS, dan bahasa (3 set)',
  },
  {
    no: 4,
    kode: '04.06',
    rek: '5.1.02.01.01.0026',
    komponen: 'Asesmen dan Evaluasi Pembelajaran',
    uraianSingkat: 'Penggandaan soal asesmen sumatif, asesmen berbasis komputer, dan pencetakan rapor',
    porsi: 9.0,
    tahap1: 7_695_000,
    tahap2: 7_695_000,
    tahunan: 15_390_000,
    realisasiJan: 0,
    serapLabel: '0,0%',
    keteranganJan: 'Asesmen sumatif dan pencetakan rapor dijadwalkan Maret & Juni',
  },
  {
    no: 5,
    kode: '06.05.08',
    rek: '5.1.02.01.01.0024',
    komponen: 'Administrasi Kegiatan Sekolah',
    uraianSingkat: 'Pembelian ATK kantor, kertas HVS, tinta printer, perlengkapan kebersihan, dan UKS',
    porsi: 13.0,
    tahap1: 11_115_000,
    tahap2: 11_115_000,
    tahunan: 22_230_000,
    realisasiJan: 5_060_000,
    serapLabel: '45,5%',
    keteranganJan: 'BPU-01 (HVS Rp3.850.000), BPU-06 (ATK Rp785.000), BPU-07 (Kebersihan/UKS Rp425.000)',
  },
  {
    no: 6,
    kode: '04.06.05',
    rek: '5.1.02.02.01.0003',
    komponen: 'Pengembangan Profesi Guru dan Tendik',
    uraianSingkat: 'Pelatihan peningkatan kompetensi guru, kegiatan KKG, dan lokakarya kurikulum',
    porsi: 6.0,
    tahap1: 5_130_000,
    tahap2: 5_130_000,
    tahunan: 10_260_000,
    realisasiJan: 0,
    serapLabel: '0,0%',
    keteranganJan: 'Kegiatan KKG dan lokakarya dimulai Februari 2026',
  },
  {
    no: 7,
    kode: '06.07.01',
    rek: '5.1.02.02.01.0061',
    komponen: 'Langganan Daya dan Jasa',
    uraianSingkat: 'Pembayaran listrik bulanan, air bersih, dan layanan internet sekolah',
    porsi: 9.0,
    tahap1: 7_695_000,
    tahap2: 7_695_000,
    tahunan: 15_390_000,
    realisasiJan: 1_282_500,
    serapLabel: '16,7%',
    keteranganJan: 'BPU-02 (PLN Rp682.500), BPU-03 (Internet Rp450.000), BPU-04 (PDAM Rp150.000)',
  },
  {
    no: 8,
    kode: '05.08',
    rek: '5.1.02.03.02.0010',
    komponen: 'Pemeliharaan Sarana dan Prasarana',
    uraianSingkat: 'Pengecatan ruang kelas, perbaikan ringan atap/plafon, sanitasi toilet, dan servis printer (maks. 20%)',
    porsi: 15.0,
    tahap1: 12_825_000,
    tahap2: 12_825_000,
    tahunan: 25_650_000,
    realisasiJan: 0,
    serapLabel: '0,0%',
    keteranganJan: 'Perawatan ringan ruang kelas dijadwalkan saat jeda semester',
  },
  {
    no: 9,
    kode: '05.09',
    rek: '5.2.02.05.01.0005',
    komponen: 'Penyediaan Alat Multimedia Pembelajaran',
    uraianSingkat: 'Pengadaan perangkat pendukung proyektor, audio kelas, dan aksesoris komputer belajar',
    porsi: 5.0,
    tahap1: 4_275_000,
    tahap2: 4_275_000,
    tahunan: 8_550_000,
    realisasiJan: 0,
    serapLabel: '0,0%',
    keteranganJan: 'Pengadaan proyektor & audio kelas dijadwalkan triwulan berikutnya',
  },
  {
    no: 10,
    kode: '07.12.01',
    rek: '5.1.02.02.01.0013',
    komponen: 'Pembayaran Honor Non-ASN',
    uraianSingkat: 'Honor guru dan tendik non-ASN terdata Dapodik, aktif, belum menerima TPG (maks. 20% negeri)',
    porsi: 16.0,
    tahap1: 13_680_000,
    tahap2: 13_680_000,
    tahunan: 27_360_000,
    realisasiJan: 2_280_000,
    serapLabel: '16,7%',
    keteranganJan: 'BPU-09 (Guru Rp1.380.000) & BPU-10 (Tendik Rp900.000), kode 5.1.02.02.01.0013',
  },
];

export const SIAPBOS_BKU_JAN_2026 = [
  { tgl: '01-01-2026', kode: '02.00', bukti: '', uraian: 'Saldo Awal Bulan Januari 2026', debet: 0, kredit: 0 },
  { tgl: '15-01-2026', kode: '02.00', bukti: 'BKU-01', uraian: 'Penerimaan Dana BOS Reguler Tahap I TA 2026 (Transfer Bank)', debet: 85_500_000, kredit: 0 },
  { tgl: '16-01-2026', kode: '02.00', bukti: 'BKU-02', uraian: 'Tarik Tunai dari Rekening Giro BOS untuk Operasional', debet: 0, kredit: 0 },
  { tgl: '18-01-2026', kode: '06.05.08', bukti: 'BPU-01', uraian: 'Belanja Kertas HVS A4/F4 70 gsm (70 rim @ Rp55.000)', debet: 0, kredit: 3_850_000 },
  { tgl: '19-01-2026', kode: '06.07.01', bukti: 'BPU-02', uraian: 'Pembayaran Tagihan Listrik PLN Bulan Januari 2026', debet: 0, kredit: 682_500 },
  { tgl: '19-01-2026', kode: '06.07.05', bukti: 'BPU-03', uraian: 'Pembayaran Langganan Internet Sekolah Bulan Januari 2026', debet: 0, kredit: 450_000 },
  { tgl: '20-01-2026', kode: '06.07.02', bukti: 'BPU-04', uraian: 'Pembayaran Retribusi Air Bersih / PDAM Bulan Januari 2026', debet: 0, kredit: 150_000 },
  { tgl: '22-01-2026', kode: '05.02.03', bukti: 'BPU-05', uraian: 'Pengadaan Buku Teks Utama Kurikulum Nasional (180 eks @ Rp52.000)', debet: 0, kredit: 9_360_000 },
  { tgl: '24-01-2026', kode: '06.05.08', bukti: 'BPU-06', uraian: 'Belanja Tinta Printer, Spidol, dan ATK Kantor Bulan Januari 2026', debet: 0, kredit: 785_000 },
  { tgl: '25-01-2026', kode: '06.05.09', bukti: 'BPU-07', uraian: 'Belanja Bahan Kebersihan Ruang/Toilet dan Obat UKS Januari 2026', debet: 0, kredit: 425_000 },
  { tgl: '27-01-2026', kode: '03.03.06', bukti: 'BPU-08', uraian: 'Belanja Alat Peraga Matematika, IPAS, dan Bahasa (3 set)', debet: 0, kredit: 4_350_000 },
  { tgl: '30-01-2026', kode: '07.12.01', bukti: 'BPU-09', uraian: 'Pembayaran Honor Guru Kelas Non-ASN Bulan Januari 2026 (kode 5.1.02.02.01.0013)', debet: 0, kredit: 1_380_000 },
  { tgl: '30-01-2026', kode: '07.12.02', bukti: 'BPU-10', uraian: 'Pembayaran Honor Tenaga Kependidikan Non-ASN Bulan Januari 2026 (kode 5.1.02.02.01.0013)', debet: 0, kredit: 900_000 },
  { tgl: '31-01-2026', kode: '02.00', bukti: 'PJK-01', uraian: 'Terima PPh Pasal 22 atas Belanja Buku Teks Utama (1,5% × Rp9.360.000)', debet: 140_400, kredit: 0 },
  { tgl: '31-01-2026', kode: '02.00', bukti: 'PJK-02', uraian: 'Setor PPh Pasal 22 ke Kas Negara (NTPN terlampir)', debet: 0, kredit: 140_400 },
] as const;

export const SIAPBOS_KAS_TUNAI_JAN_2026 = [
  { tgl: '01-01-2026', bukti: '', uraian: 'Saldo Awal Kas Tunai Bulan Januari 2026', debet: 0, kredit: 0 },
  { tgl: '16-01-2026', bukti: 'BKU-02', uraian: 'Penerimaan Tarik Tunai dari Rekening Giro BOS', debet: 25_500_000, kredit: 0 },
  { tgl: '18-01-2026', bukti: 'BPU-01', uraian: 'Belanja Kertas HVS A4/F4 70 gsm (70 rim @ Rp55.000)', debet: 0, kredit: 3_850_000 },
  { tgl: '19-01-2026', bukti: 'BPU-02', uraian: 'Pembayaran Tagihan Listrik PLN Bulan Januari 2026', debet: 0, kredit: 682_500 },
  { tgl: '19-01-2026', bukti: 'BPU-03', uraian: 'Pembayaran Langganan Internet Sekolah Bulan Januari 2026', debet: 0, kredit: 450_000 },
  { tgl: '20-01-2026', bukti: 'BPU-04', uraian: 'Pembayaran Retribusi Air Bersih / PDAM Bulan Januari 2026', debet: 0, kredit: 150_000 },
  { tgl: '22-01-2026', bukti: 'BPU-05', uraian: 'Pengadaan Buku Teks Utama Kurikulum Nasional (180 eks @ Rp52.000)', debet: 0, kredit: 9_360_000 },
  { tgl: '24-01-2026', bukti: 'BPU-06', uraian: 'Belanja Tinta Printer, Spidol, dan ATK Kantor Bulan Januari 2026', debet: 0, kredit: 785_000 },
  { tgl: '25-01-2026', bukti: 'BPU-07', uraian: 'Belanja Bahan Kebersihan Ruang/Toilet dan Obat UKS Januari 2026', debet: 0, kredit: 425_000 },
  { tgl: '27-01-2026', bukti: 'BPU-08', uraian: 'Belanja Alat Peraga Matematika, IPAS, dan Bahasa (3 set)', debet: 0, kredit: 4_350_000 },
  { tgl: '30-01-2026', bukti: 'BPU-09', uraian: 'Pembayaran Honor Guru Kelas Non-ASN Bulan Januari 2026 (kode 5.1.02.02.01.0013)', debet: 0, kredit: 1_380_000 },
  { tgl: '30-01-2026', bukti: 'BPU-10', uraian: 'Pembayaran Honor Tenaga Kependidikan Non-ASN Bulan Januari 2026 (kode 5.1.02.02.01.0013)', debet: 0, kredit: 900_000 },
] as const;

export const SIAPBOS_BANK_JAN_2026 = [
  { tgl: '01-01-2026', bukti: '', uraian: 'Saldo Awal Bank Bulan Januari 2026', debet: 0, kredit: 0 },
  { tgl: '15-01-2026', bukti: 'BKU-01', uraian: 'Penerimaan Dana BOS Reguler Tahap I TA 2026 (Transfer Bank)', debet: 85_500_000, kredit: 0 },
  { tgl: '16-01-2026', bukti: 'BKU-02', uraian: 'Tarik Tunai dari Rekening Giro BOS ke Kas Tunai Bendahara', debet: 0, kredit: 25_500_000 },
] as const;

export const SIAPBOS_PAJAK_REKAP_JAN_2026 = [
  {
    no: 1,
    tgl: '18-01-2026',
    bukti: 'BPU-01',
    uraian: 'Belanja Kertas HVS A4/F4 70 gsm — Toko ATK Sinar Jaya',
    dpp: 3_850_000,
    jenis: 'Non-PKP / Bebas PPh 22*',
    noPungut: '—',
    pungut: 0,
    tglSetor: '—',
    ntpn: '—',
    setor: 0,
  },
  {
    no: 2,
    tgl: '19-01-2026',
    bukti: 'BPU-02',
    uraian: 'Tagihan Listrik PLN Bulan Januari 2026 — PT PLN (Persero)',
    dpp: 682_500,
    jenis: 'Dikecualikan',
    noPungut: '—',
    pungut: 0,
    tglSetor: '—',
    ntpn: '—',
    setor: 0,
  },
  {
    no: 3,
    tgl: '22-01-2026',
    bukti: 'BPU-05',
    uraian: 'Pengadaan 180 eks Buku Teks Utama — CV Pustaka Edukasi Mandiri (PPN dibebaskan)',
    dpp: 9_360_000,
    jenis: 'PPh Pasal 22 (1,5%)',
    noPungut: 'PJK-01',
    pungut: 140_400,
    tglSetor: '31-01-2026',
    ntpn: 'PJK-02 / Contoh',
    setor: 140_400,
  },
  {
    no: 4,
    tgl: '27-01-2026',
    bukti: 'BPU-08',
    uraian: 'Belanja Alat Peraga Matematika, IPAS, dan Bahasa (3 set)',
    dpp: 4_350_000,
    jenis: 'Non-PKP / Tercatat*',
    noPungut: '—',
    pungut: 0,
    tglSetor: '—',
    ntpn: '—',
    setor: 0,
  },
  {
    no: 5,
    tgl: '30-01-2026',
    bukti: 'BPU-09 & 10',
    uraian: 'Honor Guru Kelas (Rp1.380.000) & Tendik Non-ASN (Rp900.000)',
    dpp: 2_280_000,
    jenis: 'PPh 21 (di bawah PTKP)',
    noPungut: '—',
    pungut: 0,
    tglSetor: '—',
    ntpn: '—',
    setor: 0,
  },
] as const;

export const SIAPBOS_PAJAK_TOTAL_DPP_JAN_2026 = 20_522_500;

export const SIAPBOS_PECAHAN_FISIK_JAN_2026 = [
  { label: 'Uang Kertas Pecahan Rp100.000', unit: 'lembar', nominal: 100_000, qty: 25, jumlah: 2_500_000 },
  { label: 'Uang Kertas Pecahan Rp50.000', unit: 'lembar', nominal: 50_000, qty: 12, jumlah: 600_000 },
  { label: 'Uang Kertas Pecahan Rp20.000', unit: 'lembar', nominal: 20_000, qty: 3, jumlah: 60_000 },
  { label: 'Uang Kertas Pecahan Rp5.000', unit: 'lembar', nominal: 5_000, qty: 1, jumlah: 5_000 },
  { label: 'Uang Kertas Pecahan Rp2.000', unit: 'lembar', nominal: 2_000, qty: 1, jumlah: 2_000 },
  { label: 'Uang Logam Pecahan Rp500', unit: 'keping', nominal: 500, qty: 1, jumlah: 500 },
] as const;

export const SIAPBOS_BPU05_ITEMS = [
  { no: 1, nama: 'Buku Teks Utama Bahasa Indonesia Kelas I–VI (Kurikulum Nasional, cetak baru)', vol: '60 eks', harga: 52_000, jumlah: 3_120_000 },
  { no: 2, nama: 'Buku Teks Utama Matematika Kelas I–VI (Kurikulum Nasional, cetak baru)', vol: '60 eks', harga: 52_000, jumlah: 3_120_000 },
  { no: 3, nama: 'Buku Teks Utama IPAS & Pendidikan Pancasila (Kurikulum Nasional, cetak baru)', vol: '60 eks', harga: 52_000, jumlah: 3_120_000 },
] as const;

export const SIAPBOS_BPU01_ITEMS = [
  { no: 1, nama: 'Kertas HVS A4 70 gsm (isi 500 lembar/rim)', vol: '40 rim', harga: 55_000, jumlah: 2_200_000 },
  { no: 2, nama: 'Kertas HVS F4 70 gsm (isi 500 lembar/rim)', vol: '30 rim', harga: 55_000, jumlah: 1_650_000 },
] as const;

export const SIAPBOS_BAST_JASA_ITEMS = [
  { no: 1, uraian: 'Servis berkala & pembersihan head printer ruang guru dan tata usaha', vol: '3 unit', harga: 250_000, jumlah: 750_000, hasil: 'Berfungsi Normal' },
  { no: 2, uraian: 'Perawatan & perbaikan ringan kipas angin dinding ruang kelas', vol: '6 unit', harga: 125_000, jumlah: 750_000, hasil: 'Berfungsi Normal' },
  { no: 3, uraian: 'Servis ringan & pengecekan instalasi pompa air sanitasi sekolah', vol: '1 unit', harga: 300_000, jumlah: 300_000, hasil: 'Berfungsi Normal' },
] as const;
