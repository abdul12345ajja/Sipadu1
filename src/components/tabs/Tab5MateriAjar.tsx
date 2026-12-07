import React, { useState } from 'react';
import type { Stage2Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab5Props {
  input: TeacherInput;
  stage2: Stage2Output;
  forceShowAll?: boolean;
}

export const Tab5MateriAjar: React.FC<Tab5Props> = ({
  input,
  stage2,
  forceShowAll = false,
}) => {
  const { materiAjar } = stage2;
  const babList = materiAjar.babMateri ?? [];
  const [selectedBab, setSelectedBab] = useState<number | 'all'>('all');

  const safeIndex =
    typeof selectedBab === 'number'
      ? Math.min(selectedBab, Math.max(0, babList.length - 1))
      : 0;

  const displayedBabs =
    forceShowAll || selectedBab === 'all'
      ? babList.map((bab, idx) => ({ bab, idx }))
      : babList[safeIndex]
        ? [{ bab: babList[safeIndex], idx: safeIndex }]
        : [];

  return (
    <article className="a4-sheet space-y-6">
      <DocumentHeader
        kodeDokumen="DOKUMEN 05 / MATERI AJAR"
        judulDokumen={materiAjar.judulBahanAjar}
        input={input}
      />

      {!forceShowAll && babList.length > 1 && (
        <div
          aria-label="Navigasi Bab Materi Ajar"
          className="no-print flex flex-wrap items-center gap-1.5 border border-slate-200 bg-slate-50 rounded-md p-2"
        >
          <button
            type="button"
            onClick={() => setSelectedBab('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              selectedBab === 'all'
                ? 'bg-blue-800 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Semua Bab ({babList.length} Bab)
          </button>
          {babList.map((bab, idx) => {
            const isActive = selectedBab === idx;
            return (
              <button
                key={`subtab-materi-${idx}`}
                type="button"
                onClick={() => setSelectedBab(idx)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-800 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                Bab {idx + 1} ({bab.kodeTPTerkait})
              </button>
            );
          })}
        </div>
      )}

      <section className="border border-slate-200 bg-slate-50 rounded-md p-4">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-1.5">
          Pengantar Guru &amp; Peserta Didik
        </h2>
        <p className="text-sm leading-relaxed text-slate-800 font-serif">
          {materiAjar.pengantarGuruDanSiswa}
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          Alur &amp; Peta Konsep Materi ({babList.length} Bab Semester {input.semester})
        </h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {materiAjar.petaKonsepTeks.map((konsep, i) => (
            <li
              key={i}
              className="border border-slate-200 rounded-md px-3 py-2 bg-white text-slate-800 flex items-start gap-2"
            >
              <span className="font-mono font-bold text-blue-900 tabular-nums">
                {String(i + 1).padStart(2, '0')}.
              </span>
              <span>{konsep}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-6">
        {displayedBabs.map(({ bab, idx }) => (
          <div key={`${bab.kodeTPTerkait}-${idx}`} className="border-t-2 border-slate-200 pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <h3 className="font-serif text-lg font-bold text-slate-900">
                {bab.judulSubbab.toLowerCase().startsWith('bab ')
                  ? bab.judulSubbab
                  : `Bab ${idx + 1}. ${bab.judulSubbab}`}
              </h3>
              <span className="text-xs font-mono font-semibold text-blue-900 tabular-nums">
                Acuan: {bab.kodeTPTerkait}
              </span>
            </div>

            <p className="text-xs font-semibold text-slate-600 mb-3">{bab.ringkasanKonsep}</p>

            <div className="space-y-3 text-sm leading-relaxed text-slate-800 font-serif mb-4">
              {bab.uraianMendalam.map((paragraf, pIdx) => (
                <p key={pIdx}>{paragraf}</p>
              ))}
            </div>

            <div className="print-avoid-break border border-slate-200 bg-slate-50 rounded-md p-4 mb-3">
              <p className="text-xs font-bold text-slate-900 mb-1">
                Contoh Kontekstual: {bab.contohKontekstual.judul}
              </p>
              <p className="text-xs text-slate-700 leading-relaxed mb-2">
                {bab.contohKontekstual.narasi}
              </p>
              <p className="text-xs text-slate-800">
                <span className="font-semibold">Aplikasi Nyata:</span>{' '}
                {bab.contohKontekstual.aplikasiNyata}
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 text-xs">
              <p className="font-bold text-slate-900 mb-1.5">Intisari Penting untuk Siswa</p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                {bab.poinPentingSiswa.map((poin, ptIdx) => (
                  <li key={ptIdx}>{poin}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </section>

      <section className="print-avoid-break border-t border-slate-200 pt-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 mb-2">Glosarium Istilah</h2>
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[28%]">Istilah</th>
                <th className="w-[72%]">Pengertian</th>
              </tr>
            </thead>
            <tbody>
              {materiAjar.glosarium.map((g, i) => (
                <tr key={i}>
                  <td className="font-semibold text-slate-900">{g.istilah}</td>
                  <td className="text-slate-700">{g.definisi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h2 className="text-sm font-bold text-slate-900 mb-1.5">Daftar Pustaka</h2>
          <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
            {materiAjar.daftarPustaka.map((dp, i) => (
              <li key={i}>{dp}</li>
            ))}
          </ol>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
