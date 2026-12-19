import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  LeaderType,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  TabStopPosition,
  TabStopType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import type {
  ChapterHeaderLines,
  HydratedAdminDocument,
  PaperSize,
} from '../types/schoolAdmin.ts';
import { printDocumentContainer } from './printHelper.ts';
import { resolveEffectiveLogos } from './regionalLogos.ts';
import { APP_COPYRIGHT_FULL, APP_DEVELOPER_NAME } from './schoolGovernance.ts';

function sanitizeFilename(raw: string): string {
  return (
    raw
      .trim()
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 64) || 'Dokumen_Administrasi_Sekolah'
  );
}

function generateOwnerLockPassword(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `DOC-${crypto.randomUUID()}`;
  }
  return `DOC-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function printSchoolDocument(
  container: HTMLElement | null,
  documentTitle: string,
  paperSize: PaperSize = 'F4',
  onFallbackNotice?: (msg: string) => void,
  marginMode: 'normal' | 'narrow' = 'normal',
  orientation: 'portrait' | 'landscape' = 'portrait'
): void {
  printDocumentContainer(container, documentTitle, {
    paperSize,
    onFallbackNotice,
    marginMode,
    orientation,
  });
}

export async function downloadSchoolDocumentPdf(
  element: HTMLElement,
  documentTitle: string,
  paperSize: PaperSize = 'F4',
  options?: {
    isKospBook?: boolean;
    marginMode?: 'normal' | 'narrow';
    orientation?: 'portrait' | 'landscape';
  }
): Promise<void> {
  const isF4 = paperSize === 'F4';
  const isNarrow = options?.marginMode === 'narrow';
  const isLandscape = options?.orientation === 'landscape';
  const baseWidthMm = isF4 ? 215 : 210;
  const baseHeightMm = isF4 ? 330 : 297;
  const pageWidthMm = isLandscape ? baseHeightMm : baseWidthMm;
  const pageHeightMm = isLandscape ? baseWidthMm : baseHeightMm;
  const marginLeft = isNarrow ? 12 : 20;
  const marginRight = isNarrow ? 12 : 15;
  const marginTop = isNarrow ? 12 : 20;
  const marginBottom = isNarrow ? 12 : 20;
  const contentWidthMm = pageWidthMm - marginLeft - marginRight;
  const contentHeightMm = pageHeightMm - marginTop - marginBottom;
  // Printable width in CSS px (~96 DPI): 180mm ~ 680px, 175mm ~ 661px
  const printableWidthPx = Math.round((contentWidthMm / 25.4) * 96);

  const sheetNodes = element.classList.contains('a4-sheet')
    ? [element]
    : (Array.from(element.querySelectorAll('.a4-sheet')) as HTMLElement[]);
  const targets = sheetNodes.length > 0 ? sheetNodes : [element];

  const allPageSlices: Array<{ canvas: HTMLCanvasElement; widthMm: number; heightMm: number }> = [];

  for (const target of targets) {
    const canvas = await html2canvas(target, {
      scale: 3,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: printableWidthPx,
      onclone: (_clonedDoc, clonedEl) => {
        clonedEl.style.width = `${printableWidthPx}px`;
        clonedEl.style.maxWidth = `${printableWidthPx}px`;
        clonedEl.style.minHeight = 'auto';
        clonedEl.style.padding = '0';
        clonedEl.style.margin = '0';
        clonedEl.style.border = 'none';
        clonedEl.style.boxShadow = 'none';
        clonedEl.style.background = '#ffffff';
      },
    });

    const pxPerMm = canvas.width / contentWidthMm;
    const pageSliceHeightPx = Math.max(1, Math.floor(contentHeightMm * pxPerMm));
    let offsetY = 0;

    while (offsetY < canvas.height) {
      const sliceHeightPx = Math.min(pageSliceHeightPx, canvas.height - offsetY);
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceHeightPx;

      const ctx = sliceCanvas.getContext('2d');
      if (!ctx) break;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        offsetY,
        canvas.width,
        sliceHeightPx,
        0,
        0,
        canvas.width,
        sliceHeightPx
      );

      allPageSlices.push({
        canvas: sliceCanvas,
        widthMm: contentWidthMm,
        heightMm: sliceHeightPx / pxPerMm,
      });
      offsetY += sliceHeightPx;
    }
  }

  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [pageWidthMm, pageHeightMm],
    compress: true,
    encryption: {
      ownerPassword: generateOwnerLockPassword(),
      userPermissions: ['print'],
    },
  });

  pdf.setProperties({
    title: documentTitle,
    subject: options?.isKospBook
      ? 'Dokumen Kurikulum Satuan Pendidikan'
      : 'Dokumen Administrasi Sekolah Digital SIPADU',
    ...(options?.isKospBook ? {} : { author: APP_DEVELOPER_NAME }),
    creator: options?.isKospBook ? documentTitle : APP_COPYRIGHT_FULL,
  });

  const totalPages = Math.max(1, allPageSlices.length);

  allPageSlices.forEach((slice, idx) => {
    if (idx > 0) {
      pdf.addPage([pageWidthMm, pageHeightMm], 'portrait');
    }

    const imgData = slice.canvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(
      imgData,
      'JPEG',
      marginLeft,
      marginTop,
      slice.widthMm,
      slice.heightMm,
      undefined,
      'FAST'
    );

    if (totalPages > 1) {
      pdf.setFontSize(8.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`Halaman ${idx + 1} / ${totalPages}`, pageWidthMm - marginRight, pageHeightMm - 9, {
        align: 'right',
      });
    }
  });

  pdf.save(`${sanitizeFilename(documentTitle)}_${paperSize}.pdf`);
}

const DOCX_BORDER_COLOR = '1E293B';
const DOCX_NAVY = '0F294A';
const DOCX_HEADER_FILL = 'F1F5F9';

function buildBorderSet() {
  const thin = { style: BorderStyle.SINGLE, size: 4, color: DOCX_BORDER_COLOR };
  return { top: thin, bottom: thin, left: thin, right: thin };
}

function buildNoBorderSet() {
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return { top: none, bottom: none, left: none, right: none };
}

function createStyledCell(
  text: string,
  options?: {
    bold?: boolean;
    fill?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    widthPercent?: number;
    fontSizeHalfPt?: number;
    fontName?: string;
  }
): TableCell {
  return new TableCell({
    borders: buildBorderSet(),
    shading: options?.fill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: options.fill }
      : undefined,
    width: options?.widthPercent
      ? { size: options.widthPercent, type: WidthType.PERCENTAGE }
      : undefined,
    margins: { top: 75, bottom: 75, left: 95, right: 95 },
    children: [
      new Paragraph({
        alignment: options?.align ?? AlignmentType.LEFT,
        spacing: { before: 0, after: 0 },
        children: [
          new TextRun({
            text,
            bold: Boolean(options?.bold),
            size: options?.fontSizeHalfPt ?? 19,
            font: options?.fontName ?? 'Calibri',
            color: '0F172A',
          }),
        ],
      }),
    ],
  });
}

function dataUrlToUint8Array(dataUrl: string): { bytes: Uint8Array; type: 'png' | 'jpg' } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mimeSubtype = match[1].toLowerCase();
  const base64 = match[2];
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return {
      bytes,
      type: mimeSubtype === 'png' ? 'png' : 'jpg',
    };
  } catch {
    return null;
  }
}

async function resolveDocxImageAsset(
  dataUrl: string
): Promise<{ bytes: Uint8Array; type: 'png' | 'jpg' } | null> {
  const direct = dataUrlToUint8Array(dataUrl);
  if (direct) return direct;

  if (
    !dataUrl ||
    !dataUrl.trim().startsWith('data:image/svg+xml') ||
    typeof document === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth > 0 ? img.naturalWidth : 240;
        const h = img.naturalHeight > 0 ? img.naturalHeight : 270;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve(dataUrlToUint8Array(pngDataUrl));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function downloadSchoolDocumentDocx(
  docRecord: HydratedAdminDocument,
  paperSize: PaperSize = 'F4'
): Promise<void> {
  const isF4 = paperSize === 'F4';
  const pageWidthTwips = isF4 ? 12190 : 11906; // 215mm or 210mm
  const pageHeightTwips = isF4 ? 18709 : 16838; // 330mm or 297mm
  const margin20Twips = 1134; // 20mm
  const margin15Twips = 850; // 15mm

  const children: Array<Paragraph | Table> = [];
  const kop = docRecord.kopSurat;
  const effectiveLogos = resolveEffectiveLogos(kop, docRecord.kotaCetak, docRecord.jenjang);
  const isPrincipalDoc = docRecord.ownerScope === 'principal';
  const isKospBook = docRecord.id === 'ks-kosp';
  const bodyFont = isPrincipalDoc ? 'Times New Roman' : 'Calibri';
  const headingFont = isPrincipalDoc ? 'Times New Roman' : 'Georgia';
  const bodySizeHalfPt = isPrincipalDoc ? 24 : 21; // 12pt for Principal Naskah Dinas
  const bodyLineTwips = isPrincipalDoc ? 360 : 348; // 1.5 line spacing
  const tableSizeHalfPt = isPrincipalDoc ? 21 : 19;

  const [bannerImgAsset, leftImgAsset, rightImgAsset] = await Promise.all([
    kop.mode === 'image' && kop.bannerImageDataUrl
      ? resolveDocxImageAsset(kop.bannerImageDataUrl)
      : Promise.resolve(null),
    resolveDocxImageAsset(effectiveLogos.kabupatenLogoUrl),
    resolveDocxImageAsset(effectiveLogos.sekolahLogoUrl),
  ]);

  const pushPageBreak = () => {
    children.push(new Paragraph({ children: [new PageBreak()] }));
  };

  const pushKopSuratHeaderOnly = () => {
    if (kop.mode === 'image' && bannerImgAsset) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          border: {
            bottom: { style: BorderStyle.DOUBLE, size: 12, color: DOCX_NAVY, space: 6 },
          },
          children: [
            new ImageRun({
              data: bannerImgAsset.bytes,
              type: bannerImgAsset.type,
              transformation: { width: 620, height: 110 },
            }),
          ],
        })
      );
      return;
    }

    const centerParagraphs: Paragraph[] = [];
    if (kop.headerLine1.trim()) {
      centerParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 20 },
          children: [
            new TextRun({
              text: kop.headerLine1.trim().toUpperCase(),
              bold: true,
              size: 22,
              font: headingFont,
              color: DOCX_NAVY,
            }),
          ],
        })
      );
    }
    if (kop.headerLine2.trim()) {
      centerParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 20 },
          children: [
            new TextRun({
              text: kop.headerLine2.trim().toUpperCase(),
              bold: true,
              size: 21,
              font: headingFont,
              color: DOCX_NAVY,
            }),
          ],
        })
      );
    }
    centerParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [
          new TextRun({
            text: docRecord.signerSchoolName.toUpperCase(),
            bold: true,
            size: 28,
            font: headingFont,
            color: DOCX_NAVY,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: `${docRecord.signerSchoolLocationLine} · NPSN: ${docRecord.signerSchoolNpsn}`,
            size: 18,
            font: bodyFont,
            color: '475569',
          }),
        ],
      })
    );
    const contactLine = [kop.headerLine3.trim(), kop.emailWebsite.trim()].filter(Boolean).join(' · ');
    if (contactLine) {
      centerParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 20 },
          children: [
            new TextRun({
              text: contactLine,
              size: 17,
              font: bodyFont,
              color: '64748B',
            }),
          ],
        })
      );
    }

    if (leftImgAsset || rightImgAsset) {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  borders: {
                    ...buildNoBorderSet(),
                    bottom: { style: BorderStyle.DOUBLE, size: 12, color: DOCX_NAVY },
                  },
                  width: { size: 14, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: leftImgAsset
                        ? [
                            new ImageRun({
                              data: leftImgAsset.bytes,
                              type: leftImgAsset.type,
                              transformation: { width: 58, height: 58 },
                            }),
                          ]
                        : [],
                    }),
                  ],
                }),
                new TableCell({
                  borders: {
                    ...buildNoBorderSet(),
                    bottom: { style: BorderStyle.DOUBLE, size: 12, color: DOCX_NAVY },
                  },
                  width: { size: 72, type: WidthType.PERCENTAGE },
                  children: centerParagraphs,
                }),
                new TableCell({
                  borders: {
                    ...buildNoBorderSet(),
                    bottom: { style: BorderStyle.DOUBLE, size: 12, color: DOCX_NAVY },
                  },
                  width: { size: 14, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: rightImgAsset
                        ? [
                            new ImageRun({
                              data: rightImgAsset.bytes,
                              type: rightImgAsset.type,
                              transformation: { width: 58, height: 58 },
                            }),
                          ]
                        : [],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new Paragraph({ spacing: { after: 120 }, children: [] })
      );
    } else {
      const lastIdx = centerParagraphs.length - 1;
      centerParagraphs.forEach((p, idx) => {
        if (idx === lastIdx) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 160 },
              border: {
                bottom: { style: BorderStyle.DOUBLE, size: 12, color: DOCX_NAVY, space: 6 },
              },
              children: [
                new TextRun({
                  text:
                    contactLine ||
                    `${docRecord.signerSchoolLocationLine} · NPSN: ${docRecord.signerSchoolNpsn}`,
                  size: 18,
                  font: bodyFont,
                  color: '475569',
                }),
              ],
            })
          );
        } else {
          children.push(p);
        }
      });
    }
  };

  if (!isKospBook) {
    pushKopSuratHeaderOnly();


    if (docRecord.includeRegulationRef && docRecord.regulationLabel) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 80, after: 20 },
          children: [
            new TextRun({
              text: docRecord.regulationLabel.toUpperCase(),
              bold: true,
              size: 17,
              font: bodyFont,
              color: '475569',
            }),
          ],
        })
      );
    }

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 40 },
        children: [
          new TextRun({
            text: docRecord.title.toUpperCase(),
            bold: true,
            size: isPrincipalDoc ? 26 : 25,
            font: headingFont,
            color: DOCX_NAVY,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: docRecord.ownerScope === 'teacher' ? 40 : 180 },
        children: [
          new TextRun({
            text: `Nomor: ${docRecord.documentNumber}`,
            size: isPrincipalDoc ? 22 : 19,
            font: bodyFont,
            color: '475569',
          }),
        ],
      })
    );

    if (docRecord.ownerScope === 'teacher') {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 180 },
          children: [
            new TextRun({
              text: `Mata Pelajaran: ${docRecord.mataPelajaran ?? '-'} · ${docRecord.jenjang} (${docRecord.fase ?? '-'} · ${docRecord.kelas ?? '-'})`,
              bold: true,
              size: 20,
              font: bodyFont,
              color: '1E293B',
            }),
          ],
        })
      );
    }
  }

  const pushChapterHeaderParagraphs = (
    headerLines: ChapterHeaderLines | undefined,
    fallbackTitle: string,
    centeredFallback: boolean
  ) => {
    if (!headerLines) {
      children.push(
        new Paragraph({
          alignment: centeredFallback ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { before: 160, after: centeredFallback ? 180 : 100 },
          keepNext: true,
          children: [
            new TextRun({
              text: fallbackTitle.toUpperCase(),
              bold: true,
              size: isPrincipalDoc ? 24 : 20,
              font: bodyFont,
              color: DOCX_NAVY,
            }),
          ],
        })
      );
      return;
    }

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 140, after: 40 },
        keepNext: true,
        children: [
          new TextRun({
            text: headerLines.line1.toUpperCase(),
            bold: true,
            size: isPrincipalDoc ? 24 : 20,
            font: bodyFont,
            color: DOCX_NAVY,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {
          after: headerLines.extraCenteredLines?.length
            ? 40
            : headerLines.subHeadingAfter
              ? 120
              : 180,
        },
        keepNext: true,
        children: [
          new TextRun({
            text: headerLines.line2.toUpperCase(),
            bold: true,
            size: isPrincipalDoc ? 24 : 20,
            font: bodyFont,
            color: DOCX_NAVY,
          }),
        ],
      })
    );

    if (headerLines.extraCenteredLines) {
      for (const item of headerLines.extraCenteredLines) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: item.spaceAfter ? 180 : 40 },
            keepNext: true,
            children: [
              new TextRun({
                text: item.text.toUpperCase(),
                bold: item.bold !== false,
                size: item.bold === false ? 22 : isPrincipalDoc ? 24 : 20,
                font: bodyFont,
                color: DOCX_NAVY,
              }),
            ],
          })
        );
      }
    }

    if (headerLines.subHeadingAfter) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { before: 120, after: 100 },
          keepNext: true,
          children: [
            new TextRun({
              text: headerLines.subHeadingAfter.toUpperCase(),
              bold: true,
              size: isPrincipalDoc ? 24 : 20,
              font: bodyFont,
              color: DOCX_NAVY,
            }),
          ],
        })
      );
    }
  };

  let justBrokePage = false;

  // Blocks
  for (const block of docRecord.blocks) {
    if (block.kind === 'cover') {
      if (leftImgAsset || rightImgAsset) {
        const logoRuns: Array<ImageRun | TextRun> = [];
        if (leftImgAsset) {
          logoRuns.push(
            new ImageRun({
              data: leftImgAsset.bytes,
              type: leftImgAsset.type,
              transformation: { width: 82, height: 88 },
            })
          );
        }
        if (leftImgAsset && rightImgAsset) {
          logoRuns.push(new TextRun({ text: '    ' }));
        }
        if (rightImgAsset) {
          logoRuns.push(
            new ImageRun({
              data: rightImgAsset.bytes,
              type: rightImgAsset.type,
              transformation: { width: 82, height: 88 },
            })
          );
        }
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 220, after: 180 },
            children: logoRuns,
          })
        );
      }

      const instansiLines = block.instansiInduk.split(/\n+/).filter(Boolean);
      instansiLines.forEach((line, idx) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {
              before: !leftImgAsset && !rightImgAsset && idx === 0 ? 420 : 20,
              after: idx === instansiLines.length - 1 ? 180 : 20,
            },
            children: [
              new TextRun({
                text: line.toUpperCase(),
                bold: true,
                size: 24,
                font: 'Times New Roman',
                color: '1E293B',
              }),
            ],
          })
        );
      });

      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 420, after: 100 },
          children: [
            new TextRun({
              text: block.title.toUpperCase(),
              bold: true,
              size: 36,
              font: 'Times New Roman',
              color: DOCX_NAVY,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 360 },
          children: [
            new TextRun({
              text: block.documentLabel.toUpperCase(),
              bold: true,
              size: 26,
              font: 'Times New Roman',
              color: '1E293B',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 320, after: 80 },
          children: [
            new TextRun({
              text: block.schoolName.toUpperCase(),
              bold: true,
              size: 32,
              font: 'Times New Roman',
              color: DOCX_NAVY,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `NPSN: ${block.npsn}`,
              bold: true,
              size: 24,
              font: 'Times New Roman',
              color: '334155',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 420 },
          children: [
            new TextRun({
              text: `TAHUN PELAJARAN ${block.tahunAjaran}`,
              bold: true,
              size: 26,
              font: 'Times New Roman',
              color: DOCX_NAVY,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 360, after: 120 },
          children: [
            new TextRun({
              text: `${block.alamat} · Kode Pos ${block.kodePos}`,
              size: 22,
              font: 'Times New Roman',
              color: '334155',
            }),
          ],
        })
      );
      pushPageBreak();
      justBrokePage = true;
      continue;
    }

    if (block.kind === 'pengesahan') {
      if (leftImgAsset) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 100 },
            children: [
              new ImageRun({
                data: leftImgAsset.bytes,
                type: leftImgAsset.type,
                transformation: { width: 56, height: 60 },
              }),
            ],
          })
        );
      }
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 60, after: 180 },
          children: [
            new TextRun({
              text: block.title.toUpperCase(),
              bold: true,
              size: 26,
              font: 'Times New Roman',
              color: DOCX_NAVY,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 200, line: 360 },
          children: [
            new TextRun({
              text: block.statement,
              size: 24,
              font: 'Times New Roman',
              color: '0F172A',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 180 },
          children: [
            new TextRun({
              text: block.cityDateLine,
              size: 24,
              font: 'Times New Roman',
              color: '0F172A',
            }),
          ],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  borders: buildNoBorderSet(),
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      spacing: { after: 800, line: 320 },
                      children: [
                        new TextRun({
                          text: 'Menyetujui,\n',
                          size: 24,
                          font: 'Times New Roman',
                        }),
                        new TextRun({
                          text: block.komiteJabatan,
                          bold: false,
                          size: 24,
                          font: 'Times New Roman',
                        }),
                      ],
                    }),
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: block.komiteNama,
                          bold: true,
                          underline: {},
                          size: 24,
                          font: 'Times New Roman',
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  borders: buildNoBorderSet(),
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      spacing: { after: 800, line: 320 },
                      children: [
                        new TextRun({
                          text: 'Ditetapkan oleh,\n',
                          size: 24,
                          font: 'Times New Roman',
                        }),
                        new TextRun({
                          text: block.kepalaJabatan,
                          bold: false,
                          size: 24,
                          font: 'Times New Roman',
                        }),
                      ],
                    }),
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: block.kepalaNama,
                          bold: true,
                          underline: {},
                          size: 24,
                          font: 'Times New Roman',
                        }),
                      ],
                    }),
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: `NIP. ${block.kepalaNip}`,
                          size: 22,
                          font: 'Times New Roman',
                          color: '334155',
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 280, after: 800, line: 320 },
          children: [
            new TextRun({
              text: 'Memverifikasi,\n',
              size: 24,
              font: 'Times New Roman',
            }),
            new TextRun({
              text: block.pengawasJabatan,
              bold: false,
              size: 24,
              font: 'Times New Roman',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: block.pengawasNama,
              bold: true,
              underline: {},
              size: 24,
              font: 'Times New Roman',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: `NIP/NIK. ${block.pengawasNip}`,
              size: 22,
              font: 'Times New Roman',
              color: '334155',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 280, after: 800, line: 320 },
          children: [
            new TextRun({
              text: 'Mengesahkan,\n',
              size: 24,
              font: 'Times New Roman',
            }),
            new TextRun({
              text: block.dinasJabatan,
              bold: false,
              size: 24,
              font: 'Times New Roman',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: block.dinasNama,
              bold: true,
              underline: {},
              size: 24,
              font: 'Times New Roman',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: `NIP. ${block.dinasNip}`,
              size: 22,
              font: 'Times New Roman',
              color: '334155',
            }),
          ],
        })
      );
      pushPageBreak();
      justBrokePage = true;
      continue;
    }

    if (block.pageBreakBefore && children.length > 0 && !justBrokePage) {
      pushPageBreak();
    }
    justBrokePage = false;

    if (block.kind === 'toc') {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 200 },
          children: [
            new TextRun({
              text: block.title.toUpperCase(),
              bold: true,
              size: 24,
              font: bodyFont,
              color: DOCX_NAVY,
            }),
          ],
        })
      );

      for (const entry of block.entries) {
        children.push(
          new Paragraph({
            spacing: { after: 100, line: 360 },
            indent: entry.indent ? { left: entry.indent * 360 } : undefined,
            tabStops: [
              {
                type: TabStopType.RIGHT,
                position: TabStopPosition.MAX,
                leader: LeaderType.DOT,
              },
            ],
            children: [
              new TextRun({
                text: entry.label,
                bold: Boolean(entry.bold),
                size: 24,
                font: bodyFont,
                color: '0F172A',
              }),
              new TextRun({
                text: `\t${entry.page}`,
                bold: Boolean(entry.bold),
                size: 24,
                font: bodyFont,
                color: '0F172A',
              }),
            ],
          })
        );
      }

      pushPageBreak();
      justBrokePage = true;
      continue;
    }

    if (block.kind === 'prose' && block.showKopSurat) {
      pushKopSuratHeaderOnly();
    }

    const centeredHeading = block.kind === 'prose' && Boolean(block.centeredTitle);
    const blockHeaderLines = 'headerLines' in block ? block.headerLines : undefined;

    pushChapterHeaderParagraphs(blockHeaderLines, block.title, centeredHeading);

    if (block.kind === 'keyvalue') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: block.rows.map(
            (row) =>
              new TableRow({
                cantSplit: true,
                children: [
                  createStyledCell(row.label, {
                    bold: true,
                    fill: DOCX_HEADER_FILL,
                    widthPercent: 34,
                    fontSizeHalfPt: tableSizeHalfPt,
                    fontName: bodyFont,
                  }),
                  createStyledCell(row.value, {
                    widthPercent: 66,
                    fontSizeHalfPt: tableSizeHalfPt,
                    fontName: bodyFont,
                  }),
                ],
              })
          ),
        })
      );
    } else if (block.kind === 'prose') {
      for (const p of block.paragraphs) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 120, line: bodyLineTwips },
            children: [
              new TextRun({
                text: p,
                size: bodySizeHalfPt,
                font: bodyFont,
                color: '0F172A',
              }),
            ],
          })
        );
      }

      if (block.subsections) {
        for (const sub of block.subsections) {
          if (sub.heading) {
            children.push(
              new Paragraph({
                spacing: { before: 160, after: 60, line: bodyLineTwips },
                keepNext: true,
                children: [
                  new TextRun({
                    text: sub.heading,
                    bold: true,
                    size: bodySizeHalfPt,
                    font: bodyFont,
                    color: '0F172A',
                  }),
                ],
              })
            );
          }

          if (sub.paragraphs) {
            for (const p of sub.paragraphs) {
              children.push(
                new Paragraph({
                  alignment: AlignmentType.JUSTIFIED,
                  spacing: { after: 110, line: bodyLineTwips },
                  children: [
                    new TextRun({
                      text: p,
                      size: bodySizeHalfPt,
                      font: bodyFont,
                      color: '0F172A',
                    }),
                  ],
                })
              );
            }
          }

          if (sub.numberedItems) {
            sub.numberedItems.forEach((item, nIdx) => {
              children.push(
                new Paragraph({
                  alignment: AlignmentType.JUSTIFIED,
                  spacing: { after: 70, line: bodyLineTwips },
                  indent: { left: 420, hanging: 240 },
                  children: [
                    new TextRun({
                      text: `${nIdx + 1}.\t${item}`,
                      size: bodySizeHalfPt,
                      font: bodyFont,
                      color: '0F172A',
                    }),
                  ],
                })
              );
            });
          }

          if (sub.bulletItems) {
            for (const item of sub.bulletItems) {
              children.push(
                new Paragraph({
                  alignment: AlignmentType.JUSTIFIED,
                  spacing: { after: 70, line: bodyLineTwips },
                  indent: { left: 420, hanging: 220 },
                  children: [
                    new TextRun({
                      text: `•\t${item}`,
                      size: bodySizeHalfPt,
                      font: bodyFont,
                      color: '0F172A',
                    }),
                  ],
                })
              );
            }
          }
        }
      }

      if (block.signOff) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 240, after: 40 },
            children: [
              new TextRun({
                text: block.signOff.locationDate ?? '',
                size: bodySizeHalfPt,
                font: bodyFont,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 800 },
            children: [
              new TextRun({
                text: block.signOff.roleLabel ?? '',
                bold: false,
                size: bodySizeHalfPt,
                font: bodyFont,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: block.signOff.name ?? '',
                bold: true,
                underline: {},
                size: bodySizeHalfPt,
                font: bodyFont,
              }),
            ],
          })
        );
        if (block.signOff.nipLine) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: block.signOff.nipLine,
                  size: 22,
                  font: bodyFont,
                  color: '334155',
                }),
              ],
            })
          );
        }
      }
    } else if (block.kind === 'seating') {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
          border: buildBorderSet(),
          children: [
            new TextRun({
              text: 'PAPAN TULIS & MEJA GURU (ARAH DEPAN KELAS)',
              bold: true,
              size: 19,
              font: bodyFont,
              color: '0F172A',
            }),
          ],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              tableHeader: true,
              cantSplit: true,
              children: block.colHeaders.map((col) =>
                createStyledCell(col, {
                  bold: true,
                  fill: DOCX_HEADER_FILL,
                  align: AlignmentType.CENTER,
                  fontName: bodyFont,
                })
              ),
            }),
            ...block.rows.map(
              (r) =>
                new TableRow({
                  cantSplit: true,
                  children: [
                    createStyledCell(r.baris, {
                      bold: true,
                      fill: DOCX_HEADER_FILL,
                      fontName: bodyFont,
                    }),
                    ...r.cells.map((cell) =>
                      createStyledCell(cell, { align: AlignmentType.CENTER, fontName: bodyFont })
                    ),
                  ],
                })
            ),
          ],
        })
      );
    } else if (block.kind === 'promes_matrix') {
      const monthHeaderRow = new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          createStyledCell('No', { bold: true, fill: DOCX_HEADER_FILL, align: AlignmentType.CENTER, fontSizeHalfPt: 15 }),
          createStyledCell('Bab / Tujuan Pembelajaran', { bold: true, fill: DOCX_HEADER_FILL, fontSizeHalfPt: 15 }),
          createStyledCell('JP', { bold: true, fill: DOCX_HEADER_FILL, align: AlignmentType.CENTER, fontSizeHalfPt: 15 }),
          ...block.months.map(
            (m) =>
              new TableCell({
                columnSpan: m.weeks.length,
                borders: buildBorderSet(),
                shading: { type: ShadingType.CLEAR, color: 'auto', fill: DOCX_HEADER_FILL },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({ text: m.label, bold: true, size: 15, font: 'Calibri' }),
                    ],
                  }),
                ],
              })
          ),
        ],
      });

      const weekHeaderRow = new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          createStyledCell('', { bold: true, fill: DOCX_HEADER_FILL, fontSizeHalfPt: 13 }),
          createStyledCell('Pekan Efektif', { bold: true, fill: DOCX_HEADER_FILL, fontSizeHalfPt: 13 }),
          createStyledCell('', { bold: true, fill: DOCX_HEADER_FILL, fontSizeHalfPt: 13 }),
          ...block.months.flatMap((m) =>
            m.weeks.map((w) =>
              createStyledCell(w, {
                bold: true,
                fill: DOCX_HEADER_FILL,
                align: AlignmentType.CENTER,
                fontSizeHalfPt: 13,
              })
            )
          ),
        ],
      });

      const bodyRows = block.rows.map((r) => {
        return new TableRow({
          cantSplit: true,
          children: [
            createStyledCell(r.no, { align: AlignmentType.CENTER, fontSizeHalfPt: 14 }),
            createStyledCell(r.uraian, { fontSizeHalfPt: 14 }),
            createStyledCell(r.jp, { align: AlignmentType.CENTER, fontSizeHalfPt: 14 }),
            ...r.cells.map((c) => {
              const fill =
                c === 'JP'
                  ? 'D1FAE5'
                  : c === 'STS'
                    ? 'FEF3C7'
                    : c === 'SAS'
                      ? 'FEE2E2'
                      : c === 'LIBUR'
                        ? 'E2E8F0'
                        : undefined;
              return createStyledCell(c === 'JP' ? '✓' : c, {
                align: AlignmentType.CENTER,
                fill,
                bold: Boolean(c),
                fontSizeHalfPt: 13,
              });
            }),
          ],
        });
      });

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [monthHeaderRow, weekHeaderRow, ...bodyRows],
        })
      );
    } else {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              tableHeader: true,
              cantSplit: true,
              children: block.columns.map((col) =>
                createStyledCell(col, {
                  bold: true,
                  fill: DOCX_HEADER_FILL,
                  fontSizeHalfPt: tableSizeHalfPt,
                  fontName: bodyFont,
                })
              ),
            }),
            ...block.rows.map(
              (row) =>
                new TableRow({
                  cantSplit: true,
                  children: row.map((cell) =>
                    createStyledCell(cell, {
                      fontSizeHalfPt: tableSizeHalfPt,
                      fontName: bodyFont,
                    })
                  ),
                })
            ),
          ],
        })
      );
    }

    if (block.pageBreakAfter) {
      pushPageBreak();
      justBrokePage = true;
    }
  }

  // Non-breaking Signature Footer Table (skip on KSP/KOM book which has Lembar Pengesahan + Lampiran)
  if (!isKospBook) {
    const isTeacherDoc = docRecord.signerMode === 'both' || docRecord.signerMode === 'teacher';
    const hasPengawas =
      !isTeacherDoc &&
      Boolean(docRecord.signerPengawasNama.trim() || docRecord.signerPengawasJabatan.trim());

    const leftLines: Paragraph[] = isTeacherDoc
      ? [
          new Paragraph({
            spacing: { after: 40 },
            children: [new TextRun({ text: 'Mengetahui,', size: 20, font: bodyFont })],
          }),
          new Paragraph({
            spacing: { after: 760 },
            children: [
              new TextRun({
                text: `${docRecord.signerKepalaLabel} ${docRecord.signerSchoolName}`,
                bold: false,
                size: 20,
                font: bodyFont,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: docRecord.signerKepalaSekolah,
                bold: true,
                underline: {},
                size: 20,
                font: bodyFont,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: `NIP. ${docRecord.signerNipKepalaSekolah}`,
                size: 18,
                font: bodyFont,
                color: '475569',
              }),
            ],
          }),
        ]
      : hasPengawas
        ? [
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: 'Mengetahui,', size: 20, font: bodyFont })],
            }),
            new Paragraph({
              spacing: { after: 760 },
              children: [
                new TextRun({
                  text: docRecord.signerPengawasJabatan || 'Pengawas Pembina / Ketua Komite',
                  bold: false,
                  size: 20,
                  font: bodyFont,
                }),
              ],
            }),
            new Paragraph({
              spacing: { after: 20 },
              children: [
                new TextRun({
                  text: docRecord.signerPengawasNama || '...........................',
                  bold: true,
                  underline: {},
                  size: 20,
                  font: bodyFont,
                }),
              ],
            }),
            ...(docRecord.signerPengawasNip
              ? [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `NIP. ${docRecord.signerPengawasNip}`,
                        size: 18,
                        font: bodyFont,
                        color: '475569',
                      }),
                    ],
                  }),
                ]
              : []),
          ]
        : [new Paragraph({ children: [new TextRun({ text: '' })] })];

    const rightLines: Paragraph[] = [
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: `${docRecord.kotaCetak}, ${docRecord.tanggalCetakFormatted}`,
            size: 20,
            font: bodyFont,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 760 },
        children: [
          new TextRun({
            text: isTeacherDoc
              ? 'Guru Mata Pelajaran / Wali Kelas'
              : `${docRecord.signerKepalaLabel} ${docRecord.signerSchoolName}`,
            bold: isTeacherDoc,
            size: 20,
            font: bodyFont,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: isTeacherDoc ? docRecord.signerGuruName : docRecord.signerKepalaSekolah,
            bold: true,
            underline: {},
            size: 20,
            font: bodyFont,
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: isTeacherDoc
              ? `NIK/NIP. ${docRecord.signerGuruNikNip}`
              : `NIP. ${docRecord.signerNipKepalaSekolah}`,
            size: 18,
            font: bodyFont,
            color: '475569',
          }),
        ],
      }),
    ];

    children.push(
      new Paragraph({
        spacing: { before: 280, after: 40 },
        children: [],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                borders: buildNoBorderSet(),
                width: { size: 50, type: WidthType.PERCENTAGE },
                children: leftLines,
              }),
              new TableCell({
                borders: buildNoBorderSet(),
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { left: 260 },
                children: rightLines,
              }),
            ],
          }),
        ],
      })
    );
  }

  if (!isKospBook) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 0 },
        border: {
          top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 4 },
        },
        children: [
          new TextRun({
            text: APP_COPYRIGHT_FULL,
            size: 15,
            font: bodyFont,
            color: '64748B',
          }),
        ],
      })
    );
  }

  const wordDoc = new Document({
    creator: isKospBook ? (docRecord.signerSchoolName || docRecord.title) : APP_DEVELOPER_NAME,
    title: docRecord.title,
    description: isKospBook ? docRecord.title : APP_COPYRIGHT_FULL,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidthTwips,
              height: pageHeightTwips,
            },
            margin: {
              top: margin20Twips,
              bottom: margin20Twips,
              left: margin20Twips,
              right: margin15Twips,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  saveAs(blob, `${sanitizeFilename(`${docRecord.code}_${docRecord.title}`)}_${paperSize}.docx`);
}
