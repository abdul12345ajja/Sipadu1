import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { EvaluasiMandiriLKPD, Stage3Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab6Props {
  input: TeacherInput;
  stage3: Stage3Output;
  forceShowAll?: boolean;
}

const EvaluasiMandiriSection: React.FC<{
  titlePrefix: string;
  evaluasi: EvaluasiMandiriLKPD;
  showKunci: boolean;
}> = ({ titlePrefix, evaluasi, showKunci }) => (
  <div className="border-t border-slate-300 pt-5 space-y-5">
    <div>
      <h3 className="text-sm font-bold text-slate-900">
        {titlePrefix} — Latihan Soal Bab ({evaluasi.soalPilihanGanda.length} Pilihan Ganda &amp;{' '}
        {evaluasi.soalUraian.length} Uraian)
      </h3>
      <p className="text-xs text-slate-600 mt-0.5">{evaluasi.petunjukPengerjaan}</p>
    </div>

    <div className="space-y-3">
      <h4 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1">
        A. Soal Pilihan Ganda ({evaluasi.soalPilihanGanda.length} Butir)
      </h4>
      <ol className="space-y-3.5 text-sm text-slate-900">
        {(evaluasi.soalPilihanGanda ?? []).map((soal, sIdx) => (
          <li key={`pg-${soal.no}-${sIdx}`} className="print-avoid-break flex items-start gap-2">
            <span className="font-mono font-bold tabular-nums shrink-0">{soal.no}.</span>
            <div className="flex-1">
              <p className="leading-relaxed">
                {soal.pertanyaan}{' '}
                <span className="text-[11px] font-mono text-slate-500">
                  [{soal.kodeTP} · {soal.levelKognitif}]
                </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1.5 text-xs text-slate-800">
                <p>A. {soal.opsiA}</p>
                <p>B. {soal.opsiB}</p>
                <p>C. {soal.opsiC}</p>
                <p>D. {soal.opsiD}</p>
                {soal.opsiE && <p>E. {soal.opsiE}</p>}
              </div>
              {showKunci && (
                <div className="mt-1.5 bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-700">
                  <span className="font-bold text-emerald-800">
                    Kunci: {soal.kunciJawaban}
                  </span>{' '}
                  · {soal.pembahasan}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>

    <div className="space-y-3">
      <h4 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1">
        B. Soal Uraian / Esai ({evaluasi.soalUraian.length} Butir)
      </h4>
      <ol className="space-y-3.5 text-sm text-slate-900">
        {(evaluasi.soalUraian ?? []).map((soal, sIdx) => (
          <li key={`ur-${soal.no}-${sIdx}`} className="print-avoid-break flex items-start gap-2">
            <span className="font-mono font-bold tabular-nums shrink-0">{soal.no}.</span>
            <div className="flex-1 space-y-1.5">
              <p className="leading-relaxed">
                {soal.pertanyaan}{' '}
                <span className="text-[11px] font-mono text-slate-500">
                  [{soal.kodeTP} · {soal.levelKognitif} · Skor Maks: {soal.skorMaksimal}]
                </span>
              </p>
              {showKunci ? (
                <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs text-slate-700 space-y-1">
                  <p>
                    <span className="font-bold text-slate-900">Kunci Jawaban:</span>{' '}
                    {soal.kunciJawabanRingkas}
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">Pedoman Penskoran:</span>{' '}
                    {soal.pedomanPenskoran}
                  </p>
                </div>
              ) : (
                <div className="h-14 border border-dashed border-slate-300 rounded bg-white" />
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  </div>
);

export const Tab6Lkpd: React.FC<Tab6Props> = ({
  input,
  stage3,
  forceShowAll = false,
}) => {
  const { lkpd } = stage3;
  const sheets = lkpd.lembarKerjaList ?? [];
  const [selectedSheet, setSelectedSheet] = useState<number | 'all'>(0);
  const [showKunci, setShowKunci] = useState(true);

  const safeIndex =
    typeof selectedSheet === 'number'
      ? Math.min(selectedSheet, Math.max(0, sheets.length - 1))
      : 0;

  const displayedSheets =
    forceShowAll || selectedSheet === 'all'
      ? sheets.map((sheet, idx) => ({ sheet, idx }))
      : sheets[safeIndex]
        ? [{ sheet: sheets[safeIndex], idx: safeIndex }]
        : [];

  const hasPerSheetEvaluasi = sheets.some((s) => Boolean(s.evaluasiMandiri));
  const legacyEvaluasi = !hasPerSheetEvaluasi ? lkpd.evaluasiMandiri : undefined;

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 06 / LKPD"
        judulDokumen={`Lembar Kerja Peserta Didik (LKPD) & Evaluasi Mandiri (${sheets.length} Bab)`}
        input={input}
      />

      {!forceShowAll && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border border-slate-200 bg-slate-50 rounded-md p-2">
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Navigasi LKPD Per Bab">
            {sheets.map((sheet, idx) => {
              const isActive = selectedSheet === idx;
              return (
                <button
                  key={`subtab-lkpd-${idx}`}
                  type="button"
                  onClick={() => setSelectedSheet(idx)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-800 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  LKPD Bab {idx + 1} ({sheet.kodeTPTerkait})
                </button>
              );
            })}
            {sheets.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedSheet('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  selectedSheet === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                }`}
              >
                Semua LKPD ({sheets.length} Bab)
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowKunci((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {showKunci ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Sembunyikan Kunci LKPD</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Tampilkan Kunci LKPD</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Kotak Identitas Kelompok */}
      <section className="border border-slate-300 rounded-md p-4 bg-slate-50 text-xs">
        <h2 className="font-bold text-slate-900 mb-2.5">Identitas Kelompok Peserta Didik</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-slate-600">
              Nama Kelompok:{' '}
              <span className="font-semibold text-slate-900">
                ..................................................
              </span>
            </p>
            <p className="text-slate-600 mt-1.5">
              Kelas / Tanggal:{' '}
              <span className="font-semibold text-slate-900">
                {input.kelas} / ........................
              </span>
            </p>
          </div>
          <div>
            <p className="text-slate-600 mb-1">Anggota Kelompok:</p>
            <ol className="list-decimal pl-4 space-y-1 text-slate-700">
              {lkpd.identitasKelompokTemplate.anggota.map((_, idx) => (
                <li key={idx}>............................................................</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Daftar Lembar Kerja Per Bab (masing-masing lengkap dengan 10 PG + 5 Uraian) */}
      {displayedSheets.map(({ sheet, idx }) => (
        <section
          key={`${sheet.kodeTPTerkait}-${idx}`}
          className="border border-slate-300 rounded-md p-5 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2.5">
            <h2 className="text-base font-bold text-slate-900">
              {sheet.judulLKPD.toLowerCase().includes('lkpd')
                ? sheet.judulLKPD
                : `LKPD Bab ${idx + 1}: ${sheet.judulLKPD}`}
            </h2>
            <span className="text-xs font-mono font-semibold text-blue-900 tabular-nums">
              Bab {idx + 1} · {sheet.kodeTPTerkait}
            </span>
          </div>

          <div className="text-xs space-y-2">
            <p className="text-slate-800">
              <span className="font-bold text-slate-900">Tujuan Kegiatan:</span>{' '}
              {sheet.tujuanKegiatan}
            </p>
            <div>
              <p className="font-bold text-slate-900 mb-1">Petunjuk Kerja:</p>
              <ol className="list-decimal pl-5 space-y-0.5 text-slate-700">
                {sheet.petunjukKerja.map((pk, i) => (
                  <li key={i}>{pk}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="print-avoid-break border border-slate-200 bg-slate-50 rounded-md p-3.5 text-xs space-y-2">
            <p className="font-bold text-slate-900">
              Studi Kasus Pemantik Diskusi: {sheet.studiKasusPemantik.judulKasus}
            </p>
            <p className="text-slate-800 leading-relaxed font-serif text-sm">
              {sheet.studiKasusPemantik.deskripsiKasus}
            </p>
            <div>
              <p className="font-semibold text-slate-900 mb-1">Pertanyaan Investigasi Awal:</p>
              <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                {sheet.studiKasusPemantik.pertanyaanInvestigasi.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="text-xs">
            <p className="font-bold text-slate-900 mb-1">Langkah-Langkah Kegiatan:</p>
            <ol className="list-decimal pl-5 space-y-1 text-slate-800">
              {sheet.langkahKegiatan.map((lk, i) => (
                <li key={i}>{lk}</li>
              ))}
            </ol>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-900 mb-1.5">
              Tabel Pengamatan / Pengumpulan Data Siswa
            </p>
            <div className="overflow-x-auto">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th className="w-[6%] text-center">No</th>
                    {sheet.tabelPengamatan.kolomHeader.map((col, cIdx) => (
                      <th key={cIdx}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.tabelPengamatan.barisContoh.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td className="text-center font-mono tabular-nums">{rIdx + 1}</td>
                      {sheet.tabelPengamatan.kolomHeader.map((_, cIdx) => (
                        <td key={cIdx} className="min-h-[28px] text-slate-700">
                          {row[cIdx] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="text-center font-mono tabular-nums">
                      {sheet.tabelPengamatan.barisContoh.length + 1}
                    </td>
                    {sheet.tabelPengamatan.kolomHeader.map((_, cIdx) => (
                      <td key={cIdx} className="h-8" />
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-bold text-slate-900">Pertanyaan Analisis &amp; Diskusi:</p>
            {sheet.pertanyaanAnalisis.map((q, qIdx) => (
              <div key={qIdx} className="space-y-1.5">
                <p className="font-medium text-slate-800">
                  {qIdx + 1}. {q}
                </p>
                <div className="h-12 border border-dashed border-slate-300 rounded bg-white" />
              </div>
            ))}
          </div>

          <div className="text-xs space-y-1.5">
            <p className="font-bold text-slate-900">Kesimpulan Kelompok:</p>
            <p className="text-slate-600 italic">{sheet.kesimpulanPrompt}</p>
            <div className="h-16 border border-dashed border-slate-300 rounded bg-white" />
          </div>

          {sheet.evaluasiMandiri && (
            <EvaluasiMandiriSection
              titlePrefix={`Evaluasi Mandiri Bab ${idx + 1} (${sheet.kodeTPTerkait})`}
              evaluasi={sheet.evaluasiMandiri}
              showKunci={showKunci}
            />
          )}
        </section>
      ))}

      {/* Rubrik Diskusi Kelompok */}
      <section className="print-avoid-break">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          Rubrik Penilaian Diskusi &amp; Kerja Kelompok
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[20%]">Aspek Penilaian</th>
                <th className="w-[20%]">Skor 1 (Kurang)</th>
                <th className="w-[20%]">Skor 2 (Cukup)</th>
                <th className="w-[20%]">Skor 3 (Baik)</th>
                <th className="w-[20%]">Skor 4 (Sangat Baik)</th>
              </tr>
            </thead>
            <tbody>
              {lkpd.rubrikDiskusiKelompok.map((r, i) => (
                <tr key={i}>
                  <td className="font-semibold text-slate-900">{r.aspek}</td>
                  <td>{r.skor1}</td>
                  <td>{r.skor2}</td>
                  <td>{r.skor3}</td>
                  <td>{r.skor4}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fallback Evaluasi Mandiri arsip lama jika tersimpan di level paket */}
      {legacyEvaluasi && (
        <section className="border-t-2 border-slate-800 pt-6">
          <EvaluasiMandiriSection
            titlePrefix="Evaluasi Mandiri"
            evaluasi={legacyEvaluasi}
            showKunci={showKunci}
          />
        </section>
      )}

      <SignatureBlock input={input} />
    </article>
  );
};
