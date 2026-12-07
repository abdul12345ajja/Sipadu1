import React from 'react';
import type { Stage1Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab2Props {
  input: TeacherInput;
  stage1: Stage1Output;
}

export const Tab2Prota: React.FC<Tab2Props> = ({ input, stage1 }) => {
  const { prota } = stage1;
  const { ringkasanMingguEfektif: minggu } = prota;

  const rowsGanjil = prota.rows.filter((r) => r.semester === 'Ganjil');
  const rowsGenap = prota.rows.filter((r) => r.semester === 'Genap');

  const renderProtaRow = (row: Stage1Output['prota']['rows'][number], idx: number) => (
    <tr key={`${row.semester}-${row.kodeTP}-${idx}`}>
      <td className="font-medium text-slate-800">{row.semester}</td>
      <td className="text-center font-mono tabular-nums">{idx + 1}</td>
      <td className="font-mono font-semibold text-blue-900 tabular-nums whitespace-nowrap">
        {row.kodeTP}
      </td>
      <td className="text-slate-900">{row.tujuanPembelajaran}</td>
      <td className="text-slate-700">{row.materiPokok}</td>
      <td className="text-right font-mono font-semibold tabular-nums">{row.alokasiJP}</td>
      <td className="text-xs text-slate-600">{row.keterangan}</td>
    </tr>
  );

  return (
    <article className="a4-sheet">
      <DocumentHeader
        kodeDokumen="DOKUMEN 02 / PROTA"
        judulDokumen={`Program Tahunan (Prota) Tahun Ajaran ${input.tahunAjaran}`}
        input={input}
      />

      <section className="mb-6">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Rincian Minggu Efektif Belajar (1 Tahun Ajaran)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
          <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
            <p className="text-xs text-slate-500">Minggu Efektif Ganjil</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
              {minggu.semesterGanjilMinggu} Minggu
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
            <p className="text-xs text-slate-500">Minggu Efektif Genap</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
              {minggu.semesterGenapMinggu} Minggu
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
            <p className="text-xs text-slate-500">Total Efektif Tahunan</p>
            <p className="text-lg font-bold font-mono tabular-nums text-blue-900">
              {minggu.totalMingguEfektif} Minggu
            </p>
          </div>
          <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
            <p className="text-xs text-slate-500">Alokasi per Minggu</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
              {minggu.jamPerMinggu} JP/Mg
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{minggu.catatanKalender}</p>
      </section>

      <section className="mb-8">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          B. Distribusi Program Tahunan Terintegrasi (Semester Ganjil &amp; Semester Genap)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[10%]">Semester</th>
                <th className="w-[6%] text-center">No</th>
                <th className="w-[12%]">Kode TP</th>
                <th className="w-[32%]">Tujuan Pembelajaran</th>
                <th className="w-[20%]">Materi Pokok</th>
                <th className="w-[8%] text-right">JP</th>
                <th className="w-[12%]">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {rowsGanjil.length > 0 && (
                <>
                  <tr className="bg-blue-50/70">
                    <td colSpan={7} className="font-bold text-blue-950 text-xs">
                      Semester 1 (Ganjil) — {rowsGanjil.length} Unit TP
                    </td>
                  </tr>
                  {rowsGanjil.map((row, idx) => renderProtaRow(row, idx))}
                  <tr className="bg-slate-50 text-slate-800 font-semibold text-xs">
                    <td colSpan={5} className="text-right">
                      Total JP Semester Ganjil
                    </td>
                    <td className="text-right font-mono tabular-nums">{prota.totalJPGanjil} JP</td>
                    <td className="text-slate-500">Semester 1</td>
                  </tr>
                </>
              )}

              {rowsGenap.length > 0 && (
                <>
                  <tr className="bg-emerald-50/70">
                    <td colSpan={7} className="font-bold text-emerald-950 text-xs">
                      Semester 2 (Genap) — {rowsGenap.length} Unit TP
                    </td>
                  </tr>
                  {rowsGenap.map((row, idx) => renderProtaRow(row, idx))}
                  <tr className="bg-slate-50 text-slate-800 font-semibold text-xs">
                    <td colSpan={5} className="text-right">
                      Total JP Semester Genap
                    </td>
                    <td className="text-right font-mono tabular-nums">{prota.totalJPGenap} JP</td>
                    <td className="text-slate-500">Semester 2</td>
                  </tr>
                </>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 text-slate-900 font-bold">
                <td colSpan={5} className="text-right">
                  Total Alokasi Waktu 1 Tahun Ajaran (Ganjil + Genap)
                </td>
                <td className="text-right font-mono tabular-nums">{prota.totalJPTahunan} JP</td>
                <td className="text-xs font-normal text-slate-600">Sinkron ATP</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
