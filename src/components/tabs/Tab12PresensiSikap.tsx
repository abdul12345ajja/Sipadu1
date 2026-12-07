import React, { useMemo } from 'react';
import type {
  JurnalSikapRow,
  Stage1Output,
  Stage3Output,
  TeacherInput,
} from '../../types/perangkatAjar.ts';
import {
  buildJurnalMengajarFromPromes,
  buildPresensiFromDaftarSiswa,
} from '../../utils/curriculum.ts';
import { isMadrasahJenjang } from '../../utils/kepka046.ts';
import { DocumentHeader } from '../DocumentHeader.tsx';
import { SignatureBlock } from '../SignatureBlock.tsx';

interface Tab12Props {
  input: TeacherInput;
  stage1: Stage1Output;
  stage3: Stage3Output;
}

const DEFAULT_SIKAP_ROWS: JurnalSikapRow[] = [
  {
    no: 1,
    tanggal: 'Pekan 2',
    namaSiswa: 'Peserta Didik Aktif',
    dimensiProfilAtauP5RA: 'Bernalar Kritis & Kolaborasi',
    catatanPerilaku: 'Aktif mengajukan pertanyaan analitis dan membantu rekan saat diskusi kelompok.',
    kategori: 'Positif',
    tindakLanjut: 'Diberi penguatan lisan dan peran sebagai tutor sebaya.',
  },
  {
    no: 2,
    tanggal: 'Pekan 4',
    namaSiswa: 'Peserta Didik Terbina',
    dimensiProfilAtauP5RA: 'Kemandirian & Disiplin',
    catatanPerilaku: 'Terlambat mengumpulkan lembar pengamatan kelompok dan kurang fokus di awal sesi.',
    kategori: 'Perlu Pembinaan',
    tindakLanjut: 'Dialog personal reflektif setelah jam pelajaran dan penyusunan target harian.',
  },
];

