export type SuratJenis = 'MASUK' | 'KELUAR';
export type SuratSifat = 'Biasa' | 'Penting' | 'Segera' | 'Rahasia';
export type SuratSumberModul = 'OPERATOR' | 'SIAPBOS';
export type SiapbosLetterType = 'SURAT_TUGAS' | 'SPPD' | 'SPK' | 'PENGANTAR_SPJ';

export interface SuratAgendaEntry {
  id: string;
  schoolKey: string;
  jenisSurat: SuratJenis;
  tahunSurat: number;
  nomorAgenda: number;
  kodeKlasifikasi: string;
  nomorSurat: string;
  tanggalSurat: string; // YYYY-MM-DD
  tanggalAgenda: string; // YYYY-MM-DD
  asalAtauTujuan: string;
  perihal: string;
  sifatSurat: SuratSifat;
  disposisiAtauPenandatangan: string;
  ringkasanIsi: string;
  sumberModul: SuratSumberModul;
  jenisDokumenSiapbos?: SiapbosLetterType;
  siapbosTxId?: string;
  lampiranNama?: string;
  arsipUrl?: string;
  isiSuratResmi?: string;
  createdAt: string;
  updatedAt: string;
}

export type BospTahap = 'Tahap 1' | 'Tahap 2';
export type BospTransactionType =
  | 'BELANJA_BARANG'
  | 'JASA_PEMELIHARAAN'
  | 'HONORARIUM'
  | 'PERJALANAN_DINAS'
  | 'KEGIATAN_RAPAT';

export type BospPaymentMethod = 'TUNAI' | 'BANK';
export type BospPpnMode = 'INCLUSIVE' | 'EXCLUSIVE' | 'BEBAS';

export const BOSP_KOMPONEN_LIST = [
  '1. Penerimaan Peserta Didik Baru (PPDB)',
  '2. Pengembangan Perpustakaan & Layanan Pojok Baca',
  '3. Pelaksanaan Kegiatan Pembelajaran & Bermain',
  '4. Pelaksanaan Kegiatan Evaluasi / Asesmen Pembelajaran',
  '5. Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
  '6. Pengembangan Profesi Pendidik dan Tenaga Kependidikan',
  '7. Pembiayaan Langganan Daya dan Jasa',
  '8. Pemeliharaan Sarana dan Prasarana Satuan Pendidikan',
  '9. Penyediaan Alat Multimedia Pembelajaran',
  '10. Penyelenggaraan Kegiatan Peningkatan Kompetensi Keahlian',
  '11. Penyelenggaraan Kegiatan Pendukung Ketercapaian Lulusan',
  '12. Pembayaran Honorarium Guru / Tendik Non-ASN',
] as const;

export const SURAT_KLASIFIKASI_OPTIONS = [
  { code: '420', label: '420 · Pendidikan Umum' },
  { code: '421', label: '421 · Sekolah / Administrasi Pendidikan' },
  { code: '421.2', label: '421.2 · Sekolah Dasar / Menengah' },
  { code: '422', label: '422 · Administrasi Siswa / PPDB' },
  { code: '424', label: '424 · Tenaga Pendidik & Kependidikan' },
  { code: '900', label: '900 · Keuangan & Dana BOSP' },
  { code: '027', label: '027 · Pengadaan Barang & Jasa (SPK)' },
  { code: '094', label: '094 · Perjalanan Dinas (Surat Tugas & SPPD)' },
  { code: '005', label: '005 · Undangan Rapat / Kegiatan' },
  { code: '800', label: '800 · Kepegawaian & SPT Staf / TU' },
] as const;

