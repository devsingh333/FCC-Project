"use client";

import { useState } from "react";
import { type BreakEvenAnalysis, formatInr } from "@/lib/cloudwise-engine";

interface BreakEvenChartProps {
  breakEven: BreakEvenAnalysis;
}

export function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const maxCost = Math.max(
    ...breakEven.points.flatMap((p) => [
      p.onPremiseCumulativeInr,
      p.bestCloudCumulativeInr,
      p.onDemandIaasCumulativeInr,
    ]),
    10_000
  );

  const xForMonth = (m: number) =>
    padLeft + ((m - 1) / (breakEven.horizonMonths - 1)) * plotWidth;
  const yForCost = (val: number) =>
    padTop + plotHeight - (val / maxCost) * plotHeight;

  const buildPath = (getter: (p: (typeof breakEven.points)[number]) => number) =>
    breakEven.points
      .map(
        (pt, idx) =>
          `${idx === 0 ? "M" : "L"} ${xForMonth(pt.month)} ${yForCost(getter(pt))}`
      )
      .join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxCost * r));
  const xTicks = [1, 6, 12, 18, 24, 30, 36, 42, 48];

  const activePoint =
    hoveredMonth !== null
      ? breakEven.points.find((p) => p.month === hoveredMonth) ?? null
      : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-1 rounded bg-slate-800 inline-block" />
          <span className="text-slate-600">
            On-Premise ({breakEven.onPremiseServersNeeded} server
            {breakEven.onPremiseServersNeeded > 1 ? "s" : ""})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-1 rounded bg-emerald-600 inline-block" />
          <span className="text-slate-600">
            Best Cloud ({breakEven.bestCloudOptionLabel})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-blue-600 inline-block" />
          <span className="text-slate-600">On-Demand IaaS</span>
        </div>
      </div>

      <div className="relative bg-slate-50/70 rounded-xl border border-slate-200 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          role="img"
          aria-label="On-premise versus cloud cumulative break-even chart"
        >
          {yTicks.map((val, idx) => {
            const y = yForCost(val);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {val >= 100000
                    ? `₹${(val / 100000).toFixed(1)}L`
                    : `₹${Math.round(val / 1000)}k`}
                </text>
              </g>
            );
          })}

          {xTicks.map((m) => (
            <text
              key={m}
              x={xForMonth(m)}
              y={height - 12}
              textAnchor="middle"
              className="fill-slate-500 text-[11px] font-mono"
            >
              M{m}
            </text>
          ))}

          {/* Break-even vertical marker */}
          {breakEven.breakEvenMonthVsBestCloud !== null && (
            <g>
              <line
                x1={xForMonth(breakEven.breakEvenMonthVsBestCloud)}
                y1={padTop}
                x2={xForMonth(breakEven.breakEvenMonthVsBestCloud)}
                y2={padTop + plotHeight}
                stroke="#059669"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={xForMonth(breakEven.breakEvenMonthVsBestCloud)}
                y={padTop - 6}
                textAnchor="middle"
                className="fill-emerald-700 text-[11px] font-semibold"
              >
                Break-even: Month {breakEven.breakEvenMonthVsBestCloud}
              </text>
            </g>
          )}

          <path
            d={buildPath((p) => p.onDemandIaasCumulativeInr)}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <path
            d={buildPath((p) => p.bestCloudCumulativeInr)}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
          />
          <path
            d={buildPath((p) => p.onPremiseCumulativeInr)}
            fill="none"
            stroke="#1e293b"
            strokeWidth="2.5"
          />

          {/* Hover bands */}
          {breakEven.points.map((pt) => {
            const x = xForMonth(pt.month);
            const bandW = plotWidth / (breakEven.horizonMonths - 1);
            return (
              <rect
                key={pt.month}
                x={x - bandW / 2}
                y={padTop}
                width={bandW}
                height={plotHeight}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredMonth(pt.month)}
                onMouseLeave={() => setHoveredMonth(null)}
              />
            );
          })}
        </svg>

        {activePoint && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-slate-200 text-xs shadow-sm">
            <span className="font-mono font-bold text-slate-900">
              Month {activePoint.month}
            </span>
            <span className="text-slate-700">
              On-Premise:{" "}
              <strong>{formatInr(activePoint.onPremiseCumulativeInr)}</strong>
            </span>
            <span className="text-emerald-700">
              {breakEven.bestCloudOptionLabel}:{" "}
              <strong>{formatInr(activePoint.bestCloudCumulativeInr)}</strong>
            </span>
            <span className="text-blue-700">
              On-Demand IaaS:{" "}
              <strong>{formatInr(activePoint.onDemandIaasCumulativeInr)}</strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
