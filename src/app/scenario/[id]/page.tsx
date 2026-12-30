import Link from "next/link";
import { AlertTriangle, ArrowLeft, Share2 } from "lucide-react";
import { CloudWiseDashboard } from "@/components/CloudWiseDashboard";
import { DatabaseNotConfiguredError, getScenarioById } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ShareableScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let scenario = null;
  let dbError: string | null = null;

  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      dbError = err.message;
    } else {
      dbError = "Failed to load scenario from cloud database.";
    }
  }

  if (dbError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-bold">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Cloud Database Unavailable
          </div>
          <p className="text-sm text-amber-800">{dbError}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to CloudWise Advisor
          </Link>
        </div>
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Scenario Not Found
        </h1>
        <p className="text-sm text-slate-600">
          No saved scenario exists with ID{" "}
          <span className="font-mono font-semibold text-slate-900">{id}</span>.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/scenarios"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Saved Scenarios
          </Link>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            Create New Scenario
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-slate-900 text-slate-100 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-4 h-4 text-blue-400" />
            <span className="font-semibold">Shared Scenario:</span>
            <span className="font-bold text-white">{scenario.name}</span>
            <span className="font-mono px-2 py-0.5 rounded bg-slate-800 text-blue-300">
              {scenario.id}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-slate-400">
              Saved {new Date(scenario.createdAt).toLocaleString("en-IN")}
            </span>
            <Link
              href={`/compare?a=${scenario.id}`}
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              Compare This Scenario
            </Link>
          </div>
        </div>
      </div>
      <CloudWiseDashboard
        initialInput={scenario.input}
        savedScenarioId={scenario.id}
      />
    </div>
  );
}