export interface SiapbosSchoolFinanceProfile {
  schoolKey: string;
  npsn: string;
  namaSekolah: string;
  jenjang: string;
  alamatSekolah: string;
  kotaKabupaten: string;
  provinsi: string;
  tahunAnggaran: number;
  tahapAktif: BospTahap;
  paguBosTahunan: number;
  penerimaanTahap1: number;
  penerimaanTahap2: number;
  saldoAwalTunai: number;
  saldoAwalBank: number;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  namaBendahara: string;
  nipBendahara: string;
  namaPengurusBarang: string;
  nipPengurusBarang: string;
  noSkPemeriksa?: string;
  namaKomiteSekolah: string;
  kodeSingkatSurat: string;
}

export interface SiapbosPegawai {
  id: string;
  nama: string;
  nipNuptk: string;
  jabatan: string;
  golongan: string;
  statusAsn: 'ASN' | 'NON_ASN';
  npwp: string;
  bankName: string;
  noRekening: string;
  honorDefault: number;
}

export interface SiapbosRekanan {
  id: string;
  namaToko: string;
  namaPemilik: string;
  alamat: string;
  npwp: string;
  noKtp: string;
  bankName: string;
  noRekening: string;
  noTelepon: string;
}

export interface SiapbosRkasItem {
  id: string;
  tahunAnggaran: number;
  tahapBosp: BospTahap;
  kodeProgramSnp: string;
  komponenBosp: string;
  kodeRekening: string;
  uraianKegiatan: string;
  volume: number;
  satuan: string;
  hargaSatuan: number;
  totalAnggaran: number;
  sumberImpor: 'MANUAL' | 'ARKAS_EXCEL' | 'ERKAM_EXCEL';
}

export interface SiapbosItemDetail {
  id: string;
  namaBarang: string;
  spesifikasi: string;
  qty: number;
  satuan: string;
  hargaSatuan: number;
  jumlah: number;
}

export interface SiapbosHonorariumRow {
  id: string;
  pegawaiId: string;
  nama: string;
  nipNuptk: string;
  jabatan: string;
  golongan: string;
  statusAsn: 'ASN' | 'NON_ASN';
  hasNpwp: boolean;
  noRekening: string;
  volumeLabel: string; // e.g., "1 Bulan" or "12 JP"
  honorSatuan?: number;
  jumlahBruto: number;
  tarifPph21Persen: number;
  potonganPph21: number;
  jumlahNetto: number;
}

export interface SiapbosSppdDetail {
  pegawaiId: string;
  namaPegawai: string;
  nipPegawai: string;
  pangkatGolongan: string;
  jabatan: string;
  tempatBerangkat: string;
  tempatTujuan: string;
  instansiTujuan: string;
  maksudPerjalanan: string;
  alatAngkut: string;
  tanggalBerangkat: string;
  tanggalKembali: string;
  lamaHari: number;
  uangHarianPerHari: number;
  biayaTransport: number;
  biayaPenginapan: number;
  biayaLainnya: number;
  pejabatTujuanNama: string;
  pejabatTujuanJabatan: string;
}

export interface SiapbosKegiatanRapatDetail {
  judulKegiatan: string;
  hariTanggal: string;
  waktuTempat: string;
  pimpinanRapat: string;
  notulis: string;
  daftarHadir: Array<{
    id: string;
    nama: string;
    jabatanUnsur: string;
  }>;
  agendaNotulen: string;
  hasilKeputusan: string;
}

export interface SiapbosPhotoAttachment {
  id: string;
  caption: string;
  dataUrl: string;
}

export interface SiapbosSpjChecklist {
  kuitansi: boolean;
  spk: boolean;
  faktur: boolean;
  bapbBast: boolean;
  spmu: boolean;
  dokumentasi: boolean;
  suratTugasSppd: boolean;
  daftarHadirNotulen: boolean;
  daftarHonor: boolean;
}

