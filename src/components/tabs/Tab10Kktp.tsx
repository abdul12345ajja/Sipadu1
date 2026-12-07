import React, { useMemo } from 'react';
import type { Stage1Output, Stage3Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { buildDefaultKktpDetailRows } from '../../utils/curriculum.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab10Props {
  input: TeacherInput;
  stage1: Stage1Output;
  stage3: Stage3Output;
}

const KKTP_INTERVAL_LEGENDS = [
  {
    rentang: '0% – 60%',
    status: 'Belum Mencapai Ketuntasan',
    tindakLanjut: 'Remedial di seluruh bagian melalui pembelajaran ulang & pendampingan intensif.',
    tone: 'text-red-800 bg-red-50/50',
  },
  {
    rentang: '61% – 75%',
    status: 'Belum Mencapai Ketuntasan',
    tindakLanjut: 'Remedial di bagian/indikator tertentu yang belum dikuasai.',
    tone: 'text-amber-800 bg-amber-50/50',
  },
  {
    rentang: '76% – 88%',
    status: 'Sudah Mencapai Ketuntasan',
    tindakLanjut: 'Tidak perlu remedial; lanjut ke tujuan pembelajaran berikutnya.',
    tone: 'text-blue-900 bg-blue-50/50',
  },
  {
    rentang: '89% – 100%',
    status: 'Sudah Mencapai Ketuntasan',
    tindakLanjut: 'Perlu pengayaan, proyek mandiri, atau tantangan soal HOTS lebih tinggi.',
    tone: 'text-emerald-800 bg-emerald-50/50',
  },
];

export const Tab10Kktp: React.FC<Tab10Props> = ({ input, stage1, stage3 }) => {
  const kktpRows = useMemo(() => {
    const saved = stage3.administrasiPelengkap?.kktpDetailList;
    if (saved && saved.length > 0) return saved;
    return buildDefaultKktpDetailRows(stage1.atp ?? []);
  }, [stage3.administrasiPelengkap?.kktpDetailList, stage1.atp]);

  const ganjilRows = kktpRows.filter((r) => r.semester === 'Ganjil');
  const genapRows = kktpRows.filter((r) => r.semester === 'Genap');

  const renderGroupRows = (rows: typeof kktpRows) =>
    rows.map((row, idx) => (
      <tr key={`${row.semester}-${row.kodeTP}-${idx}`}>
        <td className="font-mono font-semibold text-blue-900 tabular-nums whitespace-nowrap align-top">
          {row.kodeTP}
        </td>
        <td className="align-top">
          <p className="font-semibold text-slate-900 mb-1">{row.rumusanTP}</p>
          <p className="text-[11px] text-slate-600">
            <span className="font-semibold text-slate-700">Indikator:</span>{' '}
            {row.indikatorKetercapaian}
          </p>
        </td>
        <td className="text-slate-700 align-top bg-red-50/20">{row.interval0_60}</td>
        <td className="text-slate-700 align-top bg-amber-50/20">{row.interval61_75}</td>
        <td className="text-slate-800 align-top bg-blue-50/20">{row.interval76_88}</td>
        <td className="text-slate-800 align-top bg-emerald-50/20">{row.interval89_100}</td>
      </tr>
    ));

  return (
    <article className="a4-sheet space-y-6">
      <DocumentHeader
        kodeDokumen="DOKUMEN 10 / KKTP"
        judulDokumen="Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) — Pendekatan Rubrik & Interval Nilai"
        input={input}
      />

      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Acuan Interval Nilai &amp; Kriteria Ketuntasan Kurikulum Merdeka
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[16%] text-center">Interval Nilai</th>
                <th className="w-[30%]">Kategori Ketuntasan</th>
                <th className="w-[54%]">Keputusan &amp; Tindak Lanjut Pembelajaran</th>
              </tr>
            </thead>
            <tbody>
              {KKTP_INTERVAL_LEGENDS.map((item) => (
                <tr key={item.rentang}>
                  <td className={`text-center font-mono font-bold tabular-nums ${item.tone}`}>
                    {item.rentang}
                  </td>
                  <td className="font-semibold text-slate-900">{item.status}</td>
                  <td className="text-slate-700">{item.tindakLanjut}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          B. Matriks Rubrik &amp; Deskripsi Ketercapaian per Tujuan Pembelajaran (TP)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table text-[11px]">
            <thead>
              <tr>
                <th className="w-[8%]">Kode TP</th>
                <th className="w-[24%]">Tujuan Pembelajaran &amp; Indikator</th>
                <th className="w-[17%] text-center">
                  0% – 60%
                  <span className="block font-normal text-[10px] text-red-800">
                    Remedial Seluruh Bagian
                  </span>
                </th>
                <th className="w-[17%] text-center">
                  61% – 75%
                  <span className="block font-normal text-[10px] text-amber-800">
                    Remedial Bagian Tertentu
                  </span>
                </th>
                <th className="w-[17%] text-center">
                  76% – 88%
                  <span className="block font-normal text-[10px] text-blue-900">
                    Tuntas (Tanpa Remedial)
                  </span>
                </th>
                <th className="w-[17%] text-center">
                  89% – 100%
                  <span className="block font-normal text-[10px] text-emerald-800">
                    Tuntas + Pengayaan
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ganjilRows.length > 0 && (
                <>
                  <tr className="bg-blue-50/70">
                    <td colSpan={6} className="font-bold text-blue-950 text-xs">
                      Semester 1 (Ganjil) · {ganjilRows.length} Tujuan Pembelajaran
                    </td>
                  </tr>
                  {renderGroupRows(ganjilRows)}
                </>
              )}

              {genapRows.length > 0 && (
                <>
                  <tr className="bg-emerald-50/70">
                    <td colSpan={6} className="font-bold text-emerald-950 text-xs">
                      Semester 2 (Genap) · {genapRows.length} Tujuan Pembelajaran
                    </td>
                  </tr>
                  {renderGroupRows(genapRows)}
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
