"use client";

import { useMemo, useState } from "react";
import { formatEur } from "@/domain/gkvEngine";
import type { Cents, GkvClaimRecord, Locale } from "@/domain/types";

interface HatchedChartProps {
  claims: ReadonlyArray<GkvClaimRecord>;
  locale: Locale;
}

const WEEK_LABELS = [
  "17 Sep",
  "18 Sep",
  "19 Sep",
  "20 Sep",
  "21 Sep",
  "22 Sep",
  "23 Sep",
];

export function HatchedEngagementChart({ claims, locale }: HatchedChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number>(6);
  const [calloutVisible, setCalloutVisible] = useState<boolean>(true);

  const series = useMemo(() => {
    const ordered = [...claims].reverse();
    const basePoints = [10800, 11400, 10200, 12900, 11700, 14100, 13400, 14900, 16200, 15500, 17400, 16900, 18100, 17600];
    return basePoints.map((base, idx) => {
      const claimBoost = ordered[idx % Math.max(ordered.length, 1)];
      const delta = claimBoost ? Math.round(claimBoost.amountCents / 18) : 0;
      return Math.min(20000, base + (claims.length - 5) * 420 + (idx % 3 === 0 ? delta : 0));
    });
  }, [claims]);

  const width = 560;
  const height = 176;
  const padL = 8;
  const padR = 46;
  const padT = 18;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = 20000;
  const minVal = 4000;

  const coords = useMemo(
    () =>
      series.map((val, i) => {
        const x = padL + (i / Math.max(series.length - 1, 1)) * plotW;
        const norm = (val - minVal) / (maxVal - minVal);
        const y = padT + (1 - Math.max(0.06, Math.min(0.95, norm))) * plotH;
        return { x, y, val };
      }),
    [series, plotW, plotH],
  );

  const linePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPoints =
    coords.length > 0
      ? `${coords[0]!.x.toFixed(1)},${(padT + plotH).toFixed(1)} ${linePoints} ${coords[coords.length - 1]!.x.toFixed(1)},${(padT + plotH).toFixed(1)}`
      : "";

  const activePoint = coords[hoveredIdx] ?? coords[6]!;
  const extraCount = Math.max(0, claims.length - 5);
  const deltaPct = 24 + extraCount * 3;

  return (
    <div
      data-testid="savings-canvas"
      className="relative w-full select-none"
    >
      {/* Floating Translucent Callout matching Synthex Shot */}
      {calloutVisible && (
        <div
          className="sx-floating-tooltip absolute top-1 left-[42%] sm:left-[47%] z-10 rounded-[14px] px-3.5 py-2.5 flex items-start gap-3 transition-all duration-200"
        >
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono-tech text-[15px] font-semibold text-[#111b24]">
                +{deltaPct + hoveredIdx}%
              </span>
              <button
                type="button"
                aria-label="Hide callout"
                onClick={() => setCalloutVisible(false)}
                className="text-[11px] text-[#4e6272] hover:text-[#111b24] leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <p className="mt-0.5 text-[11px] text-[#4a5e6d] whitespace-nowrap">
              {WEEK_LABELS[Math.min(Math.floor(hoveredIdx / 2), WEEK_LABELS.length - 1)]} ·{" "}
              {locale === "de"
                ? `${claims.length} §301-Fälle`
                : `${claims.length} GKV claims`}
            </p>
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[185px] overflow-visible"
        role="img"
        aria-label={
          locale === "de"
            ? "Schraffierter GKV-Durchsatz- und Ersparnisverlauf"
            : "Hatched GKV throughput and savings trend"
        }
      >
        <defs>
          <pattern
            id="synthex-hatch"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="#5c7285"
              strokeWidth="1.25"
              strokeOpacity="0.28"
            />
          </pattern>
        </defs>

        {/* Faint horizontal guide lines + right labels */}
        {[20000, 15000, 10000, 0].map((tick, idx) => {
          const y = padT + (idx / 3) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(17,27,36,0.06)"
                strokeDasharray={idx < 3 ? "2 4" : undefined}
              />
              <text
                x={width - padR + 8}
                y={y + 3}
                fontSize="10"
                className="font-mono-tech"
                fill="#5a6e7e"
              >
                {tick === 0 ? "0" : `${(tick / 1000).toFixed(0)}.000`}
              </text>
            </g>
          );
        })}

        {/* Hatched Area Fill */}
        {areaPoints && <polygon points={areaPoints} fill="url(#synthex-hatch)" />}

        {/* Dotted/Cracked Crisp Connector Line */}
        <polyline
          fill="none"
          stroke="rgba(17,27,36,0.34)"
          strokeWidth="1.35"
          strokeLinejoin="round"
          points={linePoints}
        />

        {/* Active vertical hairline indicator + subtle ambient pulse halo */}
        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              y1={padT}
              x2={activePoint.x}
              y2={padT + plotH}
              stroke="rgba(13, 148, 136, 0.35)"
              strokeDasharray="3 3"
              className="transition-all duration-200"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="9"
              fill="rgba(13, 148, 136, 0.14)"
              className="animate-pulse pointer-events-none"
            />
          </g>
        )}

        {/* Crisp vertex nodes */}
        {coords.map((pt, i) => {
          const isActive = i === hoveredIdx;
          return (
            <g
              key={i}
              className="cursor-pointer"
              onMouseEnter={() => {
                setHoveredIdx(i);
                setCalloutVisible(true);
              }}
            >
              <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 4.4 : 2.4}
                fill={isActive ? "#0d9488" : "#1c2b36"}
                stroke={isActive ? "#ffffff" : "none"}
                strokeWidth={isActive ? 1.8 : 0}
                className="transition-all duration-200"
              />
            </g>
          );
        })}

        {/* Bottom Date Axis Labels */}
        {WEEK_LABELS.map((lbl, idx) => {
          const x = padL + (idx / (WEEK_LABELS.length - 1)) * plotW;
          return (
            <text
              key={lbl}
              x={x}
              y={height - 4}
              textAnchor={idx === 0 ? "start" : idx === WEEK_LABELS.length - 1 ? "end" : "middle"}
              fontSize="10"
              className="font-mono-tech"
              fill="#5a6e7e"
            >
              {lbl}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

interface SemiGaugeProps {
  savedCents: Cents;
  autoRatePct: number;
  locale: Locale;
}

export function SemiGaugeRing({ savedCents, autoRatePct, locale }: SemiGaugeProps) {
  const ratio = Math.max(0.2, Math.min(0.96, autoRatePct / 100));
  const r = 84;
  const cx = 110;
  const cy = 104;
  const arcLen = Math.PI * r;
  const filled = arcLen * ratio;

  return (
    <div className="relative flex flex-col items-center justify-center pt-2">
      <span className="sx-btn inline-flex items-center rounded-full bg-[#1c2b36] px-2.5 py-0.5 font-mono-tech text-[11px] font-medium text-white shadow-sm mb-[-6px] z-10">
        +{(7.9 + (autoRatePct - 80) * 0.4).toFixed(1)}%
      </span>

      <svg viewBox="0 0 220 122" className="w-[236px] h-[126px] overflow-visible">
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(17, 27, 36, 0.09)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#1c2b36"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${arcLen}`}
          className="transition-all duration-700 ease-out"
        />
        <text
          x={cx}
          y={cy - 22}
          textAnchor="middle"
          fontSize="20.5"
          fontWeight="400"
          fill="#111b24"
          className="font-mono-tech"
        >
          {formatEur(savedCents, locale)}
        </text>
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          fontSize="10.5"
          fill="#607382"
        >
          {locale === "de" ? `${autoRatePct}% Auto-Freigabe` : `${autoRatePct}% auto-triage`}
        </text>
      </svg>
    </div>
  );
}

interface StemLollipopProps {
  claimsCount: number;
  savedMinutes: number;
  locale: Locale;
}

export function StemLollipopChart({ claimsCount, savedMinutes, locale }: StemLollipopProps) {
  const [hoveredStem, setHoveredStem] = useState<number | null>(null);

  const stems = useMemo(() => {
    const pattern = [0.22, 0.45, 0.72, 0.34, 0.62, 0.85, 0.4, 0.68, 0.91, 0.56, 0.78, 0.3, 0.74, 0.88];
    const boost = Math.min(0.12, Math.max(0, claimsCount - 5) * 0.02);
    return pattern.map((v, i) => ({
      height: Math.min(0.96, v + (i % 2 === 0 ? boost : 0)),
      dark: i % 3 === 0 || i === 5 || i === 8 || i === 13,
      rateLabel: `${Math.round(v * 145 + claimsCount * 4)}k/min`,
    }));
  }, [claimsCount]);

  const activeStem = hoveredStem !== null ? stems[hoveredStem] : null;

  return (
    <div className="relative pt-4">
      {/* Floating frosted callout card reacting smoothly to hovered stems */}
      <div className="sx-floating-tooltip absolute top-1 right-2 z-10 rounded-[14px] px-3 py-2 transition-all duration-200">
        <div className="font-mono-tech text-[14px] font-medium text-[#111b24]">
          {activeStem ? activeStem.rateLabel : `+${(0.8 + (claimsCount - 5) * 0.3).toFixed(1)}%`}
        </div>
        <div className="text-[10.5px] text-[#4e6272]">
          {activeStem
            ? locale === "de"
              ? `Slot #${(hoveredStem ?? 0) + 1} · SGB V Durchsatz`
              : `Slot #${(hoveredStem ?? 0) + 1} · SGB V rate`
            : locale === "de"
              ? `${savedMinutes.toFixed(1)} min gespart`
              : `${savedMinutes.toFixed(1)} min saved`}
        </div>
      </div>

      <div className="flex items-end gap-2 h-[108px] pt-4 pl-7 pr-2 border-b border-slate-900/10 relative">
        <span className="absolute left-0 top-3 font-mono-tech text-[9.5px] text-[#5a6e7e]">
          150k
        </span>
        <span className="absolute left-0 top-12 font-mono-tech text-[9.5px] text-[#5a6e7e]">
          50k
        </span>
        <span className="absolute left-0 bottom-1 font-mono-tech text-[9.5px] text-[#5a6e7e]">
          0
        </span>

        {stems.map((stem, idx) => {
          const isHovered = hoveredStem === idx;
          return (
            <div
              key={idx}
              onMouseEnter={() => setHoveredStem(idx)}
              onMouseLeave={() => setHoveredStem(null)}
              className="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
            >
              <div
                className="w-[3px] rounded-t-full relative transition-all duration-200 ease-out"
                style={{
                  height: `${Math.round(stem.height * (isHovered ? 84 : 78))}px`,
                  backgroundColor: isHovered
                    ? "#0d9488"
                    : stem.dark
                      ? "#1c2b36"
                      : "rgba(17, 27, 36, 0.16)",
                }}
              >
                {(stem.dark || isHovered) && (
                  <span
                    className={`absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full transition-transform duration-200 ${
                      isHovered ? "bg-[#0d9488] scale-125" : "bg-[#111b24]"
                    }`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