export interface SiapbosTransaction {
  id: string;
  schoolKey: string;
  nomorBukti: string;
  tanggalTransaksi: string;
  tahunAnggaran: number;
  tahapBosp: BospTahap;
  jenisTransaksi: BospTransactionType;
  komponenBosp: string;
  kodeRekening: string;
  rkasItemId: string;
  rekananId: string;
  pegawaiId: string;
  uraianKegiatan: string;
  metodePembayaran: BospPaymentMethod;
  nominalBruto: number;
  modePpn: BospPpnMode;
  ppnRate: 0 | 11 | 12;
  applyPph21: boolean;
  applyPph22: boolean;
  applyPph23: boolean;
  rekananBerNpwp: boolean;
  pph21RateOverride?: number;
  nominalDpp: number;
  nominalPpn: number;
  nominalPph21: number;
  nominalPph22: number;
  nominalPph23: number;
  nominalNetto: number;
  pajakSudahDisetor: boolean;
  tanggalSetorPajak: string;
  rincianItems: SiapbosItemDetail[];
  honorariumRows: SiapbosHonorariumRow[];
  sppdDetail?: SiapbosSppdDetail;
  kegiatanRapat?: SiapbosKegiatanRapatDetail;
  dokumentasiPhotos: SiapbosPhotoAttachment[];
  checklistSpj: SiapbosSpjChecklist;
  letterId?: string;
  tanggalKirim?: string;
  suratTugasNo: string;
  sppdNo: string;
  spkNo: string;
  suratPengantarNo: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiapbosKasClosing {
  id: string;
  periodeBulan: number; // 1..12
  tahunAnggaran: number;
  tanggalPenutupan: string;
  saldoTunaiFisik: number;
  saldoBankRekening: number;
  catatanPemeriksaan: string;
  pecahanUang: Array<{ nominal: number; lembar: number }>;
  createdAt: string;
}

export interface SiapbosCloudWorkspace {
  schoolKey: string;
  updatedAt: string;
  profile: SiapbosSchoolFinanceProfile;
  pegawaiList: SiapbosPegawai[];
  rekananList: SiapbosRekanan[];
  rkasItems: SiapbosRkasItem[];
  transactions: SiapbosTransaction[];
  kasClosings: SiapbosKasClosing[];
  suratAgenda: SuratAgendaEntry[];
}

export interface TaxCalculationInput {
  jenisTransaksi: BospTransactionType;
  nominalBruto: number;
  modePpn: BospPpnMode;
  ppnRate: 0 | 11 | 12;
  applyPph21: boolean;
  applyPph22: boolean;
  applyPph23: boolean;
  rekananBerNpwp: boolean;
  honorariumRows?: SiapbosHonorariumRow[];
  pph21RateOverride?: number;
}

export interface TaxCalculationResult {
  nominalBruto: number;
  nominalDpp: number;
  nominalPpn: number;
  nominalPph21: number;
  nominalPph22: number;
  nominalPph23: number;
  totalPajak: number;
  nominalNetto: number;
  totalPungutanPph: number;
}

export function resolveDefaultPph21Rate(statusAsn: 'ASN' | 'NON_ASN', golongan: string, hasNpwp: boolean): number {
  if (statusAsn === 'ASN') {
    const g = golongan.toUpperCase();
    if (g.includes('IV') || g.startsWith('4')) return 15;
    if (g.includes('III') || g.startsWith('3')) return 5;
    return 0;
  }
  return hasNpwp ? 2.5 : 3;
}

export function calculateHonorariumRow(row: Omit<SiapbosHonorariumRow, 'tarifPph21Persen' | 'potonganPph21' | 'jumlahNetto'> & { tarifPph21Persen?: number }): SiapbosHonorariumRow {
  const bruto = Math.max(0, Math.round(Number(row.jumlahBruto) || 0));
  const rate =
    typeof row.tarifPph21Persen === 'number' && Number.isFinite(row.tarifPph21Persen)
      ? Math.max(0, Math.min(35, row.tarifPph21Persen))
      : resolveDefaultPph21Rate(row.statusAsn, row.golongan, row.hasNpwp);
  const pph21 = Math.round((bruto * rate) / 100);
  const netto = Math.max(0, bruto - pph21);
  return {
    ...row,
    jumlahBruto: bruto,
    tarifPph21Persen: rate,
    potonganPph21: pph21,
    jumlahNetto: netto,
  };
}

export function calculateSiapbosTaxes(input: TaxCalculationInput): TaxCalculationResult {
  const rawBruto = Math.max(0, Math.round(Number(input.nominalBruto) || 0));
  const effectivePpnRate: 0 | 11 | 12 = input.modePpn === 'BEBAS' ? 0 : input.ppnRate;

  let dpp = rawBruto;
  let ppn = 0;
  let totalFaktur = rawBruto;

  if (effectivePpnRate > 0) {
    if (input.modePpn === 'INCLUSIVE') {
      dpp = Math.round((rawBruto * 100) / (100 + effectivePpnRate));
      ppn = Math.max(0, rawBruto - dpp);
      totalFaktur = rawBruto;
    } else if (input.modePpn === 'EXCLUSIVE') {
      dpp = rawBruto;
      ppn = Math.round((dpp * effectivePpnRate) / 100);
      totalFaktur = dpp + ppn;
    }
  }

  let pph21 = 0;
  if (input.applyPph21) {
    if (input.honorariumRows && input.honorariumRows.length > 0) {
      pph21 = input.honorariumRows.reduce((sum, r) => sum + Math.max(0, Math.round(r.potonganPph21 || 0)), 0);
    } else {
      const rate =
        typeof input.pph21RateOverride === 'number' && Number.isFinite(input.pph21RateOverride)
          ? Math.max(0, Math.min(35, input.pph21RateOverride))
          : input.rekananBerNpwp
            ? 5
            : 6;
      pph21 = Math.round((dpp * rate) / 100);
    }
  }

  let pph22 = 0;
  if (input.applyPph22 && totalFaktur > 2_000_000) {
    const rate = input.rekananBerNpwp ? 0.015 : 0.03;
    pph22 = Math.round(dpp * rate);
  }

  let pph23 = 0;
  if (input.applyPph23 && dpp > 0) {
    const rate = input.rekananBerNpwp ? 0.02 : 0.04;
    pph23 = Math.round(dpp * rate);
  }

  const totalPungutanPph = pph21 + pph22 + pph23;
  const totalPajak = ppn + totalPungutanPph;
  const netto = Math.max(0, totalFaktur - ppn - totalPungutanPph);

  return {
    nominalBruto: totalFaktur,
    nominalDpp: dpp,
    nominalPpn: ppn,
    nominalPph21: pph21,
    nominalPph22: pph22,
    nominalPph23: pph23,
    totalPajak,
    nominalNetto: netto,
    totalPungutanPph,
  };
}

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number(amount) || 0);
  const abs = Math.abs(safe).toLocaleString('id-ID');
  return safe < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
}

