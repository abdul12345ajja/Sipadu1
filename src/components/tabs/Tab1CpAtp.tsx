import React from 'react';
import type { Stage1Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { getDimensiProfilList, getRegulationShortLabel } from '../../utils/kepka046.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab1Props {
  input: TeacherInput;
  stage1: Stage1Output;
}

export const Tab1CpAtp: React.FC<Tab1Props> = ({ input, stage1 }) => {
  const atpList = stage1.atp ?? [];
  const pemetaanList = stage1.pemetaanCP ?? [];
  const atpGanjil = atpList.filter((tp) => tp.semester === 'Ganjil');
  const atpGenap = atpList.filter((tp) => tp.semester === 'Genap');

  const totalJPGanjil = atpGanjil.reduce((sum, item) => sum + (item.alokasiJP || 0), 0);
  const totalJPGenap = atpGenap.reduce((sum, item) => sum + (item.alokasiJP || 0), 0);
  const totalJPTahunan = totalJPGanjil + totalJPGenap;

  const renderATPRow = (tp: Stage1Output['atp'][number], idx: number) => (
    <tr key={`${tp.semester}-${tp.kodeTP}-${idx}`}>
      <td className="font-mono font-semibold text-blue-900 tabular-nums whitespace-nowrap">
        {tp.kodeTP}
      </td>
      <td className="text-slate-900">{tp.rumusanTP}</td>
      <td>
        <ul className="list-disc pl-4 space-y-1 text-slate-700">
          {(tp.iktp ?? []).map((ind, i) => (
            <li key={i}>{ind}</li>
          ))}
        </ul>
      </td>
      <td className="text-slate-800">{tp.lingkupMateri}</td>
      <td className="text-right font-mono font-semibold tabular-nums">{tp.alokasiJP}</td>
      <td className="text-slate-700">{getDimensiProfilList(tp).join(', ')}</td>
      <td className="text-center text-slate-700">{tp.semester}</td>
    </tr>
  );

  return (
    <article className="a4-sheet">
      <DocumentHeader
        kodeDokumen="DOKUMEN 01 / CP-ATP"
        judulDokumen="Analisis Capaian Pembelajaran (CP) & Alur Tujuan Pembelajaran (ATP) — 1 Tahun Ajaran"
        input={input}
      />

      <section className="mb-6">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Teks Utuh Capaian Pembelajaran — {getRegulationShortLabel(input.jenjang)} ({input.fase})
        </h2>
        <div className="border border-slate-200 bg-slate-50 rounded-md p-4 text-sm leading-relaxed text-slate-800 font-serif">
          {stage1.cpUtuh}
        </div>
      </section>

      <section className="mb-7">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          B. Tabel Pemetaan Capaian Pembelajaran (Kompetensi & Lingkup Materi)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[16%]">Elemen</th>
                <th className="w-[34%]">Capaian Pembelajaran</th>
                <th className="w-[24%]">Kompetensi</th>
                <th className="w-[26%]">Lingkup Materi</th>
              </tr>
            </thead>
            <tbody>
              {pemetaanList.map((row, idx) => (
                <tr key={idx}>
                  <td className="font-semibold text-slate-900">{row.elemen}</td>
                  <td className="text-slate-700">{row.capaianPembelajaran}</td>
                  <td>
                    <ul className="list-disc pl-4 space-y-1 text-slate-800">
                      {(row.kompetensi ?? []).map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </td>
                  <td>
                    <ul className="list-disc pl-4 space-y-1 text-slate-800">
                      {(row.lingkupMateri ?? []).map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          C. Alur Tujuan Pembelajaran (ATP) Lengkap 1 Tahun Ajaran (Semester Ganjil &amp; Genap)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[10%]">Kode TP</th>
                <th className="w-[24%]">Rumusan Tujuan Pembelajaran</th>
                <th className="w-[25%]">Indikator Ketercapaian (IKTP)</th>
                <th className="w-[15%]">Lingkup Materi</th>
                <th className="w-[8%] text-right">JP</th>
                <th className="w-[12%]">8 Dimensi Profil Lulusan</th>
                <th className="w-[6%] text-center">Smt</th>
              </tr>
            </thead>
            <tbody>
              {atpGanjil.length > 0 && (
                <>
                  <tr className="bg-blue-50/70">
                    <td colSpan={7} className="font-bold text-blue-950 text-xs">
                      Bagian 1 — Semester 1 (Ganjil) · {atpGanjil.length} Tujuan Pembelajaran
                    </td>
                  </tr>
                  {atpGanjil.map((tp, idx) => renderATPRow(tp, idx))}
                  <tr className="bg-slate-50 font-semibold text-slate-800 text-xs">
                    <td colSpan={4} className="text-right">
                      Subtotal Alokasi Waktu Semester Ganjil
                    </td>
                    <td className="text-right font-mono tabular-nums">{totalJPGanjil} JP</td>
                    <td colSpan={2} className="text-slate-500">
                      Sinkron Prota &amp; Promes Ganjil
                    </td>
                  </tr>
                </>
              )}

              {atpGenap.length > 0 && (
                <>
                  <tr className="bg-emerald-50/70">
                    <td colSpan={7} className="font-bold text-emerald-950 text-xs">
                      Bagian 2 — Semester 2 (Genap) · {atpGenap.length} Tujuan Pembelajaran
                    </td>
                  </tr>
                  {atpGenap.map((tp, idx) => renderATPRow(tp, idx))}
                  <tr className="bg-slate-50 font-semibold text-slate-800 text-xs">
                    <td colSpan={4} className="text-right">
                      Subtotal Alokasi Waktu Semester Genap
                    </td>
                    <td className="text-right font-mono tabular-nums">{totalJPGenap} JP</td>
                    <td colSpan={2} className="text-slate-500">
                      Sinkron Prota &amp; Promes Genap
                    </td>
                  </tr>
                </>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-900">
                <td colSpan={4} className="text-right">
                  Total Alokasi Waktu 1 Tahun Ajaran (Ganjil + Genap)
                </td>
                <td className="text-right font-mono tabular-nums">{totalJPTahunan} JP</td>
                <td colSpan={2} className="text-xs font-normal text-slate-600">
                  Target {input.totalJP} JP/Smt ({input.menitPerJP} mnt/JP)
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
