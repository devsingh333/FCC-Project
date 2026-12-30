"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  FolderKanban,
  GitCompare,
  Plus,
  Trash2,
} from "lucide-react";
import { formatInr } from "@/lib/cloudwise-engine";

interface SavedScenarioSummary {
  id: string;
  name: string;
  users: number;
  peakRps: number;
  serviceModel: string;
  deploymentModel: string;
  cheapestOptionLabel: string;
  cheapestTotalInr: number;
  createdAt: string;
}

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenarioSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Could not load scenarios.");
        } else {
          setScenarios(data.scenarios ?? []);
        }
      } catch {
        if (!active) return;
        setError("Network error while fetching saved scenarios.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (res.ok) {
        setScenarios((prev) => prev.filter((s) => s.id !== id));
      }
    } catch {
      // ignore transient errors
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700 mb-2">
            <FolderKanban className="w-3.5 h-3.5" />
            Cloud PostgreSQL Persistence
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Saved Scenarios
          </h1>
          <p className="text-sm text-slate-600">
            Every saved scenario gets a persistent shareable URL (
            <span className="font-mono">/scenario/&#123;id&#125;</span>) stored
            in Neon/Supabase Postgres.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <GitCompare className="w-4 h-4" />
            Compare Scenarios
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            New Scenario
          </Link>
        </div>
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading saved scenarios from cloud database...
        </div>
      )}

      {!loading && error && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Cloud Database Connection Needed</p>
            <p className="text-xs text-amber-800">{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && scenarios.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            No saved scenarios yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create a workload on the Advisor page and click &ldquo;Save &amp;
            Get Shareable URL&rdquo; to store it in the cloud database.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            Go to Advisor
          </Link>
        </div>
      )}

      {!loading && !error && scenarios.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {s.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(s.id)}
                    title="Delete scenario"
                    className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h2 className="text-base font-bold text-slate-900 line-clamp-2">
                  {s.name}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold">
                    {s.serviceModel}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                    {s.deploymentModel} Cloud
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Users / Peak</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {s.users.toLocaleString("en-IN")} · {s.peakRps} req/s
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Lowest ({s.cheapestOptionLabel})</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {formatInr(s.cheapestTotalInr)}/mo
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-slate-400">
                    {new Date(s.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <Link
                    href={`/scenario/${s.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Open Share URL
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