const TERBILANG_WORDS = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangCore(n: number): string {
  if (n < 12) return TERBILANG_WORDS[n] || '';
  if (n < 20) return `${terbilangCore(n - 10)} Belas`;
  if (n < 100) return `${terbilangCore(Math.floor(n / 10))} Puluh ${terbilangCore(n % 10)}`.trim();
  if (n < 200) return `Seratus ${terbilangCore(n - 100)}`.trim();
  if (n < 1000) return `${terbilangCore(Math.floor(n / 100))} Ratus ${terbilangCore(n % 100)}`.trim();
  if (n < 2000) return `Seribu ${terbilangCore(n - 1000)}`.trim();
  if (n < 1_000_000) {
    return `${terbilangCore(Math.floor(n / 1000))} Ribu ${terbilangCore(n % 1000)}`.trim();
  }
  if (n < 1_000_000_000) {
    return `${terbilangCore(Math.floor(n / 1_000_000))} Juta ${terbilangCore(n % 1_000_000)}`.trim();
  }
  if (n < 1_000_000_000_000) {
    return `${terbilangCore(Math.floor(n / 1_000_000_000))} Miliar ${terbilangCore(
      n % 1_000_000_000
    )}`.trim();
  }
  return `${terbilangCore(Math.floor(n / 1_000_000_000_000))} Triliun ${terbilangCore(
    n % 1_000_000_000_000
  )}`.trim();
}

