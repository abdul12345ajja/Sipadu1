import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import type { CompletePerangkatAjar } from '../types/perangkatAjar.ts';
import { PRINT_DOCX_WATERMARK } from './security.ts';

function sanitizeFilename(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

function generateOwnerPassword(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `aph-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function captureElementToCanvas(element: HTMLElement, scale: number): Promise<HTMLCanvasElement> {
  return html2canvas(element, {
    scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    windowWidth: Math.max(element.scrollWidth, 794),
  });
}

function appendCanvasPagesToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  isFirstDocument: boolean
): void {
  const marginX = 10;
  const marginTop = 10;
  const contentWidthMm = 190; // 210mm - 20mm margins
  const contentHeightMm = 272; // Leaves bottom margin for copyright watermark & page number

  const pxPerMm = canvas.width / contentWidthMm;
  const pageSliceHeightPx = Math.max(1, Math.floor(contentHeightMm * pxPerMm));

  let offsetY = 0;
  let pageIndexInDoc = 0;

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

    if (!isFirstDocument || pageIndexInDoc > 0) {
      pdf.addPage('a4', 'portrait');
    }

    const sliceHeightMm = sliceHeightPx / pxPerMm;
    const imgData = sliceCanvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', marginX, marginTop, contentWidthMm, sliceHeightMm, undefined, 'FAST');

    offsetY += sliceHeightPx;
    pageIndexInDoc += 1;
  }
}

function stampWatermarksAndSave(pdf: jsPDF, filename: string): void {
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    pdf.setPage(i);
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.25);
    pdf.line(10, 286, 200, 286);

    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(8);
    pdf.setTextColor(71, 85, 105);
    pdf.text(PRINT_DOCX_WATERMARK, 10, 291);
    pdf.text(`Halaman ${i} / ${totalPages}`, 200, 291, { align: 'right' });
  }

  pdf.save(filename);
}

function createLockedPdfDocument(): jsPDF {
  return new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
    encryption: {
      userPassword: '',
      ownerPassword: generateOwnerPassword(),
      userPermissions: ['print'],
    },
  });
}

export async function exportElementToLockedPdf(
  element: HTMLElement,
  tabIndex: number,
  pkg: CompletePerangkatAjar
): Promise<void> {
  const slugMap = [
    '01_CP_dan_ATP',
    '02_Prota',
    '03_Promes',
    '04_Modul_Ajar',
    '05_Materi_Ajar',
    '06_LKPD_dan_Latihan',
    '07_Bank_Soal_STS',
    '08_Penilaian_Rapor',
    '09_Rapor_Pendidikan',
    '10_KKTP',
    '11_Jurnal_Mengajar',
    '12_Daftar_Hadir_dan_Sikap',
    '13_Analisis_Remedial_Pengayaan',
  ];
  const docName = slugMap[tabIndex] ?? 'Perangkat_Ajar';
  const mapel = sanitizeFilename(pkg.input.mataPelajaran || 'Mapel');
  const kelas = sanitizeFilename(pkg.input.kelas || 'Kelas');

  const canvas = await captureElementToCanvas(element, 3.125);
  const pdf = createLockedPdfDocument();
  appendCanvasPagesToPdf(pdf, canvas, true);
  stampWatermarksAndSave(pdf, `${docName}_${mapel}_${kelas}.pdf`);
}

export async function exportElementsToLockedFullPdf(
  elements: HTMLElement[],
  pkg: CompletePerangkatAjar
): Promise<void> {
  if (elements.length === 0) return;
  const mapel = sanitizeFilename(pkg.input.mataPelajaran || 'Mapel');
  const kelas = sanitizeFilename(pkg.input.kelas || 'Kelas');

  const pdf = createLockedPdfDocument();
  for (let i = 0; i < elements.length; i += 1) {
    const canvas = await captureElementToCanvas(elements[i], 2.4);
    appendCanvasPagesToPdf(pdf, canvas, i === 0);
  }
  stampWatermarksAndSave(pdf, `Paket_Lengkap_13_Perangkat_Ajar_${mapel}_${kelas}.pdf`);
}

export async function exportNamedElementToLockedPdf(
  element: HTMLElement,
  rawFileName: string
): Promise<void> {
  const safe = sanitizeFilename(rawFileName || 'Dokumen_Kurikulum') || 'Dokumen_Kurikulum';
  const canvas = await captureElementToCanvas(element, 3.125);
  const pdf = createLockedPdfDocument();
  appendCanvasPagesToPdf(pdf, canvas, true);
  stampWatermarksAndSave(pdf, `${safe}.pdf`);
}

export async function exportNamedElementsToLockedFullPdf(
  elements: HTMLElement[],
  rawFileName: string
): Promise<void> {
  if (elements.length === 0) return;
  const safe = sanitizeFilename(rawFileName || 'Paket_Lengkap_Dokumen') || 'Paket_Lengkap_Dokumen';
  const pdf = createLockedPdfDocument();
  for (let i = 0; i < elements.length; i += 1) {
    const canvas = await captureElementToCanvas(elements[i], 2.4);
    appendCanvasPagesToPdf(pdf, canvas, i === 0);
  }
  stampWatermarksAndSave(pdf, `${safe}.pdf`);
}

