import * as XLSX from 'xlsx';
import {
  BOSP_KOMPONEN_LIST,
  buildSiapbosLedgers,
  type BospTahap,
  type SiapbosCloudWorkspace,
  type SiapbosRkasItem,
  type SuratAgendaEntry,
} from '../../shared/siapbosTypes.ts';

function normalizeHeader(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseIndoNumber(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const str = String(raw ?? '').trim();
  if (!str) return 0;
  // Handle Rp 1.500.000 or 1,500,000 or 1500000.50
  const cleaned = str.replace(/rp|\s/gi, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.')) || 0;
  }
  const numeric = Number(cleaned.replace(/[^\d.-]/g, ''));
  return Number.isFinite(numeric) ? numeric : 0;
}

function matchKomponenBosp(rawKomponen: string, kodeProgram: string): string {
  const lower = rawKomponen.toLowerCase();
  if (lower) {
    const exact = BOSP_KOMPONEN_LIST.find((k) => k.toLowerCase().includes(lower.slice(0, 18)));
    if (exact) return exact;
    if (lower.includes('ppdb')) return BOSP_KOMPONEN_LIST[0];
    if (lower.includes('perpustakaan') || lower.includes('buku')) return BOSP_KOMPONEN_LIST[1];
    if (lower.includes('pembelajaran') || lower.includes('ekstrakurikuler')) return BOSP_KOMPONEN_LIST[2];
    if (lower.includes('evaluasi') || lower.includes('asesmen') || lower.includes('ujian')) return BOSP_KOMPONEN_LIST[3];
    if (lower.includes('administrasi') || lower.includes('atk')) return BOSP_KOMPONEN_LIST[4];
    if (lower.includes('profesi') || lower.includes('pelatihan') || lower.includes('kkg') || lower.includes('mgmp')) return BOSP_KOMPONEN_LIST[5];
    if (lower.includes('daya') || lower.includes('listrik') || lower.includes('internet') || lower.includes('air')) return BOSP_KOMPONEN_LIST[6];
    if (lower.includes('pemeliharaan') || lower.includes('sarpras') || lower.includes('rehab')) return BOSP_KOMPONEN_LIST[7];
    if (lower.includes('multimedia') || lower.includes('laptop') || lower.includes('proyektor')) return BOSP_KOMPONEN_LIST[8];
    if (lower.includes('honor')) return BOSP_KOMPONEN_LIST[11];
    return rawKomponen;
  }
  if (kodeProgram.startsWith('01') || kodeProgram.startsWith('1')) return BOSP_KOMPONEN_LIST[0];
  if (kodeProgram.startsWith('02') || kodeProgram.startsWith('2')) return BOSP_KOMPONEN_LIST[1];
  if (kodeProgram.startsWith('03') || kodeProgram.startsWith('3')) return BOSP_KOMPONEN_LIST[2];
  if (kodeProgram.startsWith('04') || kodeProgram.startsWith('4')) return BOSP_KOMPONEN_LIST[3];
  if (kodeProgram.startsWith('06') || kodeProgram.startsWith('6')) return BOSP_KOMPONEN_LIST[5];
  if (kodeProgram.startsWith('07') || kodeProgram.startsWith('7')) return BOSP_KOMPONEN_LIST[6];
  if (kodeProgram.startsWith('08') || kodeProgram.startsWith('8')) return BOSP_KOMPONEN_LIST[7];
  return BOSP_KOMPONEN_LIST[4];
}

export function parseArkasErkamSpreadsheet(
  buffer: ArrayBuffer,
  options: { tahunAnggaran: number; tahapDefault: BospTahap; fileName?: string }
): { items: SiapbosRkasItem[]; warnings: string[]; sheetName: string } {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0] || 'RKAS';
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    return { items: [], warnings: ['File Excel tidak memiliki sheet yang terbaca.'], sheetName };
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (rows.length === 0) {
    return { items: [], warnings: ['Sheet Excel kosong.'], sheetName };
  }

  let headerRowIdx = -1;
  let colMap: Record<string, number> = {};

  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const row = rows[i] || [];
    const normalized = row.map(normalizeHeader);
    const hasUraian = normalized.findIndex((h) => h.includes('uraian') || h.includes('kegiatan') || h.includes('barang'));
    const hasHargaOrTotal = normalized.findIndex((h) => h.includes('harga') || h.includes('jumlah') || h.includes('total') || h.includes('anggaran'));
    if (hasUraian >= 0 && hasHargaOrTotal >= 0) {
      headerRowIdx = i;
      normalized.forEach((h, idx) => {
        if (h.includes('kode rek') || h === 'rekening' || h.includes('kode belanja')) colMap.kodeRekening = idx;
        else if (h.includes('program') || h.includes('snp')) colMap.kodeProgram = idx;
        else if (h.includes('komponen') || h.includes('bosp')) colMap.komponen = idx;
        else if (h.includes('uraian') || h.includes('kegiatan') || h.includes('nama barang')) colMap.uraian = idx;
        else if (h === 'vol' || h.includes('volume') || h === 'qty') colMap.volume = idx;
        else if (h.includes('satuan')) colMap.satuan = idx;
        else if (h.includes('harga')) colMap.harga = idx;
        else if (h.includes('jumlah') || h.includes('total') || h.includes('anggaran')) colMap.total = idx;
        else if (h.includes('tahap')) colMap.tahap = idx;
      });
      break;
    }
  }

  if (headerRowIdx < 0) {
    return {
      items: [],
      warnings: [
        'Header kolom ARKAS/e-RKAM tidak dikenali. Gunakan kolom minimal: Kode Rekening, Uraian Kegiatan, Volume, Satuan, Harga Satuan (atau unduh Template ARKAS SIAPBOS).',
      ],
      sheetName,
    };
  }

  const isErkam = String(options.fileName || '').toLowerCase().includes('erkam') || sheetName.toLowerCase().includes('erkam');
  const items: SiapbosRkasItem[] = [];
  const warnings: string[] = [];

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const uraian = String(row[colMap.uraian] ?? '').trim();
    if (!uraian || /^(jumlah|total|subtotal)/i.test(uraian)) continue;

    const kodeRekening = colMap.kodeRekening !== undefined ? String(row[colMap.kodeRekening] ?? '').trim() : '';
    const kodeProgramSnp = colMap.kodeProgram !== undefined ? String(row[colMap.kodeProgram] ?? '').trim() : '05';
    const rawKomponen = colMap.komponen !== undefined ? String(row[colMap.komponen] ?? '').trim() : '';
    const volumeRaw = colMap.volume !== undefined ? parseIndoNumber(row[colMap.volume]) : 1;
    const volume = volumeRaw > 0 ? volumeRaw : 1;
    const satuan = colMap.satuan !== undefined ? String(row[colMap.satuan] ?? '').trim() || 'Paket' : 'Paket';
    let hargaSatuan = colMap.harga !== undefined ? Math.round(parseIndoNumber(row[colMap.harga])) : 0;
    let totalAnggaran = colMap.total !== undefined ? Math.round(parseIndoNumber(row[colMap.total])) : 0;

    if (hargaSatuan <= 0 && totalAnggaran > 0) {
      hargaSatuan = Math.round(totalAnggaran / volume);
    }
    if (totalAnggaran <= 0 && hargaSatuan > 0) {
      totalAnggaran = Math.round(volume * hargaSatuan);
    }
    if (totalAnggaran <= 0) continue;

    const rawTahap = colMap.tahap !== undefined ? String(row[colMap.tahap] ?? '').toLowerCase() : '';
    const tahapBosp: BospTahap = rawTahap.includes('2') ? 'Tahap 2' : options.tahapDefault;

    items.push({
      id: `IMP-${Date.now().toString(36)}-${r}`,
      tahunAnggaran: options.tahunAnggaran,
      tahapBosp,
      kodeProgramSnp: kodeProgramSnp || '05',
      komponenBosp: matchKomponenBosp(rawKomponen, kodeProgramSnp),
      kodeRekening: kodeRekening || '5.1.02.01.01.0024',
      uraianKegiatan: uraian,
      volume,
      satuan,
      hargaSatuan,
      totalAnggaran,
      sumberImpor: isErkam ? 'ERKAM_EXCEL' : 'ARKAS_EXCEL',
    });
  }

  if (items.length === 0) {
    warnings.push('Tidak ada baris anggaran bernilai > Rp 0 yang berhasil diimpor.');
  }

  return { items, warnings, sheetName };
}