export function terbilangRupiah(amount: number): string {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  if (n === 0) return 'Nol Rupiah';
  return `${terbilangCore(n).replace(/\s+/g, ' ').trim()} Rupiah`;
}

export function toRomanMonth(monthOneBased: number): string {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  return romans[Math.max(0, Math.min(11, Math.round(monthOneBased) - 1))] || 'I';
}

export function buildOfficialLetterNumber(params: {
  kodeKlasifikasi: string;
  nomorAgenda: number;
  kodeSingkatSekolah: string;
  tanggalSurat: string;
  suffix?: string;
}): string {
  const dateObj = params.tanggalSurat ? new Date(`${params.tanggalSurat}T00:00:00`) : new Date();
  const safeDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
  const year = safeDate.getFullYear();
  const romanMonth = toRomanMonth(safeDate.getMonth() + 1);
  const seq = String(Math.max(1, Math.round(params.nomorAgenda))).padStart(3, '0');
  const kode = (params.kodeKlasifikasi || '421').trim();
  const sekolah = (params.kodeSingkatSekolah || 'SEK').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'SEK';
  const suffix = params.suffix ? `/${params.suffix.trim().toUpperCase()}` : '';
  return `${kode}/${seq}${suffix}/${sekolah}/${romanMonth}/${year}`;
}

export function defaultChecklistForTransactionType(
  jenis: BospTransactionType
): SiapbosSpjChecklist {
  return {
    kuitansi: true,
    spk: jenis === 'BELANJA_BARANG' || jenis === 'JASA_PEMELIHARAAN',
    faktur: jenis === 'BELANJA_BARANG' || jenis === 'JASA_PEMELIHARAAN' || jenis === 'KEGIATAN_RAPAT',
    bapbBast: jenis === 'BELANJA_BARANG' || jenis === 'JASA_PEMELIHARAAN',
    spmu: true,
    dokumentasi: true,
    suratTugasSppd: jenis === 'PERJALANAN_DINAS',
    daftarHadirNotulen: jenis === 'KEGIATAN_RAPAT',
    daftarHonor: jenis === 'HONORARIUM',
  };
}

export function evaluateSpjCompleteness(tx: SiapbosTransaction): {
  requiredKeys: Array<{ key: keyof SiapbosSpjChecklist; label: string; checked: boolean }>;
  completedCount: number;
  totalCount: number;
  percent: number;
} {
  const required: Array<{ key: keyof SiapbosSpjChecklist; label: string }> = [
    { key: 'kuitansi', label: 'Kuitansi Dinas' },
    { key: 'spmu', label: 'SPMU' },
  ];

  if (tx.jenisTransaksi === 'BELANJA_BARANG' || tx.jenisTransaksi === 'JASA_PEMELIHARAAN') {
    required.push(
      { key: 'spk', label: 'SPK / Surat Pesanan' },
      { key: 'faktur', label: 'Faktur / Nota' },
      { key: 'bapbBast', label: 'BAPB & BAST' }
    );
  }
  if (tx.jenisTransaksi === 'HONORARIUM') {
    required.push({ key: 'daftarHonor', label: 'Daftar Penerimaan Honor' });
  }
  if (tx.jenisTransaksi === 'PERJALANAN_DINAS') {
    required.push({ key: 'suratTugasSppd', label: 'Surat Tugas & SPPD' });
  }
  if (tx.jenisTransaksi === 'KEGIATAN_RAPAT') {
    required.push(
      { key: 'faktur', label: 'Nota Konsumsi / Belanja' },
      { key: 'daftarHadirNotulen', label: 'Daftar Hadir & Notulen' }
    );
  }
  required.push({ key: 'dokumentasi', label: 'Foto Dokumentasi' });

  const items = required.map((item) => ({
    key: item.key,
    label: item.label,
    checked: Boolean(tx.checklistSpj?.[item.key]),
  }));
  const completedCount = items.filter((i) => i.checked).length;
  const totalCount = items.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;

  return { requiredKeys: items, completedCount, totalCount, percent };
}

