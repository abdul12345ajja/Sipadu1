import * as XLSX from 'xlsx';
import type { Jenjang } from '../types/perangkatAjar.ts';
import type { StudentMasterEntry, TeacherMasterEntry } from '../types/schoolAdmin.ts';

function sanitizeCell(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  // Strip spreadsheet formula prefixes for safe text rendering
  return s.replace(/^['=+@-]+/, '').trim();
}

function normalizeHeader(raw: unknown): string {
  return sanitizeCell(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeGender(raw: string): 'L' | 'P' {
  const low = raw.trim().toLowerCase();
  if (low === 'p' || low.startsWith('perem') || low.startsWith('wan') || low.startsWith('f')) {
    return 'P';
  }
  return 'L';
}

function formatExcelDateIfNumeric(raw: unknown): string {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 1000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const months = [
        'Januari',
        'Februari',
        'Maret',
        'April',
        'Mei',
        'Juni',
        'Juli',
        'Agustus',
        'September',
        'Oktober',
        'November',
        'Desember',
      ];
      return `${String(parsed.d).padStart(2, '0')} ${months[parsed.m - 1] || parsed.m} ${parsed.y}`;
    }
  }
  return sanitizeCell(raw);
}

function findBestColumnIndex(headers: string[], patterns: RegExp[]): number {
  for (const pat of patterns) {
    const idx = headers.findIndex((h) => pat.test(h));
    if (idx >= 0) return idx;
  }
  return -1;
}

function readSheetRows(buffer: ArrayBuffer): unknown[][] {
  const workbook = XLSX.read(buffer, { type: 'array', raw: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });
}

function detectHeaderRow(rows: unknown[][], keywords: string[]): number {
  const limit = Math.min(rows.length, 10);
  for (let i = 0; i < limit; i += 1) {
    const joined = (rows[i] ?? []).map((c) => normalizeHeader(c)).join(' | ');
    const hits = keywords.filter((kw) => joined.includes(kw)).length;
    if (hits >= 2) return i;
  }
  return 0;
}

export interface ParsedMasterResult<T> {
  entries: T[];
  skippedRows: number;
  warnings: string[];
}

export async function parseStudentMasterFile(
  file: File
): Promise<ParsedMasterResult<StudentMasterEntry>> {
  const buffer = await file.arrayBuffer();
  const rows = readSheetRows(buffer);
  const warnings: string[] = [];

  if (rows.length < 2) {
    return {
      entries: [],
      skippedRows: 0,
      warnings: ['Berkas kosong atau tidak memiliki baris data siswa.'],
    };
  }

  const headerIdx = detectHeaderRow(rows, ['nama', 'nisn', 'nis', 'kelas', 'kelamin', 'orang tua', 'wali', 'alamat']);
  const headers = (rows[headerIdx] ?? []).map((c) => normalizeHeader(c));

  const colNama = findBestColumnIndex(headers, [/^nama lengkap/, /^nama siswa/, /^nama peserta/, /^nama$/]);
  const colNisn = findBestColumnIndex(headers, [/^nisn$/]);
  const colNis = findBestColumnIndex(headers, [/^nis$/, /nomor induk/]);
  const colKelas = findBestColumnIndex(headers, [/^kelas/, /rombel/]);
  const colTtlCombined = findBestColumnIndex(headers, [/tempat.*tanggal.*lahir/, /^ttl$/]);
  const colTempatLahir = findBestColumnIndex(headers, [/^tempat lahir$/, /^tmp lahir$/]);
  const colTanggalLahir = findBestColumnIndex(headers, [/^tanggal lahir$/, /^tgl lahir$/]);
  const colJk = findBestColumnIndex(headers, [/jenis kelamin/, /^jk$/, /^gender$/]);
  const colOrtu = findBestColumnIndex(headers, [/orang tua/, /^nama wali$/, /^wali$/, /^ayah$/, /^ibu$/]);
  const colAlamat = findBestColumnIndex(headers, [/^alamat/]);

  if (colNama < 0) {
    return {
      entries: [],
      skippedRows: 0,
      warnings: [
        'Kolom "Nama Lengkap" tidak ditemukan. Pastikan Anda menggunakan Template Excel Siswa yang tersedia.',
      ],
    };
  }

  const entries: StudentMasterEntry[] = [];
  let skippedRows = 0;

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const row = rows[r] ?? [];
    const namaSiswa = sanitizeCell(row[colNama]);
    if (!namaSiswa) {
      skippedRows += 1;
      continue;
    }

    const nisn = colNisn >= 0 ? sanitizeCell(row[colNisn]) : '';
    const nis = colNis >= 0 ? sanitizeCell(row[colNis]) : '';
    const kelasRombel = colKelas >= 0 ? sanitizeCell(row[colKelas]) : '';
    const jenisKelamin = colJk >= 0 ? normalizeGender(sanitizeCell(row[colJk])) : 'L';
    const namaOrangTua = colOrtu >= 0 ? sanitizeCell(row[colOrtu]) : '';
    const alamat = colAlamat >= 0 ? sanitizeCell(row[colAlamat]) : '';

    let tempatLahir = colTempatLahir >= 0 ? sanitizeCell(row[colTempatLahir]) : '';
    let tanggalLahir = colTanggalLahir >= 0 ? formatExcelDateIfNumeric(row[colTanggalLahir]) : '';

    if (!tempatLahir && !tanggalLahir && colTtlCombined >= 0) {
      const ttlRaw = sanitizeCell(row[colTtlCombined]);
      const parts = ttlRaw.split(',');
      if (parts.length >= 2) {
        tempatLahir = parts[0].trim();
        tanggalLahir = parts.slice(1).join(',').trim();
      } else {
        tempatLahir = ttlRaw;
      }
    }

    entries.push({
      id: `sis-${Date.now()}-${r}-${Math.random().toString(36).slice(2, 6)}`,
      nisn,
      nis: nis || undefined,
      namaSiswa,
      jenisKelamin,
      kelasRombel: kelasRombel || 'Belum Diisi',
      tempatLahir: tempatLahir || undefined,
      tanggalLahir: tanggalLahir || undefined,
      namaOrangTua: namaOrangTua || undefined,
      alamat: alamat || undefined,
    });
  }

  if (entries.length === 0) {
    warnings.push('Tidak ada baris siswa valid yang berhasil dibaca.');
  }

  return { entries, skippedRows, warnings };
}

export async function parseTeacherMasterFile(
  file: File,
  defaultJenjang: Jenjang = 'SD'
): Promise<ParsedMasterResult<TeacherMasterEntry>> {
  const buffer = await file.arrayBuffer();
  const rows = readSheetRows(buffer);
  const warnings: string[] = [];

  if (rows.length < 2) {
    return {
      entries: [],
      skippedRows: 0,
      warnings: ['Berkas kosong atau tidak memiliki baris data guru/PTK.'],
    };
  }

  const headerIdx = detectHeaderRow(rows, ['nama', 'nip', 'nuptk', 'pangkat', 'golongan', 'jabatan', 'status', 'mapel']);
  const headers = (rows[headerIdx] ?? []).map((c) => normalizeHeader(c));

  const colNama = findBestColumnIndex(headers, [/^nama lengkap/, /^nama guru/, /^nama ptk/, /^nama pegawai/, /^nama$/]);
  const colNip = findBestColumnIndex(headers, [/nip.*nuptk/, /^nip$/, /^ni pppk$/, /^nuptk$/, /nik nip/]);
  const colPangkat = findBestColumnIndex(headers, [/pangkat/, /golongan/, /^gol$/]);
  const colJabatan = findBestColumnIndex(headers, [/jabatan/, /mapel/, /mata pelajaran/, /tugas/]);
  const colStatus = findBestColumnIndex(headers, [/status/]);

  if (colNama < 0) {
    return {
      entries: [],
      skippedRows: 0,
      warnings: [
        'Kolom "Nama Lengkap" tidak ditemukan. Pastikan Anda menggunakan Template Excel Guru yang tersedia.',
      ],
    };
  }

  const entries: TeacherMasterEntry[] = [];
  let skippedRows = 0;

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const row = rows[r] ?? [];
    const namaGuru = sanitizeCell(row[colNama]);
    if (!namaGuru) {
      skippedRows += 1;
      continue;
    }

    const nikNip = colNip >= 0 ? sanitizeCell(row[colNip]) : '';
    const pangkatGolongan = colPangkat >= 0 ? sanitizeCell(row[colPangkat]) : '';
    const jabatanMapel = colJabatan >= 0 ? sanitizeCell(row[colJabatan]) : 'Guru';
    const statusKepegawaian = colStatus >= 0 ? sanitizeCell(row[colStatus]) : '';

    entries.push({
      id: `gtk-${Date.now()}-${r}-${Math.random().toString(36).slice(2, 6)}`,
      namaGuru,
      nikNip,
      jenjang: defaultJenjang,
      fase: 'Fase C',
      kelas: 'Kelas 5',
      mataPelajaran: jabatanMapel || 'Guru Kelas',
      pangkatGolongan: pangkatGolongan || undefined,
      statusKepegawaian: statusKepegawaian || undefined,
    });
  }

  if (entries.length === 0) {
    warnings.push('Tidak ada baris guru/PTK valid yang berhasil dibaca.');
  }

  return { entries, skippedRows, warnings };
}

