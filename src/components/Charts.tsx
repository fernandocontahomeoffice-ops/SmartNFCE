import { useState } from 'react';
import { formatCurrency } from '../utils/nfceLogic';

export interface BarDatum {
  label: string;
  value: number;
  segments?: Array<{ key: string; label: string; value: number; color: string }>;
}

export function MonthlyBarChart({
  data,
  height = 190,
  barColor = '#6d28d9',
  compact = false,
}: {
  data: BarDatum[];
  height?: number;
  barColor?: string;
  compact?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.value), 10);

  return (
    <div className="w-full select-none">
      <div
        className="relative flex items-end justify-between gap-2 pt-6 pb-2"
        style={{ height }}
      >
        {/* Subtle horizontal guide lines */}
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between">
          {[0, 1, 2].map((g) => (
            <div
              key={g}
              className="w-full border-t border-dashed border-slate-200/80 dark:border-slate-800/80"
            />
          ))}
        </div>

        {data.map((d, idx) => {
          const pct = Math.max(d.value > 0 ? 4 : 0, (d.value / maxVal) * 100);
          const isHovered = hoveredIdx === idx;
          return (
            <button
              key={d.label}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              aria-label={`${d.label}: ${formatCurrency(d.value)}`}
              className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
            >
              {/* Value label on hover or for highest/compact */}
              <span
                className={`mb-1.5 whitespace-nowrap font-mono-num text-[10px] font-medium transition-opacity duration-150 ${
                  isHovered
                    ? 'text-violet-700 opacity-100 dark:text-violet-300'
                    : compact
                      ? 'text-slate-500 opacity-80 dark:text-slate-400'
                      : 'text-slate-500 opacity-0 group-hover:opacity-100 dark:text-slate-400'
                }`}
              >
                {d.value > 0
                  ? compact
                    ? `R$${Math.round(d.value)}`
                    : formatCurrency(d.value)
                  : '–'}
              </span>

              {/* Bar container */}
              <div className="relative flex w-full max-w-[36px] flex-1 items-end justify-center">
                {d.segments && d.segments.length > 0 ? (
                  <div
                    className={`flex w-full flex-col-reverse overflow-hidden rounded-t-md transition-transform duration-150 ${
                      isHovered ? 'scale-x-105' : ''
                    }`}
                    style={{ height: `${pct}%` }}
                  >
                    {d.segments.map((seg) => {
                      const segPct = d.value > 0 ? (seg.value / d.value) * 100 : 0;
                      return (
                        <div
                          key={seg.key}
                          style={{ height: `${segPct}%`, backgroundColor: seg.color }}
                          title={`${seg.label}: ${formatCurrency(seg.value)}`}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      isHovered ? 'brightness-110' : ''
                    }`}
                    style={{
                      height: `${pct}%`,
                      backgroundColor: d.value > 0 ? barColor : 'transparent',
                    }}
                  />
                )}
              </div>

              <span className="mt-2 font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  data,
  size = 176,
  centerLabel = 'Total',
  formatValue = formatCurrency,
  stacked = false,
}: {
  data: DonutSlice[];
  size?: number;
  centerLabel?: string;
  formatValue?: (v: number) => string;
  stacked?: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const filtered = data.filter((d) => d.value > 0);
  const total = filtered.reduce((acc, d) => acc + d.value, 0);

  if (total <= 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-sm text-slate-500 dark:text-slate-400">
        Sem dados no período selecionado.
      </div>
    );
  }

  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = filtered.map((d) => {
    const pct = d.value / total;
    const length = pct * circumference;
    const offset = -cumulative * circumference;
    cumulative += pct;
    return { ...d, pct, length, offset };
  });

  const active = activeIdx !== null ? segments[activeIdx] : null;

  return (
    <div
      className={`flex flex-col items-center gap-4 ${stacked ? '' : 'sm:flex-row sm:items-center'}`}
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {segments.map((seg, idx) => (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeIdx === idx ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${Math.max(seg.length - 1.5, 0)} ${circumference}`}
              strokeDashoffset={seg.offset}
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="max-w-[110px] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {active ? active.label : centerLabel}
          </span>
          <span className="mt-0.5 font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatValue(active ? active.value : total)}
          </span>
          {active && (
            <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
              {(active.pct * 100).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col gap-1.5">
        {segments.slice(0, 7).map((seg, idx) => (
          <button
            key={seg.label}
            type="button"
            onMouseEnter={() => setActiveIdx(idx)}
            onMouseLeave={() => setActiveIdx(null)}
            className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors ${
              activeIdx === idx
                ? 'bg-slate-100 dark:bg-slate-800/80'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                {seg.label}
              </span>
            </span>
            <span className="shrink-0 font-mono-num text-slate-600 dark:text-slate-300">
              {formatValue(seg.value)}{' '}
              <span className="text-slate-400">({(seg.pct * 100).toFixed(0)}%)</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface LineSeries {
  label: string;
  color: string;
  points: Array<number | null>;
}

export function SimpleLineChart({
  labels,
  series,
  height = 180,
  unit = 'currency',
}: {
  labels: string[];
  series: LineSeries[];
  height?: number;
  unit?: 'currency' | 'percent';
}) {
  const allVals = series.flatMap((s) => s.points.filter((v): v is number => v !== null));
  if (allVals.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Sem dados suficientes para exibir a série histórica.
      </div>
    );
  }

  const maxVal = Math.max(...allVals, 1);
  const minVal = Math.min(...allVals, 0);
  const range = Math.max(maxVal - minVal, 1);

  const width = 560;
  const padX = 52;
  const padY = 20;
  const plotW = width - padX - 24;
  const plotH = height - padY * 2;

  const getX = (idx: number) =>
    labels.length > 1 ? padX + (idx / (labels.length - 1)) * plotW : padX + plotW / 2;
  const getY = (val: number) => padY + plotH - ((val - minVal) / range) * plotH;

  const fmt = (v: number) =>
    unit === 'percent' ? `${v.toFixed(1)}%` : `R$ ${v.toFixed(0)}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height + 16}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Gráfico de linha"
      >
        {[0, 0.5, 1].map((step) => {
          const val = minVal + step * range;
          const y = getY(val);
          return (
            <g key={step}>
              <line
                x1={padX}
                x2={width - 24}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.1}
                strokeDasharray="3 3"
              />
              <text
                x={padX - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                opacity={0.55}
                className="font-mono-num"
              >
                {fmt(val)}
              </text>
            </g>
          );
        })}

        {series.map((s) => {
          const validCoords = s.points
            .map((v, i) => (v !== null ? { x: getX(i), y: getY(v), v } : null))
            .filter((p): p is { x: number; y: number; v: number } => p !== null);

          if (validCoords.length === 0) return null;

          const pathD = validCoords
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ');

          return (
            <g key={s.label}>
              <path
                d={pathD}
                fill="none"
                stroke={s.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {validCoords.map((p, idx) => (
                <circle key={idx} cx={p.x} cy={p.y} r="3.5" fill={s.color}>
                  <title>{`${s.label}: ${unit === 'percent' ? `${p.v.toFixed(2)}%` : formatCurrency(p.v)}`}</title>
                </circle>
              ))}
            </g>
          );
        })}

        {labels.map((lbl, idx) => (
          <text
            key={lbl + idx}
            x={getX(idx)}
            y={height + 10}
            textAnchor="middle"
            fontSize="10"
            fill="currentColor"
            opacity={0.6}
            className="font-mono-num"
          >
            {lbl}
          </text>
        ))}
      </svg>

      {series.length > 1 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function HorizontalBarList({
  items,
  onSelect,
  formatValue = formatCurrency,
  emptyText = 'Nenhum dado no período.',
}: {
  items: Array<{ key: string; label: string; value: number; color: string }>;
  onSelect?: (key: string) => void;
  formatValue?: (v: number) => string;
  emptyText?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{emptyText}</p>
    );
  }

  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => {
        const pct = Math.max(3, (item.value / maxVal) * 100);
        const content = (
          <>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                {item.label}
              </span>
              <span className="shrink-0 font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                {formatValue(item.value)}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: item.color }}
              />
            </div>
          </>
        );

        if (onSelect) {
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className="group w-full rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              {content}
            </button>
          );
        }

        return (
          <div key={item.key} className="w-full px-1 py-1">
            {content}
          </div>
        );
      })}
    </div>
  );
}