export interface BkuLedgerEntry {
  id: string;
  tanggal: string;
  nomorBukti: string;
  kodeRekening: string;
  uraian: string;
  metode: BospPaymentMethod | 'PAJAK';
  penerimaan: number;
  pengeluaran: number;
  saldoBerjalan: number;
  kategori: 'SALDO_AWAL' | 'PENERIMAAN_BOSP' | 'BELANJA' | 'PUNGUT_PAJAK' | 'SETOR_PAJAK';
}

export function buildSiapbosLedgers(workspace: SiapbosCloudWorkspace): {
  bkuRows: BkuLedgerEntry[];
  tunaiRows: BkuLedgerEntry[];
  bankRows: BkuLedgerEntry[];
  pajakRows: Array<{
    id: string;
    tanggal: string;
    nomorBukti: string;
    uraian: string;
    ppn: number;
    pph21: number;
    pph22: number;
    pph23: number;
    totalPajak: number;
    statusSetor: 'Sudah Disetor' | 'Belum Disetor';
    tanggalSetor: string;
  }>;
  realisasiByKomponen: Array<{
    komponen: string;
    anggaranRkas: number;
    realisasiBruto: number;
    sisaAnggaran: number;
    persentaseSerapan: number;
    jumlahTransaksi: number;
  }>;
  summary: {
    totalAnggaranRkas: number;
    totalPenerimaanBosp: number;
    totalBelanjaBruto: number;
    totalPajakTerpungut: number;
    totalPajakDisetor: number;
    saldoAkhirTotal: number;
    saldoAkhirTunai: number;
    saldoAkhirBank: number;
  };
} {
  const { profile, rkasItems, transactions } = workspace;
  const saldoAwalTunai = Math.max(0, Math.round(profile.saldoAwalTunai || 0));
  const saldoAwalBank = Math.max(0, Math.round(profile.saldoAwalBank || 0));
  const penerimaan1 = Math.max(0, Math.round(profile.penerimaanTahap1 || 0));
  const penerimaan2 = Math.max(0, Math.round(profile.penerimaanTahap2 || 0));
  const tahun = profile.tahunAnggaran || new Date().getFullYear();

  const sortedTx = [...transactions].sort((a, b) =>
    a.tanggalTransaksi.localeCompare(b.tanggalTransaksi) || a.createdAt.localeCompare(b.createdAt)
  );

  const bkuRaw: Omit<BkuLedgerEntry, 'saldoBerjalan'>[] = [];
  const tunaiRaw: Omit<BkuLedgerEntry, 'saldoBerjalan'>[] = [];
  const bankRaw: Omit<BkuLedgerEntry, 'saldoBerjalan'>[] = [];

  if (saldoAwalTunai > 0 || saldoAwalBank > 0) {
    bkuRaw.push({
      id: 'bku-saldo-awal',
      tanggal: `${tahun}-01-01`,
      nomorBukti: 'SA-001',
      kodeRekening: '-',
      uraian: 'Saldo Awal Tahun Anggaran (Tunai & Bank)',
      metode: 'BANK',
      penerimaan: saldoAwalTunai + saldoAwalBank,
      pengeluaran: 0,
      kategori: 'SALDO_AWAL',
    });
  }
  if (saldoAwalTunai > 0) {
    tunaiRaw.push({
      id: 'tunai-saldo-awal',
      tanggal: `${tahun}-01-01`,
      nomorBukti: 'SA-TUNAI',
      kodeRekening: '-',
      uraian: 'Saldo Awal Kas Tunai',
      metode: 'TUNAI',
      penerimaan: saldoAwalTunai,
      pengeluaran: 0,
      kategori: 'SALDO_AWAL',
    });
  }
  if (saldoAwalBank > 0) {
    bankRaw.push({
      id: 'bank-saldo-awal',
      tanggal: `${tahun}-01-01`,
      nomorBukti: 'SA-BANK',
      kodeRekening: '-',
      uraian: 'Saldo Awal Rekening Bank BOSP',
      metode: 'BANK',
      penerimaan: saldoAwalBank,
      pengeluaran: 0,
      kategori: 'SALDO_AWAL',
    });
  }

  if (penerimaan1 > 0) {
    const row = {
      id: 'bku-terima-t1',
      tanggal: `${tahun}-01-15`,
      nomorBukti: 'BOSP-T1',
      kodeRekening: '4.2.1.01',
      uraian: `Penerimaan Dana BOSP Tahap 1 TA ${tahun}`,
      metode: 'BANK' as const,
      penerimaan: penerimaan1,
      pengeluaran: 0,
      kategori: 'PENERIMAAN_BOSP' as const,
    };
    bkuRaw.push(row);
    bankRaw.push(row);
  }

  if (penerimaan2 > 0) {
    const row = {
      id: 'bku-terima-t2',
      tanggal: `${tahun}-07-15`,
      nomorBukti: 'BOSP-T2',
      kodeRekening: '4.2.1.01',
      uraian: `Penerimaan Dana BOSP Tahap 2 TA ${tahun}`,
      metode: 'BANK' as const,
      penerimaan: penerimaan2,
      pengeluaran: 0,
      kategori: 'PENERIMAAN_BOSP' as const,
    };
    bkuRaw.push(row);
    bankRaw.push(row);
  }

  let totalBelanjaBruto = 0;
  let totalPajakTerpungut = 0;
  let totalPajakDisetor = 0;
  const pajakRows: Array<{
    id: string;
    tanggal: string;
    nomorBukti: string;
    uraian: string;
    ppn: number;
    pph21: number;
    pph22: number;
    pph23: number;
    totalPajak: number;
    statusSetor: 'Sudah Disetor' | 'Belum Disetor';
    tanggalSetor: string;
  }> = [];

  for (const tx of sortedTx) {
    totalBelanjaBruto += tx.nominalBruto;
    const spendRow = {
      id: `bku-tx-${tx.id}`,
      tanggal: tx.tanggalTransaksi,
      nomorBukti: tx.nomorBukti,
      kodeRekening: tx.kodeRekening || '-',
      uraian: tx.uraianKegiatan,
      metode: tx.metodePembayaran,
      penerimaan: 0,
      pengeluaran: tx.nominalBruto,
      kategori: 'BELANJA' as const,
    };
    bkuRaw.push(spendRow);

    if (tx.metodePembayaran === 'TUNAI') {
      tunaiRaw.push(spendRow);
    } else {
      bankRaw.push(spendRow);
    }

    const txPajak = tx.nominalPpn + tx.nominalPph21 + tx.nominalPph22 + tx.nominalPph23;
    if (txPajak > 0) {
      totalPajakTerpungut += txPajak;
      bkuRaw.push({
        id: `bku-pungut-${tx.id}`,
        tanggal: tx.tanggalTransaksi,
        nomorBukti: `${tx.nomorBukti}/PJK`,
        kodeRekening: tx.kodeRekening || '-',
        uraian: `Terima Pungutan Pajak (PPN/PPh) atas ${tx.uraianKegiatan}`,
        metode: 'PAJAK',
        penerimaan: txPajak,
        pengeluaran: 0,
        kategori: 'PUNGUT_PAJAK',
      });

      if (tx.pajakSudahDisetor) {
        totalPajakDisetor += txPajak;
        bkuRaw.push({
          id: `bku-setor-${tx.id}`,
          tanggal: tx.tanggalSetorPajak || tx.tanggalTransaksi,
          nomorBukti: `${tx.nomorBukti}/NTPN`,
          kodeRekening: tx.kodeRekening || '-',
          uraian: `Setor Pajak ke Kas Negara atas ${tx.uraianKegiatan}`,
          metode: 'PAJAK',
          penerimaan: 0,
          pengeluaran: txPajak,
          kategori: 'SETOR_PAJAK',
        });
      }

      pajakRows.push({
        id: tx.id,
        tanggal: tx.tanggalTransaksi,
        nomorBukti: tx.nomorBukti,
        uraian: tx.uraianKegiatan,
        ppn: tx.nominalPpn,
        pph21: tx.nominalPph21,
        pph22: tx.nominalPph22,
        pph23: tx.nominalPph23,
        totalPajak: txPajak,
        statusSetor: tx.pajakSudahDisetor ? 'Sudah Disetor' : 'Belum Disetor',
        tanggalSetor: tx.tanggalSetorPajak || '-',
      });
    }
  }

  const withRunningBalance = (rows: Omit<BkuLedgerEntry, 'saldoBerjalan'>[]): BkuLedgerEntry[] => {
    const ordered = [...rows].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    let running = 0;
    return ordered.map((r) => {
      running += r.penerimaan - r.pengeluaran;
      return { ...r, saldoBerjalan: running };
    });
  };

  const bkuRows = withRunningBalance(bkuRaw);
  const tunaiRows = withRunningBalance(tunaiRaw);
  const bankRows = withRunningBalance(bankRaw);

  const komponenSet = new Set<string>(BOSP_KOMPONEN_LIST);
  for (const item of rkasItems) {
    if (item.komponenBosp.trim()) komponenSet.add(item.komponenBosp.trim());
  }
  for (const tx of sortedTx) {
    if (tx.komponenBosp.trim()) komponenSet.add(tx.komponenBosp.trim());
  }

  const realisasiByKomponen = Array.from(komponenSet).map((komponen) => {
    const anggaranRkas = rkasItems
      .filter((r) => r.komponenBosp.trim() === komponen)
      .reduce((s, r) => s + Math.max(0, r.totalAnggaran || 0), 0);
    const matchingTx = sortedTx.filter((t) => t.komponenBosp.trim() === komponen);
    const realisasiBruto = matchingTx.reduce((s, t) => s + Math.max(0, t.nominalBruto || 0), 0);
    const sisaAnggaran = anggaranRkas - realisasiBruto;
    const persentaseSerapan =
      anggaranRkas > 0 ? Math.min(999, Math.round((realisasiBruto / anggaranRkas) * 100)) : 0;
    return {
      komponen,
      anggaranRkas,
      realisasiBruto,
      sisaAnggaran,
      persentaseSerapan,
      jumlahTransaksi: matchingTx.length,
    };
  });

  const totalAnggaranRkas = rkasItems.reduce((s, r) => s + Math.max(0, r.totalAnggaran || 0), 0);
  const totalPenerimaanBosp = saldoAwalTunai + saldoAwalBank + penerimaan1 + penerimaan2;
  const saldoAkhirTunai = tunaiRows.length > 0 ? tunaiRows[tunaiRows.length - 1].saldoBerjalan : 0;
  const saldoAkhirBank = bankRows.length > 0 ? bankRows[bankRows.length - 1].saldoBerjalan : 0;
  const saldoAkhirTotal = bkuRows.length > 0 ? bkuRows[bkuRows.length - 1].saldoBerjalan : 0;

  return {
    bkuRows,
    tunaiRows,
    bankRows,
    pajakRows,
    realisasiByKomponen,
    summary: {
      totalAnggaranRkas,
      totalPenerimaanBosp,
      totalBelanjaBruto,
      totalPajakTerpungut,
      totalPajakDisetor,
      saldoAkhirTotal,
      saldoAkhirTunai,
      saldoAkhirBank,
    },
  };
}