export const Tab12PresensiSikap: React.FC<Tab12Props> = ({ input, stage1, stage3 }) => {
  const isMadrasah = isMadrasahJenjang(input.jenjang);

  const jumlahPertemuan = useMemo(() => {
    const savedCount = stage3.administrasiPelengkap?.presensiSemester?.jumlahPertemuan;
    if (savedCount && savedCount >= 8) return Math.min(14, savedCount);
    const jml = buildJurnalMengajarFromPromes(stage1, input.semester).length;
    return Math.max(10, Math.min(14, jml));
  }, [stage3.administrasiPelengkap?.presensiSemester?.jumlahPertemuan, stage1, input.semester]);

  const presensiRows = useMemo(
    () =>
      buildPresensiFromDaftarSiswa(
        input.daftarSiswa,
        stage3.penilaianRapor?.contohRekapSiswa ?? [],
        jumlahPertemuan
      ),
    [input.daftarSiswa, stage3.penilaianRapor?.contohRekapSiswa, jumlahPertemuan]
  );

  const sikapRows = useMemo(() => {
    const saved = stage3.administrasiPelengkap?.jurnalSikapList;
    if (saved && saved.length > 0) return saved;
    return DEFAULT_SIKAP_ROWS;
  }, [stage3.administrasiPelengkap?.jurnalSikapList]);

  const hasCustomRoster = Boolean(input.daftarSiswa && input.daftarSiswa.length > 0);
  const showNisn = presensiRows.some((s) => Boolean(s.nisn));
  const showJk = presensiRows.some((s) => Boolean(s.jenisKelamin));
  const meetingColumns = Array.from({ length: jumlahPertemuan }, (_, i) => i + 1);

  return (
    <article className="a4-sheet space-y-7">
      <DocumentHeader
        kodeDokumen="DOKUMEN 12 / PRESENSI & SIKAP"
        judulDokumen={`Daftar Hadir (Presensi) Semester ${input.semester} & Jurnal Perkembangan Sikap`}
        input={input}
      />

      {/* Bagian A: Rekap Presensi Semester */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <h2 className="text-sm font-bold text-slate-900">
            A. Rekapitulasi Presensi Kehadiran Peserta Didik ({jumlahPertemuan} Pertemuan Aktif)
          </h2>
          {hasCustomRoster && (
            <span className="text-[11px] font-medium text-blue-900">
              Disinkronkan dari Daftar Siswa ({presensiRows.length} siswa)
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="doc-table text-[10px]">
            <thead>
              <tr>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                  No
                </th>
                {showNisn && (
                  <th rowSpan={2} className="w-[10%] align-middle px-1.5">
                    NISN
                  </th>
                )}
                <th rowSpan={2} className="w-[20%] align-middle px-2">
                  Nama Peserta Didik
                </th>
                {showJk && (
                  <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                    L/P
                  </th>
                )}
                <th colSpan={meetingColumns.length} className="text-center px-1">
                  Tanggal / Pertemuan Tatap Muka Ke- (H / S / I / A)
                </th>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                  S
                </th>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                  I
                </th>
                <th rowSpan={2} className="w-[4%] text-center align-middle px-1">
                  A
                </th>
                <th rowSpan={2} className="w-[8%] text-center align-middle px-1">
                  % Hadir
                </th>
              </tr>
              <tr>
                {meetingColumns.map((p) => (
                  <th key={p} className="text-center font-mono px-0.5 min-w-[20px]">
                    P{p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {presensiRows.map((siswa, sIdx) => (
                <tr key={`${siswa.no}-${siswa.namaSiswa}-${sIdx}`}>
                  <td className="text-center font-mono tabular-nums px-1">{siswa.no}</td>
                  {showNisn && (
                    <td className="font-mono text-slate-600 px-1.5">{siswa.nisn || '-'}</td>
                  )}
                  <td className="font-medium text-slate-900 px-2">{siswa.namaSiswa}</td>
                  {showJk && (
                    <td className="text-center font-mono text-slate-700 px-1">
                      {siswa.jenisKelamin || '-'}
                    </td>
                  )}
                  {meetingColumns.map((p) => {
                    const isSakit = siswa.sakitCount > 0 && p === Math.min(jumlahPertemuan, 3 + (sIdx % 3));
                    const isIzin =
                      !isSakit &&
                      siswa.izinCount > 0 &&
                      p === Math.min(jumlahPertemuan, 6 + (sIdx % 4));
                    const mark = isSakit ? 'S' : isIzin ? 'I' : '✓';
                    return (
                      <td
                        key={p}
                        className={`text-center font-mono px-0.5 ${
                          isSakit
                            ? 'text-amber-700 font-bold bg-amber-50/60'
                            : isIzin
                              ? 'text-blue-800 font-bold bg-blue-50/60'
                              : 'text-slate-600'
                        }`}
                      >
                        {mark}
                      </td>
                    );
                  })}
                  <td className="text-center font-mono tabular-nums px-1">{siswa.sakitCount}</td>
                  <td className="text-center font-mono tabular-nums px-1">{siswa.izinCount}</td>
                  <td className="text-center font-mono tabular-nums px-1">{siswa.alpaCount}</td>
                  <td className="text-center font-mono font-bold tabular-nums text-blue-900 px-1">
                    {siswa.persentaseKehadiran}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5">
          Keterangan: ✓ = Hadir, S = Sakit, I = Izin, A = Alpa (Tanpa Keterangan). Kolom pertemuan
          terisi format dasar siap cetak/sesuaikan.
        </p>
      </section>

      {/* Bagian B: Jurnal Perkembangan Sikap & Profil Lulusan */}
      <section className="print-avoid-break">
        <h2 className="text-sm font-bold text-slate-900 mb-2">
          B. Jurnal Observasi Perkembangan Sikap &amp; 8 Dimensi Profil Lulusan
          {isMadrasah ? ' (P5RA)' : ''}
        </h2>
        <div className="overflow-x-auto">
          <table className="doc-table text-[11px]">
            <thead>
              <tr>
                <th className="w-[4%] text-center">No</th>
                <th className="w-[12%]">Tanggal / Pekan</th>
                <th className="w-[18%]">Nama Peserta Didik</th>
                <th className="w-[18%]">
                  Dimensi Profil Lulusan{isMadrasah ? ' / Nilai P5RA' : ''}
                </th>
                <th className="w-[26%]">Catatan Kejadian / Observasi Perilaku</th>
                <th className="w-[22%]">Kategori &amp; Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody>
              {sikapRows.map((row, idx) => {
                const isPositif = row.kategori === 'Positif';
                return (
                  <tr key={`${row.no}-${row.namaSiswa}-${idx}`}>
                    <td className="text-center font-mono tabular-nums">{row.no}</td>
                    <td className="text-slate-700">{row.tanggal}</td>
                    <td className="font-semibold text-slate-900">{row.namaSiswa}</td>
                    <td className="text-slate-800">{row.dimensiProfilAtauP5RA}</td>
                    <td className="text-slate-800">{row.catatanPerilaku}</td>
                    <td className="align-top">
                      <p
                        className={`font-semibold mb-0.5 ${
                          isPositif ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {row.kategori}
                      </p>
                      <p className="text-slate-700">{row.tindakLanjut}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <SignatureBlock input={input} />
    </article>
  );
};
