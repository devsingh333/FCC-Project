"use client";

import { useState } from "react";
import type { ElasticitySimulationResult } from "@/lib/cloudwise-engine";

interface ElasticityChartProps {
  simulation: ElasticitySimulationResult;
}

export function ElasticityChart({ simulation }: ElasticityChartProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const width = 760;
  const height = 290;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 38;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const maxInstances = Math.max(
    simulation.peakInstances + 1,
    2
  );

  const xForHour = (h: number) => padLeft + (h / 23) * plotWidth;
  const yForInst = (val: number) =>
    padTop + plotHeight - (val / maxInstances) * plotHeight;

  const neededPath = simulation.hourly
    .map((pt, idx) => {
      const x = xForHour(pt.hour);
      const y = yForInst(pt.neededInstances);
      if (idx === 0) return `M ${x} ${y}`;
      const prevY = yForInst(simulation.hourly[idx - 1].neededInstances);
      return `L ${x} ${prevY} L ${x} ${y}`;
    })
    .join(" ");

  const servingPath = simulation.hourly
    .map((pt, idx) => {
      const x = xForHour(pt.hour);
      const y = yForInst(pt.servingInstances);
      if (idx === 0) return `M ${x} ${y}`;
      const prevY = yForInst(simulation.hourly[idx - 1].servingInstances);
      return `L ${x} ${prevY} L ${x} ${y}`;
    })
    .join(" ");

  const fixedY = yForInst(simulation.peakInstances);
  const yTicks = Array.from({ length: maxInstances + 1 }, (_, i) => i).filter(
    (v) => maxInstances <= 8 || v % Math.ceil(maxInstances / 6) === 0 || v === maxInstances
  );

  const activePoint =
    hoveredHour !== null ? simulation.hourly[hoveredHour] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" />
          <span className="text-slate-600">
            Fixed Peak Provisioning ({simulation.peakInstances} inst)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-1 rounded bg-blue-600 inline-block" />
          <span className="text-slate-600">Instances Needed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-1 rounded bg-emerald-600 inline-block" />
          <span className="text-slate-600">Active Serving (1h scale-up lag)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-rose-500/20 border border-rose-500 inline-block" />
          <span className="text-rose-700 font-medium">SLA Breach Hour</span>
        </div>
      </div>

      <div className="relative bg-slate-50/70 rounded-xl border border-slate-200 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          role="img"
          aria-label="24-hour elasticity simulation chart"
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = yForInst(tick);
            return (
              <g key={tick}>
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
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* SLA Breach hour vertical bands */}
          {simulation.hourly.map((pt) => {
            if (!pt.slaBreach) return null;
            const x = xForHour(pt.hour);
            const bandW = plotWidth / 24;
            return (
              <rect
                key={`breach-${pt.hour}`}
                x={x - bandW / 2}
                y={padTop}
                width={bandW}
                height={plotHeight}
                fill="rgba(244, 63, 94, 0.14)"
                stroke="rgba(244, 63, 94, 0.45)"
                strokeWidth="1"
                rx="3"
              />
            );
          })}

          {/* Fixed peak line */}
          <line
            x1={padLeft}
            y1={fixedY}
            x2={width - padRight}
            y2={fixedY}
            stroke="#f59e0b"
            strokeWidth="2"
            strokeDasharray="6 4"
          />

          {/* Instances needed step line */}
          <path
            d={neededPath}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Active serving step line */}
          <path
            d={servingPath}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Interactive hour points & hover columns */}
          {simulation.hourly.map((pt) => {
            const x = xForHour(pt.hour);
            const yNeeded = yForInst(pt.neededInstances);
            const yServing = yForInst(pt.servingInstances);
            const isHovered = hoveredHour === pt.hour;
            const colW = plotWidth / 23;

            return (
              <g key={pt.hour}>
                {pt.slaBreach && (
                  <circle
                    cx={x}
                    cy={yServing}
                    r={isHovered ? 6 : 4.5}
                    fill="#e11d48"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                )}
                {!pt.slaBreach && isHovered && (
                  <circle
                    cx={x}
                    cy={yNeeded}
                    r={5}
                    fill="#2563eb"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                )}
                {pt.hour % 3 === 0 && (
                  <text
                    x={x}
                    y={height - 12}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px] font-mono"
                  >
                    {pt.label}
                  </text>
                )}
                <rect
                  x={x - colW / 2}
                  y={padTop}
                  width={colW}
                  height={plotHeight}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredHour(pt.hour)}
                  onMouseLeave={() => setHoveredHour(null)}
                />
              </g>
            );
          })}

          {/* Y axis title */}
          <text
            x={12}
            y={padTop + plotHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${padTop + plotHeight / 2})`}
            className="fill-slate-500 text-[11px]"
          >
            Instances
          </text>
        </svg>

        {activePoint && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-slate-200 text-xs shadow-sm">
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-slate-900">
                {activePoint.label}
              </span>
              <span className="text-slate-600">
                Traffic:{" "}
                <strong className="text-slate-900">{activePoint.rps} req/s</strong>
              </span>
              <span className="text-blue-700">
                Needed: <strong>{activePoint.neededInstances}</strong>
              </span>
              <span className="text-emerald-700">
                Serving: <strong>{activePoint.servingInstances}</strong>
              </span>
              <span className="text-amber-700">
                Fixed Peak: <strong>{activePoint.fixedPeakInstances}</strong>
              </span>
            </div>
            {activePoint.slaBreach ? (
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-semibold">
                SLA Breach (-{activePoint.deficitInstances} inst during boot lag)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                SLA Met (eff. cap {activePoint.effectiveCapacityRps} req/s)
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
