import type {
  ATPRow,
  AnalisisButirSiswaRow,
  EkstrakurikulerInput,
  Jenjang,
  JurnalMengajarRow,
  KKTPTPRow,
  KokurikulerInput,
  ModelPembelajaran,
  ModulAjarData,
  PresensiSiswaRow,
  PromesBlockedWeek,
  PromesBulanDistribusi,
  PromesRow,
  ProtaRow,
  RekapSiswaRow,
  Semester,
  SiswaEntry,
  Stage1Output,
  Stage2Output,
  TeacherInput,
} from '../types/perangkatAjar.ts';
import { supportsWakasek } from './schoolGovernance.ts';

export interface FaseKelasGroup {
  fase: string;
  label: string;
  kelasList: string[];
}

export const KURIKULUM_MAP: Record<Jenjang, FaseKelasGroup[]> = {
  PAUD: [
    {
      fase: 'Fase Fondasi',
      label: 'Fase Fondasi (PAUD / TK)',
      kelasList: ['Kelompok Bermain (KB)', 'TK A (Usia 4–5 Tahun)', 'TK B (Usia 5–6 Tahun)'],
    },
  ],
  SD: [
    { fase: 'Fase A', label: 'Fase A (Kelas 1–2 SD)', kelasList: ['Kelas 1', 'Kelas 2'] },
    { fase: 'Fase B', label: 'Fase B (Kelas 3–4 SD)', kelasList: ['Kelas 3', 'Kelas 4'] },
    { fase: 'Fase C', label: 'Fase C (Kelas 5–6 SD)', kelasList: ['Kelas 5', 'Kelas 6'] },
  ],
  MI: [
    { fase: 'Fase A', label: 'Fase A (Kelas 1–2 MI)', kelasList: ['Kelas 1', 'Kelas 2'] },
    { fase: 'Fase B', label: 'Fase B (Kelas 3–4 MI)', kelasList: ['Kelas 3', 'Kelas 4'] },
    { fase: 'Fase C', label: 'Fase C (Kelas 5–6 MI)', kelasList: ['Kelas 5', 'Kelas 6'] },
  ],
  SMP: [
    { fase: 'Fase D', label: 'Fase D (Kelas 7–9 SMP)', kelasList: ['Kelas 7', 'Kelas 8', 'Kelas 9'] },
  ],
  MTs: [
    { fase: 'Fase D', label: 'Fase D (Kelas 7–9 MTs)', kelasList: ['Kelas 7', 'Kelas 8', 'Kelas 9'] },
  ],
  SMA: [
    { fase: 'Fase E', label: 'Fase E (Kelas 10 SMA)', kelasList: ['Kelas 10'] },
    { fase: 'Fase F', label: 'Fase F (Kelas 11–12 SMA)', kelasList: ['Kelas 11', 'Kelas 12'] },
  ],
  MA: [
    { fase: 'Fase E', label: 'Fase E (Kelas 10 MA)', kelasList: ['Kelas 10'] },
    { fase: 'Fase F', label: 'Fase F (Kelas 11–12 MA)', kelasList: ['Kelas 11', 'Kelas 12'] },
  ],
  SMK: [
    { fase: 'Fase E', label: 'Fase E (Kelas 10 SMK)', kelasList: ['Kelas 10'] },
    { fase: 'Fase F', label: 'Fase F (Kelas 11–12 SMK)', kelasList: ['Kelas 11', 'Kelas 12'] },
  ],
};

export const MODEL_PEMBELAJARAN_OPTIONS: ModelPembelajaran[] = [
  'Problem Based Learning (PBL)',
  'Project Based Learning (PjBL)',
  'Discovery Learning',
  'Inquiry Learning',
  'Cooperative Learning',
];

const BULAN_INDONESIA = [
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

export function getFaseOptionsByJenjang(jenjang: Jenjang): FaseKelasGroup[] {
  return KURIKULUM_MAP[jenjang] ?? KURIKULUM_MAP.SMA;
}

export function resolveFaseDanKelas(
  jenjang: Jenjang,
  currentFase?: string,
  currentKelas?: string
): { fase: string; kelas: string } {
  const groups = getFaseOptionsByJenjang(jenjang);
  const matchedGroup = groups.find((g) => g.fase === currentFase) ?? groups[0];
  const matchedKelas =
    currentKelas && matchedGroup.kelasList.includes(currentKelas)
      ? currentKelas
      : matchedGroup.kelasList[0];

  return {
    fase: matchedGroup.fase,
    kelas: matchedKelas,
  };
}

export function getBulanBySemester(semester: Semester): string[] {
  if (semester === 'Ganjil') {
    return ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  }
  return ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];
}

export function getDefaultMenitPerJP(jenjang: Jenjang): number {
  switch (jenjang) {
    case 'PAUD':
      return 30;
    case 'SD':
    case 'MI':
      return 35;
    case 'SMP':
    case 'MTs':
      return 40;
    case 'SMA':
    case 'MA':
    case 'SMK':
      return 45;
  }
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof TeacherInput, string>>;
}

