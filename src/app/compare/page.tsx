"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, GitCompare, Plus } from "lucide-react";
import {
  type CloudWiseEstimate,
  estimateCloudWise,
  formatHourLabel,
  formatInr,
  WORKLOAD_TEMPLATES,
} from "@/lib/cloudwise-engine";

interface SavedScenarioSummary {
  id: string;
  name: string;
}

interface CompareEntry {
  key: string;
  label: string;
  isSaved: boolean;
  estimate: CloudWiseEstimate;
}

function ComparePageInner() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") ?? "";
  const initialB = searchParams.get("b") ?? "";

  const [savedList, setSavedList] = useState<SavedScenarioSummary[]>([]);
  const [dbError, setDbError] = useState<string | null>(null);
  const [selectedA, setSelectedA] = useState<string>(initialA);
  const [selectedB, setSelectedB] = useState<string>(initialB);
  const [loadedMap, setLoadedMap] = useState<Record<string, CompareEntry>>({});

  // Always seed built-in templates as fallback options alongside saved DB scenarios
  const templateEntries = useMemo(() => {
    const entries: Record<string, CompareEntry> = {};
    for (const tpl of WORKLOAD_TEMPLATES) {
      const key = `tpl:${tpl.id}`;
      entries[key] = {
        key,
        label: `[Template] ${tpl.name}`,
        isSaved: false,
        estimate: estimateCloudWise(tpl.input),
      };
    }
    return entries;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setDbError(data.error || "Database unavailable.");
          setSelectedA((prev) => prev || "tpl:college-erp");
          setSelectedB((prev) => prev || "tpl:food-delivery");
        } else {
          const list: SavedScenarioSummary[] = data.scenarios ?? [];
          setSavedList(list);
          if (list.length >= 2) {
            setSelectedA((prev) => prev || list[0].id);
            setSelectedB((prev) => prev || list[1].id);
          } else if (list.length === 1) {
            setSelectedA((prev) => prev || list[0].id);
            setSelectedB((prev) => prev || "tpl:food-delivery");
          } else {
            setSelectedA((prev) => prev || "tpl:college-erp");
            setSelectedB((prev) => prev || "tpl:food-delivery");
          }
        }
      } catch {
        if (!active) return;
        setDbError("Network error loading saved scenarios.");
        setSelectedA((prev) => prev || "tpl:college-erp");
        setSelectedB((prev) => prev || "tpl:food-delivery");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const fetchSavedIfNeeded = async (key: string) => {
      if (!key || key.startsWith("tpl:") || loadedMap[key]) return;
      try {
        const res = await fetch(`/api/scenarios/${key}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok && data.scenario) {
          setLoadedMap((prev) => ({
            ...prev,
            [key]: {
              key,
              label: data.scenario.name,
              isSaved: true,
              estimate: data.scenario.estimate,
            },
          }));
        }
      } catch {
        // ignore
      }
    };
    fetchSavedIfNeeded(selectedA);
    fetchSavedIfNeeded(selectedB);
  }, [selectedA, selectedB, loadedMap]);

  const entryA =
    templateEntries[selectedA] ?? loadedMap[selectedA] ?? templateEntries["tpl:college-erp"];
  const entryB =
    templateEntries[selectedB] ?? loadedMap[selectedB] ?? templateEntries["tpl:food-delivery"];

  const allOptions = [
    ...savedList.map((s) => ({
      value: s.id,
      label: `[Saved] ${s.name} (${s.id})`,
    })),
    ...WORKLOAD_TEMPLATES.map((t) => ({
      value: `tpl:${t.id}`,
      label: `[Template] ${t.name}`,
    })),
  ];

  // Dual curve SVG dimensions
  const width = 760;
  const height = 220;
  const padL = 52;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxRps = Math.max(
    ...entryA.estimate.input.trafficCurve,
    ...entryB.estimate.input.trafficCurve,
    10
  );
  const xAt = (h: number) => padL + (h / 23) * plotW;
  const yAt = (rps: number) => padT + plotH - (rps / maxRps) * plotH;
  const curvePath = (curve: number[]) =>
    curve
      .map((v, h) => `${h === 0 ? "M" : "L"} ${xAt(h)} ${yAt(v)}`)
      .join(" ");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700 mb-2">
            <GitCompare className="w-3.5 h-3.5" />
            Side-by-Side Scenario Comparison
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Compare Any Two Scenarios
          </h1>
          <p className="text-sm text-slate-600">
            Select two saved scenarios from PostgreSQL (or presets) to compare
            costs, recommendations, and elasticity side by side.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 self-start"
        >
          <Plus className="w-4 h-4" />
          New Scenario
        </Link>
      </div>

      {dbError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            {dbError} Showing built-in workload templates for comparison.
          </span>
        </div>
      )}

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div>
          <label className="block text-xs font-bold text-blue-700 uppercase tracking-wider mb-1.5">
            Scenario A
          </label>
          <select
            value={selectedA}
            onChange={(e) => setSelectedA(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {allOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1.5">
            Scenario B
          </label>
          <select
            value={selectedB}
            onChange={(e) => setSelectedB(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {allOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Side-by-side summary table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-700 uppercase text-[11px]">
            <tr>
              <th className="py-3 px-4">Metric</th>
              <th className="py-3 px-4 text-blue-800">{entryA.label}</th>
              <th className="py-3 px-4 text-emerald-800">{entryB.label}</th>
              <th className="py-3 px-4 text-right">Delta (B - A)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            <tr>
              <td className="py-3 px-4 font-semibold text-slate-700">
                Recommendation
              </td>
              <td className="py-3 px-4 font-bold text-slate-900">
                {entryA.estimate.recommendation.combinedSummary}
              </td>
              <td className="py-3 px-4 font-bold text-slate-900">
                {entryB.estimate.recommendation.combinedSummary}
              </td>
              <td className="py-3 px-4 text-right text-slate-500">—</td>
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold text-slate-700">Users</td>
              <td className="py-3 px-4 font-mono">
                {entryA.estimate.input.users.toLocaleString("en-IN")}
              </td>
              <td className="py-3 px-4 font-mono">
                {entryB.estimate.input.users.toLocaleString("en-IN")}
              </td>
              <td className="py-3 px-4 text-right font-mono">
                {(
                  entryB.estimate.input.users - entryA.estimate.input.users
                ).toLocaleString("en-IN")}
              </td>
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold text-slate-700">
                Peak Traffic (req/s)
              </td>
              <td className="py-3 px-4 font-mono">
                {entryA.estimate.trafficSummary.peakRps} req/s
              </td>
              <td className="py-3 px-4 font-mono">
                {entryB.estimate.trafficSummary.peakRps} req/s
              </td>
              <td className="py-3 px-4 text-right font-mono">
                {entryB.estimate.trafficSummary.peakRps -
                  entryA.estimate.trafficSummary.peakRps}{" "}
                req/s
              </td>
            </tr>
            <tr>
              <td className="py-3 px-4 font-semibold text-slate-700">
                Storage / Transfer Out
              </td>
              <td className="py-3 px-4 font-mono">
                {entryA.estimate.input.storageGb} GB /{" "}
                {entryA.estimate.input.dataOutGb} GB
              </td>
              <td className="py-3 px-4 font-mono">
                {entryB.estimate.input.storageGb} GB /{" "}
                {entryB.estimate.input.dataOutGb} GB
              </td>
              <td className="py-3 px-4 text-right font-mono">
                {entryB.estimate.input.storageGb -
                  entryA.estimate.input.storageGb}{" "}
                /{" "}
                {entryB.estimate.input.dataOutGb -
                  entryA.estimate.input.dataOutGb}{" "}
                GB
              </td>
            </tr>

            {entryA.estimate.monthlyCosts.map((optA, idx) => {
              const optB = entryB.estimate.monthlyCosts[idx];
              const delta = optB.totalInr - optA.totalInr;
              return (
                <tr key={optA.id}>
                  <td className="py-3 px-4 font-semibold text-slate-700">
                    {optA.label} (Total/mo)
                  </td>
                  <td
                    className={`py-3 px-4 font-mono ${
                      optA.isCheapest ? "font-bold text-emerald-700" : ""
                    }`}
                  >
                    {formatInr(optA.totalInr)}
                  </td>
                  <td
                    className={`py-3 px-4 font-mono ${
                      optB.isCheapest ? "font-bold text-emerald-700" : ""
                    }`}
                  >
                    {formatInr(optB.totalInr)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono font-semibold ${
                      delta > 0
                        ? "text-rose-600"
                        : delta < 0
                          ? "text-emerald-600"
                          : "text-slate-500"
                    }`}
                  >
                    {delta > 0 ? `+${formatInr(delta)}` : formatInr(delta)}
                  </td>
                </tr>
              );
            })}

            <tr>
              <td className="py-3 px-4 font-semibold text-slate-700">
                Mixed Plan (Bonus)
              </td>
              <td className="py-3 px-4 font-mono">
                {formatInr(entryA.estimate.mixedPlan.totalInr)} (
                {entryA.estimate.mixedPlan.reservedInstances}R+
                {entryA.estimate.mixedPlan.peakOnDemandInstances}OD)
              </td>
              <td className="py-3 px-4 font-mono">
                {formatInr(entryB.estimate.mixedPlan.totalInr)} (
                {entryB.estimate.mixedPlan.reservedInstances}R+
                {entryB.estimate.mixedPlan.peakOnDemandInstances}OD)
              </td>
              <td className="py-3 px-4 text-right font-mono">
                {formatInr(
                  entryB.estimate.mixedPlan.totalInr -
                    entryA.estimate.mixedPlan.totalInr
                )}
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-semibold text-slate-700">
                Over-Provisioning Waste / SLA Breaches
              </td>
              <td className="py-3 px-4 font-mono">
                {entryA.estimate.elasticity.overProvisioningWastePercent}% ·{" "}
                {entryA.estimate.elasticity.slaBreachCount} breaches
              </td>
              <td className="py-3 px-4 font-mono">
                {entryB.estimate.elasticity.overProvisioningWastePercent}% ·{" "}
                {entryB.estimate.elasticity.slaBreachCount} breaches
              </td>
              <td className="py-3 px-4 text-right font-mono">
                {entryB.estimate.elasticity.slaBreachCount -
                  entryA.estimate.elasticity.slaBreachCount}{" "}
                breaches
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Overlay 24h Traffic Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            24-Hour Traffic Curve Overlay (req/s)
          </h2>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-blue-700 font-semibold">
              <span className="w-3 h-1 bg-blue-600 rounded inline-block" />
              {entryA.label}
            </span>
            <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <span className="w-3 h-1 bg-emerald-600 rounded inline-block" />
              {entryB.label}
            </span>
          </div>
        </div>
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            {[0, 0.5, 1].map((r, i) => {
              const val = Math.round(maxRps * r);
              const y = yAt(val);
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="#e2e8f0"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[11px] font-mono"
                  >
                    {val}
                  </text>
                </g>
              );
            })}
            {[0, 4, 8, 12, 16, 20, 23].map((h) => (
              <text
                key={h}
                x={xAt(h)}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {formatHourLabel(h)}
              </text>
            ))}
            <path
              d={curvePath(entryA.estimate.input.trafficCurve)}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.5"
            />
            <path
              d={curvePath(entryB.estimate.input.trafficCurve)}
              fill="none"
              stroke="#059669"
              strokeWidth="2.5"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8 text-sm text-slate-500">
          Loading comparison workspace...
        </div>
      }
    >
      <ComparePageInner />
    </Suspense>
  );
}
