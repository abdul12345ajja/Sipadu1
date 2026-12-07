import React, { useMemo } from 'react';
import type { Stage3Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { mergeDaftarSiswaIntoRekap } from '../../utils/curriculum.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';

interface Tab8Props {
  input: TeacherInput;
  stage3: Stage3Output;
}

export const Tab8PenilaianRapor: React.FC<Tab8Props> = ({ input, stage3 }) => {
  const { penilaianRapor } = stage3;

  const displayedSiswa = useMemo(
    () =>
      mergeDaftarSiswaIntoRekap(
        penilaianRapor.contohRekapSiswa,
        input.daftarSiswa,
        penilaianRapor.kodeTPHeaders,
        penilaianRapor.kktpInfo.batasTuntasMinimal || 75
      ),
    [
      penilaianRapor.contohRekapSiswa,
      penilaianRapor.kodeTPHeaders,
      penilaianRapor.kktpInfo.batasTuntasMinimal,
      input.daftarSiswa,
    ]
  );

  const hasCustomRoster = Boolean(input.daftarSiswa && input.daftarSiswa.length > 0);
  const showNisn = displayedSiswa.some((s) => Boolean(s.nisn));
  const showJk = displayedSiswa.some((s) => Boolean(s.jenisKelamin));

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 08 / PENILAIAN & RAPOR"
        judulDokumen={`Format Rekap Penilaian KKTP & Bank Deskripsi Rapor`}
        input={input}
      />

      {/* Interval KKTP */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) — Batas Tuntas:{' '}
          <span className="font-mono tabular-nums text-blue-900">
            {penilaianRapor.kktpInfo.batasTuntasMinimal}
          </span>
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[18%]">Rentang Nilai</th>
                <th className="w-[32%]">Predikat / Kategori</th>
                <th className="w-[50%]">Tindak Lanjut Pembelajaran</th>
              </tr>
            </thead>
            <tbody>
              {penilaianRapor.kktpInfo.skalaInterval.map((sk, idx) => (
                <tr key={idx}>
                  <td className="font-mono font-semibold tabular-nums">{sk.rentang}</td>
                  <td className="font-semibold text-slate-900">{sk.predikat}</td>
                  <td className="text-slate-700">{sk.tindakLanjut}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rekap Nilai Siswa */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <h2 className="text-sm font-bold text-slate-900">
            B. Format Rekap Nilai Formatif, Sumatif & Nilai Rapor
          </h2>
          {hasCustomRoster && (
            <span className="text-[11px] font-medium text-blue-900">
              Disinkronkan dari Daftar Siswa ({displayedSiswa.length} siswa)
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="doc-table text-[11px]">
            <thead>
              <tr>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1.5">
                  No
                </th>
                {showNisn && (
                  <th rowSpan={2} className="w-[11%] align-middle px-1.5">
                    NISN
                  </th>
                )}
                <th rowSpan={2} className="w-[18%] align-middle px-2">
                  Nama Peserta Didik
                </th>
                {showJk && (
                  <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                    L/P
                  </th>
                )}
                <th colSpan={penilaianRapor.kodeTPHeaders.length} className="text-center px-1.5">
                  Nilai Formatif per TP
                </th>
                <th rowSpan={2} className="w-[8%] text-center align-middle px-1.5">
                  Sum. LM
                </th>
                <th rowSpan={2} className="w-[7%] text-center align-middle px-1.5">
                  SAS
                </th>
                <th rowSpan={2} className="w-[8%] text-center align-middle px-1.5">
                  Rapor
                </th>
                <th rowSpan={2} className="w-[20%] align-middle px-2">
                  Status KKTP
                </th>
              </tr>
              <tr>
                {(penilaianRapor.kodeTPHeaders ?? []).map((kode, kIdx) => (
                  <th key={`${kode}-${kIdx}`} className="text-center font-mono text-[10px] px-1">
                    {kode}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayedSiswa.map((siswa, sIdx) => {
                const isTuntas =
                  siswa.nilaiRapor >= (penilaianRapor.kktpInfo?.batasTuntasMinimal || 75);
                return (
                  <tr key={`${siswa.no}-${siswa.namaSiswa}-${sIdx}`}>
                    <td className="text-center font-mono tabular-nums px-1.5">{siswa.no}</td>
                    {showNisn && (
                      <td className="font-mono text-[10px] text-slate-600 px-1.5">
                        {siswa.nisn || '-'}
                      </td>
                    )}
                    <td className="font-medium text-slate-900 px-2">{siswa.namaSiswa}</td>
                    {showJk && (
                      <td className="text-center font-mono text-slate-700 px-1">
                        {siswa.jenisKelamin || '-'}
                      </td>
                    )}
                    {(penilaianRapor.kodeTPHeaders ?? []).map((kode, kIdx) => (
                      <td key={`${kode}-${kIdx}`} className="text-center font-mono tabular-nums px-1">
                        {siswa.nilaiFormatifPerTP[kode] ?? '-'}
                      </td>
                    ))}
                    <td className="text-center font-mono tabular-nums px-1.5">
                      {siswa.sumatifLingkupMateri}
                    </td>
                    <td className="text-center font-mono tabular-nums px-1.5">
                      {siswa.sumatifAkhirSemester}
                    </td>
                    <td className="text-center font-mono font-bold tabular-nums text-blue-900 px-1.5">
                      {siswa.nilaiRapor}
                    </td>
                    <td
                      className={`text-[11px] font-semibold px-2 ${
                        isTuntas ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {siswa.predikatKKTP}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          * Rumus Nilai Rapor: 40% Rata-rata Formatif TP + 30% Sumatif Lingkup Materi + 30% Sumatif
          Akhir Semester (SAS).
        </p>
      </section>

      {/* Bank Deskripsi Rapor */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          C. Bank Deskripsi Rapor Kurikulum Merdeka (Otomatis dari TP)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[12%]">Kode TP</th>
                <th className="w-[28%]">Rumusan Tujuan Pembelajaran</th>
                <th className="w-[30%]">Deskripsi Capaian Tertinggi</th>
                <th className="w-[30%]">Deskripsi Perlu Bimbingan</th>
              </tr>
            </thead>
            <tbody>
              {(penilaianRapor.bankDeskripsiRapor ?? []).map((item, idx) => (
                <tr key={`${item.kodeTP}-${idx}`}>
                  <td className="font-mono font-semibold text-blue-900 tabular-nums">
                    {item.kodeTP}
                  </td>
                  <td className="text-slate-800">{item.rumusanTP}</td>
                  <td className="text-slate-800 bg-emerald-50/40">
                    {item.deskripsiCapaianTertinggi}
                  </td>
                  <td className="text-slate-800 bg-amber-50/40">
                    {item.deskripsiPerluBimbingan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rekap Daftar Hadir / Absensi Siswa */}
      <section className="print-avoid-break">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          D. Format Daftar Hadir &amp; Rekapitulasi Absensi Peserta Didik
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table text-[11px]">
            <thead>
              <tr>
                <th className="w-[5%] text-center">No</th>
                {showNisn && <th className="w-[14%]">NISN</th>}
                <th className="w-[30%]">Nama Peserta Didik</th>
                {showJk && <th className="w-[6%] text-center">L/P</th>}
                <th className="w-[10%] text-center">Hadir (H)</th>
                <th className="w-[9%] text-center">Sakit (S)</th>
                <th className="w-[9%] text-center">Izin (I)</th>
                <th className="w-[9%] text-center">Alpha (A)</th>
                <th className="w-[18%]">Catatan Ketidakhadiran</th>
              </tr>
            </thead>
            <tbody>
              {displayedSiswa.map((siswa, sIdx) => (
                <tr key={`abs-${siswa.no}-${siswa.namaSiswa}-${sIdx}`}>
                  <td className="text-center font-mono tabular-nums">{siswa.no}</td>
                  {showNisn && (
                    <td className="font-mono text-[10px] text-slate-600">{siswa.nisn || '-'}</td>
                  )}
                  <td className="font-medium text-slate-900">{siswa.namaSiswa}</td>
                  {showJk && (
                    <td className="text-center font-mono text-slate-700">
                      {siswa.jenisKelamin || '-'}
                    </td>
                  )}
                  <td className="text-center text-slate-400">......</td>
                  <td className="text-center text-slate-400">......</td>
                  <td className="text-center text-slate-400">......</td>
                  <td className="text-center text-slate-400">......</td>
                  <td className="text-slate-400">-</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
};
