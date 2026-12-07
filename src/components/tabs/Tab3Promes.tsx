import React from 'react';
import type { PromesBlockedWeek, Stage1Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { calculatePromesRowDistributionSum } from '../../utils/curriculum.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab3Props {
  input: TeacherInput;
  stage1: Stage1Output;
}

function getBlockedShortCode(kodeLabel: string): string {
  const norm = kodeLabel.trim().toLowerCase();
  if (norm === 'uts' || norm === 'sts') return 'UTS';
  if (norm === 'uas' || norm === 'sas' || norm === 'sat') return 'UAS';
  if (norm.includes('puasa') || norm.includes('ramadan')) return 'PSA';
  if (norm.includes('raya') || norm.includes('idulfitri')) return 'RYA';
  if (norm.includes('rapor') || norm === 'rpr') return 'RPR';
  if (norm.includes('smt') || norm.includes('lbr') || norm.includes('akhir')) return 'LBR';
  if (norm === 'ln') return 'LN';
  return kodeLabel.slice(0, 3).toUpperCase();
}

function getBlockedBadgeStyle(kodeLabel: string): string {
  const norm = kodeLabel.trim().toLowerCase();
  if (norm === 'uts' || norm === 'sts' || norm === 'uas' || norm === 'sas' || norm === 'sat') {
    return 'bg-indigo-50 text-indigo-900 font-bold';
  }
  if (norm.includes('rapor') || norm === 'rpr') {
    return 'bg-orange-50 text-orange-900 font-bold';
  }
  if (norm.includes('puasa') || norm.includes('raya') || norm.includes('idulfitri')) {
    return 'bg-rose-50 text-rose-900 font-bold';
  }
  return 'bg-amber-50 text-amber-900 font-bold';
}