export function downloadStudentTemplateExcel(): void {
  const rows = [
    [
      'Nama Lengkap',
      'NISN',
      'NIS',
      'Kelas',
      'Tempat/Tanggal Lahir',
      'Jenis Kelamin',
      'Nama Orang Tua/Wali',
      'Alamat',
    ],
    [
      'Ahmad Fauzi Pratama',
      '0154829371',
      '2401',
      'V A',
      'Kota Pendidikan, 14 Mei 2015',
      'Laki-laki',
      'H. Hendra Pratama',
      'Jl. Pendidikan Digital No. 01',
    ],
    [
      'Nadia Khairunnisa',
      '0147382915',
      '2308',
      'VI A',
      'Kota Pendidikan, 08 Februari 2014',
      'Perempuan',
      'H. Rahmad Lubis',
      'Jl. Pendidikan Digital No. 02',
    ],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 28 },
    { wch: 15 },
    { wch: 10 },
    { wch: 10 },
    { wch: 30 },
    { wch: 15 },
    { wch: 24 },
    { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
  XLSX.writeFile(wb, 'Template_Data_Siswa_SIPADU.xlsx');
}

export function downloadTeacherTemplateExcel(): void {
  const rows = [
    ['Nama Lengkap', 'NIP/NUPTK', 'Pangkat/Golongan', 'Jabatan/Mapel', 'Status'],
    [
      'Siti Rahmawati, S.Pd.',
      '19880415 201903 2 008',
      'Penata Muda Tk. I / III.b',
      'Guru Kelas V',
      'PNS',
    ],
    [
      'Budi Santoso, S.Pd.',
      '19920720 202321 1 012',
      'Golongan IX',
      'Guru PJOK',
      'PPPK',
    ],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 30 },
    { wch: 25 },
    { wch: 26 },
    { wch: 24 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Data Guru PTK');
  XLSX.writeFile(wb, 'Template_Data_Guru_PTK_SIPADU.xlsx');
}

export function formatStudentTtl(student: StudentMasterEntry): string {
  const tmp = student.tempatLahir?.trim() || '';
  const tgl = student.tanggalLahir?.trim() || '';
  if (tmp && tgl) return `${tmp}, ${tgl}`;
  return tmp || tgl || '';
}

export function formatStudentGenderLabel(jk: 'L' | 'P'): string {
  return jk === 'P' ? 'Perempuan' : 'Laki-laki';
}