export function validateTeacherInput(input: TeacherInput): ValidationResult {
  const errors: Partial<Record<keyof TeacherInput, string>> = {};

  if (!input.namaGuru.trim()) {
    errors.namaGuru = 'Nama penyusun/guru wajib diisi.';
  }
  if (!input.satuanPendidikan.trim()) {
    errors.satuanPendidikan = 'Nama satuan pendidikan wajib diisi.';
  }
  if (!input.tahunAjaran.trim()) {
    errors.tahunAjaran = 'Tahun ajaran wajib diisi.';
  }
  if (!input.mataPelajaran.trim()) {
    errors.mataPelajaran = 'Mata pelajaran wajib diisi.';
  }
  if (!Number.isFinite(input.totalJP) || input.totalJP < 2 || input.totalJP > 300) {
    errors.totalJP = 'Total alokasi waktu harus antara 2 hingga 300 JP per semester.';
  }
  if (!Number.isFinite(input.menitPerJP) || input.menitPerJP < 15 || input.menitPerJP > 90) {
    errors.menitPerJP = 'Durasi per JP harus antara 15 hingga 90 menit.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculateProtaTotals(rows: ProtaRow[]): {
  ganjil: number;
  genap: number;
  tahunan: number;
} {
  let ganjil = 0;
  let genap = 0;
  for (const row of rows) {
    const jp = Number.isFinite(row.alokasiJP) ? row.alokasiJP : 0;
    if (row.semester === 'Ganjil') {
      ganjil += jp;
    } else {
      genap += jp;
    }
  }
  return {
    ganjil,
    genap,
    tahunan: ganjil + genap,
  };
}

export function calculatePromesRowDistributionSum(row: PromesRow): number {
  return row.distribusiBulan.reduce(
    (sum, b) => sum + b.minggu1 + b.minggu2 + b.minggu3 + b.minggu4 + b.minggu5,
    0
  );
}

export function getActiveSemesterAtp(
  stage1: Pick<Stage1Output, 'atp'>,
  semester: Semester
): ATPRow[] {
  const matched = stage1.atp.filter((tp) => tp.semester === semester);
  return matched.length > 0 ? matched : stage1.atp;
}

export function getModulAjarList(
  stage2: Pick<Stage2Output, 'modulAjar' | 'modulAjarList'>
): ModulAjarData[] {
  if (stage2.modulAjarList && stage2.modulAjarList.length > 0) {
    return stage2.modulAjarList;
  }
  return stage2.modulAjar ? [stage2.modulAjar] : [];
}

export function enforcePromesEffectiveWeeks(
  rows: PromesRow[],
  bulanList: string[],
  mingguTerblokir?: PromesBlockedWeek[]
): PromesRow[] {
  const blockedSet = new Set(
    (mingguTerblokir ?? []).map((b) => `${b.bulan.trim().toLowerCase()}::${b.mingguKe}`)
  );

  const weekKeys: Array<keyof Omit<PromesBulanDistribusi, 'bulan'>> = [
    'minggu1',
    'minggu2',
    'minggu3',
    'minggu4',
    'minggu5',
  ];

  return rows.map((row) => {
    const monthMap = new Map(row.distribusiBulan.map((d) => [d.bulan.trim().toLowerCase(), d]));
    let removedJP = 0;

    const aligned: PromesBulanDistribusi[] = bulanList.map((bulan) => {
      const existing = monthMap.get(bulan.toLowerCase());
      const entry: PromesBulanDistribusi = existing
        ? {
            bulan,
            minggu1: Math.max(0, existing.minggu1 || 0),
            minggu2: Math.max(0, existing.minggu2 || 0),
            minggu3: Math.max(0, existing.minggu3 || 0),
            minggu4: Math.max(0, existing.minggu4 || 0),
            minggu5: Math.max(0, existing.minggu5 || 0),
          }
        : { bulan, minggu1: 0, minggu2: 0, minggu3: 0, minggu4: 0, minggu5: 0 };

      weekKeys.forEach((wkKey, idx) => {
        if (blockedSet.has(`${bulan.toLowerCase()}::${idx + 1}`)) {
          removedJP += entry[wkKey];
          entry[wkKey] = 0;
        }
      });

      return entry;
    });

    if (removedJP > 0) {
      // Re-allocate removed JP onto active unblocked weeks (prefer weeks already holding JP, then unblocked week 1..4)
      const candidates: Array<{ distIdx: number; wkKey: keyof Omit<PromesBulanDistribusi, 'bulan'>; hasJP: boolean }> = [];
      aligned.forEach((dist, distIdx) => {
        weekKeys.forEach((wkKey, idx) => {
          if (idx === 4 && dist[wkKey] === 0) return; // prefer weeks 1-4 unless week 5 already active
          if (!blockedSet.has(`${dist.bulan.toLowerCase()}::${idx + 1}`)) {
            candidates.push({ distIdx, wkKey, hasJP: dist[wkKey] > 0 });
          }
        });
      });

      const activeCandidates = candidates.filter((c) => c.hasJP);
      const targetPool = activeCandidates.length > 0 ? activeCandidates : candidates;

      if (targetPool.length > 0) {
        let idx = 0;
        while (removedJP > 0) {
          const target = targetPool[idx % targetPool.length];
          aligned[target.distIdx][target.wkKey] += 1;
          removedJP -= 1;
          idx += 1;
        }
      }
    }

    return {
      ...row,
      distribusiBulan: aligned,
    };
  });
}

export function balanceActiveSemesterAtpJP(
  atp: ATPRow[],
  protaRows: ProtaRow[],
  activeSemester: Semester,
  targetTotalJP: number
): { atp: ATPRow[]; protaRows: ProtaRow[] } {
  const safeTarget = Math.max(2, Math.round(targetTotalJP));
  const activeIndices: number[] = [];
  atp.forEach((row, idx) => {
    if (row.semester === activeSemester) activeIndices.push(idx);
  });
  if (activeIndices.length === 0) {
    atp.forEach((_, idx) => activeIndices.push(idx));
  }
  if (activeIndices.length === 0) {
    return { atp, protaRows };
  }

  const nextAtp = atp.map((row) => ({ ...row }));
  const rawWeights = activeIndices.map((idx) => Math.max(2, Math.round(nextAtp[idx].alokasiJP || 2)));
  const currentSum = rawWeights.reduce((acc, v) => acc + v, 0);

  if (currentSum !== safeTarget) {
    // Proportional integer rounding with minimum 2 JP per TP when target allows
    const minEach = safeTarget >= activeIndices.length * 2 ? 2 : 1;
    let allocated = 0;
    const assigned = rawWeights.map((w, i) => {
      if (i === rawWeights.length - 1) {
        return Math.max(minEach, safeTarget - allocated);
      }
      const share = Math.max(minEach, Math.round((w / currentSum) * safeTarget));
      allocated += share;
      return share;
    });

    // Adjust final delta strictly to match safeTarget
    let diff = safeTarget - assigned.reduce((acc, v) => acc + v, 0);
    let cursor = assigned.length - 1;
    let guard = 0;
    while (diff !== 0 && guard < 1000) {
      if (diff > 0) {
        assigned[cursor] += 1;
        diff -= 1;
      } else if (assigned[cursor] > minEach) {
        assigned[cursor] -= 1;
        diff += 1;
      }
      cursor = (cursor - 1 + assigned.length) % assigned.length;
      guard += 1;
    }

    activeIndices.forEach((idx, i) => {
      nextAtp[idx].alokasiJP = assigned[i];
    });
  } else {
    activeIndices.forEach((idx, i) => {
      nextAtp[idx].alokasiJP = rawWeights[i];
    });
  }

  const jpByKode = new Map(
    activeIndices.map((idx) => [nextAtp[idx].kodeTP.trim(), nextAtp[idx].alokasiJP])
  );
  const nextProta = protaRows.map((p) => {
    if (p.semester !== activeSemester) return p;
    const matchedJP = jpByKode.get(p.kodeTP.trim());
    return matchedJP !== undefined ? { ...p, alokasiJP: matchedJP } : p;
  });

  return { atp: nextAtp, protaRows: nextProta };
}

function getDefaultBlockedWeeksForSemester(semester: Semester): PromesBlockedWeek[] {
  if (semester === 'Ganjil') {
    return [
      { bulan: 'Juli', mingguKe: 1, kodeLabel: 'Libur Smt', keterangan: 'Libur Akhir Tahun Ajaran / Kenaikan Kelas' },
      { bulan: 'Juli', mingguKe: 5, kodeLabel: 'LN', keterangan: 'Masa Pengenalan Lingkungan & Penyesuaian Pekan Kalender' },
      { bulan: 'Agustus', mingguKe: 3, kodeLabel: 'LN', keterangan: 'Libur Nasional HUT Kemerdekaan RI & Hari Besar' },
      { bulan: 'Agustus', mingguKe: 5, kodeLabel: 'LN', keterangan: 'Penyesuaian Pekan 5 & Peringatan Hari Besar' },
      { bulan: 'September', mingguKe: 4, kodeLabel: 'UTS', keterangan: 'Sumatif Tengah Semester (STS / UTS) Ganjil' },
      { bulan: 'Oktober', mingguKe: 5, kodeLabel: 'LN', keterangan: 'Peringatan Hari Sumpah Pemuda & Penyesuaian Pekan 5' },
      { bulan: 'November', mingguKe: 5, kodeLabel: 'LN', keterangan: 'Peringatan Hari Guru Nasional & Penyesuaian Pekan 5' },
      { bulan: 'Desember', mingguKe: 1, kodeLabel: 'UAS', keterangan: 'Sumatif Akhir Semester (SAS / UAS) Ganjil' },
      { bulan: 'Desember', mingguKe: 2, kodeLabel: 'UAS', keterangan: 'Susulan, Remidi & Verifikasi Nilai Sumatif Akhir Semester' },
      { bulan: 'Desember', mingguKe: 3, kodeLabel: 'Rapor', keterangan: 'Pengolahan Nilai & Pembagian Rapor Semester Ganjil' },
      { bulan: 'Desember', mingguKe: 4, kodeLabel: 'Libur Smt', keterangan: 'Libur Akhir Semester Ganjil' },
      { bulan: 'Desember', mingguKe: 5, kodeLabel: 'Libur Smt', keterangan: 'Libur Akhir Semester Ganjil' },
    ];
  }

  return [
    { bulan: 'Januari', mingguKe: 1, kodeLabel: 'LN', keterangan: 'Libur Tahun Baru Masehi & Persiapan Semester Genap' },
    { bulan: 'Februari', mingguKe: 4, kodeLabel: 'Libur Puasa', keterangan: 'Libur Awal Ramadan / Puasa' },
    { bulan: 'Februari', mingguKe: 5, kodeLabel: 'LN', keterangan: 'Penyesuaian Pekan Kalender Bulan Februari (4 Pekan Efektif)' },
    { bulan: 'Maret', mingguKe: 2, kodeLabel: 'UTS', keterangan: 'Sumatif Tengah Semester (STS / UTS) Genap' },
    { bulan: 'Maret', mingguKe: 4, kodeLabel: 'Libur Raya', keterangan: 'Libur Hari Raya Idulfitri' },
    { bulan: 'Maret', mingguKe: 5, kodeLabel: 'Libur Raya', keterangan: 'Cuti Bersama Hari Raya Idulfitri' },
    { bulan: 'Mei', mingguKe: 1, kodeLabel: 'LN', keterangan: 'Libur Hari Buruh Nasional & Peringatan Hardiknas' },
    { bulan: 'Juni', mingguKe: 1, kodeLabel: 'UAS', keterangan: 'Sumatif Akhir Semester / Asesmen Akhir Tahun (SAT / UAS)' },
    { bulan: 'Juni', mingguKe: 2, kodeLabel: 'UAS', keterangan: 'Susulan, Remidi & Verifikasi Nilai Sumatif Akhir Tahun' },
    { bulan: 'Juni', mingguKe: 3, kodeLabel: 'Rapor', keterangan: 'Pengolahan Nilai & Pembagian Rapor Kenaikan Kelas' },
    { bulan: 'Juni', mingguKe: 4, kodeLabel: 'Libur Smt', keterangan: 'Libur Akhir Tahun Ajaran / Kenaikan Kelas' },
    { bulan: 'Juni', mingguKe: 5, kodeLabel: 'Libur Smt', keterangan: 'Libur Akhir Tahun Ajaran / Kenaikan Kelas' },
  ];
}

export function buildNormalizedFullCalendarPromes(
  activeAtp: ATPRow[],
  semester: Semester,
  totalJP: number,
  _rawPromes?: Partial<Stage1Output['promes']>
): Stage1Output['promes'] {
  const bulanList = getBulanBySemester(semester);
  const blockedWeeks = getDefaultBlockedWeeksForSemester(semester);
  const blockedMap = new Map(
    blockedWeeks.map((b) => [`${b.bulan.toLowerCase()}::${b.mingguKe}`, b])
  );

  const weekKeys: Array<keyof Omit<PromesBulanDistribusi, 'bulan'>> = [
    'minggu1',
    'minggu2',
    'minggu3',
    'minggu4',
    'minggu5',
  ];

  // Build ordered list of all 18 effective calendar slots across the 6 months
  const effectiveSlots: Array<{ bulan: string; bulanIdx: number; mingguKe: 1 | 2 | 3 | 4 | 5; wkKey: keyof Omit<PromesBulanDistribusi, 'bulan'> }> = [];
  bulanList.forEach((bulan, bulanIdx) => {
    weekKeys.forEach((wkKey, wIdx) => {
      const mingguKe = (wIdx + 1) as 1 | 2 | 3 | 4 | 5;
      if (!blockedMap.has(`${bulan.toLowerCase()}::${mingguKe}`)) {
        effectiveSlots.push({ bulan, bulanIdx, mingguKe, wkKey });
      }
    });
  });

  const safeAtp =
    activeAtp.length > 0
      ? activeAtp
      : [
          {
            kodeTP: 'TP.1',
            rumusanTP: 'Menguasai capaian pembelajaran semester aktif',
            iktp: ['Memahami konsep utama'],
            lingkupMateri: 'Materi Utama Semester',
            alokasiJP: Math.max(2, Math.round(totalJP)),
            semester,
          },
        ];

  const totalEffectiveWeeks = effectiveSlots.length;
  const totalAtpJP = safeAtp.reduce((acc, tp) => acc + Math.max(1, Math.round(tp.alokasiJP)), 0);

  // Allocate effective slots sequentially across all TPs (minimum 1 slot per TP when slots >= TPs)
  const slotCounts = new Array<number>(safeAtp.length).fill(1);
  if (totalEffectiveWeeks >= safeAtp.length) {
    let remainingSlots = totalEffectiveWeeks - safeAtp.length;
    const extraShares = safeAtp.map((tp) =>
      Math.floor(((Math.max(1, tp.alokasiJP) / totalAtpJP) * remainingSlots))
    );
    extraShares.forEach((extra, i) => {
      slotCounts[i] += extra;
      remainingSlots -= extra;
    });
    let idx = 0;
    while (remainingSlots > 0) {
      slotCounts[idx % safeAtp.length] += 1;
      remainingSlots -= 1;
      idx += 1;
    }
  }

  let slotCursor = 0;
  const rows: PromesRow[] = safeAtp.map((tp, tpIdx) => {
    const dist: PromesBulanDistribusi[] = bulanList.map((bulan) => ({
      bulan,
      minggu1: 0,
      minggu2: 0,
      minggu3: 0,
      minggu4: 0,
      minggu5: 0,
    }));

    const assignedSlots =
      totalEffectiveWeeks >= safeAtp.length
        ? effectiveSlots.slice(slotCursor, slotCursor + slotCounts[tpIdx])
        : [effectiveSlots[tpIdx % effectiveSlots.length]];
    slotCursor += slotCounts[tpIdx];

    const tpJP = Math.max(1, Math.round(tp.alokasiJP));
    const basePerSlot = Math.floor(tpJP / assignedSlots.length);
    let rem = tpJP % assignedSlots.length;

    assignedSlots.forEach((slot) => {
      const add = basePerSlot + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
      dist[slot.bulanIdx][slot.wkKey] += add;
    });

    const lastSlot = assignedSlots[assignedSlots.length - 1];

    const tpSummary = (tp.rumusanTP || '').trim();
    return {
      kodeTP: tp.kodeTP,
      tpDanMateri: tpSummary ? `${tp.lingkupMateri} — ${tpSummary}` : tp.lingkupMateri,
      alokasiJP: tpJP,
      distribusiBulan: dist,
      uhMinggu: lastSlot ? { bulan: lastSlot.bulan, mingguKe: lastSlot.mingguKe } : undefined,
    };
  });

  // Group blocked weeks cleanly for Section A (rincianWaktuTidakEfektif)
  const groupedBlocked = new Map<string, { jumlahMinggu: number; refs: string[] }>();
  blockedWeeks.forEach((b) => {
    const label = `${b.kodeLabel} — ${b.keterangan.trim()}`;
    const existing = groupedBlocked.get(label) ?? { jumlahMinggu: 0, refs: [] };
    existing.jumlahMinggu += 1;
    existing.refs.push(`${b.bulan.slice(0, 3)} Mg ${b.mingguKe}`);
    groupedBlocked.set(label, existing);
  });

  const rincianWaktuTidakEfektif = Array.from(groupedBlocked.entries()).map(
    ([kegiatan, info]) => ({
      kegiatan,
      jumlahMinggu: info.jumlahMinggu,
      bulanMinggu: info.refs.join(', '),
    })
  );

  const actualEffectiveJP = rows.reduce((acc, r) => acc + r.alokasiJP, 0);
  const jpPerMinggu = totalEffectiveWeeks > 0 ? Math.round((actualEffectiveJP / totalEffectiveWeeks) * 10) / 10 : 0;

  return {
    semesterAktif: semester,
    bulanList,
    perhitunganMinggu: {
      jumlahMingguKalender: bulanList.length * 5,
      mingguTidakEfektif: blockedWeeks.length,
      rincianTidakEfektif: rincianWaktuTidakEfektif.map((r) => `${r.kegiatan} (${r.jumlahMinggu} Mg)`).join('; '),
      mingguEfektif: totalEffectiveWeeks,
      jpPerMinggu,
      totalJPEfektif: actualEffectiveJP,
    },
    rincianWaktuTidakEfektif,
    mingguTerblokir: blockedWeeks,
    rows,
  };
}

export function calculateNilaiRapor(
  nilaiFormatifPerTP: Record<string, number>,
  sumatifLingkupMateri: number,
  sumatifAkhirSemester: number
): number {
  const formatifValues = Object.values(nilaiFormatifPerTP).filter((v) => Number.isFinite(v));
  const avgFormatif =
    formatifValues.length > 0
      ? formatifValues.reduce((acc, v) => acc + v, 0) / formatifValues.length
      : sumatifLingkupMateri;

  // Bobot Kurikulum Merdeka proporsional: 40% Formatif + 30% Sumatif LM + 30% Sumatif Akhir Semester
  const total = avgFormatif * 0.4 + sumatifLingkupMateri * 0.3 + sumatifAkhirSemester * 0.3;
  return Math.round(total);
}

export function determineKKTPPredicate(nilai: number, batasTuntas = 75): string {
  if (nilai >= 90) return 'Sangat Berkembang (A)';
  if (nilai >= batasTuntas) return 'Tuntas / Berkembang Sesuai Harapan (B)';
  if (nilai >= 60) return 'Cukup / Perlu Pendampingan (C)';
  return 'Perlu Bimbingan Khusus (D)';
}

export function formatNipLine(nip?: string): string {
  const clean = (nip ?? '').trim();
  return clean ? `NIP. ${clean}` : 'NIP. ........................................';
}

export function formatKepalaSekolahDisplay(namaKepalaSekolah?: string): string {
  const clean = (namaKepalaSekolah ?? '').trim();
  return clean || '........................................';
}

export function formatTanggalIndonesia(dateStr?: string): string {
  const trimmed = (dateStr ?? '').trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!isoMatch) {
    return trimmed || '.................... 2026';
  }
  const year = Number(isoMatch[1]);
  const monthIdx = Number(isoMatch[2]) - 1;
  const day = Number(isoMatch[3]);
  const monthName = BULAN_INDONESIA[monthIdx];
  if (!monthName || day < 1 || day > 31) {
    return '.................... 2026';
  }
  return `${day} ${monthName} ${year}`;
}

