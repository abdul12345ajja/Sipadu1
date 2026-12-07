import type { Jenjang, Semester } from '../types/perangkatAjar.ts';
import { isMadrasahJenjang } from '../utils/schoolGovernance.ts';

export const EFFECTIVE_WEEKS_PER_SEMESTER = 18;
export const EFFECTIVE_WEEKS_PER_YEAR = 36;

export interface CurriculumAllocationResult {
  jpPerMinggu: number;
  semesterEfektifMinggu: number;
  tahunEfektifMinggu: number;
  semesterJp: number;
  annualJp: number;
  ganjilJp: number;
  genapJp: number;
  menitPerJp: number;
  regulationRef: string;
}

function parseClassNumber(kelas: string, fase: string): number {
  const match = /\b(1[0-2]|[1-9])\b/.exec(kelas);
  if (match) return Number(match[1]);
  const f = fase.toLowerCase();
  if (f.includes('fase a')) return 1;
  if (f.includes('fase b')) return 4;
  if (f.includes('fase c')) return 5;
  if (f.includes('fase d')) return 7;
  if (f.includes('fase e')) return 10;
  if (f.includes('fase f')) return 11;
  return 1;
}

function getMenitPerJpByJenjang(jenjang: Jenjang): number {
  if (jenjang === 'PAUD') return 30;
  if (jenjang === 'SD' || jenjang === 'MI') return 35;
  if (jenjang === 'SMP' || jenjang === 'MTs') return 40;
  return 45;
}