export function downloadArkasTemplateExcel(): void {
  const rows = [
    [
      'Kode Program SNP',
      'Komponen BOSP',
      'Kode Rekening',
      'Uraian Kegiatan / Barang',
      'Volume',
      'Satuan',
      'Harga Satuan',
      'Total Anggaran',
      'Tahap',
    ],
    [
      '05',
      '5. Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
      '5.1.02.01.01.0024',
      'Pengadaan Kertas HVS A4 & F4 serta Tinta Printer',
      12,
      'Rim',
      65000,
      780000,
      'Tahap 1',
    ],
    [
      '08',
      '8. Pemeliharaan Sarana dan Prasarana Satuan Pendidikan',
      '5.1.02.03.03.0001',
      'Jasa Servis AC Ruang Kelas & Perbaikan Instalasi Listrik',
      4,
      'Unit',
      350000,
      1400000,
      'Tahap 1',
    ],
    [
      '12',
      '12. Pembayaran Honorarium Guru / Tendik Non-ASN',
      '5.1.02.02.01.0013',
      'Honorarium Guru Honorer / Tendik Bulan Januari-Juni',
      6,
      'Bulan',
      1500000,
      9000000,
      'Tahap 1',
    ],
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 16 },
    { wch: 44 },
    { wch: 22 },
    { wch: 44 },
    { wch: 10 },
    { wch: 12 },
    { wch: 16 },
    { wch: 16 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Template_ARKAS_BOSP');
  XLSX.writeFile(wb, 'Template_Impor_ARKAS_SIAPBOS.xlsx');
}

export function exportBukuAgendaExcel(agenda: SuratAgendaEntry[], schoolName: string): void {
  const masuk = agenda.filter((s) => s.jenisSurat === 'MASUK');
  const keluar = agenda.filter((s) => s.jenisSurat === 'KELUAR');

  const toSheetRows = (list: SuratAgendaEntry[]) => [
    [
      'No Agenda',
      'Jenis',
      'Kode Klasifikasi',
      'Nomor Surat',
      'Tanggal Surat',
      'Tanggal Agenda',
      'Asal / Tujuan Surat',
      'Perihal',
      'Sifat',
      'Disposisi / Penanda Tangan',
      'Sumber Modul',
    ],
    ...list.map((s) => [
      s.nomorAgenda,
      s.jenisSurat,
      s.kodeKlasifikasi,
      s.nomorSurat,
      s.tanggalSurat,
      s.tanggalAgenda,
      s.asalAtauTujuan,
      s.perihal,
      s.sifatSurat,
      s.disposisiAtauPenandatangan,
      s.sumberModul === 'SIAPBOS' ? 'Otomatis SIAPBOS' : 'Operator Sekolah',
    ]),
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toSheetRows(agenda)), 'Semua_Agenda');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toSheetRows(masuk)), 'Surat_Masuk');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(toSheetRows(keluar)), 'Surat_Keluar');

  const slug = (schoolName || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 32);
  XLSX.writeFile(wb, `Buku_Agenda_Surat_${slug}.xlsx`);
}

