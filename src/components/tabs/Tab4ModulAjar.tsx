import React, { useState } from 'react';
import type { ModulAjarData, Stage2Output, TeacherInput } from '../../types/perangkatAjar.ts';
import { getModulAjarList } from '../../utils/curriculum.ts';
import {
  getDimensiProfilList,
  getRegulationShortLabel,
  isMadrasahJenjang,
} from '../../utils/kepka046.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab4Props {
  input: TeacherInput;
  stage2: Stage2Output;
  forceShowAll?: boolean;
}

const SingleModulContent: React.FC<{
  modulAjar: ModulAjarData;
  unitIndex: number;
  totalUnits: number;
  input: TeacherInput;
}> = ({ modulAjar, unitIndex, totalUnits, input }) => {
  const { informasiUmum: info, komponenInti: inti, lampiran } = modulAjar;
  const pengayaanStruct = inti.pengayaanDanRemedial.modulPengayaan;
  const remedialStruct = inti.pengayaanDanRemedial.modulRemedial;
  const fleksibilitas = inti.pengayaanDanRemedial.catatanFleksibilitasSekolah;

  const judulUnit =
    info.identitasModul.judulModul ||
    `Modul Ajar Unit ${unitIndex + 1}${info.identitasModul.unitTPKode ? ` (${info.identitasModul.unitTPKode})` : ''}`;

  return (
    <div className="space-y-6">
      {totalUnits > 1 && (
        <div className="border-l-4 border-blue-800 bg-blue-50/60 px-4 py-2.5 rounded-r-md flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-900">
              Unit Modul {unitIndex + 1} dari {totalUnits}
              {info.identitasModul.unitTPKode ? ` · ${info.identitasModul.unitTPKode}` : ''}
            </p>
            <h2 className="text-base font-bold text-slate-900">{judulUnit}</h2>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
            {info.identitasModul.alokasiWaktu}
          </span>
        </div>
      )}

      {/* A. INFORMASI UMUM */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 border-b border-slate-300 pb-1">
          A. Informasi Umum
        </h3>

        <table className="doc-table">
          <tbody>
            <tr>
              <th className="w-[30%] bg-slate-50">Nama Penyusun</th>
              <td className="font-semibold text-slate-900">
                {info.identitasModul.penyusun || input.namaGuru}
              </td>
            </tr>
            <tr>
              <th className="bg-slate-50">Satuan Pendidikan / Institusi</th>
              <td className="font-semibold text-slate-900">
                {info.identitasModul.institusi || input.satuanPendidikan}
              </td>
            </tr>
            <tr>
              <th className="bg-slate-50">Mata Pelajaran &amp; Unit TP</th>
              <td>
                <span className="font-semibold text-slate-900">
                  {info.identitasModul.mataPelajaran || input.mataPelajaran}
                </span>
                {info.identitasModul.unitTPKode ? ` (${info.identitasModul.unitTPKode})` : ''}
              </td>
            </tr>
            <tr>
              <th className="bg-slate-50">Tahun Ajaran / Jenjang / Fase-Kelas</th>
              <td>
                {info.identitasModul.tahunPenyusunan || input.tahunAjaran} /{' '}
                {info.identitasModul.jenjangSekolah || input.jenjang} /{' '}
                {info.identitasModul.faseKelas || `${input.fase} · ${input.kelas}`}
              </td>
            </tr>
            <tr>
              <th className="bg-slate-50">Landasan Regulasi</th>
              <td className="font-medium text-slate-800">
                {getRegulationShortLabel(input.jenjang)}
                {isMadrasahJenjang(input.jenjang)
                  ? ' · Penguatan Moderasi Beragama & Nilai Rahmatan lil ’Alamin (P5RA)'
                  : ''}
              </td>
            </tr>
            <tr>
              <th className="bg-slate-50">Alokasi Waktu &amp; Model Belajar</th>
              <td>
                <span className="font-mono font-semibold">{info.identitasModul.alokasiWaktu}</span> —{' '}
                <span className="font-semibold">{info.modelPembelajaran}</span>
              </td>
            </tr>
            <tr>
              <th className="bg-slate-50">Kompetensi Awal</th>
              <td>{info.kompetensiAwal}</td>
            </tr>
            <tr>
              <th className="bg-slate-50">8 Dimensi Profil Lulusan</th>
              <td>{getDimensiProfilList(info).join(' · ')}</td>
            </tr>
            <tr>
              <th className="bg-slate-50">Sarana dan Prasarana</th>
              <td>
                <ul className="list-disc pl-4 space-y-0.5">
                  {info.saranaPrasarana.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </td>
            </tr>
          </tbody>
        </table>

        <div>
          <h4 className="text-xs font-bold text-slate-800 mb-1.5">
            Target Peserta Didik (Pembelajaran Berdiferensiasi)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
              <p className="font-bold text-slate-900 mb-1">Peserta Didik Reguler</p>
              <p className="text-slate-700 leading-relaxed">{info.targetPesertaDidik.reguler}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
              <p className="font-bold text-slate-900 mb-1">Kesulitan Belajar (Remedial)</p>
              <p className="text-slate-700 leading-relaxed">
                {info.targetPesertaDidik.kesulitanBelajar}
              </p>
            </div>
            <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
              <p className="font-bold text-slate-900 mb-1">Pencapaian Tinggi (Pengayaan)</p>
              <p className="text-slate-700 leading-relaxed">
                {info.targetPesertaDidik.pencapaianTinggi}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* B. KOMPONEN INTI */}
      <section className="space-y-5">
        <h3 className="text-base font-bold text-slate-900 border-b border-slate-300 pb-1">
          B. Komponen Inti (Pembelajaran Inti, Pengayaan &amp; Remedial)
        </h3>

        <div>
          <h4 className="text-xs font-bold text-slate-800 mb-2">
            1. Tujuan Pembelajaran &amp; Indikator Ketercapaian (IKTP)
          </h4>
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[14%]">Kode TP</th>
                <th className="w-[42%]">Tujuan Pembelajaran</th>
                <th className="w-[44%]">Indikator Ketercapaian (IKTP)</th>
              </tr>
            </thead>
            <tbody>
              {(inti.tujuanPembelajaran ?? []).map((tp, tpIdx) => (
                <tr key={`${tp.kodeTP}-${tpIdx}`}>
                  <td className="font-mono font-semibold text-blue-900 tabular-nums">
                    {tp.kodeTP}
                  </td>
                  <td>{tp.rumusan}</td>
                  <td>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(tp.iktp ?? []).map((k, idx) => (
                        <li key={idx}>{k}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 text-sm">
          <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
            <h4 className="text-xs font-bold text-slate-900 mb-1">2. Pemahaman Bermakna</h4>
            <p className="text-slate-800 leading-relaxed font-serif">{inti.pemahamanBermakna}</p>
          </div>

          <div className="border border-slate-200 rounded-md p-3.5">
            <h4 className="text-xs font-bold text-slate-900 mb-1.5">3. Pertanyaan Pemantik</h4>
            <ol className="list-decimal pl-5 space-y-1 text-slate-800">
              {inti.pertanyaanPemantik.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          </div>

          <div className="border border-slate-200 rounded-md p-3.5">
            <h4 className="text-xs font-bold text-slate-900 mb-1.5">4. Persiapan Pembelajaran</h4>
            <ul className="list-disc pl-5 space-y-1 text-slate-800">
              {inti.persiapanPembelajaran.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Skenario Pembelajaran Inti */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-800">
            5. Skenario Pembelajaran Inti (Deep Learning: Memahami · Mengaplikasi · Merefleksi) —{' '}
            {info.modelPembelajaran}
          </h4>
          {(inti.kegiatanPembelajaran ?? []).map((p, pIdx) => (
            <div
              key={`${p.pertemuanKe}-${pIdx}`}
              className="print-avoid-break border border-slate-300 rounded-md overflow-hidden"
            >
              <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900">
                  Pertemuan Ke-{p.pertemuanKe}: {p.topikPertemuan}
                </span>
                <span className="font-mono text-slate-700 tabular-nums">
                  {p.kodeTPTerkait} · {p.alokasiJP} JP ({p.durasiMenit} Menit)
                </span>
              </div>

              <div className="p-3.5 space-y-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900 mb-1">
                    a. Pendahuluan ({p.pendahuluan.durasiMenit} Menit)
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                    {p.pendahuluan.langkah.map((l, idx) => (
                      <li key={idx}>{l}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-bold text-slate-900 mb-1.5">
                    b. Kegiatan Inti — {p.inti.sintaksModel} ({p.inti.durasiMenit} Menit)
                  </p>
                  <table className="doc-table">
                    <thead>
                      <tr>
                        <th className="w-[22%]">Fase Sintaks</th>
                        <th className="w-[46%]">Aktivitas Guru &amp; Peserta Didik</th>
                        <th className="w-[32%]">Strategi Diferensiasi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.inti.langkah.map((step, sIdx) => (
                        <tr key={sIdx}>
                          <td className="font-semibold text-slate-900">{step.faseSintaks}</td>
                          <td className="text-slate-800">{step.aktivitasGuruSiswa}</td>
                          <td className="text-slate-700 bg-slate-50">{step.diferensiasi}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <p className="font-bold text-slate-900 mb-1">
                    c. Penutup ({p.penutup.durasiMenit} Menit)
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                    {p.penutup.langkah.map((l, idx) => (
                      <li key={idx}>{l}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Asesmen & Rubrik */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-800">6. Rancangan Asesmen &amp; Rubrik</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="border border-slate-200 rounded-md p-3">
              <p className="font-bold text-slate-900 mb-1">Asesmen Diagnostik</p>
              <p className="text-slate-700">{inti.asesmen.diagnostik}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <p className="font-bold text-slate-900 mb-1">Asesmen Formatif</p>
              <p className="text-slate-700">{inti.asesmen.formatif}</p>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <p className="font-bold text-slate-900 mb-1">Asesmen Sumatif</p>
              <p className="text-slate-700">{inti.asesmen.sumatif}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="doc-table">
              <thead>
                <tr>
                  <th className="w-[20%]">Kriteria Penilaian</th>
                  <th className="w-[20%]">Perlu Bimbingan (1)</th>
                  <th className="w-[20%]">Cukup (2)</th>
                  <th className="w-[20%]">Baik (3)</th>
                  <th className="w-[20%]">Sangat Baik (4)</th>
                </tr>
              </thead>
              <tbody>
                {inti.asesmen.rubrik.map((r, i) => (
                  <tr key={i}>
                    <td className="font-semibold text-slate-900">{r.kriteria}</td>
                    <td>{r.perluBimbingan}</td>
                    <td>{r.cukup}</td>
                    <td>{r.baik}</td>
                    <td>{r.sangatBaik}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 7. Modul Pengayaan & Modul Remedial */}
        <div className="print-avoid-break space-y-3">
          <h4 className="text-xs font-bold text-slate-800">
            7. Modul Pengayaan &amp; Modul Remedial (Diferensiasi Tindak Lanjut)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="border border-emerald-200 bg-emerald-50/40 rounded-md p-3.5 space-y-2">
              <p className="font-bold text-emerald-950">Modul / Program Pengayaan</p>
              {pengayaanStruct ? (
                <>
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Sasaran:</span>{' '}
                    {pengayaanStruct.sasaran}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Tujuan Pengayaan:</span>{' '}
                    {pengayaanStruct.tujuan}
                  </p>
                  <div>
                    <p className="font-semibold text-slate-900 mb-0.5">Aktivitas Pengayaan:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                      {pengayaanStruct.aktivitas.map((act, idx) => (
                        <li key={idx}>{act}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Asesmen/Produk:</span>{' '}
                    {pengayaanStruct.asesmenPengayaan}
                  </p>
                </>
              ) : (
                <p className="text-slate-700 leading-relaxed">
                  {inti.pengayaanDanRemedial.pengayaan}
                </p>
              )}
            </div>

            <div className="border border-amber-200 bg-amber-50/40 rounded-md p-3.5 space-y-2">
              <p className="font-bold text-amber-950">Modul / Program Remedial</p>
              {remedialStruct ? (
                <>
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Sasaran:</span>{' '}
                    {remedialStruct.sasaran}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Strategi Pendampingan:</span>{' '}
                    {remedialStruct.strategiPendampingan}
                  </p>
                  <div>
                    <p className="font-semibold text-slate-900 mb-0.5">Langkah Remedial:</p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-slate-700">
                      {remedialStruct.aktivitasLangkah.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Asesmen Ulang:</span>{' '}
                    {remedialStruct.asesmenUlang}
                  </p>
                </>
              ) : (
                <p className="text-slate-700 leading-relaxed">
                  {inti.pengayaanDanRemedial.remedial}
                </p>
              )}
            </div>
          </div>

          {fleksibilitas && (
            <div className="border border-slate-200 bg-slate-50 rounded-md p-3 text-xs text-slate-700">
              <span className="font-bold text-slate-900">
                Fleksibilitas Penyesuaian Kondisi Sekolah:
              </span>{' '}
              {fleksibilitas}
            </div>
          )}
        </div>

        {/* 8. Refleksi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="border border-slate-200 rounded-md p-3.5">
            <p className="font-bold text-slate-900 mb-1">8. Refleksi Peserta Didik</p>
            <ul className="list-disc pl-4 space-y-1 text-slate-700">
              {inti.refleksi.refleksiSiswa.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5">
            <p className="font-bold text-slate-900 mb-1">Refleksi Guru</p>
            <ul className="list-disc pl-4 space-y-1 text-slate-700">
              {inti.refleksi.refleksiGuru.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* C. LAMPIRAN */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 border-b border-slate-300 pb-1">
          C. Lampiran Modul Ajar
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
            <p className="font-bold text-slate-900 mb-1">Ringkasan LKPD</p>
            <p className="text-slate-700 leading-relaxed">{lampiran.ringkasanLKPD}</p>
          </div>
          <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
            <p className="font-bold text-slate-900 mb-1">Ringkasan Bahan Bacaan</p>
            <p className="text-slate-700 leading-relaxed">{lampiran.bahanBacaanRingkas}</p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-slate-800 mb-1.5">Glosarium</h4>
          <table className="doc-table">
            <thead>
              <tr>
                <th className="w-[28%]">Istilah</th>
                <th className="w-[72%]">Definisi Operasional</th>
              </tr>
            </thead>
            <tbody>
              {lampiran.glosarium.map((g, i) => (
                <tr key={i}>
                  <td className="font-semibold text-slate-900">{g.istilah}</td>
                  <td className="text-slate-700">{g.definisi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h4 className="text-xs font-bold text-slate-800 mb-1">Daftar Pustaka</h4>
          <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
            {lampiran.daftarPustaka.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
};

export const Tab4ModulAjar: React.FC<Tab4Props> = ({
  input,
  stage2,
  forceShowAll = false,
}) => {
  const modulList = getModulAjarList(stage2);
  const [selectedUnit, setSelectedUnit] = useState<number | 'all'>(0);

  const safeIndex =
    typeof selectedUnit === 'number'
      ? Math.min(selectedUnit, Math.max(0, modulList.length - 1))
      : 0;

  const displayedModuls =
    forceShowAll || selectedUnit === 'all'
      ? modulList.map((m, idx) => ({ modul: m, idx }))
      : modulList[safeIndex]
        ? [{ modul: modulList[safeIndex], idx: safeIndex }]
        : [];

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 04 / MODUL AJAR"
        judulDokumen={`Multi-Modul Ajar Kurikulum Merdeka (${modulList.length} Unit TP) — ${input.mataPelajaran}`}
        input={input}
      />

      {!forceShowAll && modulList.length > 1 && (
        <div
          aria-label="Navigasi Unit Modul Ajar"
          className="no-print flex flex-wrap items-center gap-1.5 border border-slate-200 bg-slate-50 rounded-md p-2"
        >
          {modulList.map((modul, idx) => {
            const isActive = selectedUnit === idx;
            const tpLabel = modul.informasiUmum.identitasModul.unitTPKode;
            return (
              <button
                key={`subtab-modul-${idx}`}
                type="button"
                onClick={() => setSelectedUnit(idx)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-800 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                Modul {idx + 1}
                {tpLabel ? ` (${tpLabel})` : ''}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedUnit('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ml-auto ${
              selectedUnit === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
            }`}
          >
            Semua Modul ({modulList.length} Unit)
          </button>
        </div>
      )}

      {displayedModuls.map(({ modul, idx }, renderIdx) => (
        <div
          key={`modul-unit-${idx}`}
          className={renderIdx > 0 ? 'border-t-2 border-slate-900 pt-8 mt-8' : ''}
        >
          <SingleModulContent
            modulAjar={modul}
            unitIndex={idx}
            totalUnits={modulList.length}
            input={input}
          />
        </div>
      ))}

      <SignatureBlock input={input} />
    </article>
  );
};