export const Tab3Promes: React.FC<Tab3Props> = ({ input, stage1 }) => {
  const { promes } = stage1;
  const { perhitunganMinggu: hitung } = promes;

  const totalJPRows = promes.rows.reduce((sum, r) => sum + r.alokasiJP, 0);
  const nonEffectiveItems = promes.rincianWaktuTidakEfektif ?? [];
  const blockedWeeks = promes.mingguTerblokir ?? [];

  const blockedMap = new Map<string, PromesBlockedWeek>();
  for (const b of blockedWeeks) {
    blockedMap.set(`${b.bulan.trim().toLowerCase()}::${b.mingguKe}`, b);
  }

  const uniqueLegends = Array.from(
    new Map(
      blockedWeeks.map((b) => [getBlockedShortCode(b.kodeLabel), b.keterangan])
    ).entries()
  );

  const weekKeys = ['minggu1', 'minggu2', 'minggu3', 'minggu4', 'minggu5'] as const;

  return (
    <article className="a4-sheet">
      <DocumentHeader
        kodeDokumen="DOKUMEN 03 / PROMES"
        judulDokumen={`Program Semester (Promes) Semester ${promes.semesterAktif}`}
        input={input}
      />

      <section className="mb-6">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Perhitungan Pekan Efektif &amp; Minggu Tidak Efektif Semester {promes.semesterAktif}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-3 text-xs">
          <div className="border border-slate-200 rounded-md p-2.5 bg-slate-50">
            <span className="text-slate-500 block">Minggu Kalender</span>
            <span className="font-bold font-mono tabular-nums text-base text-slate-900">
              {hitung.jumlahMingguKalender} Mg
            </span>
          </div>
          <div className="border border-slate-200 rounded-md p-2.5 bg-slate-50">
            <span className="text-slate-500 block">Tidak Efektif</span>
            <span className="font-bold font-mono tabular-nums text-base text-amber-700">
              {hitung.mingguTidakEfektif} Mg
            </span>
          </div>
          <div className="border border-slate-200 rounded-md p-2.5 bg-slate-50">
            <span className="text-slate-500 block">Minggu Efektif</span>
            <span className="font-bold font-mono tabular-nums text-base text-emerald-700">
              {hitung.mingguEfektif} Mg
            </span>
          </div>
          <div className="border border-slate-200 rounded-md p-2.5 bg-slate-50">
            <span className="text-slate-500 block">Rata-Rata JP/Pekan</span>
            <span className="font-bold font-mono tabular-nums text-base text-slate-900">
              {hitung.jpPerMinggu} JP
            </span>
          </div>
          <div className="border border-slate-200 rounded-md p-2.5 bg-slate-50">
            <span className="text-slate-500 block">Total JP Efektif</span>
            <span className="font-bold font-mono tabular-nums text-base text-blue-900">
              {hitung.totalJPEfektif} JP
            </span>
          </div>
        </div>

        {nonEffectiveItems.length > 0 ? (
          <div className="overflow-x-auto mb-2">
            <table className="doc-table text-xs">
              <thead>
                <tr>
                  <th className="w-[6%] text-center">No</th>
                  <th className="w-[46%]">Rincian Kegiatan Tidak Efektif (Libur / Asesmen / Rapor)</th>
                  <th className="w-[34%]">Bulan &amp; Pekan Terjadwal</th>
                  <th className="w-[14%] text-right">Jumlah Minggu</th>
                </tr>
              </thead>
              <tbody>
                {nonEffectiveItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="text-center font-mono tabular-nums">{idx + 1}</td>
                    <td className="font-medium text-slate-900">{item.kegiatan}</td>
                    <td className="text-slate-700">{item.bulanMinggu}</td>
                    <td className="text-right font-mono font-semibold text-amber-800 tabular-nums">
                      {item.jumlahMinggu} Mg
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={3} className="text-right">
                    Total Minggu Tidak Efektif ({hitung.jumlahMingguKalender} Slot Pekan −{' '}
                    {hitung.mingguTidakEfektif} Pekan Tidak Efektif = {hitung.mingguEfektif} Pekan
                    Efektif)
                  </td>
                  <td className="text-right font-mono tabular-nums text-amber-800">
                    {hitung.mingguTidakEfektif} Mg
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Rincian Minggu Tidak Efektif:</span>{' '}
            {hitung.rincianTidakEfektif}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          B. Matriks Distribusi Jam Pelajaran 6 Bulan Penuh ({promes.bulanList.join(' – ')})
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table text-[10px]">
            <thead>
              <tr>
                <th rowSpan={2} className="w-[8%] align-middle px-1.5 py-1.5">
                  Kode TP
                </th>
                <th rowSpan={2} className="w-[20%] align-middle px-1.5 py-1.5">
                  TP / Materi Pokok
                </th>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1 py-1.5">
                  JP
                </th>
                {promes.bulanList.map((bulan) => (
                  <th key={bulan} colSpan={5} className="text-center px-0.5 py-1">
                    {bulan.slice(0, 3)}
                  </th>
                ))}
              </tr>
              <tr>
                {promes.bulanList.map((bulan) =>
                  [1, 2, 3, 4, 5].map((mg) => {
                    const blocked = blockedMap.get(`${bulan.toLowerCase()}::${mg}`);
                    return (
                      <th
                        key={`${bulan}-${mg}`}
                        title={
                          blocked
                            ? `${blocked.kodeLabel}: ${blocked.keterangan}`
                            : `${bulan} Minggu ${mg} (Efektif)`
                        }
                        className={`text-center px-0.5 py-0.5 font-mono text-[9px] ${
                          blocked ? getBlockedBadgeStyle(blocked.kodeLabel) : ''
                        }`}
                      >
                        {mg}
                      </th>
                    );
                  })
                )}
              </tr>
            </thead>
            <tbody>
              {promes.rows.map((row, rowIdx) => {
                const distributed = calculatePromesRowDistributionSum(row);
                return (
                  <tr key={`${row.kodeTP}-${rowIdx}`}>
                    <td className="font-mono font-semibold text-blue-900 tabular-nums whitespace-nowrap px-1.5 py-1.5">
                      {row.kodeTP}
                    </td>
                    <td className="text-slate-800 px-1.5 py-1.5">{row.tpDanMateri}</td>
                    <td
                      className="text-center font-mono font-bold tabular-nums px-1 py-1.5"
                      title={`Terdistribusi: ${distributed} JP`}
                    >
                      {row.alokasiJP}
                    </td>
                    {promes.bulanList.map((bulan) => {
                      const bDist = row.distribusiBulan.find(
                        (d) => d.bulan.toLowerCase() === bulan.toLowerCase()
                      );
                      return weekKeys.map((wkKey, mIdx) => {
                        const mingguKe = mIdx + 1;
                        const val = bDist ? bDist[wkKey] : 0;
                        const blocked = blockedMap.get(`${bulan.toLowerCase()}::${mingguKe}`);
                        if (blocked) {
                          return (
                            <td
                              key={`${row.kodeTP}-${bulan}-${mingguKe}`}
                              title={`${blocked.kodeLabel}: ${blocked.keterangan}`}
                              className={`text-center px-0.5 py-1.5 font-mono text-[8px] ${getBlockedBadgeStyle(
                                blocked.kodeLabel
                              )}`}
                            >
                              {getBlockedShortCode(blocked.kodeLabel)}
                            </td>
                          );
                        }
                        const isUhCell =
                          row.uhMinggu &&
                          row.uhMinggu.bulan.toLowerCase() === bulan.toLowerCase() &&
                          row.uhMinggu.mingguKe === mingguKe;

                        if (isUhCell) {
                          return (
                            <td
                              key={`${row.kodeTP}-${bulan}-${mingguKe}`}
                              title={`Pembelajaran ${val} JP + Ulangan Harian (UH) ${row.kodeTP}`}
                              className="text-center px-0.5 py-1.5 font-mono tabular-nums bg-emerald-50 font-bold text-emerald-900 text-[9px]"
                            >
                              {val > 0 ? `${val}·UH` : 'UH'}
                            </td>
                          );
                        }

                        return (
                          <td
                            key={`${row.kodeTP}-${bulan}-${mingguKe}`}
                            className={`text-center px-0.5 py-1.5 font-mono tabular-nums ${
                              val > 0
                                ? 'bg-blue-50 font-semibold text-blue-900'
                                : 'text-slate-300'
                            }`}
                          >
                            {val > 0 ? val : '—'}
                          </td>
                        );
                      });
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-900">
                <td colSpan={2} className="text-right px-2 py-1.5">
                  Total JP / Status Pekan ({promes.bulanList.length * 5} Kolom)
                </td>
                <td className="text-center font-mono tabular-nums px-1 py-1.5 text-blue-900">
                  {totalJPRows}
                </td>
                {promes.bulanList.map((bulan) =>
                  weekKeys.map((wkKey, mIdx) => {
                    const mingguKe = mIdx + 1;
                    const blocked = blockedMap.get(`${bulan.toLowerCase()}::${mingguKe}`);
                    if (blocked) {
                      return (
                        <td
                          key={`sum-${bulan}-${mingguKe}`}
                          title={`${blocked.kodeLabel}: ${blocked.keterangan}`}
                          className={`text-center px-0.5 py-1 font-mono text-[8px] ${getBlockedBadgeStyle(
                            blocked.kodeLabel
                          )}`}
                        >
                          {getBlockedShortCode(blocked.kodeLabel)}
                        </td>
                      );
                    }
                    const colSum = promes.rows.reduce((sum, r) => {
                      const d = r.distribusiBulan.find(
                        (item) => item.bulan.toLowerCase() === bulan.toLowerCase()
                      );
                      return sum + (d ? d[wkKey] : 0);
                    }, 0);
                    return (
                      <td
                        key={`sum-${bulan}-${mingguKe}`}
                        className="text-center px-0.5 py-1 font-mono text-[9px] bg-blue-50/70 text-blue-900 tabular-nums"
                      >
                        {colSum}
                      </td>
                    );
                  })
                )}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Color-Coded Legend */}
        <div className="mt-3 border border-slate-200 rounded-md bg-slate-50/70 p-3 text-[11px] text-slate-700 space-y-1.5">
          <p className="font-bold text-slate-900">Keterangan Status Pekan (30 Pekan Semester):</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 font-mono font-bold text-blue-900 text-[10px]">
                Angka JP
              </span>
              <span>Pekan Belajar Efektif</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono font-bold text-emerald-900 text-[10px]">
                UH
              </span>
              <span>Ulangan Harian Akhir Bab/TP</span>
            </span>
            {uniqueLegends.map(([code, desc]) => (
              <span key={code} className="inline-flex items-center gap-1.5">
                <span
                  className={`inline-block px-1.5 py-0.5 rounded border border-slate-200 font-mono text-[10px] ${getBlockedBadgeStyle(
                    code
                  )}`}
                >
                  {code}
                </span>
                <span>{desc}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