export function exportSiapbosLedgerExcel(workspace: SiapbosCloudWorkspace): void {
  const ledgers = buildSiapbosLedgers(workspace);
  const wb = XLSX.utils.book_new();

  const bkuSheet = XLSX.utils.aoa_to_sheet([
    ['Tanggal', 'No. Bukti', 'Kode Rekening', 'Uraian', 'Metode', 'Penerimaan', 'Pengeluaran', 'Saldo'],
    ...ledgers.bkuRows.map((r) => [
      r.tanggal,
      r.nomorBukti,
      r.kodeRekening,
      r.uraian,
      r.metode,
      r.penerimaan,
      r.pengeluaran,
      r.saldoBerjalan,
    ]),
  ]);

  const pajakSheet = XLSX.utils.aoa_to_sheet([
    ['Tanggal', 'No. Bukti', 'Uraian', 'PPN', 'PPh 21', 'PPh 22', 'PPh 23', 'Total Pajak', 'Status Setor', 'Tgl Setor'],
    ...ledgers.pajakRows.map((p) => [
      p.tanggal,
      p.nomorBukti,
      p.uraian,
      p.ppn,
      p.pph21,
      p.pph22,
      p.pph23,
      p.totalPajak,
      p.statusSetor,
      p.tanggalSetor,
    ]),
  ]);

  const realisasiSheet = XLSX.utils.aoa_to_sheet([
    ['Komponen BOSP', 'Anggaran RKAS', 'Realisasi Belanja', 'Sisa Anggaran', 'Serapan (%)', 'Jumlah Transaksi'],
    ...ledgers.realisasiByKomponen.map((r) => [
      r.komponen,
      r.anggaranRkas,
      r.realisasiBruto,
      r.sisaAnggaran,
      r.persentaseSerapan,
      r.jumlahTransaksi,
    ]),
  ]);

  XLSX.utils.book_append_sheet(wb, bkuSheet, 'Buku_Kas_Umum');
  XLSX.utils.book_append_sheet(wb, pajakSheet, 'Buku_Pembantu_Pajak');
  XLSX.utils.book_append_sheet(wb, realisasiSheet, 'Realisasi_Komponen_BOSP');

  const slug = (workspace.profile.namaSekolah || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 32);
  XLSX.writeFile(wb, `Laporan_SIAPBOS_${slug}_${workspace.profile.tahunAnggaran}.xlsx`);
}
