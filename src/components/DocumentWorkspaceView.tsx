import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Loader2,
  Lock,
  Printer,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type {
  AdminDocumentBlock,
  ChapterHeaderLines,
  HydratedAdminDocument,
  PaperSize,
} from '../types/schoolAdmin.ts';
import {
  buildPrincipalOfficialDoc,
  getPrincipalSampleDocByTemplateId,
} from '../data/principalSamplePack.ts';
import { resolveEffectiveLogos } from '../utils/regionalLogos.ts';
import { printDocumentContainer } from '../utils/printHelper.ts';
import {
  downloadSchoolDocumentDocx,
  downloadSchoolDocumentPdf,
  printSchoolDocument,
} from '../utils/schoolExport.ts';
import { APP_COPYRIGHT_FULL } from '../utils/schoolGovernance.ts';
import { TIER_INFO } from '../utils/schoolPricing.ts';
import { PrincipalOfficialDocSheets } from './PrincipalOfficialSheetRenderer.tsx';

interface DocumentPageGroup {
  id: string;
  label: string;
  blocks: AdminDocumentBlock[];
}

function paginateDocumentBlocks(blocks: AdminDocumentBlock[]): DocumentPageGroup[] {
  const pages: DocumentPageGroup[] = [];
  let current: AdminDocumentBlock[] = [];

  const flushCurrent = (fallbackLabel?: string) => {
    if (current.length === 0) return;
    const first = current[0];
    const pageNum = pages.length + 1;
    let label = fallbackLabel || `Halaman ${pageNum}`;
    if (first.kind === 'cover') {
      label = `Halaman ${pageNum} · Cover`;
    } else if (first.kind === 'pengesahan') {
      label = `Halaman ${pageNum} · Lembar Pengesahan`;
    } else if (first.kind === 'toc') {
      label = `Halaman ${pageNum} · Daftar Isi`;
    } else if ('title' in first && first.title) {
      const shortTitle = first.title.length > 42 ? `${first.title.slice(0, 42)}…` : first.title;
      label = `Halaman ${pageNum} · ${shortTitle}`;
    }
    pages.push({
      id: `doc-page-${pageNum}-${first.id}`,
      label,
      blocks: current,
    });
    current = [];
  };

  for (const block of blocks) {
    const isStandalonePage =
      block.kind === 'cover' || block.kind === 'pengesahan' || block.kind === 'toc';
    const startsNewPage = isStandalonePage || Boolean('pageBreakBefore' in block && block.pageBreakBefore);
    const endsPage = isStandalonePage || Boolean('pageBreakAfter' in block && block.pageBreakAfter);

    if (startsNewPage && current.length > 0) {
      flushCurrent();
    }

    current.push(block);

    if (endsPage) {
      flushCurrent();
    }
  }

  flushCurrent();

  if (pages.length === 0) {
    return [{ id: 'doc-page-1', label: 'Halaman 1', blocks: [] }];
  }
  return pages;
}

function resolveTableColumnWidths(columns: string[], explicit?: string[]): string[] {
  if (explicit && explicit.length === columns.length) {
    return explicit;
  }
  const count = columns.length;
  if (count <= 0) return [];
  if (count === 1) return ['100%'];

  const weights = columns.map((raw) => {
    const h = raw.trim().toLowerCase();
    if (h === 'no' || h === 'no.' || h === 'urut') return 6;
    if (/^(jp|jtm|sks|vol|volume|skor|kkm|kktp|nilai|l|p|jml|jumlah|jam|hari|kode)$/.test(h)) return 8;
    if (/^(nisn|nip|nik|semester|kelas|fase|bulan|tanggal|level|bentuk|kondisi|satuan|status)$/.test(h)) return 12;
    if (/^(elemen|bab|materi|indikator|tujuan|uraian|kegiatan|deskripsi|catatan|soal|naskah|rubrik|pertanyaan|tindak lanjut|kompetensi)/.test(h)) {
      return 28;
    }
    if (/^(nama|guru|peserta didik|siswa|jabatan|komponen)/.test(h)) return 22;
    return 15;
  });

  const sum = weights.reduce((acc, w) => acc + w, 0) || 1;
  return weights.map((w) => `${((w / sum) * 100).toFixed(1)}%`);
}

interface DocumentWorkspaceViewProps {
  documentRecord: HydratedAdminDocument;
  paperSize: PaperSize;
  isUnlocked: boolean;
  hasActiveSubscription: boolean;
  hasDocxAccess: boolean;
  subjectRestriction?: { restricted: boolean; reason?: string };
  pendingQueuedAction: {
    scopedDocumentId: string;
    action: 'print' | 'pdf' | 'docx';
  } | null;
  onChangePaperSize: (size: PaperSize) => void;
  onClearQueuedAction: () => void;
  onBack: () => void;
  onRequestUnlockAndExecute: (
    doc: HydratedAdminDocument,
    action: 'print' | 'pdf' | 'docx'
  ) => void;
  onOpenSubscriptionModal: () => void;
  onPrintNotice: (msg: string | null) => void;
}

