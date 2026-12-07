import React from 'react';
import type { Stage3Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';

interface Tab9Props {
  input: TeacherInput;
  stage3: Stage3Output;
}

export const Tab9RaporPendidikan: React.FC<Tab9Props> = ({ input, stage3 }) => {
  const rapor = stage3.raporPendidikan;

  if (!rapor) {
    return (
      <article className="a4-sheet">
        <DocumentHeader
          kodeDokumen="DOKUMEN 09 / RAPOR PENDIDIKAN"
          judulDokumen="Analisis Rapor Pendidikan & Refleksi Perencanaan Berbasis Data (IRB)"
          input={input}
        />
        <div className="border border-slate-200 bg-slate-50 rounded-md p-6 text-sm text-slate-700">
          Dokumen Rapor Pendidikan belum tersedia untuk arsip lama ini. Klik{' '}
          <strong className="text-slate-900">Generate Semua Perangkat Ajar</strong> untuk menyusun
          analisis Rapor Pendidikan dan tabel Identifikasi, Refleksi, dan Benahi (IRB) terbaru.
        </div>
      </article>
    );
  }

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 09 / RAPOR PENDIDIKAN"
        judulDokumen="Rapor Pendidikan & Analisis Refleksi Pembelajaran (IRB)"
        input={input}
      />

      {/* Ringkasan Kontribusi */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          A. Ringkasan Keterkaitan Mata Pelajaran dengan Rapor Pendidikan Satuan Pendidikan
        </h2>
        <div className="border border-slate-200 bg-slate-50 rounded-md p-4 text-sm leading-relaxed text-slate-800 font-serif">
          {rapor.ringkasanKontribusi}
        </div>
      </section>

      {/* Pemetaan 4 Indikator Prioritas Rapor Pendidikan */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          B. Pemetaan Dukungan Indikator Prioritas Rapor Pendidikan Kemendikdasmen
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[22%]">Indikator Prioritas</th>
                <th className="w-[16%]">Kode TP Terkait</th>
                <th className="w-[34%]">Strategi Dukungan dalam Pembelajaran</th>
                <th className="w-[28%]">Target Dampak Capaian Siswa</th>
              </tr>
            </thead>
            <tbody>
              {(rapor.pemetaanIndikator ?? []).map((item, idx) => (
                <tr key={idx}>
                  <td className="font-semibold text-slate-900">{item.indikatorPrioritas}</td>
                  <td className="font-mono text-xs font-semibold text-blue-900">
                    {(item.kodeTPTerkait ?? []).join(', ')}
                  </td>
                  <td className="text-slate-800">{item.strategiDukunganPembelajaran}</td>
                  <td className="text-slate-700">{item.targetDampakSiswa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tabel Identifikasi, Refleksi, dan Benahi (IRB) */}
      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          C. Matriks Tindak Lanjut Guru: Identifikasi, Refleksi, dan Benahi (IRB)
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[20%]">Indikator Rapor Pendidikan</th>
                <th className="w-[25%]">Akar Masalah</th>
                <th className="w-[27%]">Inspirasi Benahi dalam Pembelajaran</th>
                <th className="w-[28%]">Implementasi di Kelas</th>
              </tr>
            </thead>
            <tbody>
              {(rapor.rencanaIRB ?? []).map((row, idx) => (
                <tr key={idx}>
                  <td className="font-semibold text-slate-900">{row.indikatorRaporPendidikan}</td>
                  <td className="text-slate-700">{row.akarMasalah}</td>
                  <td className="text-slate-800">{row.inspirasiBenahi}</td>
                  <td className="text-slate-800 bg-slate-50/70">{row.implementasiDiKelas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
};
