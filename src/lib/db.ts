import crypto from "node:crypto";
import { Pool } from "pg";
import {
  type CloudWiseEstimate,
  estimateCloudWise,
  type WorkloadInput,
} from "@/lib/cloudwise-engine";

export interface SavedScenarioRecord {
  id: string;
  name: string;
  input: WorkloadInput;
  estimate: CloudWiseEstimate;
  createdAt: string;
}

export interface SavedScenarioSummary {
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

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Cloud database is not configured. Set DATABASE_URL (Neon or Supabase PostgreSQL) in your environment variables."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

declare global {
  var __cloudwisePgPool: Pool | undefined;
  var __cloudwiseSchemaReady: Promise<void> | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0
  );
}

function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  if (!globalThis.__cloudwisePgPool) {
    const connectionString = process.env.DATABASE_URL!.trim();
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");

    globalThis.__cloudwisePgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }

  return globalThis.__cloudwisePgPool;
}

async function ensureSchema(): Promise<void> {
  if (!globalThis.__cloudwiseSchemaReady) {
    const pool = getPool();
    globalThis.__cloudwiseSchemaReady = pool
      .query(
        `
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          input_json JSONB NOT NULL,
          estimate_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
          ON scenarios (created_at DESC);
      `
      )
      .then(() => undefined)
      .catch((err) => {
        globalThis.__cloudwiseSchemaReady = undefined;
        throw err;
      });
  }

  return globalThis.__cloudwiseSchemaReady;
}

export async function saveScenario(
  input: WorkloadInput
): Promise<SavedScenarioRecord> {
  await ensureSchema();
  const pool = getPool();
  const id = `cw-${crypto.randomBytes(4).toString("hex")}`;
  const estimate = estimateCloudWise(input);
  const name =
    input.name?.trim() ||
    `${estimate.recommendation.serviceModel} · ${estimate.recommendation.deploymentModel} (${input.users} users)`;

  const enrichedInput: WorkloadInput = { ...input, name };
  const enrichedEstimate: CloudWiseEstimate = {
    ...estimate,
    input: enrichedInput,
  };

  const result = await pool.query<{
    id: string;
    name: string;
    input_json: WorkloadInput;
    estimate_json: CloudWiseEstimate;
    created_at: Date;
  }>(
    `INSERT INTO scenarios (id, name, input_json, estimate_json)
     VALUES ($1, $2, $3::jsonb, $4::jsonb)
     RETURNING id, name, input_json, estimate_json, created_at`,
    [
      id,
      name,
      JSON.stringify(enrichedInput),
      JSON.stringify(enrichedEstimate),
    ]
  );

  const row = result.rows[0];
  return {
    id: row.id,
    name: row.name,
    input: row.input_json,
    estimate: row.estimate_json,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function listScenarios(
  limit = 50
): Promise<SavedScenarioSummary[]> {
  await ensureSchema();
  const pool = getPool();
  const result = await pool.query<{
    id: string;
    name: string;
    input_json: WorkloadInput;
    estimate_json: CloudWiseEstimate;
    created_at: Date;
  }>(
    `SELECT id, name, input_json, estimate_json, created_at
     FROM scenarios
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );

  return result.rows.map((row) => {
    const est = row.estimate_json;
    const cheapest =
      est.monthlyCosts.find((c) => c.isCheapest) ?? est.monthlyCosts[0];
    return {
      id: row.id,
      name: row.name,
      users: row.input_json.users,
      peakRps: est.trafficSummary.peakRps,
      serviceModel: est.recommendation.serviceModel,
      deploymentModel: est.recommendation.deploymentModel,
      cheapestOptionLabel: cheapest.label,
      cheapestTotalInr: cheapest.totalInr,
      createdAt: new Date(row.created_at).toISOString(),
    };
  });
}

export async function getScenarioById(
  id: string
): Promise<SavedScenarioRecord | null> {
  await ensureSchema();
  const pool = getPool();
  const result = await pool.query<{
    id: string;
    name: string;
    input_json: WorkloadInput;
    estimate_json: CloudWiseEstimate;
    created_at: Date;
  }>(
    `SELECT id, name, input_json, estimate_json, created_at
     FROM scenarios
     WHERE id = $1
     LIMIT 1`,
    [id]
  );

  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  // Recompute with live SYSTEM_PARAMETERS so viva parameter edits reflect cleanly
  const recomputed = estimateCloudWise(row.input_json);
  return {
    id: row.id,
    name: row.name,
    input: row.input_json,
    estimate: recomputed,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  await ensureSchema();
  const pool = getPool();
  const result = await pool.query(`DELETE FROM scenarios WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}
