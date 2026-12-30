import { NextResponse } from "next/server";
import { STUDENT_META } from "@/config/cloudwise.config";
import { getCommitSha } from "@/lib/git-commit";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      roll_no: STUDENT_META.rollNo,
      problem: STUDENT_META.problemNumber,
      commit: getCommitSha(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
