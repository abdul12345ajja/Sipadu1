import React, { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas-pro';
import { ArrowRight, Loader2, Lock, ShieldCheck } from 'lucide-react';

export interface ProtectedSamplePreviewProps {
  /** Key identifying the currently selected document so rasterization refreshes cleanly. */
  sampleKey: string;
  /** Preview pages shown as non-selectable watermarked images (e.g., Cover, Daftar Isi, Cuplikan Awal). */
  visiblePages: React.ReactNode;
  /** Optional blurred teaser section rendered under the unlock overlay CTA. */
  lockedSectionCount?: number;
  /** Descriptive label for locked core pages (e.g., "10 halaman inti & tabel editable"). */
  lockedLabel?: string;
  /** Exact watermark text stamped diagonally across the rasterized image. */
  watermarkText?: string;
  /** Called when the user clicks the CTA button to go to /paket. */
  onGoToPackages: () => void;
  /** Optional extra className on the outer container. */
  className?: string;
}

const DEFAULT_WATERMARK = 'CONTOH - SIPADU.MY.ID';
const MAX_PREVIEW_CANVAS_HEIGHT = 1750;

/**
 * Draws a diagonal semi-transparent repeating watermark directly onto a canvas
 * so even saving or inspecting the rendered <img> preserves the watermark pixels.
 */
function paintDiagonalWatermark(
  canvas: HTMLCanvasElement,
  watermarkText: string
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((-28 * Math.PI) / 180);

  const fontSize = Math.max(22, Math.round(canvas.width * 0.036));
  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(15, 41, 74, 0.16)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const stepX = Math.max(320, fontSize * 12);
  const stepY = Math.max(150, fontSize * 5.2);
  const diag = Math.hypot(canvas.width, canvas.height);

  for (let y = -diag; y <= diag; y += stepY) {
    const offset = Math.round((y / stepY) % 2) === 0 ? 0 : stepX / 2;
    for (let x = -diag; x <= diag; x += stepX) {
      ctx.fillText(watermarkText, x + offset, y);
    }
  }

  ctx.restore();
}

/**
 * Anti-copy sample document preview container:
 * - Converts early sample HTML pages into non-selectable PNG <img> with burned-in diagonal watermark.
 * - Blurs core/remaining pages behind an unlock CTA directing to /paket.
 * - Blocks right-click, drag, copy/cut, Ctrl/Meta + C/S/P, and hides content on print.
 */
export const ProtectedSamplePreview: React.FC<ProtectedSamplePreviewProps> = ({
  sampleKey,
  visiblePages,
  lockedSectionCount = 3,
  lockedLabel = 'Halaman inti, tabel penuh & file editable (.DOCX / .XLSX / .PDF tanpa watermark)',
  watermarkText = DEFAULT_WATERMARK,
  onGoToPackages,
  className = '',
}) => {
  const captureRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [renderedImages, setRenderedImages] = useState<string[]>([]);
  const [status, setStatus] = useState<'rendering' | 'ready' | 'error'>('rendering');

  // Block Ctrl+C / Ctrl+S / Ctrl+P (and Cmd equivalents on macOS) while preview is mounted.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === 'c' || key === 's' || key === 'p') {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  // Rasterize offscreen DOM node into watermarked PNG image slices.
  useEffect(() => {
    let cancelled = false;
    setStatus('rendering');
    setRenderedImages([]);

    const timer = window.setTimeout(() => {
      void (async () => {
        const sourceEl = captureRef.current;
        if (!sourceEl || cancelled) return;

        try {
          const fullCanvas = await html2canvas(sourceEl, {
            scale: 1.4,
            backgroundColor: '#f8fafc',
            logging: false,
            useCORS: true,
          });
          if (cancelled) return;

          const slices: string[] = [];
          const totalH = fullCanvas.height;
          const totalW = fullCanvas.width;

          if (totalW <= 0 || totalH <= 0) {
            setStatus('error');
            return;
          }

          // Cap total rasterized preview slices to early pages (max 2 image chunks)
          const sliceHeight = Math.min(MAX_PREVIEW_CANVAS_HEIGHT, totalH);
          const maxSlices = 2;

          for (let i = 0; i < maxSlices; i += 1) {
            const sy = i * sliceHeight;
            if (sy >= totalH) break;
            const sh = Math.min(sliceHeight, totalH - sy);

            const chunk = document.createElement('canvas');
            chunk.width = totalW;
            chunk.height = sh;
            const ctx = chunk.getContext('2d');
            if (!ctx) continue;

            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, totalW, sh);
            ctx.drawImage(fullCanvas, 0, sy, totalW, sh, 0, 0, totalW, sh);
            paintDiagonalWatermark(chunk, watermarkText);
            slices.push(chunk.toDataURL('image/png'));
          }

          if (!cancelled) {
            setRenderedImages(slices);
            setStatus(slices.length > 0 ? 'ready' : 'error');
          }
        } catch {
          if (!cancelled) {
            setStatus('error');
          }
        }
      })();
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sampleKey, watermarkText]);

  const blockEvent = (event: React.SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      ref={rootRef}
      className={`print:hidden select-none space-y-5 ${className}`}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
      onContextMenu={blockEvent}
      onDragStart={blockEvent}
      onCopy={blockEvent}
      onCut={blockEvent}
    >
      {/* Hidden offscreen source container — never selectable or exposed directly to users */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[12000px] top-0 w-[760px] opacity-100 -z-50 bg-slate-50 p-4"
      >
        <div ref={captureRef}>{visiblePages}</div>
      </div>

      {/* Protection info banner */}
      <div className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
        <span className="inline-flex items-center gap-2 font-semibold text-[#0B192C]">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Pratinjau Gambar Ber-Watermark ({watermarkText})</span>
        </span>
        <span className="text-[11px] text-slate-500">
          Klik kanan, blok teks, salin, cetak &amp; simpan gratis dinonaktifkan pada sampel.
        </span>
      </div>

      {/* Rasterized Watermarked Preview Pages */}
      {status === 'rendering' && (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B192C]" />
          <p className="text-xs font-semibold">
            Menyiapkan pratinjau gambar ber-watermark...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center space-y-3">
          <p className="text-xs font-semibold text-amber-900">
            Pratinjau gambar sementara tidak dapat dimuat di perangkat ini.
          </p>
          <button
            type="button"
            onClick={onGoToPackages}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B192C] text-white text-xs font-bold hover:bg-[#162D4D] transition-colors"
          >
            <span>Beli Paket untuk Membuka Isi Lengkap &amp; File Editable</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}

      {status === 'ready' && (
        <div className="space-y-4">
          {renderedImages.map((src, idx) => (
            <div
              key={`${sampleKey}-slice-${idx}`}
              className="relative max-w-[760px] mx-auto rounded-xl border border-slate-300 bg-white overflow-hidden shadow-[0_10px_30px_-14px_rgba(11,25,44,0.2)]"
              onContextMenu={blockEvent}
              onDragStart={blockEvent}
            >
              <img
                src={src}
                alt={`Pratinjau halaman awal sampel dokumen (${watermarkText})`}
                draggable={false}
                className="w-full h-auto block pointer-events-none select-none"
                style={{
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                }}
              />
              {/* Extra transparent shield overlay blocking drag/save interactions */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-transparent"
                onContextMenu={blockEvent}
                onDragStart={blockEvent}
              />
            </div>
          ))}
        </div>
      )}

      {/* Blurred Core Pages Gate + Required CTA Overlay */}
      <div
        className="relative max-w-[760px] mx-auto rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-md min-h-[260px]"
        onContextMenu={blockEvent}
        onDragStart={blockEvent}
      >
        {/* Simulated blurred document layout lines (zero real text exposed) */}
        <div
          aria-hidden="true"
          className="p-6 sm:p-10 space-y-5 blur-[7px] opacity-60 pointer-events-none select-none"
        >
          <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
            <div className="w-12 h-12 rounded-md bg-slate-300" />
            <div className="flex-1 px-6 space-y-2">
              <div className="h-3 bg-slate-400 rounded w-3/4 mx-auto" />
              <div className="h-4 bg-slate-700 rounded w-2/3 mx-auto" />
              <div className="h-2.5 bg-slate-300 rounded w-1/2 mx-auto" />
            </div>
            <div className="w-12 h-12 rounded-md bg-slate-200" />
          </div>

          <div className="space-y-2.5">
            <div className="h-3.5 bg-slate-600 rounded w-1/3" />
            <div className="h-2.5 bg-slate-300 rounded w-full" />
            <div className="h-2.5 bg-slate-300 rounded w-11/12" />
            <div className="h-2.5 bg-slate-300 rounded w-4/5" />
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2">
            {Array.from({ length: Math.min(12, Math.max(8, lockedSectionCount * 4)) }).map(
              (_, i) => (
                <div
                  key={i}
                  className={`h-7 rounded ${
                    i < 4 ? 'bg-[#0B192C]/70' : i % 2 === 0 ? 'bg-slate-200' : 'bg-slate-100'
                  }`}
                />
              )
            )}
          </div>

          <div className="flex justify-between pt-4">
            <div className="w-36 space-y-2">
              <div className="h-2.5 bg-slate-300 rounded w-full" />
              <div className="h-8 bg-slate-200/70 rounded w-full" />
              <div className="h-2.5 bg-slate-400 rounded w-3/4" />
            </div>
            <div className="w-36 space-y-2">
              <div className="h-2.5 bg-slate-300 rounded w-full" />
              <div className="h-8 bg-slate-200/70 rounded w-full" />
              <div className="h-2.5 bg-slate-400 rounded w-3/4" />
            </div>
          </div>
        </div>

        {/* High-contrast Lock Overlay CTA */}
        <div className="absolute inset-0 bg-[#0B192C]/65 backdrop-blur-[2px] flex items-center justify-center p-5">
          <div className="max-w-lg w-full rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-[#0B192C] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#059669]">
                Pratinjau Dibatasi · Halaman Inti Dikunci
              </p>
              <h3 className="text-base sm:text-lg font-extrabold text-[#0B192C]">
                Isi Lengkap Tersedia Setelah Aktivasi Paket
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {lockedLabel}. Seluruh dokumen resmi langsung terbuka tanpa watermark setelah
                pembayaran terverifikasi.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToPackages}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-amber-300 text-[#0B192C] text-xs sm:text-sm font-extrabold transition-colors shadow-sm"
            >
              <span>Beli Paket untuk Membuka Isi Lengkap &amp; File Editable</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
