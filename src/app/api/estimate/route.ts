import { NextRequest, NextResponse } from "next/server";
import {
  estimateCloudWise,
  validateWorkloadInput,
} from "@/lib/cloudwise-engine";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        fieldErrors: { body: "Payload must be valid JSON." },
      },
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

  const estimate = estimateCloudWise(validation.data);
  return NextResponse.json(
    {
      ok: true,
      estimate,
    },
    { status: 200 }
  );
}
