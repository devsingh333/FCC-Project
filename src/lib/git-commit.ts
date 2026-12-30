import { execSync } from "node:child_process";

let cachedCommit: string | null = null;

/**
 * Resolves the short 7-character Git commit SHA matching the live deployment.
 * Checks platform-injected env vars first (Vercel, Render, custom) and falls
 * back to local `git rev-parse --short HEAD` during local runs.
 */
export function getCommitSha(): string {
  if (cachedCommit) return cachedCommit;

  const envSha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.COMMIT_REF ||
    process.env.GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_GIT_COMMIT_SHA;

  if (envSha && envSha.trim().length > 0) {
    cachedCommit = envSha.trim().slice(0, 7);
    return cachedCommit;
  }

  try {
    const sha = execSync("git rev-parse --short=7 HEAD", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (sha) {
      cachedCommit = sha.slice(0, 7);
      return cachedCommit;
    }
  } catch {
    // Ignore when .git is unavailable in packaged serverless environments
  }

  return "dev-local";
}