export const DocumentWorkspaceView: React.FC<DocumentWorkspaceViewProps> = ({
  documentRecord,
  paperSize,
  isUnlocked,
  hasActiveSubscription,
  hasDocxAccess,
  subjectRestriction,
  pendingQueuedAction,
  onChangePaperSize,
  onClearQueuedAction,
  onBack,
  onRequestUnlockAndExecute,
  onOpenSubscriptionModal,
  onPrintNotice,
}) => {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);

  const officialBaseDoc = getPrincipalSampleDocByTemplateId(documentRecord.id);
  const [useOfficialPdfLayout, setUseOfficialPdfLayout] = useState<boolean>(() =>
    Boolean(officialBaseDoc)
  );

  useEffect(() => {
    setUseOfficialPdfLayout(Boolean(getPrincipalSampleDocByTemplateId(documentRecord.id)));
  }, [documentRecord.id]);

  const officialIdentity = useMemo(() => {
    const isEmptyOrPlaceholder = (v?: string) =>
      !v || !v.trim() || /^\.+$/.test(v.trim()) || v.includes('________') || /\[.*\]/.test(v);
    return {
      schoolName: !isEmptyOrPlaceholder(documentRecord.signerSchoolName)
        ? documentRecord.signerSchoolName
        : undefined,
      npsn: !isEmptyOrPlaceholder(documentRecord.signerSchoolNpsn)
        ? documentRecord.signerSchoolNpsn
        : undefined,
      city: !isEmptyOrPlaceholder(documentRecord.kotaCetak)
        ? documentRecord.kotaCetak
        : undefined,
      addressShort: !isEmptyOrPlaceholder(documentRecord.signerSchoolLocationLine)
        ? documentRecord.signerSchoolLocationLine
        : undefined,
      addressFull: !isEmptyOrPlaceholder(documentRecord.signerSchoolLocationLine)
        ? documentRecord.signerSchoolLocationLine
        : undefined,
      kepalaSekolah: !isEmptyOrPlaceholder(documentRecord.signerKepalaSekolah)
        ? documentRecord.signerKepalaSekolah
        : undefined,
      nipKepalaSekolah: !isEmptyOrPlaceholder(documentRecord.signerNipKepalaSekolah)
        ? documentRecord.signerNipKepalaSekolah
        : undefined,
    };
  }, [
    documentRecord.signerSchoolName,
    documentRecord.signerSchoolNpsn,
    documentRecord.kotaCetak,
    documentRecord.signerSchoolLocationLine,
    documentRecord.signerKepalaSekolah,
    documentRecord.signerNipKepalaSekolah,
  ]);

  const officialDoc = useMemo(
    () =>
      officialBaseDoc ? buildPrincipalOfficialDoc(documentRecord.id, officialIdentity) : undefined,
    [officialBaseDoc, documentRecord.id, officialIdentity]
  );

  const showOfficialLayout = Boolean(officialDoc && useOfficialPdfLayout);

  const printContainerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const tierMeta = TIER_INFO[documentRecord.tier];
  const isFreeDoc = documentRecord.tier === 'FREE';
  const isSubjectBlocked = Boolean(subjectRestriction?.restricted);
  const effectiveUnlocked = !isSubjectBlocked && (isFreeDoc || isUnlocked);

  const executePrintNow = () => {
    onPrintNotice(null);
    if (showOfficialLayout && officialDoc) {
      printDocumentContainer(
        printContainerRef.current,
        `${documentRecord.code}_${documentRecord.title}`,
        {
          paperSize,
          orientation: officialDoc.hasLandscapePages ? 'landscape' : 'portrait',
          marginMode: 'narrow',
          onFallbackNotice: (msg) => onPrintNotice(msg),
        }
      );
      return;
    }
    printSchoolDocument(
      printContainerRef.current,
      `${documentRecord.code}_${documentRecord.title}`,
      paperSize,
      (msg) => onPrintNotice(msg)
    );
  };

  const executePdfNow = async () => {
    if (downloadingPdf || !sheetRef.current) return;
    setDownloadingPdf(true);
    onPrintNotice(null);
    try {
      await downloadSchoolDocumentPdf(
        sheetRef.current,
        `${documentRecord.code}_${documentRecord.title}`,
        paperSize,
        { isKospBook: documentRecord.id === 'ks-kosp' }
      );
    } catch {
      onPrintNotice(
        `Gagal mengekspor PDF ${paperSize} terkunci. Silakan gunakan tombol Cetak ${paperSize} lalu pilih Save as PDF.`
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const executeDocxNow = async () => {
    if (downloadingDocx) return;
    setDownloadingDocx(true);
    onPrintNotice(null);
    try {
      await downloadSchoolDocumentDocx(documentRecord, paperSize);
    } catch {
      onPrintNotice(
        'Gagal mengekspor file Word (.docx). Silakan coba beberapa saat lagi atau gunakan Download PDF Anti-Edit.'
      );
    } finally {
      setDownloadingDocx(false);
    }
  };

  // Auto-run queued Print / PDF / DOCX immediately once QRIS verification unlocks this document
  useEffect(() => {
    if (!pendingQueuedAction || isSubjectBlocked) return;
    if (pendingQueuedAction.action === 'docx' && !hasDocxAccess) {
      return;
    }
    if (
      pendingQueuedAction.action !== 'docx' &&
      (!effectiveUnlocked || pendingQueuedAction.scopedDocumentId !== documentRecord.scopedDocumentId)
    ) {
      return;
    }

    const action = pendingQueuedAction.action;
    onClearQueuedAction();

    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (action === 'print') {
          executePrintNow();
        } else if (action === 'pdf') {
          void executePdfNow();
        } else if (action === 'docx') {
          void executeDocxNow();
        }
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [effectiveUnlocked, hasDocxAccess, isSubjectBlocked, pendingQueuedAction, documentRecord.scopedDocumentId]);

  const handleClickPrint = () => {
    if (isSubjectBlocked) {
      onPrintNotice(subjectRestriction?.reason || 'Mata pelajaran ini terkunci untuk Tipe Guru Wali Kelas.');
      return;
    }
    if (!effectiveUnlocked) {
      onRequestUnlockAndExecute(documentRecord, 'print');
      return;
    }
    executePrintNow();
  };

  const handleClickPdf = () => {
    if (isSubjectBlocked) {
      onPrintNotice(subjectRestriction?.reason || 'Mata pelajaran ini terkunci untuk Tipe Guru Wali Kelas.');
      return;
    }
    if (!effectiveUnlocked) {
      onRequestUnlockAndExecute(documentRecord, 'pdf');
      return;
    }
    void executePdfNow();
  };

  const handleClickDocx = () => {
    if (isSubjectBlocked) {
      onPrintNotice(subjectRestriction?.reason || 'Mata pelajaran ini terkunci untuk Tipe Guru Wali Kelas.');
      return;
    }
    if (!hasDocxAccess) {
      onRequestUnlockAndExecute(documentRecord, 'docx');
      return;
    }
    void executeDocxNow();
  };

  const kop = documentRecord.kopSurat;
  const effectiveLogos = resolveEffectiveLogos(kop, documentRecord.kotaCetak, documentRecord.jenjang);
  const hasCustomBanner = kop.mode === 'image' && Boolean(kop.bannerImageDataUrl);
  const showPengawasLeft =
    documentRecord.signerMode === 'principal' &&
    Boolean(documentRecord.signerPengawasNama.trim() || documentRecord.signerPengawasJabatan.trim());

  const isPrincipalDoc = documentRecord.ownerScope === 'principal';
  const isKospBook = documentRecord.id === 'ks-kosp';
  const pages = paginateDocumentBlocks(documentRecord.blocks);

  const renderKopHeader = () => (
    <header className="border-b-2 border-[#0F294A] pb-4">
      {hasCustomBanner ? (
        <div className="space-y-1 text-center">
          <img
            src={kop.bannerImageDataUrl}
            alt={`Kop Surat ${documentRecord.signerSchoolName}`}
            className="w-full max-h-36 object-contain mx-auto"
          />
          {documentRecord.includeRegulationRef && documentRecord.regulationLabel && (
            <p className="text-[11px] font-medium text-slate-600">
              {documentRecord.regulationLabel}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          {effectiveLogos.kabupatenLogoUrl ? (
            <img
              src={effectiveLogos.kabupatenLogoUrl}
              alt="Logo Kabupaten / Instansi Pembina"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
            />
          ) : effectiveLogos.sekolahLogoUrl ? (
            <div className="w-16 sm:w-20 shrink-0" aria-hidden="true" />
          ) : null}

          <div className="flex-1 text-center space-y-0.5">
            {kop.headerLine1 && (
              <p className="doc-title-font text-xs font-bold uppercase tracking-wide text-[#0F294A]">
                {kop.headerLine1}
              </p>
            )}
            {kop.headerLine2 && (
              <p className="doc-title-font text-xs sm:text-sm font-bold uppercase tracking-wide text-[#0F294A]">
                {kop.headerLine2}
              </p>
            )}
            <h2 className="doc-title-font text-lg sm:text-xl font-bold uppercase tracking-tight text-[#0F294A]">
              {documentRecord.signerSchoolName}
            </h2>
            <p className="text-xs text-slate-700">
              {documentRecord.signerSchoolLocationLine} · NPSN:{' '}
              <span className="font-mono tabular-nums">{documentRecord.signerSchoolNpsn}</span>
            </p>
            {(kop.headerLine3 || kop.emailWebsite) && (
              <p className="text-[11px] text-slate-600">
                {[kop.headerLine3, kop.emailWebsite].filter(Boolean).join(' · ')}
              </p>
            )}
            {documentRecord.includeRegulationRef && documentRecord.regulationLabel && (
              <p className="text-[11px] italic text-slate-600 pt-0.5">
                {documentRecord.regulationLabel}
              </p>
            )}
          </div>

          {effectiveLogos.sekolahLogoUrl ? (
            <img
              src={effectiveLogos.sekolahLogoUrl}
              alt="Logo Sekolah Kanan"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
            />
          ) : effectiveLogos.kabupatenLogoUrl ? (
            <div className="w-16 sm:w-20 shrink-0" aria-hidden="true" />
          ) : null}
        </div>
      )}
    </header>
  );

  const renderChapterHeading = (
    headerLines: ChapterHeaderLines | undefined,
    fallbackTitle: string,
    centeredFallback = false
  ) => {
    if (!headerLines) {
      return (
        <h4
          className={`doc-title-font doc-chapter-title font-bold uppercase tracking-wide text-[#0F294A] ${
            centeredFallback ? 'text-center mb-4' : ''
          }`}
        >
          {fallbackTitle}
        </h4>
      );
    }

    return (
      <div className="space-y-1.5">
        <div className="text-center space-y-1 mb-2">
          <p className="doc-title-font doc-chapter-title font-bold uppercase tracking-wide text-[#0F294A]">
            {headerLines.line1}
          </p>
          <p className="doc-title-font doc-chapter-title font-bold uppercase tracking-wide text-[#0F294A]">
            {headerLines.line2}
          </p>
          {headerLines.extraCenteredLines?.map((item, idx) => (
            <p
              key={`hdr-extra-${idx}`}
              className={`doc-title-font uppercase tracking-wide text-[#0F294A] ${
                item.bold === false ? 'font-normal text-[11pt]' : 'doc-chapter-title font-bold'
              } ${item.spaceAfter ? 'pb-3' : ''}`}
            >
              {item.text}
            </p>
          ))}
        </div>
        {headerLines.subHeadingAfter && (
          <h5 className="doc-title-font doc-subheading font-bold uppercase tracking-wide text-[#0F294A] text-left pt-2">
            {headerLines.subHeadingAfter}
          </h5>
        )}
      </div>
    );
  };

  const renderBlock = (block: AdminDocumentBlock) => {
    if (block.kind === 'cover') {
      const hasKabLogo = Boolean(effectiveLogos.kabupatenLogoUrl);
      const hasSchoolLogo = Boolean(effectiveLogos.sekolahLogoUrl);
      return (
        <section
          key={block.id}
          className="border-2 border-[#0F294A] rounded-sm px-8 py-14 text-center flex flex-col justify-between min-h-[250mm] print-avoid-break bg-white"
        >
          <div className="space-y-4">
            {(hasKabLogo || hasSchoolLogo) && (
              <div className="flex items-center justify-center gap-6 mb-4">
                {hasKabLogo && (
                  <img
                    src={effectiveLogos.kabupatenLogoUrl}
                    alt="Logo Kabupaten / Daerah"
                    className="w-24 h-24 object-contain"
                  />
                )}
                {hasSchoolLogo && (
                  <img
                    src={effectiveLogos.sekolahLogoUrl}
                    alt={`Logo ${block.schoolName}`}
                    className="w-24 h-24 object-contain"
                  />
                )}
              </div>
            )}
            <p className="font-bold uppercase tracking-wide text-slate-800 whitespace-pre-line">
              {block.instansiInduk}
            </p>
          </div>

          <div className="space-y-4 py-8 border-y-2 border-[#0F294A]">
            <h4 className="text-2xl font-bold uppercase tracking-tight text-[#0F294A] leading-snug">
              {block.title}
            </h4>
            <p className="text-base font-bold uppercase tracking-wide text-slate-800">
              {block.documentLabel}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xl font-bold uppercase text-[#0F294A]">{block.schoolName}</p>
            <p className="font-bold text-slate-800">NPSN: {block.npsn}</p>
            <p className="text-base font-bold text-[#0F294A] pt-3">
              TAHUN PELAJARAN {block.tahunAjaran}
            </p>
          </div>

          <div className="space-y-1 pt-6 border-t border-slate-300">
            <p className="font-semibold text-slate-700">{block.alamat}</p>
            <p className="text-slate-600">Kode Pos {block.kodePos}</p>
          </div>
        </section>
      );
    }

    if (block.kind === 'pengesahan') {
      return (
        <section key={block.id} className="space-y-5 py-4 print-avoid-break">
          {effectiveLogos.kabupatenLogoUrl && (
            <img
              src={effectiveLogos.kabupatenLogoUrl}
              alt="Logo Kabupaten / Instansi Pembina"
              className="w-16 h-16 object-contain mx-auto"
            />
          )}
          <h4 className="doc-chapter-title text-center uppercase tracking-wide font-bold text-[#0F294A]">
            {block.title}
          </h4>
          <p className="text-justify leading-[1.5] text-slate-900">{block.statement}</p>
          <p className="text-right text-slate-800 font-medium">{block.cityDateLine}</p>

          {/* Baris 1: Kiri (Menyetujui / Ketua Komite) & Kanan (Ditetapkan oleh / Kepala Sekolah) */}
          <div className="grid grid-cols-2 gap-x-10 pt-3 text-slate-900">
            <div className="space-y-16">
              <div>
                <p>Menyetujui,</p>
                <p className="font-normal">{block.komiteJabatan}</p>
              </div>
              <p className="font-bold underline">{block.komiteNama}</p>
            </div>
            <div className="space-y-16">
              <div>
                <p>Ditetapkan oleh,</p>
                <p className="font-normal">{block.kepalaJabatan}</p>
              </div>
              <div>
                <p className="font-bold underline">{block.kepalaNama}</p>
                <p className="text-slate-700">NIP. {block.kepalaNip}</p>
              </div>
            </div>
          </div>

          {/* Baris 2: Tengah (Memverifikasi / Pengawas Pembina) */}
          <div className="pt-8 text-center text-slate-900 space-y-16">
            <div>
              <p>Memverifikasi,</p>
              <p className="font-normal">{block.pengawasJabatan}</p>
            </div>
            <div>
              <p className="font-bold underline">{block.pengawasNama}</p>
              <p className="text-slate-700">NIP/NIK. {block.pengawasNip}</p>
            </div>
          </div>

          {/* Baris 3: Bawah Tengah (Mengesahkan / Kepala Dinas Pendidikan Kab./Kota) */}
          <div className="pt-8 text-center text-slate-900 space-y-16">
            <div>
              <p>Mengesahkan,</p>
              <p className="font-normal">{block.dinasJabatan}</p>
            </div>
            <div>
              <p className="font-bold underline">{block.dinasNama}</p>
              <p className="text-slate-700">NIP. {block.dinasNip}</p>
            </div>
          </div>
        </section>
      );
    }

    if (block.kind === 'toc') {
      return (
        <section key={block.id} className="space-y-5 py-2">
          <h4 className="doc-chapter-title text-center uppercase tracking-wide font-bold text-[#0F294A]">
            {block.title}
          </h4>
          <div className="doc-toc-list">
            {block.entries.map((entry, idx) => (
              <div
                key={`${block.id}-toc-${idx}`}
                className="doc-toc-row"
                style={entry.indent ? { paddingLeft: `${entry.indent * 16}pt` } : undefined}
              >
                <span className={entry.bold ? 'font-bold text-slate-900' : 'text-slate-800'}>
                  {entry.label}
                </span>
                <span className="doc-toc-dots" aria-hidden="true" />
                <span className={`doc-toc-page ${entry.bold ? 'font-bold' : ''}`}>
                  {entry.page}
                </span>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (block.kind === 'keyvalue') {
      return (
        <section key={block.id} className="space-y-2.5 print-avoid-break">
          {renderChapterHeading(block.headerLines, block.title)}
          <table className="doc-table">
            <colgroup>
              <col style={{ width: '34%' }} />
              <col style={{ width: '66%' }} />
            </colgroup>
            <tbody>
              {block.rows.map((row, idx) => (
                <tr key={`${block.id}-${idx}`}>
                  <th className="bg-slate-50 text-left font-bold text-slate-800">
                    {row.label}
                  </th>
                  <td className="text-slate-900 whitespace-pre-line">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );
    }

    if (block.kind === 'prose') {
      return (
        <section key={block.id} className="space-y-3">
          {block.showKopSurat && <div className="pb-2">{renderKopHeader()}</div>}
          {renderChapterHeading(block.headerLines, block.title, Boolean(block.centeredTitle))}
          {block.paragraphs.length > 0 && (
            <div className="doc-prose space-y-2.5 text-slate-900">
              {block.paragraphs.map((p, idx) => (
                <p key={`${block.id}-p-${idx}`} className="whitespace-pre-line text-justify">
                  {p}
                </p>
              ))}
            </div>
          )}
          {block.subsections && block.subsections.length > 0 && (
            <div className="doc-prose space-y-3 text-slate-900">
              {block.subsections.map((sub, sIdx) => (
                <div key={`${block.id}-sub-${sIdx}`} className="space-y-1.5">
                  {sub.heading && (
                    <h5 className="doc-subheading font-bold text-slate-900">{sub.heading}</h5>
                  )}
                  {sub.paragraphs?.map((p, pIdx) => (
                    <p
                      key={`${block.id}-sub-${sIdx}-p-${pIdx}`}
                      className="whitespace-pre-line text-justify"
                    >
                      {p}
                    </p>
                  ))}
                  {sub.numberedItems && sub.numberedItems.length > 0 && (
                    <ol className="doc-ordered-list">
                      {sub.numberedItems.map((item, nIdx) => (
                        <li key={`${block.id}-sub-${sIdx}-n-${nIdx}`}>{item}</li>
                      ))}
                    </ol>
                  )}
                  {sub.bulletItems && sub.bulletItems.length > 0 && (
                    <ul className="doc-bullet-list">
                      {sub.bulletItems.map((item, bIdx) => (
                        <li key={`${block.id}-sub-${sIdx}-b-${bIdx}`}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
          {block.signOff && (
            <div className="pt-8 flex justify-end print-avoid-break">
              <div className="w-72 space-y-14 text-slate-900">
                <div>
                  {block.signOff.locationDate && <p>{block.signOff.locationDate}</p>}
                  {block.signOff.roleLabel && (
                    <p className="font-normal">{block.signOff.roleLabel}</p>
                  )}
                </div>
                <div>
                  {block.signOff.name && (
                    <p className="font-bold underline">{block.signOff.name}</p>
                  )}
                  {block.signOff.nipLine && (
                    <p className="text-slate-700">{block.signOff.nipLine}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      );
    }

    if (block.kind === 'seating') {
      return (
        <section key={block.id} className="space-y-3 print-avoid-break">
          <h4 className="doc-chapter-title font-bold uppercase tracking-wide text-[#0F294A]">
            {block.title}
          </h4>
          <div className="border border-slate-300 bg-slate-100 text-center py-2 text-xs font-bold text-slate-800">
            PAPAN TULIS &amp; MEJA GURU (ARAH DEPAN KELAS)
          </div>
          <div className="overflow-x-auto">
            <table className="doc-table text-center">
              <thead>
                <tr>
                  <th className="w-28">Baris</th>
                  {block.colHeaders.map((hdr, cIdx) => (
                    <th key={`${block.id}-hdr-${cIdx}`}>{hdr}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((r, idx) => (
                  <tr key={`${block.id}-s-${idx}`}>
                    <td className="font-semibold bg-slate-50 text-left">{r.baris}</td>
                    {r.cells.map((cell, cIdx) => (
                      <td key={`${block.id}-sc-${idx}-${cIdx}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    }

    if (block.kind === 'promes_matrix') {
      return (
        <section key={block.id} className="space-y-2">
          <h4 className="doc-chapter-title font-bold uppercase tracking-wide text-[#0F294A]">
            {block.title}
          </h4>
          <div className="overflow-x-auto">
            <table className="doc-table text-[11px]">
              <thead>
                <tr>
                  <th rowSpan={2} className="w-8 text-center">
                    No
                  </th>
                  <th rowSpan={2} className="min-w-[180px] text-left">
                    Tujuan Pembelajaran / Bab
                  </th>
                  <th rowSpan={2} className="w-12 text-center">
                    JP
                  </th>
                  {block.months.map((m, mIdx) => (
                    <th
                      key={`${block.id}-m-${mIdx}`}
                      colSpan={m.weeks.length}
                      className="text-center"
                    >
                      {m.label}
                    </th>
                  ))}
                </tr>
                <tr>
                  {block.months.map((m, mIdx) =>
                    m.weeks.map((wk, wIdx) => (
                      <th
                        key={`${block.id}-mw-${mIdx}-${wIdx}`}
                        className="w-6 text-center px-0.5"
                      >
                        {wk}
                      </th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => (
                  <tr key={`${block.id}-pr-${rIdx}`}>
                    <td className="text-center font-mono tabular-nums">{row.no}</td>
                    <td className="text-left">{row.uraian}</td>
                    <td className="text-center font-mono tabular-nums">{row.jp}</td>
                    {row.cells.map((code, cIdx) => {
                      const cellCls =
                        code === 'JP'
                          ? 'bg-emerald-100 text-emerald-900 font-bold'
                          : code === 'STS'
                            ? 'bg-amber-100 text-amber-900 font-bold'
                            : code === 'SAS'
                              ? 'bg-red-100 text-red-900 font-bold'
                              : code === 'LIBUR'
                                ? 'bg-slate-200 text-slate-700 font-bold'
                                : '';
                      return (
                        <td
                          key={`${block.id}-pc-${rIdx}-${cIdx}`}
                          className={`text-center px-0.5 text-[9px] ${cellCls}`}
                        >
                          {code === 'JP' ? '✓' : code === 'LIBUR' ? 'L' : code}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-slate-600">
            Keterangan: ✓ = Pekan Efektif Tatap Muka (JP) · STS = Sumatif Tengah Semester ·
            SAS = Sumatif Akhir Semester · L = Libur / Non-Efektif
          </p>
        </section>
      );
    }

    const widths = resolveTableColumnWidths(block.columns, block.columnWidths);

    return (
      <section key={block.id} className="space-y-2.5">
        {renderChapterHeading(block.headerLines, block.title)}
        <div className="overflow-x-auto">
          <table className="doc-table">
            <colgroup>
              {widths.map((w, idx) => (
                <col key={`${block.id}-w-${idx}`} style={{ width: w }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {block.columns.map((col, idx) => (
                  <th key={`${block.id}-col-${idx}`}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr key={`${block.id}-row-${rIdx}`}>
                  {row.map((cell, cIdx) => {
                    const isNumericLike = /^[\d.,%+\-/ ]+$/.test(cell.trim());
                    return (
                      <td
                        key={`${block.id}-c-${rIdx}-${cIdx}`}
                        className={`whitespace-pre-line ${
                          isNumericLike ? 'font-mono tabular-nums' : ''
                        }`}
                      >
                        {cell}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      {/* Sticky Document Workspace Action Bar */}
      <div className="no-print sticky top-[61px] z-20 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl shadow-xs px-4 sm:px-5 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0F294A]">
                {documentRecord.code}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold whitespace-nowrap">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>{documentRecord.statusLabel}</span>
              </span>
              {isSubjectBlocked ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 border border-red-200 text-red-800 text-[11px] font-semibold whitespace-nowrap">
                  <Lock className="w-3 h-3 text-red-700" />
                  <span>Terkunci Tipe Guru</span>
                </span>
              ) : effectiveUnlocked ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold whitespace-nowrap">
                  <Unlock className="w-3 h-3 text-emerald-600" />
                  <span>
                    {isFreeDoc
                      ? 'Gratis (Rp 0)'
                      : hasActiveSubscription
                        ? 'Lisensi Aktif'
                        : 'Dokumen Terbuka'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold whitespace-nowrap">
                  <Lock className="w-3 h-3 text-amber-700" />
                  <span>Terkunci ({tierMeta.shortPrice})</span>
                </span>
              )}
            </div>
            <h1 className="text-sm sm:text-base font-bold text-[#0F294A] truncate">
              {documentRecord.title}
            </h1>
          </div>
        </div>

        {/* Format Toggle (KS-01..KS-09) + Paper Size Switcher (F4 / A4) + Print + PDF + DOCX */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {officialDoc && (
            <div
              role="group"
              aria-label="Pilih tampilan format dokumen Kepala Sekolah"
              className="inline-flex items-center rounded-lg border border-emerald-300 bg-emerald-50 p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setUseOfficialPdfLayout(true)}
                className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                  showOfficialLayout
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                Format Resmi ({officialDoc.pages.length} Hlm)
              </button>
              <button
                type="button"
                onClick={() => setUseOfficialPdfLayout(false)}
                className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                  !showOfficialLayout
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                Editor Draft
              </button>
            </div>
          )}

          <div
            role="group"
            aria-label="Pilih ukuran kertas dokumen"
            className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => onChangePaperSize('F4')}
              className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                paperSize === 'F4'
                  ? 'bg-[#0F294A] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#0F294A]'
              }`}
            >
              F4 (215×330)
            </button>
            <button
              type="button"
              onClick={() => onChangePaperSize('A4')}
              className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                paperSize === 'A4'
                  ? 'bg-[#0F294A] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#0F294A]'
              }`}
            >
              A4 (210×297)
            </button>
          </div>

          <button
            type="button"
            onClick={handleClickPrint}
            disabled={isSubjectBlocked}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-50 ${
              effectiveUnlocked
                ? 'text-[#0F294A] bg-white border-slate-300 hover:bg-slate-50'
                : 'text-amber-900 bg-amber-50 border-amber-300 hover:bg-amber-100'
            }`}
          >
            {effectiveUnlocked ? <Printer className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>
              {isSubjectBlocked
                ? 'Terkunci'
                : effectiveUnlocked
                  ? `Cetak ${paperSize}`
                  : `Buka & Cetak (${tierMeta.shortPrice})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleClickPdf}
            disabled={downloadingPdf || isSubjectBlocked}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {downloadingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : effectiveUnlocked ? (
              <Download className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>
              {downloadingPdf
                ? 'Membuat PDF 300 DPI...'
                : isSubjectBlocked
                  ? 'PDF Terkunci'
                  : effectiveUnlocked
                    ? 'Download PDF Anti-Edit'
                    : `Bayar & PDF (${tierMeta.shortPrice})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleClickDocx}
            disabled={downloadingDocx || isSubjectBlocked}
            title={
              hasDocxAccess
                ? `Ekspor dokumen resmi format Word (.docx) ukuran ${paperSize}`
                : 'Khusus akun Langganan Satu Sekolah All-in-One — klik untuk aktivasi QRIS'
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-50 ${
              hasDocxAccess
                ? 'text-emerald-900 bg-emerald-50 border-emerald-300 hover:bg-emerald-100'
                : 'text-[#0F294A] bg-amber-50 border-amber-300 hover:bg-amber-100'
            }`}
          >
            {downloadingDocx ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : hasDocxAccess ? (
              <FileText className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Crown className="w-3.5 h-3.5 text-amber-600" />
            )}
            <span>
              {downloadingDocx
                ? 'Menyusun DOCX...'
                : hasDocxAccess
                  ? 'Download DOCX'
                  : 'DOCX (All-in-One)'}
            </span>
          </button>
        </div>
      </div>

      {/* Subject Restriction Banner for Wali Kelas */}
      {isSubjectBlocked && (
        <div className="no-print bg-red-50 border border-red-200 rounded-xl px-4 sm:px-5 py-3.5 flex items-start gap-2.5 text-xs text-red-900">
          <Lock className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">Akses Mapel Khusus Dibatasi untuk Guru Kelas (Wali Kelas)</p>
            <p>{subjectRestriction?.reason}</p>
          </div>
        </div>
      )}

      {/* Lock Banner if not yet unlocked */}
      {!isSubjectBlocked && !effectiveUnlocked && (
        <div className="no-print bg-amber-50 border border-amber-300 rounded-xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-[#0F294A]">
                Pratinjau Real-Time Gratis · Cetak {paperSize} &amp; PDF Terkunci ({tierMeta.badgeLabel} ·{' '}
                {tierMeta.shortPrice})
              </p>
              <p className="text-slate-700">
                Lengkapi data NPSN, Kop Surat, dan variabel konten pada editor di atas untuk
                memperbarui Live Preview. Buka kunci per dokumen via QRIS Dinamis Resmi atau aktifkan
                paket lisensi resmi sesuai peran Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSubscriptionModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {documentRecord.ownerScope === 'principal'
                ? 'Bundling KS Rp 170rb / All-in-One'
                : 'Paket 1 Mapel Rp 60rb / Tahunan Rp 150rb'}
            </span>
          </button>
        </div>
      )}

      {/* Official F4/A4 Precision Multi-Page Printable Document Sheets */}
      <div ref={printContainerRef} id="printable-area" className="print-container">
        <div ref={sheetRef} className="space-y-6">
          {showOfficialLayout && officialDoc ? (
            <PrincipalOfficialDocSheets
              doc={officialDoc}
              identity={officialIdentity}
              paperSize={paperSize}
            />
          ) : (
            pages.map((page, pageIndex) => {
            const isLastPage = pageIndex === pages.length - 1;
            const isCoverPage = page.blocks.length === 1 && page.blocks[0].kind === 'cover';
            const showDocumentKop = !isKospBook && pageIndex === 0 && !isCoverPage;
            const showGlobalFooter = !isKospBook && isLastPage;

            return (
              <div
                key={page.id}
                className={`space-y-2 ${pageIndex > 0 ? 'doc-chapter-break print:break-before-page' : ''}`}
              >
                {pages.length > 1 && (
                  <div className="no-print max-w-[215mm] mx-auto flex items-center justify-between text-[11px] text-slate-500 px-1">
                    <span className="font-semibold text-[#0F294A]">{page.label}</span>
                    <span className="font-mono">
                      Halaman {pageIndex + 1} / {pages.length}
                    </span>
                  </div>
                )}

                <div
                  className={`a4-sheet ${
                    isPrincipalDoc ? 'doc-naskah-dinas' : 'doc-body-font'
                  } ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} space-y-5 text-slate-900`}
                >
                  {/* Subtle Non-Intrusive Diagonal Micro-Watermark (omitted cleanly from KSP books) */}
                  {!isKospBook && (
                    <div className="sipadu-security-watermark" aria-hidden="true">
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <span key={idx}>
                          SIPADU • Abdul Patah Haris, S.Pd.I, Gr. •{' '}
                          {documentRecord.signerSchoolName || 'Dokumen Resmi Sekolah'}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="doc-sheet-content space-y-5">
                    {showDocumentKop && (
                      <>
                        {renderKopHeader()}
                        <div className="text-center space-y-1">
                          <h3 className="doc-title-font text-base font-bold uppercase text-[#0F294A]">
                            {documentRecord.title}
                          </h3>
                          <p className="text-xs text-slate-700 font-mono tabular-nums">
                            Nomor: {documentRecord.documentNumber}
                          </p>
                          {documentRecord.ownerScope === 'teacher' && (
                            <p className="text-xs font-semibold text-slate-800">
                              Mata Pelajaran: {documentRecord.mataPelajaran} · {documentRecord.jenjang} (
                              {documentRecord.fase} · {documentRecord.kelas})
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {/* Structured Blocks on this Sheet */}
                    <div className="space-y-5">
                      {page.blocks.map((block) => renderBlock(block))}
                    </div>

                    {/* Official Signature Footer (Never Duplicates Kepala Sekolah) */}
                    {showGlobalFooter && (
                      <footer className="pt-8 mt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-slate-900 print-avoid-break">
                        <div>
                          {documentRecord.signerMode === 'both' ? (
                            <div className="space-y-14">
                              <div>
                                <p>Mengetahui,</p>
                                <p className="font-normal">
                                  {documentRecord.signerKepalaLabel} {documentRecord.signerSchoolName}
                                </p>
                              </div>
                              <div>
                                <p className="font-bold underline">
                                  {documentRecord.signerKepalaSekolah}
                                </p>
                                <p className="text-slate-600">
                                  NIP. {documentRecord.signerNipKepalaSekolah}
                                </p>
                              </div>
                            </div>
                          ) : showPengawasLeft ? (
                            <div className="space-y-14">
                              <div>
                                <p>Mengetahui,</p>
                                <p className="font-normal">
                                  {documentRecord.signerPengawasJabatan || 'Pengawas Pembina'}
                                </p>
                              </div>
                              <div>
                                <p className="font-bold underline">
                                  {documentRecord.signerPengawasNama}
                                </p>
                                {documentRecord.signerPengawasNip && (
                                  <p className="text-slate-600">
                                    NIP. {documentRecord.signerPengawasNip}
                                  </p>
                                )}
                              </div>
                            </div>
                          ) : null}
                        </div>

                        <div className="text-left sm:pl-8">
                          {documentRecord.signerMode === 'teacher' ||
                          documentRecord.signerMode === 'both' ? (
                            <div className="space-y-14">
                              <div>
                                <p>
                                  {documentRecord.kotaCetak}, {documentRecord.tanggalCetakFormatted}
                                </p>
                                <p className="font-semibold">Guru Mata Pelajaran / Wali Kelas</p>
                              </div>
                              <div>
                                <p className="font-bold underline">{documentRecord.signerGuruName}</p>
                                <p className="text-slate-600">
                                  NIK/NIP. {documentRecord.signerGuruNikNip}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-14">
                              <div>
                                <p>
                                  {documentRecord.kotaCetak}, {documentRecord.tanggalCetakFormatted}
                                </p>
                                <p className="font-normal">
                                  {documentRecord.signerKepalaLabel} {documentRecord.signerSchoolName}
                                </p>
                              </div>
                              <div>
                                <p className="font-bold underline">
                                  {documentRecord.signerKepalaSekolah}
                                </p>
                                <p className="text-slate-600">
                                  NIP. {documentRecord.signerNipKepalaSekolah}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </footer>
                    )}

                    {/* Subtle Non-Intrusive Bottom Attribution Footer (never rendered on KSP documents) */}
                    {!isKospBook && !isCoverPage && (
                      <div className="pt-3 mt-4 border-t border-slate-200 text-[9.5px] text-slate-500 flex flex-wrap items-center justify-between gap-2 font-sans">
                        <span>{APP_COPYRIGHT_FULL}</span>
                        <span className="font-mono">
                          SIPADU · {paperSize}
                          {pages.length > 1 ? ` · Hal. ${pageIndex + 1}` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    </div>
  );
};
