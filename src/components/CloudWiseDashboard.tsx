"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  Network,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";
import {
  type ElasticityTierKey,
  estimateCloudWise,
  formatHourLabel,
  formatInr,
  validateWorkloadInput,
  WORKLOAD_TEMPLATES,
  type WorkloadInput,
} from "@/lib/cloudwise-engine";
import { exportScenarioPdf } from "@/lib/pdf-export";
import { BreakEvenChart } from "@/components/BreakEvenChart";
import { CostComparisonSection } from "@/components/CostComparisonSection";
import { ElasticityChart } from "@/components/ElasticityChart";

interface CloudWiseDashboardProps {
  initialInput?: WorkloadInput;
  savedScenarioId?: string;
}

const DEFAULT_INPUT: WorkloadInput = WORKLOAD_TEMPLATES[0].input;

const AI_EXAMPLES = [
  "Food delivery app for 3500 students peaking at 450 req/s during dinner, 200 GB storage, 500 GB transfer, public cloud, no OS control needed",
  "College ERP for 2000 students peaking at 280 req/s in morning, 150 GB storage, 180 GB data out, data must stay on campus",
  "Flash sale store for 4000 users hitting 700 req/s with 350 GB storage, 900 GB transfer, needs OS root control",
];

export function CloudWiseDashboard({
  initialInput,
  savedScenarioId,
}: CloudWiseDashboardProps) {
  const [input, setInput] = useState<WorkloadInput>(
    initialInput ?? DEFAULT_INPUT
  );
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sharePath, setSharePath] = useState<string | null>(
    savedScenarioId ? `/scenario/${savedScenarioId}` : null
  );
  const [copied, setCopied] = useState(false);

  const validation = useMemo(() => validateWorkloadInput(input), [input]);
  const safeInput = validation.valid && validation.data ? validation.data : DEFAULT_INPUT;
  const estimate = useMemo(() => estimateCloudWise(safeInput), [safeInput]);

  const maxCurveRps = Math.max(...input.trafficCurve, 1);

  const updateField = <K extends keyof WorkloadInput>(
    key: K,
    value: WorkloadInput[K]
  ) => {
    setSharePath(null);
    setSaveError(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const updateHourRps = (hour: number, raw: string) => {
    const num = raw === "" ? 0 : Number(raw);
    if (!Number.isFinite(num)) return;
    setSharePath(null);
    setInput((prev) => {
      const nextCurve = [...prev.trafficCurve];
      nextCurve[hour] = Math.max(0, Math.round(num));
      return { ...prev, trafficCurve: nextCurve };
    });
  };

  const applyTemplate = (tplId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setSharePath(null);
    setSaveError(null);
    setAiNotice(null);
    setInput({
      ...tpl.input,
      trafficCurve: [...tpl.input.trafficCurve],
    });
  };

  const scaleCurve = (factor: number) => {
    setSharePath(null);
    setInput((prev) => ({
      ...prev,
      trafficCurve: prev.trafficCurve.map((v) =>
        Math.max(1, Math.round(v * factor))
      ),
    }));
  };

  const handleAiParse = async (promptOverride?: string) => {
    const text = (promptOverride ?? aiPrompt).trim();
    if (text.length < 10) {
      setAiNotice(
        "Enter at least 10 characters describing users, peak req/s, storage, or campus residency."
      );
      return;
    }

    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/ai-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiNotice(data.error || "Could not parse description.");
      } else if (data.input) {
        setInput(data.input);
        setSharePath(null);
        setAiNotice(
          `Auto-filled via ${
            data.source === "huggingface"
              ? `Hugging Face (${data.model})`
              : "CloudWise NLP Parser"
          }. Review inputs below or save directly.`
        );
      }
    } catch {
      setAiNotice("Network error while parsing workload description.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveScenario = async () => {
    if (!validation.valid) {
      setSaveError("Please fix the highlighted workload validation errors first.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(safeInput),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Failed to save scenario.");
      } else {
        setSharePath(data.sharePath);
      }
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!sharePath) return;
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${sharePath}`
        : sharePath;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* AI Bonus Bar */}
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-2xl p-5 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold mb-1.5">
              <Wand2 className="w-3.5 h-3.5" />
              Optional AI Bonus · Plain-English Auto-Fill
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Describe your startup workload or pick a preset below
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-1">
              CloudWise recommends a service model &amp; deployment model,
              compares 5 monthly ABES Cloud cost options, and simulates 24-hour
              elasticity with 1-hour scale-up lag.
            </p>
          </div>

          <div className="flex-1 max-w-2xl space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. Food delivery app for 3200 users peaking at 460 req/s, 250 GB storage..."
                className="flex-1 rounded-xl bg-white/95 text-slate-900 placeholder:text-slate-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white"
              />
              <button
                type="button"
                onClick={() => handleAiParse()}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {aiLoading ? "Parsing..." : "Auto-Fill"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-blue-100">Try:</span>
              {AI_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setAiPrompt(ex);
                    handleAiParse(ex);
                  }}
                  className="text-[11px] bg-white/15 hover:bg-white/25 rounded-lg px-2 py-0.5 text-left truncate max-w-[220px] transition-colors cursor-pointer"
                  title={ex}
                >
                  {ex.slice(0, 38)}...
                </button>
              ))}
            </div>
            {aiNotice && (
              <p className="text-xs bg-white/15 rounded-lg px-3 py-1.5 text-white">
                {aiNotice}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Main Split: Workload Form (Left) + Recommendation & Actions (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Workload Form */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              1. Workload Inputs
            </h2>
            <button
              type="button"
              onClick={() => applyTemplate("college-erp")}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* Template pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Workload Templates
            </label>
            <div className="flex flex-wrap gap-1.5">
              {WORKLOAD_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  title={tpl.tagline}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    input.name === tpl.input.name
                      ? "bg-blue-50 text-blue-700 border-blue-300"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          {/* Scenario Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Scenario Name
            </label>
            <input
              type="text"
              value={input.name ?? ""}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g. ABES College ERP"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Numeric Inputs */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                Users
              </label>
              <input
                type="number"
                min={1}
                value={input.users}
                onChange={(e) => updateField("users", Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {validation.errors.users && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {validation.errors.users}
                </p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1">
                <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                Storage (GB)
              </label>
              <input
                type="number"
                min={0}
                value={input.storageGb}
                onChange={(e) =>
                  updateField("storageGb", Number(e.target.value))
                }
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {validation.errors.storageGb && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {validation.errors.storageGb}
                </p>
              )}
            </div>

            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 mb-1">
                <Network className="w-3.5 h-3.5 text-slate-400" />
                Data-Out (GB)
              </label>
              <input
                type="number"
                min={0}
                value={input.dataOutGb}
                onChange={(e) =>
                  updateField("dataOutGb", Number(e.target.value))
                }
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {validation.errors.dataOutGb && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {validation.errors.dataOutGb}
                </p>
              )}
            </div>
          </div>

          {/* Governance & OS Toggles */}
          <div className="space-y-2 pt-1">
            <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-100/60">
              <input
                type="checkbox"
                checked={input.osControlNeeded}
                onChange={(e) =>
                  updateField("osControlNeeded", e.target.checked)
                }
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="text-xs font-semibold text-slate-800 block">
                  OS-level control needed
                </span>
                <span className="text-[11px] text-slate-500">
                  Root SSH, custom kernel modules, or OS packages (leads to IaaS)
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-100/60">
              <input
                type="checkbox"
                checked={input.dataOnCampus}
                onChange={(e) => updateField("dataOnCampus", e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="text-xs font-semibold text-slate-800 block">
                  Data must stay on campus
                </span>
                <span className="text-[11px] text-slate-500">
                  Campus residency mandate (leads to Private or Hybrid Cloud)
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-100/60">
              <input
                type="checkbox"
                checked={Boolean(input.multiInstitution)}
                onChange={(e) =>
                  updateField("multiInstitution", e.target.checked)
                }
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="text-xs font-semibold text-slate-800 block">
                  Shared across partner colleges (optional)
                </span>
                <span className="text-[11px] text-slate-500">
                  Multi-institution academic consortium (leads to Community Cloud)
                </span>
              </div>
            </label>
          </div>

          {/* 24-Hour Traffic Curve Editor */}
          <div className="pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <h3 className="text-xs font-bold text-slate-800">
                  24-Hour Traffic Curve (req/s)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Peak: {estimate.trafficSummary.peakRps} req/s at{" "}
                  {formatHourLabel(estimate.trafficSummary.peakHour)} · Avg:{" "}
                  {estimate.trafficSummary.avgRps} req/s
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scaleCurve(0.5)}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 cursor-pointer"
                >
                  ×0.5
                </button>
                <button
                  type="button"
                  onClick={() => scaleCurve(1.5)}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 cursor-pointer"
                >
                  ×1.5
                </button>
              </div>
            </div>

            {/* Mini bar sparkline */}
            <div className="h-16 flex items-end gap-0.5 bg-slate-50 rounded-lg border border-slate-200 p-1.5 mb-2.5">
              {input.trafficCurve.map((val, h) => {
                const pct = Math.max(4, Math.round((val / maxCurveRps) * 100));
                const isBreach = estimate.elasticity.slaBreachHours.includes(h);
                return (
                  <div
                    key={h}
                    className="flex-1 h-full flex items-end group relative"
                    title={`${formatHourLabel(h)}: ${val} req/s`}
                  >
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t transition-all ${
                        isBreach ? "bg-rose-500" : "bg-blue-500"
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* 24 hourly inputs */}
            <div className="grid grid-cols-6 gap-1.5">
              {input.trafficCurve.map((val, h) => (
                <div key={h} className="space-y-0.5">
                  <label className="block text-[10px] font-mono text-slate-500 text-center">
                    {h.toString().padStart(2, "0")}h
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={val}
                    onChange={(e) => updateHourRps(h, e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-1 py-1 text-[11px] font-mono text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
            {validation.errors.trafficCurve && (
              <p className="text-xs text-rose-600 mt-1.5">
                {validation.errors.trafficCurve}
              </p>
            )}
          </div>
        </section>

        {/* Right Column: Recommendation + Actions + System Params */}
        <section className="lg:col-span-7 space-y-5">
          {/* Recommendation Engine Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  2. Recommended Cloud Architecture
                </h2>
              </div>
              <Link
                href="/how-we-decide"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                View all decision rules
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="rounded-xl bg-blue-50/80 border border-blue-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                    Service Model
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                    {estimate.recommendation.matchedServiceRuleId}
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {estimate.recommendation.serviceModel}
                </p>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {estimate.recommendation.serviceReason}
                </p>
              </div>

              <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    Deployment Model
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    {estimate.recommendation.matchedDeploymentRuleId}
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {estimate.recommendation.deploymentModel} Cloud
                </p>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {estimate.recommendation.deploymentReason}
                </p>
              </div>
            </div>

            {/* Action Buttons: Save Scenario + Export PDF */}
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSaveScenario}
                disabled={saving || !validation.valid}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <BookmarkCheck className="w-4 h-4" />
                {saving
                  ? "Saving to Cloud DB..."
                  : "Save & Get Shareable URL"}
              </button>

              <button
                type="button"
                onClick={() => exportScenarioPdf(estimate, savedScenarioId)}
                disabled={!validation.valid}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export PDF Report
              </button>

              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                Compare Two Scenarios
              </Link>
            </div>

            {saveError && (
              <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{saveError}</span>
              </div>
            )}

            {sharePath && (
              <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold">Scenario saved!</span>{" "}
                  Shareable link:{" "}
                  <Link
                    href={sharePath}
                    className="font-mono underline font-semibold text-emerald-800"
                  >
                    {sharePath}
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-semibold hover:bg-emerald-100 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                  <Link
                    href={sharePath}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
                  >
                    Open
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* System Parameters Banner */}
          <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-400" />
              <span className="font-semibold">Page 1 System Parameters</span>
              <span className="text-slate-400 font-mono">
                (cloudwise.config.ts)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono">
              <span>
                Target Util:{" "}
                <strong className="text-blue-300">
                  {Math.round(estimate.parameters.targetUtilisation * 100)}%
                </strong>
              </span>
              <span>
                Min Inst:{" "}
                <strong className="text-blue-300">
                  {estimate.parameters.minInstances}
                </strong>
              </span>
              <span>
                Scale-up Delay:{" "}
                <strong className="text-amber-300">
                  {estimate.parameters.scaleUpDelayHours}h
                </strong>
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Monthly Cost Comparison */}
      <CostComparisonSection estimate={estimate} />

      {/* Elasticity Simulator */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Elasticity Simulator (24-Hour Curve)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares hourly instances needed vs fixed peak provisioning,
              showing waste %, scaling savings, and SLA breaches from the{" "}
              {estimate.parameters.scaleUpDelayHours}-hour scale-up delay.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">
              Simulate Tier:
            </label>
            <select
              value={estimate.elasticity.tierKey}
              onChange={(e) =>
                updateField(
                  "elasticityTier",
                  e.target.value as ElasticityTierKey
                )
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="iaas-small">IaaS Small (100 req/s, ₹4/hr)</option>
              <option value="iaas-medium">
                IaaS Medium (200 req/s, ₹8/hr)
              </option>
              <option value="iaas-large">
                IaaS Large (400 req/s, ₹16/hr)
              </option>
              <option value="paas">PaaS Instance (150 req/s, ₹6/hr)</option>
            </select>
          </div>
        </div>

        {/* 4 Elasticity KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <p className="text-[11px] text-slate-500 font-medium">
              Fixed Peak Provisioning
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5 font-mono">
              {estimate.elasticity.peakInstances} instances
            </p>
            <p className="text-[11px] text-slate-500">
              {estimate.elasticity.totalFixedPeakInstanceHoursPerDay} inst-hrs/day
            </p>
          </div>

          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5">
            <p className="text-[11px] text-amber-800 font-medium">
              Over-Provisioning Waste
            </p>
            <p className="text-xl font-extrabold text-amber-900 mt-0.5 font-mono">
              {estimate.elasticity.overProvisioningWastePercent}%
            </p>
            <p className="text-[11px] text-amber-700">
              Idle capacity under fixed peak
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
            <p className="text-[11px] text-emerald-800 font-medium">
              Money Saved by Scaling
            </p>
            <p className="text-xl font-extrabold text-emerald-900 mt-0.5 font-mono">
              {formatInr(estimate.elasticity.moneySavedByScalingPerMonthInr)}
              /mo
            </p>
            <p className="text-[11px] text-emerald-700">
              vs fixed peak {estimate.elasticity.tierName}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              estimate.elasticity.slaBreachCount > 0
                ? "bg-rose-50/80 border-rose-200"
                : "bg-emerald-50/70 border-emerald-200"
            }`}
          >
            <p
              className={`text-[11px] font-medium ${
                estimate.elasticity.slaBreachCount > 0
                  ? "text-rose-800"
                  : "text-emerald-800"
              }`}
            >
              SLA Breaches (1h Delay)
            </p>
            <p
              className={`text-xl font-extrabold mt-0.5 font-mono ${
                estimate.elasticity.slaBreachCount > 0
                  ? "text-rose-900"
                  : "text-emerald-900"
              }`}
            >
              {estimate.elasticity.slaBreachCount} hour
              {estimate.elasticity.slaBreachCount === 1 ? "" : "s"}
            </p>
            <p
              className={`text-[11px] ${
                estimate.elasticity.slaBreachCount > 0
                  ? "text-rose-700"
                  : "text-emerald-700"
              }`}
            >
              {estimate.elasticity.slaBreachCount > 0
                ? estimate.elasticity.slaBreachHours
                    .map(formatHourLabel)
                    .join(", ")
                : "No traffic spikes missed SLA"}
            </p>
          </div>
        </div>

        <ElasticityChart simulation={estimate.elasticity} />

        {estimate.elasticity.slaBreachCount > 0 && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex flex-wrap items-center gap-2 text-xs text-rose-900">
            <span className="font-bold">SLA Breach Hours Detected:</span>
            {estimate.elasticity.hourly
              .filter((pt) => pt.slaBreach)
              .map((pt) => (
                <span
                  key={pt.hour}
                  className="px-2 py-0.5 rounded-full bg-rose-100 border border-rose-300 font-mono font-semibold text-rose-800"
                >
                  {pt.label} (need {pt.neededInstances}, serving{" "}
                  {pt.servingInstances})
                </span>
              ))}
          </div>
        )}
      </section>

      {/* Bonus: On-Premise Break-Even Chart */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Bonus: On-Premise vs Cloud Break-Even Analysis
            </h2>
            <p className="text-xs text-slate-500">
              Upfront on-premise CAPEX (
              {formatInr(estimate.breakEven.onPremiseUpfrontCapexInr)} for{" "}
              {estimate.breakEven.onPremiseServersNeeded} server
              {estimate.breakEven.onPremiseServersNeeded > 1 ? "s" : ""}) +{" "}
              {formatInr(estimate.breakEven.onPremiseMonthlyRecurringInr)}/mo
              power, upkeep, storage &amp; transfer vs cumulative cloud spend.
            </p>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800">
            {estimate.breakEven.breakEvenMonthVsBestCloud !== null
              ? `Breaks even vs ${estimate.breakEven.bestCloudOptionLabel} at Month ${estimate.breakEven.breakEvenMonthVsBestCloud}`
              : `Cloud stays cheaper for all ${estimate.breakEven.horizonMonths}+ months`}
          </div>
        </div>

        <BreakEvenChart breakEven={estimate.breakEven} />
      </section>
    </div>
  );
}
