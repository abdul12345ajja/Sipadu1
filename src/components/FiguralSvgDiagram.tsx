import React from 'react';
import type { FiguralGlyph, FiguralSpec, OptionLetter } from '../data/cpns/types.ts';

function renderGlyph(glyph: FiguralGlyph, idx: number, prefix: string): React.ReactNode {
  const cx = glyph.cx ?? 50;
  const cy = glyph.cy ?? 50;
  const scale = glyph.scale ?? 1;
  const rotation = glyph.rotation ?? 0;
  const strokeColor = glyph.color ?? '#0B192C';
  const fillMode = glyph.fill ?? 'outline';
  const patternId = `${prefix}-hatch-${idx}`;
  const fillAttr =
    fillMode === 'solid'
      ? strokeColor
      : fillMode === 'striped'
        ? `url(#${patternId})`
        : 'none';

  const transform = `translate(${cx}, ${cy}) rotate(${rotation}) scale(${scale})`;

  let node: React.ReactNode = null;
  switch (glyph.shape) {
    case 'circle':
      node = <circle cx={0} cy={0} r={22} fill={fillAttr} stroke={strokeColor} strokeWidth={3} />;
      break;
    case 'square':
      node = (
        <rect
          x={-20}
          y={-20}
          width={40}
          height={40}
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={3}
        />
      );
      break;
    case 'triangle':
      node = (
        <polygon
          points="0,-24 22,18 -22,18"
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
      break;
    case 'diamond':
      node = (
        <polygon
          points="0,-24 20,0 0,24 -20,0"
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
      break;
    case 'pentagon':
      node = (
        <polygon
          points="0,-23 22,-7 14,19 -14,19 -22,-7"
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
      break;
    case 'hexagon':
      node = (
        <polygon
          points="0,-23 20,-11 20,11 0,23 -20,11 -20,-11"
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
      break;
    case 'star':
      node = (
        <polygon
          points="0,-24 7,-8 24,-8 10,3 15,20 0,10 -15,20 -10,3 -24,-8 -7,-8"
          fill={fillAttr}
          stroke={strokeColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      );
      break;
    case 'cross':
      node = (
        <g stroke={strokeColor} strokeWidth={5} strokeLinecap="round">
          <line x1={-16} y1={0} x2={16} y2={0} />
          <line x1={0} y1={-16} x2={0} y2={16} />
        </g>
      );
      break;
    case 'arrow':
      node = (
        <g>
          <line x1={0} y1={20} x2={0} y2={-16} stroke={strokeColor} strokeWidth={4} strokeLinecap="round" />
          <polygon points="0,-24 10,-10 -10,-10" fill={strokeColor} />
        </g>
      );
      break;
    case 'dot':
      node = <circle cx={0} cy={0} r={7} fill={strokeColor} />;
      break;
    case 'line':
      node = <line x1={-22} y1={0} x2={22} y2={0} stroke={strokeColor} strokeWidth={3.5} strokeLinecap="round" />;
      break;
  }

  return (
    <g key={idx}>
      {fillMode === 'striped' && (
        <defs>
          <pattern id={patternId} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={6} stroke={strokeColor} strokeWidth={2} />
          </pattern>
        </defs>
      )}
      <g transform={transform}>{node}</g>
    </g>
  );
}

export const FiguralGlyphBox: React.FC<{
  glyphs: FiguralGlyph[];
  prefix: string;
  sizeClass?: string;
}> = ({ glyphs, prefix, sizeClass = 'w-16 h-16' }) => (
  <svg viewBox="0 0 100 100" className={sizeClass} aria-hidden="true">
    {glyphs.map((g, i) => renderGlyph(g, i, prefix))}
  </svg>
);

export const FiguralSvgDiagram: React.FC<{
  spec: FiguralSpec;
  questionId: string;
  optionOrder?: readonly OptionLetter[];
}> = ({ spec, questionId, optionOrder }) => {
  const letters: readonly OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

  return (
    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
      <p className="text-xs font-semibold text-[#0B192C]">{spec.caption}</p>

      <div
        className={
          spec.mode === 'matrix3x3'
            ? 'grid grid-cols-3 gap-2.5 max-w-xs'
            : 'flex flex-wrap items-center gap-2.5'
        }
      >
        {spec.panels.map((panel, pIdx) => (
          <React.Fragment key={pIdx}>
            <div
              className={`rounded-lg bg-white border px-2.5 py-2 flex flex-col items-center justify-center min-w-[78px] min-h-[78px] ${
                panel.borderDashed
                  ? 'border-dashed border-2 border-[#1D4ED8] bg-blue-50/40'
                  : 'border-slate-300'
              }`}
            >
              {panel.isTargetSlot ? (
                <span className="text-xl font-extrabold text-[#1D4ED8] font-mono">?</span>
              ) : (
                <FiguralGlyphBox
                  glyphs={panel.glyphs}
                  prefix={`${questionId}-p-${pIdx}`}
                  sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                />
              )}
              {panel.label && (
                <span className="mt-1 text-[10px] font-mono font-bold text-slate-600">
                  {panel.label}
                </span>
              )}
            </div>
            {spec.mode === 'sequence' && pIdx < spec.panels.length - 1 && (
              <span className="text-slate-400 font-bold text-sm" aria-hidden="true">
                →
              </span>
            )}
            {spec.mode === 'analogy' && pIdx === 0 && (
              <span className="text-slate-500 font-bold text-sm px-0.5" aria-hidden="true">
                →
              </span>
            )}
            {spec.mode === 'analogy' && pIdx === 1 && (
              <span className="text-[#0B192C] font-bold text-sm px-1" aria-hidden="true">
                ::
              </span>
            )}
            {spec.mode === 'analogy' && pIdx === 2 && (
              <span className="text-slate-500 font-bold text-sm px-0.5" aria-hidden="true">
                →
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {spec.optionPanels && (
        <div className="pt-2 border-t border-slate-200">
          <p className="text-[11px] font-semibold text-slate-600 mb-2">
            Visual Pilihan Jawaban (sesuai huruf pilihan):
          </p>
          <div className="grid grid-cols-5 gap-2 max-w-md">
            {(optionOrder && optionOrder.length === 5 ? optionOrder : letters).map((origKey, i) => {
              const displayLetter = letters[i];
              const glyphs = spec.optionPanels?.[origKey] ?? [];
              return (
                <div
                  key={`${origKey}-${displayLetter}`}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 flex flex-col items-center justify-center"
                >
                  <span className="text-[11px] font-mono font-bold text-[#0B192C]">
                    {displayLetter}
                  </span>
                  <FiguralGlyphBox
                    glyphs={glyphs}
                    prefix={`${questionId}-opt-${origKey}`}
                    sizeClass="w-11 h-11"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
