import Link from "next/link";
import { ArrowLeft, BookOpen, Calculator, Cpu, Scale } from "lucide-react";
import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise.config";
import { RECOMMENDATION_RULES_DOC } from "@/lib/cloudwise-engine";

export default function HowWeDecidePage() {
  const deploymentRules = RECOMMENDATION_RULES_DOC.filter(
    (r) => r.category === "deployment"
  );
  const serviceRules = RECOMMENDATION_RULES_DOC.filter(
    (r) => r.category === "service"
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700 mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Decision Transparency · Units 1–3 Cloud Concepts
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            How CloudWise Decides
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Every recommendation rule, scaling formula, and ABES Cloud rate card
            price used by the advisor.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Advisor
        </Link>
      </div>

      {/* Deployment Model Rules */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">
            1. Deployment Model Rules (Evaluated Top-to-Bottom)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {deploymentRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  {rule.id}
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                  → {rule.outcome}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{rule.title}</h3>
              <p className="text-xs font-mono bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700">
                IF {rule.conditionSummary}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {rule.cloudConcept}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">
            2. Service Model Rules (Evaluated Top-to-Bottom)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {serviceRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  {rule.id}
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                  → {rule.outcome}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{rule.title}</h3>
              <p className="text-xs font-mono bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700">
                IF {rule.conditionSummary}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {rule.cloudConcept}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* System Parameters & Formulas */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900">
            3. System Parameters &amp; Elasticity Formulas
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Target Utilisation</p>
            <p className="text-xl font-extrabold font-mono text-slate-900 mt-1">
              {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}% per
              instance
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Minimum Instances</p>
            <p className="text-xl font-extrabold font-mono text-slate-900 mt-1">
              {SYSTEM_PARAMETERS.minInstances} at every hour
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Scale-Up Delay</p>
            <p className="text-xl font-extrabold font-mono text-slate-900 mt-1">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} hour boot lag
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs font-mono space-y-2">
          <p>
            instances_needed(h) = max(minInstances, ceil(rps(h) / (capacity ×
            targetUtilisation)))
          </p>
          <p>
            over_provisioning_waste_% = ((peak × 24 - sum(needed)) / (peak ×
            24)) × 100
          </p>
          <p>
            scaling_savings_per_month = (peak × 24 - sum(needed)) × 30 ×
            hourly_rate
          </p>
          <p>
            sla_breach(h) = serving_instances(h) &lt; needed_instances(h) due to{" "}
            {SYSTEM_PARAMETERS.scaleUpDelayHours}h scale-up delay
          </p>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          4. ABES Cloud Rate Card (Simulated)
        </h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="py-2.5 px-3">Option</th>
                <th className="py-2.5 px-3">Price</th>
                <th className="py-2.5 px-3">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2.5 px-3 font-semibold">
                  {ABES_CLOUD_RATE_CARD.iaas.small.name} (
                  {ABES_CLOUD_RATE_CARD.iaas.small.specs})
                </td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.iaas.small.pricePerHourInr}/hr
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {ABES_CLOUD_RATE_CARD.iaas.small.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">
                  {ABES_CLOUD_RATE_CARD.iaas.medium.name} (
                  {ABES_CLOUD_RATE_CARD.iaas.medium.specs})
                </td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.iaas.medium.pricePerHourInr}/hr
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {ABES_CLOUD_RATE_CARD.iaas.medium.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">
                  {ABES_CLOUD_RATE_CARD.iaas.large.name} (
                  {ABES_CLOUD_RATE_CARD.iaas.large.specs})
                </td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.iaas.large.pricePerHourInr}/hr
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {ABES_CLOUD_RATE_CARD.iaas.large.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">
                  Reserved IaaS (any size)
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {Math.round(
                    ABES_CLOUD_RATE_CARD.reservedIaas.discountRate * 100
                  )}
                  % off, all{" "}
                  {ABES_CLOUD_RATE_CARD.reservedIaas.billedHoursPerMonth}{" "}
                  hrs/month
                </td>
                <td className="py-2.5 px-3">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">PaaS app instance</td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.paas.pricePerHourInr}/hr (1 inst at a
                  time)
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {ABES_CLOUD_RATE_CARD.paas.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">SaaS subscription</td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.saas.pricePerUserPerMonthInr}
                  /user/month
                </td>
                <td className="py-2.5 px-3">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">
                  On-premise server (= VM Large)
                </td>
                <td className="py-2.5 px-3 font-mono">
                  ₹2,40,000 over{" "}
                  {ABES_CLOUD_RATE_CARD.onPremise.amortizationMonths} mo + ₹
                  {ABES_CLOUD_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr}
                  /mo upkeep
                </td>
                <td className="py-2.5 px-3 font-mono">
                  {ABES_CLOUD_RATE_CARD.onPremise.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">Storage</td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.storagePerGbMonthInr}/GB-month
                </td>
                <td className="py-2.5 px-3">—</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold">Data transfer out</td>
                <td className="py-2.5 px-3 font-mono">
                  ₹{ABES_CLOUD_RATE_CARD.dataTransferOutPerGbInr}/GB
                </td>
                <td className="py-2.5 px-3">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
