import { NextRequest, NextResponse } from "next/server";
import { validateWorkloadInput } from "@/lib/cloudwise-engine";
import {
  DatabaseNotConfiguredError,
  listScenarios,
  saveScenario,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ ok: true, scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios from cloud database." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validation = validateWorkloadInput(body);
  if (!validation.valid || !validation.data) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const scenario = await saveScenario(validation.data);
    return NextResponse.json(
      {
        ok: true,
        scenario,
        sharePath: `/scenario/${scenario.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to cloud database." },
      { status: 500 }
    );
  }
}