export function resolveCurriculumAllocation(
  jenjang: Jenjang,
  fase: string,
  kelas: string,
  mataPelajaran: string,
  _semester: Semester = 'Ganjil'
): CurriculumAllocationResult {
  const norm = mataPelajaran.trim().toLowerCase().replace(/['’`]/g, '');
  const classNum = parseClassNumber(kelas, fase);
  const faseNorm = fase.toLowerCase();
  const isMadrasah = isMadrasahJenjang(jenjang);
  const regulationRef = isMadrasah
    ? 'KMA No. 450/2024 & KMA No. 1503/2025'
    : 'Permendikbudristek No. 12/2024 & Kepka BSKAP 046/H/KR/2025';

  let jpPerMinggu = 3;

  if (jenjang === 'PAUD' || faseNorm.includes('fondasi')) {
    jpPerMinggu = 6;
  } else if (jenjang === 'SD' || jenjang === 'MI') {
    if (norm.includes('bahasa indonesia')) {
      if (classNum === 1) jpPerMinggu = 6;
      else if (classNum === 2) jpPerMinggu = 7;
      else jpPerMinggu = 6;
    } else if (norm.includes('matematika')) {
      jpPerMinggu = classNum === 1 ? 4 : 5;
    } else if (norm.includes('pendidikan pancasila') || norm.includes('pancasila')) {
      jpPerMinggu = 4;
    } else if (norm.includes('ipas') || norm.includes('ilmu pengetahuan alam dan sosial')) {
      jpPerMinggu = 5;
    } else if (
      norm.includes("al-quran") ||
      norm.includes('al quran') ||
      norm.includes('quran hadis') ||
      norm.includes('akidah') ||
      norm.includes('fikih') ||
      norm.includes('sejarah kebudayaan islam') ||
      norm === 'ski' ||
      norm.includes('bahasa arab')
    ) {
      jpPerMinggu = 2;
    } else if (norm.includes('pendidikan agama') || norm.includes('agama')) {
      jpPerMinggu = 3;
    } else if (norm.includes('pjok') || norm.includes('jasmani')) {
      jpPerMinggu = 3;
    } else if (norm.includes('seni')) {
      jpPerMinggu = 3;
    } else if (norm.includes('bahasa inggris') || norm.includes('mulok') || norm.includes('muatan lokal') || norm.includes('koding')) {
      jpPerMinggu = 2;
    } else {
      jpPerMinggu = 3;
    }
  } else if (jenjang === 'SMP' || jenjang === 'MTs') {
    if (norm.includes('bahasa indonesia')) {
      jpPerMinggu = 5;
    } else if (norm.includes('matematika')) {
      jpPerMinggu = 4;
    } else if (norm === 'ipa' || norm.includes('ilmu pengetahuan alam')) {
      jpPerMinggu = 4;
    } else if (norm === 'ips' || norm.includes('ilmu pengetahuan sosial')) {
      jpPerMinggu = 3;
    } else if (norm.includes('bahasa inggris')) {
      jpPerMinggu = 3;
    } else if (norm.includes('bahasa arab') && jenjang === 'MTs') {
      jpPerMinggu = 3;
    } else if (
      norm.includes('pendidikan pancasila') ||
      norm.includes('pendidikan agama') ||
      norm.includes('pjok') ||
      norm.includes('jasmani') ||
      norm.includes('informatika') ||
      norm.includes('seni') ||
      norm.includes('prakarya') ||
      norm.includes('koding') ||
      norm.includes('quran') ||
      norm.includes('akidah') ||
      norm.includes('fikih') ||
      norm.includes('ski') ||
      norm.includes('sejarah kebudayaan islam') ||
      norm.includes('mulok') ||
      norm.includes('muatan lokal')
    ) {
      jpPerMinggu = 2;
    } else {
      jpPerMinggu = 3;
    }
  } else if (jenjang === 'SMK') {
    if (norm.includes('konsentrasi keahlian')) {
      jpPerMinggu = 18;
    } else if (norm.includes('dasar-dasar program keahlian') || norm.includes('dasar program')) {
      jpPerMinggu = 12;
    } else if (norm.includes('projek ipas') || norm.includes('ipas')) {
      jpPerMinggu = 6;
    } else if (norm.includes('projek kreatif') || norm.includes('kewirausahaan')) {
      jpPerMinggu = 5;
    } else if (
      norm.includes('matematika') ||
      norm.includes('bahasa inggris') ||
      norm.includes('bahasa indonesia')
    ) {
      jpPerMinggu = 3;
    } else if (
      norm.includes('informatika') &&
      classNum === 10
    ) {
      jpPerMinggu = 4;
    } else {
      jpPerMinggu = 2;
    }
  } else {
    // SMA / MA (Fase E = Kelas 10, Fase F = Kelas 11-12)
    const isFaseF = classNum >= 11 || faseNorm.includes('fase f');
    if (norm.includes('ipa terpadu')) {
      jpPerMinggu = 6;
    } else if (norm.includes('ips terpadu')) {
      jpPerMinggu = 8;
    } else if (
      norm.includes('tingkat lanjut') ||
      norm.includes('biologi') ||
      norm.includes('fisika') ||
      norm.includes('kimia') ||
      norm.includes('ekonomi') ||
      norm.includes('sosiologi') ||
      norm.includes('geografi') ||
      norm.includes('antropologi') ||
      norm.includes('ilmu tafsir') ||
      norm.includes('ilmu hadis') ||
      norm.includes('ushul fikih') ||
      norm.includes('koding') ||
      (norm.includes('informatika') && isFaseF)
    ) {
      jpPerMinggu = 5;
    } else if (norm.includes('matematika') || norm.includes('bahasa indonesia')) {
      jpPerMinggu = 3;
    } else if (norm.includes('bahasa arab') && jenjang === 'MA') {
      jpPerMinggu = 3;
    } else {
      jpPerMinggu = 2;
    }
  }

  const ganjilJp = jpPerMinggu * EFFECTIVE_WEEKS_PER_SEMESTER;
  const genapJp = jpPerMinggu * EFFECTIVE_WEEKS_PER_SEMESTER;
  const annualJp = jpPerMinggu * EFFECTIVE_WEEKS_PER_YEAR;

  return {
    jpPerMinggu,
    semesterEfektifMinggu: EFFECTIVE_WEEKS_PER_SEMESTER,
    tahunEfektifMinggu: EFFECTIVE_WEEKS_PER_YEAR,
    semesterJp: ganjilJp,
    annualJp,
    ganjilJp,
    genapJp,
    menitPerJp: getMenitPerJpByJenjang(jenjang),
    regulationRef,
  };
}