export function formatTempatTanggal(kota?: string, tanggal?: string): string {
  const kotaClean = (kota ?? '').trim() || '....................';
  const tanggalClean = formatTanggalIndonesia(tanggal);
  return `${kotaClean}, ${tanggalClean}`;
}

export function generateStudentTemplateCsv(): string {
  const rows = [
    ['No', 'NISN', 'Nama Siswa', 'Jenis Kelamin'],
    ['1', '0081234501', 'Ahmad Fauzan Pratama', 'L'],
    ['2', '0081234502', 'Aulia Rahmawati', 'P'],
    ['3', '0081234503', 'Bagus Saputra', 'L'],
    ['4', '0081234504', 'Citra Dewi Lestari', 'P'],
    ['5', '0081234505', 'Dimas Aditya Nugroho', 'L'],
  ];
  return rows.map((r) => r.join(',')).join('\n');
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function sanitizeCellText(raw: string): string {
  // Remove leading formula characters to keep imported data safe
  return raw.replace(/^['=+@-]+/, '').trim();
}

export function parseStudentCsv(rawText: string): {
  students: SiswaEntry[];
  warnings: string[];
} {
  const warnings: string[] = [];
  const normalized = rawText.replace(/^\uFEFF/, '').trim();
  if (!normalized) {
    return { students: [], warnings: ['File CSV kosong atau tidak berisi data siswa.'] };
  }

  const lines = normalized
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { students: [], warnings: ['Tidak ada baris data yang ditemukan.'] };
  }

  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ';' : ',';

  const firstCells = splitCsvLine(firstLine, delimiter).map((c) => c.toLowerCase());
  const hasHeader = firstCells.some(
    (c) =>
      c.includes('nama') ||
      c.includes('nisn') ||
      c === 'no' ||
      c === 'nomor' ||
      c.includes('kelamin')
  );

  let namaIdx = -1;
  let nisnIdx = -1;
  let jkIdx = -1;

  if (hasHeader) {
    firstCells.forEach((col, idx) => {
      if (namaIdx === -1 && col.includes('nama')) namaIdx = idx;
      else if (nisnIdx === -1 && col.includes('nisn')) nisnIdx = idx;
      else if (jkIdx === -1 && (col.includes('kelamin') || col === 'jk' || col === 'l/p')) {
        jkIdx = idx;
      }
    });
  }

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const students: SiswaEntry[] = [];

  for (const line of dataLines) {
    const cells = splitCsvLine(line, delimiter);
    let nama = '';
    let nisn = '';
    let jk = '';

    if (hasHeader && namaIdx >= 0) {
      nama = sanitizeCellText(cells[namaIdx] ?? '');
      nisn = nisnIdx >= 0 ? sanitizeCellText(cells[nisnIdx] ?? '') : '';
      jk = jkIdx >= 0 ? sanitizeCellText(cells[jkIdx] ?? '') : '';
    } else if (cells.length === 1) {
      nama = sanitizeCellText(cells[0] ?? '');
    } else if (cells.length === 2) {
      const firstIsNum = /^\d+$/.test(cells[0] ?? '');
      nama = sanitizeCellText(firstIsNum ? (cells[1] ?? '') : (cells[0] ?? ''));
      jk = !firstIsNum ? sanitizeCellText(cells[1] ?? '') : '';
    } else if (cells.length === 3) {
      nisn = sanitizeCellText(cells[1] ?? '');
      nama = sanitizeCellText(cells[2] ?? '');
    } else {
      nisn = sanitizeCellText(cells[1] ?? '');
      nama = sanitizeCellText(cells[2] ?? '');
      jk = sanitizeCellText(cells[3] ?? '');
    }

    if (!nama) continue;
    if (students.length >= 100) {
      warnings.push('Daftar siswa dibatasi maksimal 100 siswa per kelas agar dokumen tetap rapi.');
      break;
    }

    const jkNormalized = jk.toUpperCase();
    const cleanJk =
      jkNormalized.startsWith('L')
        ? 'L'
        : jkNormalized.startsWith('P')
          ? 'P'
          : jk || undefined;

    students.push({
      no: students.length + 1,
      nisn: nisn || undefined,
      namaSiswa: nama,
      jenisKelamin: cleanJk,
    });
  }

  if (students.length === 0) {
    warnings.push(
      'Tidak ada nama siswa valid yang terbaca. Pastikan kolom "Nama Siswa" terisi.'
    );
  }

  return { students, warnings };
}

export function mergeDaftarSiswaIntoRekap(
  baseRows: RekapSiswaRow[],
  daftarSiswa: SiswaEntry[] | undefined,
  kodeTPHeaders: string[],
  batasTuntas: number
): RekapSiswaRow[] {
  if (!daftarSiswa || daftarSiswa.length === 0) {
    return baseRows;
  }

  const baseByName = new Map(
    baseRows.map((row) => [(row.namaSiswa || '').trim().toLowerCase(), row])
  );

  return daftarSiswa.map((siswa, idx) => {
    const cleanName = (siswa.namaSiswa || '').trim();
    const matched = baseByName.get(cleanName.toLowerCase());
    if (matched) {
      return {
        ...matched,
        no: idx + 1,
        nisn: siswa.nisn ?? matched.nisn,
        jenisKelamin: siswa.jenisKelamin ?? matched.jenisKelamin,
      };
    }

    const template = baseRows.length > 0 ? baseRows[idx % baseRows.length] : undefined;
    const nilaiFormatifPerTP: Record<string, number> = {};
    for (let t = 0; t < kodeTPHeaders.length; t += 1) {
      const kode = kodeTPHeaders[t];
      const baseVal = template?.nilaiFormatifPerTP[kode];
      nilaiFormatifPerTP[kode] =
        typeof baseVal === 'number' && Number.isFinite(baseVal)
          ? baseVal
          : 78 + ((idx * 3 + t * 2) % 16);
    }

    const sumLM =
      template?.sumatifLingkupMateri ?? 76 + ((idx * 5) % 18);
    const sas =
      template?.sumatifAkhirSemester ?? 77 + ((idx * 4) % 18);
    const nilaiRapor = calculateNilaiRapor(nilaiFormatifPerTP, sumLM, sas);

    return {
      no: idx + 1,
      nisn: siswa.nisn,
      namaSiswa: siswa.namaSiswa,
      jenisKelamin: siswa.jenisKelamin,
      nilaiFormatifPerTP,
      sumatifLingkupMateri: sumLM,
      sumatifAkhirSemester: sas,
      nilaiRapor,
      predikatKKTP: determineKKTPPredicate(nilaiRapor, batasTuntas),
    };
  });
}

export const INITIAL_EMPTY_INPUT: TeacherInput = {
  namaGuru: '',
  nipGuru: '',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  kotaPembuatan: '',
  tanggalPembuatan: new Date().toISOString().slice(0, 10),
  satuanPendidikan: '',
  tahunAjaran: '2025/2026',
  semester: 'Ganjil',
  jenjang: 'SMA',
  fase: 'Fase E',
  kelas: 'Kelas 10',
  mataPelajaran: '',
  cpUtama: '',
  cpFileName: '',
  tpOpsional: '',
  totalJP: 36,
  menitPerJP: 45,
  modelPembelajaran: 'Problem Based Learning (PBL)',
  kondisiKelas: '',
  daftarSiswa: [],
};

export const SAMPLE_TEACHER_INPUT: TeacherInput = {
  namaGuru: 'Dra. Siti Aminah, M.Pd.',
  nipGuru: '19800412 200604 2 015',
  namaKepalaSekolah: 'Dr. H. Ahmad Fauzi, M.Pd.',
  nipKepalaSekolah: '19720817 199802 1 003',
  kotaPembuatan: 'Bandung',
  tanggalPembuatan: '2026-12-02',
  satuanPendidikan: 'SMA Negeri 4 Nusantara',
  tahunAjaran: '2025/2026',
  semester: 'Ganjil',
  jenjang: 'SMA',
  fase: 'Fase F',
  kelas: 'Kelas 11',
  mataPelajaran: 'Biologi',
  cpUtama: '',
  cpFileName: '',
  tpOpsional: '',
  totalJP: 36,
  menitPerJP: 45,
  modelPembelajaran: 'Problem Based Learning (PBL)',
  kondisiKelas:
    '32 peserta didik dengan gaya belajar campuran (visual, auditori, kinestetik), tersedia proyektor LCD, jaringan internet sekolah, serta lingkungan kebun sekolah untuk observasi keanekaragaman hayati dan ekosistem.',
  daftarSiswa: [
    { no: 1, nisn: '0081234501', namaSiswa: 'Ahmad Fauzan Pratama', jenisKelamin: 'L' },
    { no: 2, nisn: '0081234502', namaSiswa: 'Aulia Rahmawati', jenisKelamin: 'P' },
    { no: 3, nisn: '0081234503', namaSiswa: 'Bagus Saputra', jenisKelamin: 'L' },
    { no: 4, nisn: '0081234504', namaSiswa: 'Citra Dewi Lestari', jenisKelamin: 'P' },
    { no: 5, nisn: '0081234505', namaSiswa: 'Dimas Aditya Nugroho', jenisKelamin: 'L' },
  ],
};

// ==========================================
// MODE 1 TABS 10-13 DETERMINISTIC SYNC HELPERS
// ==========================================

export function buildDefaultKktpDetailRows(atp: ATPRow[]): KKTPTPRow[] {
  return (atp ?? []).map((tp) => {
    const materi = tp.lingkupMateri || tp.rumusanTP;
    return {
      kodeTP: tp.kodeTP,
      rumusanTP: tp.rumusanTP,
      lingkupMateri: tp.lingkupMateri,
      semester: tp.semester,
      indikatorKetercapaian:
        (tp.iktp ?? []).slice(0, 2).join('; ') || `Menguasai konsep inti ${materi}`,
      interval0_60: `Belum mampu menjelaskan konsep dasar ${materi}; memerlukan bimbingan dan remedial menyeluruh.`,
      interval61_75: `Memahami sebagian konsep ${materi} namun masih keliru pada aplikasi/analisis; remedial pada bagian tertentu.`,
      interval76_88: `Sudah tuntas menguasai ${materi} secara akurat dan mampu menyelesaikan tugas sesuai prosedur.`,
      interval89_100: `Menguasai ${materi} sangat baik, mampu menalar kritis & mengaitkan konteks nyata; siap pengayaan.`,
    };
  });
}

export function buildJurnalMengajarFromPromes(
  stage1: Pick<Stage1Output, 'atp' | 'promes'>,
  semester: Semester,
  aiSummaries?: Array<{
    kodeTP: string;
    ringkasanKegiatan: string;
    catatanRefleksiKelas: string;
  }>
): JurnalMengajarRow[] {
  const activeAtp = getActiveSemesterAtp(stage1, semester);
  const promesRows = stage1.promes?.rows ?? [];
  const summaryMap = new Map(
    (aiSummaries ?? []).map((item) => [item.kodeTP.trim().toLowerCase(), item])
  );
  const weekKeys: Array<keyof Omit<PromesBulanDistribusi, 'bulan'>> = [
    'minggu1',
    'minggu2',
    'minggu3',
    'minggu4',
    'minggu5',
  ];

  const rows: JurnalMengajarRow[] = [];
  let pertemuanCounter = 1;

  for (const pRow of promesRows) {
    const matchedTp = activeAtp.find(
      (t) => t.kodeTP.trim().toLowerCase() === pRow.kodeTP.trim().toLowerCase()
    );
    const aiInfo = summaryMap.get(pRow.kodeTP.trim().toLowerCase());
    const labelMateri = matchedTp
      ? `${matchedTp.kodeTP} — ${matchedTp.lingkupMateri}`
      : pRow.kodeTP;

    for (const dist of pRow.distribusiBulan ?? []) {
      weekKeys.forEach((wk, wkIdx) => {
        const jp = dist[wk];
        if (jp > 0) {
          rows.push({
            no: rows.length + 1,
            hariTanggal: `${dist.bulan} (Mg ke-${wkIdx + 1})`,
            jamKe: jp === 1 ? '1' : `1–${jp}`,
            pertemuanKe: pertemuanCounter,
            kodeTPLingkupMateri: labelMateri,
            ringkasanKegiatan:
              aiInfo?.ringkasanKegiatan ||
              `Pembelajaran mendalam (Memahami, Mengaplikasi, Merefleksi) materi ${matchedTp?.lingkupMateri || pRow.tpDanMateri} (${jp} JP).`,
            absensiRingkas: 'H: ... / S: ... / I: ... / A: ...',
            catatanRefleksiKelas:
              aiInfo?.catatanRefleksiKelas ||
              'Pembelajaran berjalan kondusif; peserta didik aktif mengikuti diskusi kelompok.',
          });
          pertemuanCounter += 1;
        }
      });
    }
  }

  if (rows.length === 0) {
    activeAtp.forEach((tp, idx) => {
      rows.push({
        no: idx + 1,
        hariTanggal: `Pekan Efektif ${idx + 1}`,
        jamKe: `1–${Math.max(2, Math.min(4, tp.alokasiJP))}`,
        pertemuanKe: idx + 1,
        kodeTPLingkupMateri: `${tp.kodeTP} — ${tp.lingkupMateri}`,
        ringkasanKegiatan: `Eksplorasi konsep dan praktik aplikasi materi ${tp.lingkupMateri}.`,
        absensiRingkas: 'H: ... / S: ... / I: ... / A: ...',
        catatanRefleksiKelas: 'Target indikator tercapai sesuai alokasi jam pelajaran.',
      });
    });
  }

  return rows;
}

export function buildPresensiFromDaftarSiswa(
  daftarSiswa: SiswaEntry[] | undefined,
  rekapFallback: RekapSiswaRow[],
  jumlahPertemuan: number
): PresensiSiswaRow[] {
  const safeMeetings = Math.max(8, Math.min(18, Math.round(jumlahPertemuan || 14)));
  const sourceList: Array<{ no: number; nisn?: string; namaSiswa: string; jenisKelamin?: string }> =
    daftarSiswa && daftarSiswa.length > 0
      ? daftarSiswa
      : rekapFallback.map((r, i) => ({
          no: i + 1,
          nisn: r.nisn,
          namaSiswa: r.namaSiswa,
          jenisKelamin: r.jenisKelamin,
        }));

  return sourceList.map((s, idx) => {
    const sakit = idx % 5 === 2 ? 1 : 0;
    const izin = idx % 7 === 4 ? 1 : 0;
    const alpa = 0;
    const hadir = Math.max(0, safeMeetings - sakit - izin - alpa);
    const pct = Math.round((hadir / safeMeetings) * 100);
    return {
      no: idx + 1,
      nisn: s.nisn,
      namaSiswa: s.namaSiswa,
      jenisKelamin: s.jenisKelamin,
      hadirCount: hadir,
      sakitCount: sakit,
      izinCount: izin,
      alpaCount: alpa,
      persentaseKehadiran: pct,
    };
  });
}

export function buildAnalisisButirFromSiswaAndKKTP(
  daftarSiswa: SiswaEntry[] | undefined,
  rekapFallback: RekapSiswaRow[],
  jumlahSoal = 10,
  batasKKTPPersen = 76
): {
  rekapSiswa: AnalisisButirSiswaRow[];
  ketuntasanKlasikalPersen: number;
  dayaSerapRataRataPersen: number;
} {
  const countSoal = Math.max(5, Math.min(10, jumlahSoal));
  const skorPerItemMax = 10;
  const skorMaksimal = countSoal * skorPerItemMax;

  const sourceList: Array<{
    no: number;
    nisn?: string;
    namaSiswa: string;
    baseScore?: number;
  }> =
    daftarSiswa && daftarSiswa.length > 0
      ? daftarSiswa.map((s, idx) => ({
          no: idx + 1,
          nisn: s.nisn,
          namaSiswa: s.namaSiswa,
          baseScore: rekapFallback[idx]?.nilaiRapor,
        }))
      : rekapFallback.map((r, idx) => ({
          no: idx + 1,
          nisn: r.nisn,
          namaSiswa: r.namaSiswa,
          baseScore: r.nilaiRapor,
        }));

  const rekapSiswa: AnalisisButirSiswaRow[] = sourceList.map((s, idx) => {
    const targetPct =
      typeof s.baseScore === 'number' && Number.isFinite(s.baseScore)
        ? Math.max(55, Math.min(98, s.baseScore))
        : idx % 4 === 3
          ? 68
          : 78 + ((idx * 5) % 20);

    const skorPerSoal = Array.from({ length: countSoal }, (_, qIdx) => {
      const seed = (idx * 7 + qIdx * 3) % 10;
      if (targetPct < 75 && seed >= 6) return 4;
      if (targetPct < 85 && seed === 8) return 6;
      if (seed === 9) return 8;
      return 10;
    });
    const skorPerolehan = skorPerSoal.reduce((a, b) => a + b, 0);
    const persentaseTercapai = Math.round((skorPerolehan / skorMaksimal) * 100);
    return {
      no: idx + 1,
      nisn: s.nisn,
      namaSiswa: s.namaSiswa,
      skorPerSoal,
      skorPerolehan,
      skorMaksimal,
      persentaseTercapai,
      statusKetuntasan: persentaseTercapai >= batasKKTPPersen ? 'Tuntas' : 'Belum Tuntas',
    };
  });

  const tuntasCount = rekapSiswa.filter((r) => r.statusKetuntasan === 'Tuntas').length;
  const ketuntasanKlasikalPersen =
    rekapSiswa.length > 0 ? Math.round((tuntasCount / rekapSiswa.length) * 100) : 0;
  const dayaSerapRataRataPersen =
    rekapSiswa.length > 0
      ? Math.round(
          rekapSiswa.reduce((sum, r) => sum + r.persentaseTercapai, 0) / rekapSiswa.length
        )
      : 0;

  return {
    rekapSiswa,
    ketuntasanKlasikalPersen,
    dayaSerapRataRataPersen,
  };
}

// ==========================================
// MODE 2: KOKURIKULER P5 / P5RA CONFIG
// ==========================================

export const TEMA_PROJEK_P5_OPTIONS: string[] = [
  'Gaya Hidup Berkelanjutan',
  'Kearifan Lokal',
  'Bhinneka Tunggal Ika',
  'Bangunlah Jiwa dan Raganya',
  'Suara Demokrasi',
  'Rekayasa dan Teknologi',
  'Kewirausahaan',
  'Kebekerjaan (Khusus SMK/MAK)',
];

export const INITIAL_KOKURIKULER_INPUT: KokurikulerInput = {
  namaKoordinator: '',
  nipKoordinator: '',
  timFasilitator: '',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  kotaPembuatan: '',
  tanggalPembuatan: new Date().toISOString().slice(0, 10),
  satuanPendidikan: '',
  tahunAjaran: '2025/2026',
  semester: 'Ganjil',
  jenjang: 'SMA',
  fase: 'Fase E',
  kelas: 'Kelas 10',
  temaProjek: 'Gaya Hidup Berkelanjutan',
  topikProjek: '',
  totalJPProjek: 90,
  mapelKolaborasi: '',
  kondisiSekolah: '',
  daftarSiswa: [],
};

export const SAMPLE_KOKURIKULER_INPUT: KokurikulerInput = {
  namaKoordinator: 'Dra. Siti Aminah, M.Pd.',
  nipKoordinator: '19800412 200604 2 015',
  timFasilitator: 'Guru Biologi, Pendidikan Pancasila, Informatika, Bahasa Indonesia, Seni Rupa',
  namaKepalaSekolah: 'Dr. H. Ahmad Fauzi, M.Pd.',
  nipKepalaSekolah: '19720817 199802 1 003',
  kotaPembuatan: 'Bandung',
  tanggalPembuatan: '2026-12-02',
  satuanPendidikan: 'SMA Negeri 4 Nusantara',
  tahunAjaran: '2025/2026',
  semester: 'Ganjil',
  jenjang: 'SMA',
  fase: 'Fase E',
  kelas: 'Kelas 10',
  temaProjek: 'Gaya Hidup Berkelanjutan',
  topikProjek: 'Sekolah Nol Sampah Plastik: Inovasi Bank Sampah Digital & Eco-Enzyme',
  totalJPProjek: 96,
  mapelKolaborasi: 'Biologi, Kimia, Informatika, Bahasa Indonesia, Pendidikan Pancasila',
  kondisiSekolah:
    'Tersedia taman sekolah, kantin sehat, akses internet, dan bank sampah sederhana yang siap dikembangkan siswa.',
  daftarSiswa: SAMPLE_TEACHER_INPUT.daftarSiswa,
};

export function validateKokurikulerInput(input: KokurikulerInput): {
  valid: boolean;
  errors: Partial<Record<keyof KokurikulerInput, string>>;
} {
  const errors: Partial<Record<keyof KokurikulerInput, string>> = {};
  if (!input.namaKoordinator.trim()) {
    errors.namaKoordinator = 'Nama koordinator/fasilitator wajib diisi.';
  }
  if (!input.satuanPendidikan.trim()) {
    errors.satuanPendidikan = 'Nama satuan pendidikan wajib diisi.';
  }
  if (!input.tahunAjaran.trim()) {
    errors.tahunAjaran = 'Tahun ajaran wajib diisi.';
  }
  if (!input.temaProjek.trim()) {
    errors.temaProjek = 'Tema utama projek wajib dipilih atau diisi.';
  }
  if (!input.topikProjek.trim()) {
    errors.topikProjek = 'Topik spesifik projek wajib diisi.';
  }
  if (!input.mapelKolaborasi.trim()) {
    errors.mapelKolaborasi = 'Mata pelajaran terintegrasi/kolaborasi wajib diisi.';
  }
  if (!Number.isFinite(input.totalJPProjek) || input.totalJPProjek < 10 || input.totalJPProjek > 400) {
    errors.totalJPProjek = 'Total alokasi JP Projek antara 10 hingga 400 JP.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

// ==========================================
// MODE 3: PROGRAM TAHUNAN EKSTRAKURIKULER CONFIG
// ==========================================

export const JENIS_EKSTRAKURIKULER_OPTIONS: string[] = [
  'Pramuka (Wajib / Reguler)',
  'PMR (Palang Merah Remaja)',
  'Paskibra',
  'Rohis / Tahfiz Al-Qur’an & Hadis',
  'Olahraga (Futsal / Bola Voli / Basket)',
  'Seni Tari / Musik / Teater',
  'KSN / KSM / Olimpiade Sains',
  'English Club / Debat Bahasa',
  'Karya Ilmiah Remaja (KIR) & Robotik',
  'Lainnya (Ketik Manual...)',
];

export const INITIAL_EKSTRAKURIKULER_INPUT: EkstrakurikulerInput = {
  jenisEkstrakurikuler: 'Pramuka (Wajib / Reguler)',
  namaEkstrakurikuler: 'Gerakan Pramuka Gugus Depan',
  namaPembina: '',
  nipPembina: '',
  namaWakaKesiswaan: '',
  nipWakaKesiswaan: '',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  satuanPendidikan: '',
  tahunAjaran: '2025/2026',
  jenjang: 'SMA',
  kotaPembuatan: '',
  tanggalPembuatan: new Date().toISOString().slice(0, 10),
  jadwalLatihan: 'Setiap Hari Jumat, Pukul 14.30 – 16.30 WIB',
  targetPeserta: 'Peserta Didik Kelas X dan XI',
  estimasiAnggota: 40,
  daftarSiswa: [],
};

export const SAMPLE_EKSTRAKURIKULER_INPUT: EkstrakurikulerInput = {
  jenisEkstrakurikuler: 'Karya Ilmiah Remaja (KIR) & Robotik',
  namaEkstrakurikuler: 'Karya Ilmiah Remaja (KIR) & Riset Pelajar',
  namaPembina: 'Dra. Siti Aminah, M.Pd.',
  nipPembina: '19800412 200604 2 015',
  namaWakaKesiswaan: 'Budi Santoso, S.Pd., M.M.',
  nipWakaKesiswaan: '19780514 200501 1 008',
  namaKepalaSekolah: 'Dr. H. Ahmad Fauzi, M.Pd.',
  nipKepalaSekolah: '19720817 199802 1 003',
  satuanPendidikan: 'SMA Negeri 4 Nusantara',
  tahunAjaran: '2025/2026',
  jenjang: 'SMA',
  kotaPembuatan: 'Bandung',
  tanggalPembuatan: '2026-12-02',
  jadwalLatihan: 'Setiap Hari Rabu & Jumat, Pukul 15.00 – 17.00 WIB',
  targetPeserta: 'Peserta Didik Kelas X, XI, dan XII yang berminat pada riset & inovasi sains',
  estimasiAnggota: 36,
  daftarSiswa: SAMPLE_TEACHER_INPUT.daftarSiswa,
};

export function validateEkstrakurikulerInput(input: EkstrakurikulerInput): {
  valid: boolean;
  errors: Partial<Record<keyof EkstrakurikulerInput, string>>;
} {
  const errors: Partial<Record<keyof EkstrakurikulerInput, string>> = {};
  if (!input.namaEkstrakurikuler.trim()) {
    errors.namaEkstrakurikuler = 'Nama kegiatan ekstrakurikuler wajib diisi.';
  }
  if (!input.namaPembina.trim()) {
    errors.namaPembina = 'Nama pembina ekstrakurikuler wajib diisi.';
  }
  if (supportsWakasek(input.jenjang) && !input.namaWakaKesiswaan.trim()) {
    errors.namaWakaKesiswaan = 'Nama Waka Bidang Kesiswaan wajib diisi.';
  }
  if (!input.satuanPendidikan.trim()) {
    errors.satuanPendidikan = 'Nama satuan pendidikan wajib diisi.';
  }
  if (!input.tahunAjaran.trim()) {
    errors.tahunAjaran = 'Tahun ajaran wajib diisi.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

