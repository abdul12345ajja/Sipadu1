import React from 'react';
import type { TkaStimulusChart } from '../../shared/tkaQuestionBank.ts';
import type { TkaTrajectoryPoint } from '../../server/tkaService.ts';

export const TkaStimulusChartSvg: React.FC<{ chart: TkaStimulusChart }> = ({ chart }) => {
  const width = 560;
  const height = 230;
  const padLeft = 54;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const allValues = chart.points.flatMap((p) =>
    p.secondaryValue !== undefined ? [p.value, p.secondaryValue] : [p.value]
  );
  const maxVal = Math.max(10, ...allValues);
  const yCeiling = Math.ceil(maxVal * 1.15);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    ratio,
    val: Math.round(yCeiling * ratio),
    y: padTop + innerH - ratio * innerH,
  }));

  const count = Math.max(1, chart.points.length);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0B192C]">{chart.title}</p>
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0B192C] inline-block" />
            <span>{chart.primaryLabel}</span>
          </span>
          {chart.secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0284C7] inline-block" />
              <span>{chart.secondaryLabel}</span>
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-h-[240px]"
        role="img"
        aria-label={chart.title}
      >
        {yTicks.map((t) => (
          <g key={t.ratio}>
            <line
              x1={padLeft}
              y1={t.y}
              x2={width - padRight}
              y2={t.y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={t.y + 4}
              textAnchor="end"
              fill="#64748B"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.val}
            </text>
          </g>
        ))}

        {chart.kind === 'bar' ? (
          chart.points.map((pt, idx) => {
            const slotW = innerW / count;
            const centerX = padLeft + idx * slotW + slotW / 2;
            const barW = pt.secondaryValue !== undefined ? Math.min(26, slotW * 0.28) : Math.min(38, slotW * 0.45);
            const h1 = (pt.value / yCeiling) * innerH;
            const y1 = padTop + innerH - h1;

            const hasSec = pt.secondaryValue !== undefined;
            const h2 = hasSec ? ((pt.secondaryValue ?? 0) / yCeiling) * innerH : 0;
            const y2 = padTop + innerH - h2;

            return (
              <g key={pt.label}>
                <rect
                  x={hasSec ? centerX - barW - 3 : centerX - barW / 2}
                  y={y1}
                  width={barW}
                  height={h1}
                  rx="3"
                  fill="#0B192C"
                />
                <text
                  x={hasSec ? centerX - barW / 2 - 3 : centerX}
                  y={y1 - 5}
                  textAnchor="middle"
                  fill="#0B192C"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pt.value}
                </text>

                {hasSec && (
                  <>
                    <rect
                      x={centerX + 3}
                      y={y2}
                      width={barW}
                      height={h2}
                      rx="3"
                      fill="#0284C7"
                    />
                    <text
                      x={centerX + 3 + barW / 2}
                      y={y2 - 5}
                      textAnchor="middle"
                      fill="#0284C7"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {pt.secondaryValue}
                    </text>
                  </>
                )}

                <text
                  x={centerX}
                  y={height - 14}
                  textAnchor="middle"
                  fill="#334155"
                  fontSize="11"
                  fontWeight="600"
                >
                  {pt.label}
                </text>
              </g>
            );
          })
        ) : (
          <>
            {/* Primary line */}
            <polyline
              fill="none"
              stroke="#0B192C"
              strokeWidth="2.5"
              points={chart.points
                .map((pt, idx) => {
                  const x =
                    count === 1
                      ? padLeft + innerW / 2
                      : padLeft + (idx / (count - 1)) * innerW;
                  const y = padTop + innerH - (pt.value / yCeiling) * innerH;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {chart.points.some((p) => p.secondaryValue !== undefined) && (
              <polyline
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.5"
                strokeDasharray="5 3"
                points={chart.points
                  .map((pt, idx) => {
                    const x =
                      count === 1
                        ? padLeft + innerW / 2
                        : padLeft + (idx / (count - 1)) * innerW;
                    const y =
                      padTop +
                      innerH -
                      (((pt.secondaryValue ?? 0) / yCeiling) * innerH);
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            )}

            {chart.points.map((pt, idx) => {
              const x =
                count === 1
                  ? padLeft + innerW / 2
                  : padLeft + (idx / (count - 1)) * innerW;
              const y1 = padTop + innerH - (pt.value / yCeiling) * innerH;
              const y2 =
                pt.secondaryValue !== undefined
                  ? padTop + innerH - (pt.secondaryValue / yCeiling) * innerH
                  : null;
              return (
                <g key={pt.label}>
                  <circle cx={x} cy={y1} r="4" fill="#0B192C" />
                  <text
                    x={x}
                    y={y1 - 8}
                    textAnchor="middle"
                    fill="#0B192C"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pt.value}
                  </text>
                  {y2 !== null && (
                    <>
                      <circle cx={x} cy={y2} r="4" fill="#0284C7" />
                      <text
                        x={x}
                        y={y2 + 14}
                        textAnchor="middle"
                        fill="#0284C7"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.secondaryValue}
                      </text>
                    </>
                  )}
                  <text
                    x={x}
                    y={height - 14}
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </>
        )}
      </svg>
      <p className="text-[11px] text-slate-500 text-right font-mono">
        Satuan: {chart.unit}
      </p>
    </div>
  );
};

export const TkaTrajectoryChartSvg: React.FC<{ trajectory: TkaTrajectoryPoint[] }> = ({
  trajectory,
}) => {
  const width = 760;
  const height = 220;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 36;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const count = Math.max(1, trajectory.length);
  const yForLevel = (lvl: number) =>
    padTop + innerH - ((lvl - 1) / 3) * innerH;
  const xForIdx = (idx: number) =>
    count === 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW;

  const polylinePoints = trajectory
    .map((pt, idx) => `${xForIdx(idx)},${yForLevel(pt.level)}`)
    .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#0B192C]">
          Lintasan Kesulitan Adaptif (Soal 1 sampai {trajectory.length})
        </span>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669] inline-block" />
            <span>Dijawab Benar</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] inline-block" />
            <span>Dijawab Salah</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" />
            <span>Tidak Dijawab</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Grafik Lintasan Level Kesulitan Adaptif Ujian TKA"
      >
        {[1, 2, 3, 4].map((lvl) => {
          const y = yForLevel(lvl);
          return (
            <g key={lvl}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="#475569"
                fontSize="11"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                Level {lvl}
              </text>
            </g>
          );
        })}

        {trajectory.length > 1 && (
          <polyline
            fill="none"
            stroke="#0B192C"
            strokeWidth="2"
            strokeOpacity="0.45"
            points={polylinePoints}
          />
        )}

        {trajectory.map((pt, idx) => {
          const x = xForIdx(idx);
          const y = yForLevel(pt.level);
          const fill = !pt.answered
            ? '#94A3B8'
            : pt.isCorrect
              ? '#059669'
              : '#DC2626';
          return (
            <g key={pt.nomorSoal}>
              <circle cx={x} cy={y} r="4.5" fill={fill} stroke="#FFFFFF" strokeWidth="1.2" />
              {(pt.nomorSoal === 1 ||
                pt.nomorSoal % 5 === 0 ||
                pt.nomorSoal === trajectory.length) && (
                <text
                  x={x}
                  y={height - 12}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pt.nomorSoal}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
