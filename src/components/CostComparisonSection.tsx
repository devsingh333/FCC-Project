"use client";

import { CheckCircle2, Layers, Sparkles } from "lucide-react";
import { type CloudWiseEstimate, formatInr } from "@/lib/cloudwise-engine";

interface CostComparisonSectionProps {
  estimate: CloudWiseEstimate;
}

export function CostComparisonSection({
  estimate,
}: CostComparisonSectionProps) {
  return (
    <section className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Monthly Cost Comparison (30-Day Month · 720 Hours)
            </h2>
            <p className="text-xs text-slate-500">
              Simulated using ABES Cloud rate card — Compute, Storage (₹2/GB),
              and Data Transfer Out (₹5/GB) shown separately.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Lowest:{" "}
            {estimate.monthlyCosts.find((c) => c.isCheapest)?.label ?? ""}
          </span>
        </div>

        {/* 5 Option Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 mb-5">
          {estimate.monthlyCosts.map((opt) => (
            <div
              key={opt.id}
              className={`rounded-xl p-4 border transition-all ${
                opt.isCheapest
                  ? "bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-300"
                  : "bg-slate-50/60 border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">{opt.label}</p>
                {opt.isCheapest && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                    Best
                  </span>
                )}
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-1.5 font-mono">
                {formatInr(opt.totalInr)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 min-h-[30px]">
                {opt.subtitle}
              </p>
              <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Compute</span>
                  <span className="font-mono font-medium text-slate-800">
                    {formatInr(opt.computeInr)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Storage</span>
                  <span className="font-mono font-medium text-slate-800">
                    {formatInr(opt.storageInr)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Transfer</span>
                  <span className="font-mono font-medium text-slate-800">
                    {formatInr(opt.transferInr)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Detailed Breakdown Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Option</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  Compute
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  Storage
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  Transfer Out
                </th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  Total / Month
                </th>
                <th className="py-2.5 px-3 font-semibold">Billing Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {estimate.monthlyCosts.map((opt) => (
                <tr
                  key={opt.id}
                  className={opt.isCheapest ? "bg-emerald-50/40" : ""}
                >
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    {opt.label}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                    {formatInr(opt.computeInr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                    {formatInr(opt.storageInr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                    {formatInr(opt.transferInr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    {formatInr(opt.totalInr)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">{opt.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* IaaS VM Sizing + Bonus Optimal Mixed Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              IaaS VM Tier Comparison (Compute Only)
            </h3>
          </div>
          <div className="space-y-2">
            {estimate.iaasTiers.map((tier) => {
              const isBestOnDemand =
                tier.size === estimate.bestOnDemandIaasSize;
              return (
                <div
                  key={tier.size}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 border text-xs ${
                    isBestOnDemand
                      ? "bg-blue-50/70 border-blue-200"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {tier.name}
                      </span>
                      {isBestOnDemand && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold">
                          Optimal VM
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {tier.specs} · {tier.capacityRps} req/s · ₹
                      {tier.hourlyRateInr}/hr · Peak {tier.peakInstances} inst
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold text-slate-900">
                      {formatInr(tier.onDemandComputeInr)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Res: {formatInr(tier.reservedComputeInr)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bonus: Mixed Plan Optimizer */}
        <div className="bg-gradient-to-br from-indigo-50 via-white to-blue-50 rounded-2xl border border-indigo-200 shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Bonus: Auto-Optimized Mixed Plan
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold uppercase">
              Reserved Base + On-Demand Peak
            </span>
          </div>
          <p className="text-xs text-slate-600 mb-3">
            Searches every reserved instance count (0 to peak) across all VM
            sizes to find the cheapest hybrid capacity mix.
          </p>

          <div className="grid grid-cols-3 gap-2.5 mb-3">
            <div className="rounded-xl bg-white border border-indigo-100 p-3">
              <p className="text-[11px] text-slate-500">Optimal Mix</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {estimate.mixedPlan.reservedInstances} Res +{" "}
                {estimate.mixedPlan.peakOnDemandInstances} Burst
              </p>
              <p className="text-[10px] text-indigo-600 font-medium">
                {estimate.mixedPlan.tierName}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-indigo-100 p-3">
              <p className="text-[11px] text-slate-500">Mixed Monthly Total</p>
              <p className="text-base font-extrabold font-mono text-indigo-700 mt-0.5">
                {formatInr(estimate.mixedPlan.totalInr)}
              </p>
              <p className="text-[10px] text-slate-500">
                Compute {formatInr(estimate.mixedPlan.computeInr)}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-indigo-100 p-3">
              <p className="text-[11px] text-slate-500">Savings vs On-Demand</p>
              <p className="text-base font-extrabold font-mono text-emerald-700 mt-0.5">
                {formatInr(estimate.mixedPlan.savingsVsOnDemandInr)}
              </p>
              <p className="text-[10px] text-slate-500">
                vs Reserved:{" "}
                {formatInr(estimate.mixedPlan.savingsVsReservedInr)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
