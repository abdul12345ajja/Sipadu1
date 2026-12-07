import React from 'react';
import type { TeacherInput } from '../types/perangkatAjar.ts';
import { getRegulationShortLabel } from '../utils/kepka046.ts';

interface DocumentHeaderProps {
  kodeDokumen: string;
  judulDokumen: string;
  input: TeacherInput;
}

export const DocumentHeader: React.FC<DocumentHeaderProps> = ({
  kodeDokumen,
  judulDokumen,
  input,
}) => {
  return (
    <header className="border-b-2 border-slate-900 pb-4 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1.5">
        <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-600">
          Perangkat Ajar Kurikulum Merdeka · {getRegulationShortLabel(input.jenjang)}
        </p>
        <p className="text-xs font-mono text-slate-500 tabular-nums">{kodeDokumen}</p>
      </div>
      <h1 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 leading-snug mb-3.5">
        {judulDokumen}
      </h1>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs border border-slate-300 bg-slate-50/70">
          <tbody>
            <tr>
              <th className="w-[22%] border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Nama Penyusun
              </th>
              <td className="w-[30%] border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.namaGuru}
              </td>
              <th className="w-[18%] border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Mata Pelajaran
              </th>
              <td className="w-[30%] border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.mataPelajaran}
              </td>
            </tr>
            <tr>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Satuan Pendidikan / Institusi
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.satuanPendidikan}
              </td>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Jenjang / Fase / Kelas
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.jenjang} / {input.fase} / {input.kelas}
              </td>
            </tr>
            <tr>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Tahun Ajaran
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.tahunAjaran}
              </td>
              <th className="border border-slate-300 bg-slate-100/80 px-2.5 py-1.5 text-left font-semibold text-slate-700">
                Semester
              </th>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                {input.semester}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </header>
  );
};
