import * as XLSX from 'xlsx';
import type { Jenjang } from '../types/perangkatAjar.ts';
import type {
  SchoolSettings,
  StudentMasterEntry,
  TeacherMasterEntry,
} from '../types/schoolAdmin.ts';
import { resolveFaseDanKelas } from './curriculum.ts';
import { getFlatSubjectOptions } from './kepka046.ts';

export interface DapodikEmisImportResult {
  principalUpdate: Partial<
    Pick<
      SchoolSettings,
      | 'namaSekolah'
      | 'npsn'
      | 'jenjang'
      | 'alamatSekolah'
      | 'desaKelurahan'
      | 'kecamatan'
      | 'kotaTempatCetak'
      | 'provinsi'
      | 'namaKepalaSekolah'
      | 'nipKepalaSekolah'
    >
  >;
  teachers: TeacherMasterEntry[];
  students: StudentMasterEntry[];
  warnings: string[];
  summaryText: string;
}

function sanitizeExcelCell(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
  // Strip leading spreadsheet formula triggers to keep imported text safe
  return s.replace(/^['=+@-]+/, '').trim();
}

function normHeader(raw: unknown): string {
  return sanitizeExcelCell(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function inferJenjangFromString(raw: string, fallback: Jenjang): Jenjang {
  const up = raw.toUpperCase();
  if (/\b(PAUD|TK|KB|RA)\b/.test(up)) return 'PAUD';
  if (/\bMTS\b/.test(up)) return 'MTs';
  if (/\bMI\b/.test(up)) return 'MI';
  if (/\bMA\b|\bMAK\b/.test(up)) return 'MA';
  if (/\bSMK\b/.test(up)) return 'SMK';
  if (/\bSMA\b/.test(up)) return 'SMA';
  if (/\bSMP\b/.test(up)) return 'SMP';
  if (/\bSD\b/.test(up)) return 'SD';
  return fallback;
}

function inferFaseAndKelasFromClassLabel(
  jenjang: Jenjang,
  kelasRaw: string,
  faseRaw?: string
): { fase: string; kelas: string } {
  const cleanKelas = kelasRaw.trim();
  const numMatch = /\b(1[0-2]|[1-9])\b/.exec(cleanKelas);
  const romanMap: Record<string, string> = {
    XII: 'Kelas 12',
    XI: 'Kelas 11',
    IX: 'Kelas 9',
    VIII: 'Kelas 8',
    VII: 'Kelas 7',
    VI: 'Kelas 6',
    V: 'Kelas 5',
    IV: 'Kelas 4',
    III: 'Kelas 3',
    II: 'Kelas 2',
    I: 'Kelas 1',
    X: 'Kelas 10',
  };

  let mappedKelas = '';
  let mappedFase = faseRaw?.trim() || '';

  if (numMatch) {
    const n = Number(numMatch[1]);
    mappedKelas = `Kelas ${n}`;
    if (!mappedFase) {
      if (n <= 2) mappedFase = 'Fase A';
      else if (n <= 4) mappedFase = 'Fase B';
      else if (n <= 6) mappedFase = 'Fase C';
      else if (n <= 9) mappedFase = 'Fase D';
      else if (n === 10) mappedFase = 'Fase E';
      else mappedFase = 'Fase F';
    }
  } else {
    const upper = cleanKelas.toUpperCase();
    for (const [roman, lbl] of Object.entries(romanMap)) {
      if (new RegExp(`\\b${roman}\\b`).test(upper)) {
        mappedKelas = lbl;
        break;
      }
    }
  }

  const resolved = resolveFaseDanKelas(jenjang, mappedFase || undefined, mappedKelas || undefined);
  return {
    fase: resolved.fase,
    kelas: cleanKelas || resolved.kelas,
  };
}

function findHeaderRowIndex(rows: unknown[][], keywords: string[]): number {
  const limit = Math.min(rows.length, 15);
  for (let r = 0; r < limit; r += 1) {
    const line = (rows[r] ?? []).map((cell) => normHeader(cell)).join(' | ');
    const matchedCount = keywords.filter((kw) => line.includes(kw)).length;
    if (matchedCount >= 2) {
      return r;
    }
  }
  return -1;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const exact = headers.findIndex((h) => h === cand);
    if (exact >= 0) return exact;
  }
  for (const cand of candidates) {
    const partial = headers.findIndex((h) => h.includes(cand));
    if (partial >= 0) return partial;
  }
  return -1;
}

export function parseDapodikEmisWorkbook(
  buffer: ArrayBuffer,
  defaultJenjang: Jenjang = 'SMA'
): DapodikEmisImportResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const principalUpdate: DapodikEmisImportResult['principalUpdate'] = {};
  const teachers: TeacherMasterEntry[] = [];
  const students: StudentMasterEntry[] = [];
  const warnings: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });
    if (matrix.length === 0) continue;

    const lowerSheet = sheetName.toLowerCase();

    // 1. Check Key-Value / Profil & Kepala Sekolah sheet
    const looksLikePrincipalSheet =
      lowerSheet.includes('kepala') ||
      lowerSheet.includes('profil') ||
      lowerSheet.includes('sekolah') ||
      lowerSheet.includes('identitas');

    if (looksLikePrincipalSheet) {
      for (const row of matrix) {
        const key = normHeader(row[0]);
        const val = sanitizeExcelCell(row[1] ?? row[2]);
        if (!key || !val) continue;
        if (key.includes('npsn')) {
          const digits = val.replace(/\D+/g, '').slice(0, 8);
          if (digits) principalUpdate.npsn = digits;
        } else if (key.includes('nama sekolah') || key.includes('nama madrasah') || key === 'satuan pendidikan') {
          principalUpdate.namaSekolah = val;
        } else if (key.includes('jenjang') || key.includes('bentuk')) {
          principalUpdate.jenjang = inferJenjangFromString(val, defaultJenjang);
        } else if (key.includes('alamat')) {
          principalUpdate.alamatSekolah = val;
        } else if (key.includes('desa') || key.includes('kelurahan')) {
          principalUpdate.desaKelurahan = val;
        } else if (key.includes('kecamatan')) {
          principalUpdate.kecamatan = val;
        } else if (key.includes('kota') || key.includes('kabupaten')) {
          principalUpdate.kotaTempatCetak = val;
        } else if (key.includes('provinsi') || key.includes('propinsi')) {
          principalUpdate.provinsi = val;
        } else if (
          key.includes('nama kepala') ||
          key === 'kepala sekolah' ||
          key === 'kepala madrasah'
        ) {
          principalUpdate.namaKepalaSekolah = val;
        } else if (
          key.includes('nip kepala') ||
          key.includes('nik kepala') ||
          key.includes('nip kamad')
        ) {
          principalUpdate.nipKepalaSekolah = val;
        }
      }
    }

    // 2. Check Guru / PTK table
    const teacherHeaderIdx = findHeaderRowIndex(matrix, [
      'nama',
      'nip',
      'nik',
      'mapel',
      'mata pelajaran',
      'jabatan',
      'ptk',
      'guru',
    ]);
    const isTeacherSheet =
      lowerSheet.includes('guru') ||
      lowerSheet.includes('ptk') ||
      lowerSheet.includes('pendidik') ||
      (teacherHeaderIdx >= 0 &&
        (matrix[teacherHeaderIdx] ?? []).some((c) => {
          const h = normHeader(c);
          return h.includes('mapel') || h.includes('mata pelajaran') || h.includes('jabatan') || h.includes('bidang studi');
        }));

    if (isTeacherSheet && teacherHeaderIdx >= 0) {
      const headers = (matrix[teacherHeaderIdx] ?? []).map((c) => normHeader(c));
      const namaCol = findColumnIndex(headers, ['nama lengkap', 'nama guru', 'nama ptk', 'nama']);
      const nipCol = findColumnIndex(headers, ['nip nik', 'nip / nik', 'nip', 'nik', 'nuptk']);
      const jenjangCol = findColumnIndex(headers, ['jenjang', 'tingkat']);
      const faseCol = findColumnIndex(headers, ['fase']);
      const kelasCol = findColumnIndex(headers, ['kelas rombel', 'kelas', 'rombel', 'mengajar kelas']);
      const mapelCol = findColumnIndex(headers, [
        'mata pelajaran',
        'mapel',
        'bidang studi',
        'tugas mengajar',
      ]);
      const jabatanCol = findColumnIndex(headers, ['jabatan wali kelas', 'tugas tambahan', 'jabatan', 'wali kelas']);

      const kodeCol = findColumnIndex(headers, ['kode guru', 'kode']);
      const jtmCol = findColumnIndex(headers, ['jtm', 'jam tatap muka', 'beban jam']);

      if (namaCol >= 0) {
        for (let r = teacherHeaderIdx + 1; r < matrix.length && teachers.length < 200; r += 1) {
          const row = matrix[r] ?? [];
          const namaGuru = sanitizeExcelCell(row[namaCol]);
          if (!namaGuru || namaGuru.startsWith('[')) continue;
          const nikNip = nipCol >= 0 ? sanitizeExcelCell(row[nipCol]) : '';
          const jenjangVal =
            jenjangCol >= 0
              ? inferJenjangFromString(sanitizeExcelCell(row[jenjangCol]), principalUpdate.jenjang ?? defaultJenjang)
              : (principalUpdate.jenjang ?? defaultJenjang);
          const kelasRaw = kelasCol >= 0 ? sanitizeExcelCell(row[kelasCol]) : '';
          const faseRaw = faseCol >= 0 ? sanitizeExcelCell(row[faseCol]) : '';
          const resolvedFK = inferFaseAndKelasFromClassLabel(jenjangVal, kelasRaw, faseRaw);
          const rawMapel = mapelCol >= 0 ? sanitizeExcelCell(row[mapelCol]) : '';
          const fallbackMapel =
            getFlatSubjectOptions(jenjangVal, resolvedFK.fase)[0] ?? 'Pendidikan Pancasila';
          const jabatan = jabatanCol >= 0 ? sanitizeExcelCell(row[jabatanCol]) : '';
          const kodeGuru = kodeCol >= 0 ? sanitizeExcelCell(row[kodeCol]) : '';
          const rawJtm = jtmCol >= 0 ? Number(sanitizeExcelCell(row[jtmCol])) : 0;
          const jtm = Number.isFinite(rawJtm) && rawJtm > 0 ? Math.round(rawJtm) : undefined;

          if (
            jabatan.toLowerCase().includes('kepala sekolah') ||
            jabatan.toLowerCase().includes('kepala madrasah')
          ) {
            if (!principalUpdate.namaKepalaSekolah) {
              principalUpdate.namaKepalaSekolah = namaGuru;
            }
            if (!principalUpdate.nipKepalaSekolah && nikNip) {
              principalUpdate.nipKepalaSekolah = nikNip;
            }
          }

          teachers.push({
            id: `GURU-IMP-${teachers.length + 1}-${Date.now().toString(36).slice(-3).toUpperCase()}`,
            kodeGuru: kodeGuru || `G-${String(teachers.length + 1).padStart(2, '0')}`,
            namaGuru,
            nikNip: nikNip || '-',
            jenjang: jenjangVal,
            fase: resolvedFK.fase,
            kelas: resolvedFK.kelas,
            mataPelajaran: rawMapel || fallbackMapel,
            tugasTambahan: jabatan || undefined,
            jtm,
          });
        }
      }
      continue;
    }

    // 3. Check Siswa / Peserta Didik table
    const studentHeaderIdx = findHeaderRowIndex(matrix, [
      'nama',
      'nisn',
      'nis',
      'kelamin',
      'jk',
      'rombel',
      'kelas',
    ]);
    const isStudentSheet =
      lowerSheet.includes('siswa') ||
      lowerSheet.includes('pd') ||
      lowerSheet.includes('peserta') ||
      lowerSheet.includes('murid') ||
      lowerSheet.includes('rombel') ||
      (studentHeaderIdx >= 0 &&
        (matrix[studentHeaderIdx] ?? []).some((c) => {
          const h = normHeader(c);
          return h.includes('nisn') || h.includes('nama siswa') || h.includes('peserta didik');
        }));

    if (isStudentSheet && studentHeaderIdx >= 0) {
      const headers = (matrix[studentHeaderIdx] ?? []).map((c) => normHeader(c));
      const namaCol = findColumnIndex(headers, ['nama siswa', 'nama peserta didik', 'nama lengkap', 'nama']);
      const nisnCol = findColumnIndex(headers, ['nisn', 'nis', 'no induk']);
      const jkCol = findColumnIndex(headers, ['jenis kelamin', 'jk', 'l p', 'kelamin']);
      const rombelCol = findColumnIndex(headers, ['kelas rombel', 'rombel', 'kelas', 'rombongan belajar']);

      if (namaCol >= 0) {
        for (let r = studentHeaderIdx + 1; r < matrix.length && students.length < 1500; r += 1) {
          const row = matrix[r] ?? [];
          const namaSiswa = sanitizeExcelCell(row[namaCol]);
          if (!namaSiswa || namaSiswa.startsWith('[')) continue;
          const nisn = nisnCol >= 0 ? sanitizeExcelCell(row[nisnCol]) : '';
          const jkRaw = jkCol >= 0 ? sanitizeExcelCell(row[jkCol]).toUpperCase() : '';
          const jenisKelamin: 'L' | 'P' = jkRaw.startsWith('P') || jkRaw.includes('PEREMPUAN') ? 'P' : 'L';
          const kelasRombel =
            rombelCol >= 0 ? sanitizeExcelCell(row[rombelCol]) || 'Kelas 10' : 'Kelas 10';

          students.push({
            id: `PD-IMP-${students.length + 1}`,
            nisn: nisn || '-',
            namaSiswa,
            jenisKelamin,
            kelasRombel,
          });
        }
      }
    }
  }

  if (!principalUpdate.namaKepalaSekolah && teachers.length === 0 && students.length === 0) {
    warnings.push(
      'Tidak ada kolom standar Kepala Sekolah, Guru/PTK, atau Siswa/PD yang terbaca. Gunakan "Download Template Excel" sebagai acuan format.'
    );
  }

  const parts: string[] = [];
  if (principalUpdate.namaKepalaSekolah) {
    parts.push(`Kepala Sekolah (${principalUpdate.namaKepalaSekolah})`);
  }
  if (teachers.length > 0) {
    parts.push(`${teachers.length} Guru/PTK`);
  }
  if (students.length > 0) {
    parts.push(`${students.length} Siswa`);
  }

  const summaryText =
    parts.length > 0
      ? `Berhasil memetakan data Dapodik/EMIS: ${parts.join(', ')}.`
      : 'Impor Excel selesai, namun belum ditemukan data terstruktur yang dapat dipetakan.';

  return {
    principalUpdate,
    teachers,
    students,
    warnings,
    summaryText,
  };
}

