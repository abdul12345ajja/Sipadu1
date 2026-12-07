import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  Coins,
  FileSpreadsheet,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import { formatRupiahId } from '../data/schoolTemplates.ts';
import { getInstitutionalTerminology, supportsWakasek } from '../utils/schoolGovernance.ts';

type PrincipalEditorTab =
  | 'rkjm_rkt'
  | 'rkas'
  | 'kosp'
  | 'kehadiran_mutasi'
  | 'kaldik_jadwal'
  | 'supervisi_pengawas';

export const PrincipalDocEditors: React.FC = () => {
  const { principalDocs, schoolSettings, masterTeachers, updatePrincipalDocs } = useSchoolContext();
  const [activeTab, setActiveTab] = useState<PrincipalEditorTab>('rkas');
  const term = getInstitutionalTerminology(schoolSettings.jenjang);
  const allowWakasek = supportsWakasek(schoolSettings.jenjang);

  const rkasTotal = useMemo(
    () =>
      principalDocs.rkasItems.reduce(
        (sum, it) => sum + Math.max(0, it.volume) * Math.max(0, it.hargaSatuan),
        0
      ),
    [principalDocs.rkasItems]
  );
  const rkasSaldo = Math.max(0, principalDocs.paguBosTahunan) - rkasTotal;

  const ratedSupervisi = principalDocs.supervisiScores.filter((s) => s.skor > 0);
  const supervisiFinal =
    ratedSupervisi.length > 0
      ? Math.round(
          ((ratedSupervisi.reduce((s, r) => s + r.skor, 0) / ratedSupervisi.length) / 4) * 1000
        ) / 10
      : 0;

  const tabs: Array<{ id: PrincipalEditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'rkas', label: 'RKAS & Dana BOS', icon: <Coins className="w-3.5 h-3.5" /> },
    { id: 'rkjm_rkt', label: 'RKJM (4 Thn) & RKT', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    {
      id: 'kosp',
      label: term.isMadrasah ? 'KOM / KSP Dokumen 1 (7 Bab + 6 Lampiran)' : 'KSP Dokumen 1 (7 Bab + 6 Lampiran)',
      icon: <BookOpenCheck className="w-3.5 h-3.5" />,
    },
    { id: 'kehadiran_mutasi', label: 'Kehadiran & Mutasi', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'kaldik_jadwal', label: 'Kaldik & Jadwal Induk', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'supervisi_pengawas', label: 'Supervisi/PKG & Pengawas', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
            Editor Konten Dokumen Kepala Sekolah (Real-Time Live Preview)
          </h3>
          <p className="text-[11px] text-slate-600">
            Seluruh input di bawah ini langsung mengisi draf RKJM, RKT, RKAS BOS, KOSP, Rekap Kehadiran, Mutasi, Jadwal Induk, dan Supervisi PKG.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. RKAS BOS */}
      {activeTab === 'rkas' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Pagu Penerimaan BOS Tahunan (Rp)</span>
              <input
                type="number"
                min={0}
                value={principalDocs.paguBosTahunan || ''}
                placeholder="0"
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    paguBosTahunan: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </label>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Total Rencana Belanja</span>
              <span className="font-mono font-bold text-sm text-[#0F294A]">
                {formatRupiahId(rkasTotal)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Sisa / Saldo Anggaran BOS</span>
              <span
                className={`font-mono font-bold text-sm ${
                  rkasSaldo < 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {formatRupiahId(rkasSaldo)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-bold text-[#0F294A]">Daftar Rincian Belanja RKAS</span>
            <button
              type="button"
              onClick={() =>
                updatePrincipalDocs({
                  ...principalDocs,
                  rkasItems: [
                    ...principalDocs.rkasItems,
                    {
                      id: `rkas-${Date.now().toString(36)}`,
                      kodeRekening: '',
                      uraianKegiatan: '',
                      volume: 1,
                      satuan: 'Paket',
                      hargaSatuan: 0,
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris Belanja</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="p-2 text-left">Kode Rekening</th>
                  <th className="p-2 text-left">Uraian Kegiatan / Belanja</th>
                  <th className="p-2 text-right w-20">Vol</th>
                  <th className="p-2 text-left w-24">Satuan</th>
                  <th className="p-2 text-right w-32">Harga Satuan</th>
                  <th className="p-2 text-right w-32">Jumlah</th>
                  <th className="p-2 text-center w-12">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {principalDocs.rkasItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-slate-500">
                      Belum ada rincian belanja. Klik &ldquo;Tambah Baris Belanja&rdquo; untuk mengisi RKAS BOS.
                    </td>
                  </tr>
                ) : (
                  principalDocs.rkasItems.map((item) => (
                    <tr key={item.id}>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={item.kodeRekening}
                          placeholder="5.1.02..."
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              rkasItems: principalDocs.rkasItems.map((r) =>
                                r.id === item.id ? { ...r, kodeRekening: e.target.value } : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={item.uraianKegiatan}
                          placeholder="Uraian belanja sekolah"
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              rkasItems: principalDocs.rkasItems.map((r) =>
                                r.id === item.id ? { ...r, uraianKegiatan: e.target.value } : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          min={0}
                          value={item.volume}
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              rkasItems: principalDocs.rkasItems.map((r) =>
                                r.id === item.id
                                  ? { ...r, volume: Math.max(0, Number(e.target.value) || 0) }
                                  : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono text-right"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={item.satuan}
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              rkasItems: principalDocs.rkasItems.map((r) =>
                                r.id === item.id ? { ...r, satuan: e.target.value } : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          min={0}
                          value={item.hargaSatuan}
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              rkasItems: principalDocs.rkasItems.map((r) =>
                                r.id === item.id
                                  ? { ...r, hargaSatuan: Math.max(0, Number(e.target.value) || 0) }
                                  : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono text-right"
                        />
                      </td>
                      <td className="p-1.5 text-right font-mono font-semibold text-[#0F294A]">
                        {formatRupiahId(item.volume * item.hargaSatuan)}
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          aria-label="Hapus baris belanja"
                          onClick={() =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              rkasItems: principalDocs.rkasItems.filter((r) => r.id !== item.id),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. RKJM & RKT */}
      {activeTab === 'rkjm_rkt' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
          <label className="block space-y-1 max-w-sm">
            <span className="font-semibold text-slate-700">Periode RKJM (4 Tahunan)</span>
            <input
              type="text"
              placeholder="Misal: 2025 – 2029"
              value={principalDocs.periodeRkjm}
              onChange={(e) =>
                updatePrincipalDocs({ ...principalDocs, periodeRkjm: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </label>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Arah Kebijakan Strategis RKJM (4 Tahunan)
              </span>
              <textarea
                rows={4}
                placeholder="Tuliskan prioritas pengembangan mutu sekolah selama 4 tahun..."
                value={principalDocs.rkjmRingkasan}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, rkjmRingkasan: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Prioritas Program Kerja RKT (Tahun Berjalan)
              </span>
              <textarea
                rows={4}
                placeholder="Tuliskan fokus program operasional RKT tahun pelajaran ini..."
                value={principalDocs.rktRingkasan}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, rktRingkasan: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
          </div>
        </div>
      )}

      {/* 3. KSP / KOM Dokumen 1 (Cover, Pengesahan, BAB I–VII + 6 Lampiran) */}
      {activeTab === 'kosp' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
            Menyusun <strong>{term.kurikulumDocTitle}</strong> lengkap: Cover, Lembar Pengesahan 4
            Pejabat, Kata Pengantar &amp; Daftar Isi, BAB I–VII, Analisis SWOT, Rapor Pendidikan,
            Struktur Intrakurikuler JP, {term.kokurikulerLabel}, KKTP, Kaldik, serta 6 Lampiran Resmi (
            {allowWakasek
              ? `struktur dengan ${term.isMadrasah ? 'Wakamad' : 'Wakasek'} Kurikulum/Kesiswaan`
              : 'struktur khusus SD/MI/PAUD tanpa Wakasek'}
            ).
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Kode Pos &amp; Identitas Cover</span>
              <input
                type="text"
                placeholder="Misal: 44151"
                value={principalDocs.kosp.kodePos ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, kodePos: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Tanggal Rapat Pleno Penyusunan KSP (Lampiran 3–5)
              </span>
              <input
                type="text"
                placeholder="Misal: 10 Juli 2026"
                value={principalDocs.kosp.tanggalRapatKsp ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, tanggalRapatKsp: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Nama Ketua {term.komiteLabel} (Lembar Pengesahan)
              </span>
              <input
                type="text"
                placeholder="Nama Ketua Komite (kosongkan untuk garis titik-titik)"
                value={principalDocs.kosp.komiteNama ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, komiteNama: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Nama {term.dinasPengesahJabatan} (Pengesah Kanan Bawah)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Nama Pejabat Pengesah"
                  value={principalDocs.kosp.dinasPengesahNama ?? ''}
                  onChange={(e) =>
                    updatePrincipalDocs({
                      ...principalDocs,
                      kosp: { ...principalDocs.kosp, dinasPengesahNama: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="NIP Pejabat Pengesah"
                  value={principalDocs.kosp.dinasPengesahNip ?? ''}
                  onChange={(e) =>
                    updatePrincipalDocs({
                      ...principalDocs,
                      kosp: { ...principalDocs.kosp, dinasPengesahNip: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
            </label>

            <label className="space-y-1 lg:col-span-2">
              <span className="font-semibold text-slate-700">
                Bab I · Karakteristik {term.satuanLabel}
              </span>
              <textarea
                rows={2}
                value={principalDocs.kosp.karakteristik}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, karakteristik: e.target.value },
                  })
                }
                placeholder="Konteks sosial budaya, keunggulan daerah, sumber daya, dan profil peserta didik..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Analisis SWOT — Kekuatan (Strength)</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.swotStrength ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, swotStrength: e.target.value },
                  })
                }
                placeholder="Kualifikasi guru, kultur belajar, dukungan komite..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Analisis SWOT — Kelemahan (Weakness)</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.swotWeakness ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, swotWeakness: e.target.value },
                  })
                }
                placeholder="Keterbatasan perangkat TIK, variasi kesiapan belajar..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Analisis SWOT — Peluang (Opportunity)</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.swotOpportunity ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, swotOpportunity: e.target.value },
                  })
                }
                placeholder="Dukungan Pemda/Kemenag, kemitraan DUDI/komunitas..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Analisis SWOT — Ancaman (Threat)</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.swotThreat ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, swotThreat: e.target.value },
                  })
                }
                placeholder="Disrupsi gawai, perubahan regulasi & sosial..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1 lg:col-span-2">
              <span className="font-semibold text-slate-700">
                Ringkasan Rapor Pendidikan &amp; Perencanaan Berbasis Data (PBD)
              </span>
              <textarea
                rows={2}
                value={principalDocs.kosp.raporPendidikanCatatan ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, raporPendidikanCatatan: e.target.value },
                  })
                }
                placeholder="Capaian literasi, numerasi, karakter, dan iklim keamanan satuan pendidikan..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Bab II · Visi {term.satuanLabel}</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.visi}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, visi: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Bab II · Misi &amp; Tujuan</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.misi}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, misi: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Bab III · Intrakurikuler</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.intrakurikuler}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, intrakurikuler: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Bab III · {term.kokurikulerLabel} &amp; Ekstrakurikuler
              </span>
              <textarea
                rows={2}
                value={principalDocs.kosp.kokurikuler}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, kokurikuler: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Program Pembiasaan &amp; Budaya Sekolah</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.pembiasaanProgram ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, pembiasaanProgram: e.target.value },
                  })
                }
                placeholder="7 Kebiasaan Anak Indonesia Hebat, literasi pagi, ibadah berjamaah..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Pengembangan Diri &amp; Ekstrakurikuler</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.pengembanganDiri ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, pengembanganDiri: e.target.value },
                  })
                }
                placeholder="Pramuka, olahraga, seni, olimpiade, atau layanan BK..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Bab V · Perencanaan Pembelajaran</span>
              <textarea
                rows={2}
                value={principalDocs.kosp.perencanaanPembelajaran}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, perencanaanPembelajaran: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Bab VI · Evaluasi, Pendampingan &amp; Pengembangan Profesi
              </span>
              <textarea
                rows={2}
                value={principalDocs.kosp.evaluasiPendampingan}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, evaluasiPendampingan: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Susunan Tim Pengembang Kurikulum / TPK (Lampiran 2)
              </span>
              <textarea
                rows={2}
                value={principalDocs.kosp.timPengembangKurikulum ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, timPengembangKurikulum: e.target.value },
                  })
                }
                placeholder="Opsional — otomatis diisi dari Master Guru & bebas Wakasek untuk SD/MI"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">
                Catatan Validasi {term.pengawasLabel} (Lampiran 6)
              </span>
              <textarea
                rows={2}
                value={principalDocs.kosp.pengawasCatatanValidasi ?? ''}
                onChange={(e) =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    kosp: { ...principalDocs.kosp, pengawasCatatanValidasi: e.target.value },
                  })
                }
                placeholder="Catatan telaah dan rekomendasi pengawas..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
          </div>
        </div>
      )}

      {/* 4. Kehadiran & Mutasi */}
      {activeTab === 'kehadiran_mutasi' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Bulan Rekap Kehadiran Guru</span>
              <input
                type="text"
                placeholder="Misal: November 2025"
                value={principalDocs.bulanRekapKehadiran}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, bulanRekapKehadiran: e.target.value })
                }
                className="px-3 py-1.5 border border-slate-300 rounded-md"
              />
            </label>
            <div className="flex gap-2">
              {masterTeachers.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    updatePrincipalDocs({
                      ...principalDocs,
                      teacherAttendance: masterTeachers.map((t) => ({
                        id: `att-${t.id}`,
                        namaGuru: t.namaGuru,
                        nikNip: t.nikNip,
                        hadir: 22,
                        sakit: 0,
                        izin: 0,
                        alpa: 0,
                      })),
                    })
                  }
                  className="px-3 py-1.5 font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-md"
                >
                  Salin dari Master Guru ({masterTeachers.length})
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  updatePrincipalDocs({
                    ...principalDocs,
                    teacherAttendance: [
                      ...principalDocs.teacherAttendance,
                      {
                        id: `att-${Date.now().toString(36)}`,
                        namaGuru: '',
                        nikNip: '',
                        hadir: 0,
                        sakit: 0,
                        izin: 0,
                        alpa: 0,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Guru</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2 text-left">Nama Guru</th>
                  <th className="p-2 text-left">NIK/NIP</th>
                  <th className="p-2 text-right w-16">Hadir</th>
                  <th className="p-2 text-right w-16">Sakit</th>
                  <th className="p-2 text-right w-16">Izin</th>
                  <th className="p-2 text-right w-16">Alpa</th>
                  <th className="p-2 text-center w-10">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {principalDocs.teacherAttendance.map((row) => (
                  <tr key={row.id}>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={row.namaGuru}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            teacherAttendance: principalDocs.teacherAttendance.map((r) =>
                              r.id === row.id ? { ...r, namaGuru: e.target.value } : r
                            ),
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-300 rounded"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={row.nikNip}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            teacherAttendance: principalDocs.teacherAttendance.map((r) =>
                              r.id === row.id ? { ...r, nikNip: e.target.value } : r
                            ),
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-300 rounded font-mono"
                      />
                    </td>
                    {(['hadir', 'sakit', 'izin', 'alpa'] as const).map((field) => (
                      <td key={field} className="p-1.5">
                        <input
                          type="number"
                          min={0}
                          value={row[field]}
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              teacherAttendance: principalDocs.teacherAttendance.map((r) =>
                                r.id === row.id
                                  ? { ...r, [field]: Math.max(0, Number(e.target.value) || 0) }
                                  : r
                              ),
                            })
                          }
                          className="w-full px-1.5 py-1 border border-slate-300 rounded font-mono text-right"
                        />
                      </td>
                    ))}
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            teacherAttendance: principalDocs.teacherAttendance.filter(
                              (r) => r.id !== row.id
                            ),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <span className="font-bold text-[#0F294A]">Mutasi Peserta Didik per Kelas</span>
            <button
              type="button"
              onClick={() =>
                updatePrincipalDocs({
                  ...principalDocs,
                  studentMutations: [
                    ...principalDocs.studentMutations,
                    {
                      id: `mut-${Date.now().toString(36)}`,
                      kelas: '',
                      awalL: 0,
                      awalP: 0,
                      masukL: 0,
                      masukP: 0,
                      keluarL: 0,
                      keluarP: 0,
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris Kelas</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2 text-left">Kelas</th>
                  <th className="p-2 text-right">Awal L</th>
                  <th className="p-2 text-right">Awal P</th>
                  <th className="p-2 text-right">Masuk L</th>
                  <th className="p-2 text-right">Masuk P</th>
                  <th className="p-2 text-right">Keluar L</th>
                  <th className="p-2 text-right">Keluar P</th>
                  <th className="p-2 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {principalDocs.studentMutations.map((m) => (
                  <tr key={m.id}>
                    <td className="p-1.5">
                      <input
                        type="text"
                        placeholder="Kelas 1A"
                        value={m.kelas}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            studentMutations: principalDocs.studentMutations.map((r) =>
                              r.id === m.id ? { ...r, kelas: e.target.value } : r
                            ),
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-300 rounded"
                      />
                    </td>
                    {(['awalL', 'awalP', 'masukL', 'masukP', 'keluarL', 'keluarP'] as const).map(
                      (field) => (
                        <td key={field} className="p-1.5">
                          <input
                            type="number"
                            min={0}
                            value={m[field]}
                            onChange={(e) =>
                              updatePrincipalDocs({
                                ...principalDocs,
                                studentMutations: principalDocs.studentMutations.map((r) =>
                                  r.id === m.id
                                    ? { ...r, [field]: Math.max(0, Number(e.target.value) || 0) }
                                    : r
                                ),
                              })
                            }
                            className="w-16 px-1.5 py-1 border border-slate-300 rounded font-mono text-right"
                          />
                        </td>
                      )
                    )}
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            studentMutations: principalDocs.studentMutations.filter(
                              (r) => r.id !== m.id
                            ),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Kaldik & Jadwal Induk */}
      {activeTab === 'kaldik_jadwal' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#0F294A]">Agenda Kalender Pendidikan</span>
            <button
              type="button"
              onClick={() =>
                updatePrincipalDocs({
                  ...principalDocs,
                  kaldikEvents: [
                    ...principalDocs.kaldikEvents,
                    {
                      id: `kd-${Date.now().toString(36)}`,
                      bulan: '',
                      hariEfektif: 22,
                      liburNasional: 1,
                      kegiatanSekolah: '',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Bulan Kaldik</span>
            </button>
          </div>
          {principalDocs.kaldikEvents.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="p-2 text-left">Bulan</th>
                    <th className="p-2 text-right w-24">Hari Efektif</th>
                    <th className="p-2 text-right w-24">Libur</th>
                    <th className="p-2 text-left">Kegiatan Resmi Sekolah</th>
                    <th className="p-2 text-center w-10">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {principalDocs.kaldikEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={ev.bulan}
                          placeholder="Juli 2025"
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              kaldikEvents: principalDocs.kaldikEvents.map((r) =>
                                r.id === ev.id ? { ...r, bulan: e.target.value } : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          min={0}
                          value={ev.hariEfektif}
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              kaldikEvents: principalDocs.kaldikEvents.map((r) =>
                                r.id === ev.id
                                  ? { ...r, hariEfektif: Math.max(0, Number(e.target.value) || 0) }
                                  : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono text-right"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          min={0}
                          value={ev.liburNasional}
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              kaldikEvents: principalDocs.kaldikEvents.map((r) =>
                                r.id === ev.id
                                  ? { ...r, liburNasional: Math.max(0, Number(e.target.value) || 0) }
                                  : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono text-right"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={ev.kegiatanSekolah}
                          placeholder="MPLS / STS / SAS"
                          onChange={(e) =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              kaldikEvents: principalDocs.kaldikEvents.map((r) =>
                                r.id === ev.id ? { ...r, kegiatanSekolah: e.target.value } : r
                              ),
                            })
                          }
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              kaldikEvents: principalDocs.kaldikEvents.filter((r) => r.id !== ev.id),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <span className="font-bold text-[#0F294A]">Jadwal Pelajaran Induk (Kode Guru)</span>
            <button
              type="button"
              onClick={() =>
                updatePrincipalDocs({
                  ...principalDocs,
                  masterSchedule: [
                    ...principalDocs.masterSchedule,
                    {
                      id: `ms-${Date.now().toString(36)}`,
                      hari: 'Senin',
                      jamKe: '1–2',
                      waktu: '07.30–08.50',
                      kelas: '',
                      mataPelajaran: '',
                      kodeGuru: 'G-01',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris Jadwal Induk</span>
            </button>
          </div>
          {principalDocs.masterSchedule.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="p-2 text-left">Hari</th>
                    <th className="p-2 text-left">Jam Ke</th>
                    <th className="p-2 text-left">Waktu</th>
                    <th className="p-2 text-left">Kelas</th>
                    <th className="p-2 text-left">Mata Pelajaran</th>
                    <th className="p-2 text-left">Kode Guru</th>
                    <th className="p-2 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {principalDocs.masterSchedule.map((row) => (
                    <tr key={row.id}>
                      {(['hari', 'jamKe', 'waktu', 'kelas', 'mataPelajaran', 'kodeGuru'] as const).map(
                        (field) => (
                          <td key={field} className="p-1.5">
                            <input
                              type="text"
                              value={row[field]}
                              onChange={(e) =>
                                updatePrincipalDocs({
                                  ...principalDocs,
                                  masterSchedule: principalDocs.masterSchedule.map((r) =>
                                    r.id === row.id ? { ...r, [field]: e.target.value } : r
                                  ),
                                })
                              }
                              className="w-full px-2 py-1 border border-slate-300 rounded"
                            />
                          </td>
                        )
                      )}
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updatePrincipalDocs({
                              ...principalDocs,
                              masterSchedule: principalDocs.masterSchedule.filter(
                                (r) => r.id !== row.id
                              ),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 6. Supervisi / PKG & Pengawas Pembina Signature */}
      {activeTab === 'supervisi_pengawas' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Guru yang Disupervisi</span>
              <input
                type="text"
                placeholder="Pilih atau ketik nama guru"
                value={principalDocs.supervisiNamaGuru}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, supervisiNamaGuru: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Mapel &amp; Kelas Observasi</span>
              <input
                type="text"
                placeholder="Misal: Matematika · Kelas 7A"
                value={principalDocs.supervisiMapelKelas}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, supervisiMapelKelas: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </label>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Nilai Akhir PKG Otomatis</span>
              <span className="font-mono font-bold text-sm text-[#0F294A]">
                {ratedSupervisi.length > 0 ? `${supervisiFinal.toFixed(1)} / 100` : 'Belum dinilai'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2 text-left">Tahap</th>
                  <th className="p-2 text-left">Indikator Penilaian</th>
                  <th className="p-2 text-center w-24">Skor (1–4)</th>
                  <th className="p-2 text-left">Catatan / Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {principalDocs.supervisiScores.map((s) => (
                  <tr key={s.id}>
                    <td className="p-2 font-semibold text-slate-700 whitespace-nowrap">{s.tahap}</td>
                    <td className="p-2 text-slate-800">{s.indikator}</td>
                    <td className="p-1.5 text-center">
                      <select
                        value={s.skor}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            supervisiScores: principalDocs.supervisiScores.map((r) =>
                              r.id === s.id ? { ...r, skor: Number(e.target.value) } : r
                            ),
                          })
                        }
                        className="px-2 py-1 border border-slate-300 rounded font-mono bg-white"
                      >
                        <option value={0}>—</option>
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                        <option value={4}>4</option>
                      </select>
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={s.catatan}
                        placeholder="Catatan pembinaan..."
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            supervisiScores: principalDocs.supervisiScores.map((r) =>
                              r.id === s.id ? { ...r, catatan: e.target.value } : r
                            ),
                          })
                        }
                        className="w-full px-2 py-1 border border-slate-300 rounded"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <p className="font-bold text-[#0F294A]">
              Penanda Tangan Tambahan Sisi Kiri Dokumen Kepala Sekolah (Opsional — Pengawas / Ketua Komite)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Jabatan (Misal: Pengawas Pembina)"
                value={principalDocs.pengawasJabatan}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, pengawasJabatan: e.target.value })
                }
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                placeholder="Nama Pejabat (kosongkan jika tidak perlu)"
                value={principalDocs.pengawasNama}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, pengawasNama: e.target.value })
                }
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                placeholder="NIP Pejabat (opsional)"
                value={principalDocs.pengawasNip}
                onChange={(e) =>
                  updatePrincipalDocs({ ...principalDocs, pengawasNip: e.target.value })
                }
                className="px-3 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
