import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  FileText,
  Layers,
  Printer,
  ZoomIn,
} from 'lucide-react';
import {
  formatRupiah,
  type SiapbosCloudWorkspace,
  type SiapbosKasClosing,
  type SiapbosTransaction,
} from '../../shared/siapbosTypes.ts';
import type { KopSuratConfig, PaperSize, SchoolSettings } from '../types/schoolAdmin.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';
import {
  SIAPBOS_DOC_CATALOG,
  SiapBosPrintBundle,
  type SiapbosDocKind,
} from './SiapBosPrintBundle.tsx';

interface SiapBosDocumentPreviewerProps {
  workspace: SiapbosCloudWorkspace;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  onChangePaperSize?: (size: PaperSize) => void;
  docKind: SiapbosDocKind;
  onChangeDocKind: (kind: SiapbosDocKind) => void;
  selectedTx: SiapbosTransaction | null;
  onSelectTxId: (txId: string) => void;
  selectedClosing: SiapbosKasClosing | null;
  cloudSynced: boolean;
  onNotice?: (msg: string | null) => void;
}

export const SiapBosDocumentPreviewer: React.FC<SiapBosDocumentPreviewerProps> = ({
  workspace,
  schoolSettings,
  kopSurat,
  paperSize,
  onChangePaperSize,
  docKind,
  onChangeDocKind,
  selectedTx,
  onSelectTxId,
  selectedClosing,
  cloudSynced,
  onNotice,
}) => {
  const [zoomPercent, setZoomPercent] = useState<75 | 90 | 100>(90);
  const [exportingPdf, setExportingPdf] = useState(false);
  const printAreaRef = useRef<HTMLDivElement | null>(null);

  const activeDocMeta = useMemo(
    () => SIAPBOS_DOC_CATALOG.find((d) => d.id === docKind) ?? SIAPBOS_DOC_CATALOG[0],
    [docKind]
  );

  const bundleGroups = useMemo(
    () => ({
      bundle: SIAPBOS_DOC_CATALOG.filter((d) => d.group === 'bundle'),
      transaksi: SIAPBOS_DOC_CATALOG.filter((d) => d.group === 'transaksi'),
      pembukuan: SIAPBOS_DOC_CATALOG.filter((d) => d.group === 'pembukuan'),
    }),
    []
  );

  const handleDownloadPdf = async () => {
    if (!printAreaRef.current || exportingPdf) return;
    setExportingPdf(true);
    try {
      await downloadSchoolDocumentPdf(
        printAreaRef.current,
        `SIAPBOS_${docKind}_${workspace.profile.tahunAnggaran}`,
        paperSize
      );
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Previewer Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Pilih Transaksi SPJ
              </label>
              <select
                value={selectedTx?.id || ''}
                onChange={(e) => onSelectTxId(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white max-w-xs"
              >
                {workspace.transactions.length === 0 ? (
                  <option value="">-- Belum ada transaksi --</option>
                ) : (
                  workspace.transactions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nomorBukti} · {t.uraianKegiatan} ({formatRupiah(t.nominalBruto)})
                    </option>
                  ))
                )}
              </select>
            </div>

            {onChangePaperSize && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ukuran Kertas Resmi
                </label>
                <div className="inline-flex rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => onChangePaperSize('F4')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      paperSize === 'F4'
                        ? 'bg-white text-[#0F294A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    F4 (Folio)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePaperSize('A4')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      paperSize === 'A4'
                        ? 'bg-white text-[#0F294A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    A4
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Zoom Kertas
              </label>
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <ZoomIn className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5" />
                {([75, 90, 100] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setZoomPercent(pct)}
                    className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors ${
                      zoomPercent === pct
                        ? 'bg-white text-[#0F294A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onChangeDocKind('bundle_all');
                window.setTimeout(() => {
                  printSchoolDocument(
                    printAreaRef.current,
                    `Bundel_SPJ_Audit_BOSP_${workspace.profile.tahunAnggaran}`,
                    paperSize,
                    onNotice
                  );
                }, 90);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#0F294A] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Cetak Bundel SPJ (1 Klik)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                printSchoolDocument(
                  printAreaRef.current,
                  `SIAPBOS_${docKind}_${workspace.profile.tahunAnggaran}`,
                  paperSize,
                  onNotice
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Preview &amp; Cetak ({paperSize})</span>
            </button>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingPdf ? 'Menyusun PDF...' : 'Unduh PDF'}</span>
            </button>
          </div>
        </div>

        {/* Clean typographic status bar (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-[#0F294A]" />
            <span className="font-bold text-[#0F294A]">
              {activeDocMeta.code} · {activeDocMeta.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Format Kertas: {paperSize === 'F4' ? 'F4 Folio (215 × 330 mm)' : 'A4 (210 × 297 mm)'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-800 font-medium">
            {cloudSynced ? <Cloud className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>{cloudSynced ? 'Tersimpan di Cloud' : 'Tersimpan Otomatis'}</span>
          </div>
        </div>
      </div>

      {/* Split-Pane Virtual Paper Previewer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Document Selector Rail */}
        <aside className="no-print xl:col-span-3 bg-white border border-slate-200 rounded-xl p-3 space-y-4">
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-bold text-slate-500">Bundel Otomatis</p>
            {bundleGroups.bundle.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onChangeDocKind(d.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                  docKind === d.id
                    ? 'bg-[#0F294A] text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{d.label}</span>
                <span className="font-mono text-[10px] opacity-75 shrink-0">{d.code}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-3">
            <p className="px-2 text-[11px] font-bold text-slate-500">Bukti Transaksi (A–I)</p>
            {bundleGroups.transaksi.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onChangeDocKind(d.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                  docKind === d.id
                    ? 'bg-[#0F294A] text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{d.label}</span>
                <span className="font-mono text-[10px] opacity-75 shrink-0">{d.code}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-3">
            <p className="px-2 text-[11px] font-bold text-slate-500">Pembukuan &amp; SPJ (J)</p>
            {bundleGroups.pembukuan.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onChangeDocKind(d.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                  docKind === d.id
                    ? 'bg-[#0F294A] text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{d.label}</span>
                <span className="font-mono text-[10px] opacity-75 shrink-0">{d.code}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Right Virtual Paper Canvas */}
        <div className="xl:col-span-9 bg-slate-200/80 border border-slate-300 rounded-xl p-4 sm:p-6 overflow-x-auto">
          <div
            style={
              zoomPercent === 100
                ? undefined
                : {
                    transform: `scale(${zoomPercent / 100})`,
                    transformOrigin: 'top center',
                  }
            }
          >
            <div ref={printAreaRef} id="printable-area" className="print-container">
              <SiapBosPrintBundle
                workspace={workspace}
                schoolSettings={schoolSettings}
                kopSurat={kopSurat}
                paperSize={paperSize}
                docKind={docKind}
                selectedTx={selectedTx}
                selectedClosing={selectedClosing}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