export function downloadDapodikEmisTemplateExcel(): void {
  const wb = XLSX.utils.book_new();

  const profilRows = [
    ['Atribut Sekolah / Kepala Sekolah', 'Isian Data (Ganti kolom ini dengan data sekolah riil)'],
    ['NPSN', ''],
    ['Nama Sekolah / Madrasah', ''],
    ['Jenjang', 'SD / MI / SMP / MTs / SMA / MA / SMK'],
    ['Alamat Lengkap', ''],
    ['Desa / Kelurahan', ''],
    ['Kecamatan', ''],
    ['Kabupaten / Kota', ''],
    ['Provinsi', ''],
    ['Nama Kepala Sekolah', ''],
    ['NIP / NIK Kepala Sekolah', ''],
  ];
  const wsProfil = XLSX.utils.aoa_to_sheet(profilRows);
  XLSX.utils.book_append_sheet(wb, wsProfil, 'Profil & Kepala Sekolah');

  const guruRows = [
    ['No', 'Kode Guru', 'Nama Lengkap + Gelar', 'NIP / NIK', 'Jenjang', 'Fase', 'Kelas / Rombel', 'Mata Pelajaran', 'Jabatan / Wali Kelas', 'JTM'],
    ['1', 'G-01', '[Isi Nama Guru & Gelar]', '[Isi NIP/NIK]', 'SD', 'Fase A', 'Kelas 1A', 'Bahasa Indonesia', 'Wali Kelas 1A', '24'],
  ];
  const wsGuru = XLSX.utils.aoa_to_sheet(guruRows);
  XLSX.utils.book_append_sheet(wb, wsGuru, 'Data Guru (PTK)');

  const siswaRows = [
    ['No', 'NISN', 'Nama Siswa', 'Jenis Kelamin', 'Kelas / Rombel'],
    ['1', '[Isi NISN]', '[Isi Nama Lengkap Siswa]', 'L / P', 'Kelas 1A'],
  ];
  const wsSiswa = XLSX.utils.aoa_to_sheet(siswaRows);
  XLSX.utils.book_append_sheet(wb, wsSiswa, 'Data Siswa (PD)');

  XLSX.writeFile(wb, 'Template_Dapodik_EMIS_SIPADU.xlsx');
}
