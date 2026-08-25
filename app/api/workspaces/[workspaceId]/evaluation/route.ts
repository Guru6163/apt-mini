import { NextResponse } from "next/server";

import {
  evaluateWorkspace,
  getWorkspaceEvaluation,
} from "@/lib/evaluation/evaluate";
import { assertWorkspaceOwner } from "@/lib/activity/log";

type RouteParams = {
  params: Promise<{ workspaceId: string }>;
};

export async function GET(_request: Request, context: RouteParams) {
  try {
    const { workspaceId } = await context.params;
    await assertWorkspaceOwner(workspaceId);
    const evaluation = await getWorkspaceEvaluation(workspaceId);

    if (!evaluation) {
      return NextResponse.json(
        { error: "Evaluation not ready." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      evaluation: evaluation.evaluation,
      report: evaluation.report,
      evidence: evaluation.evidence,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load evaluation.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

/** Re-run evaluation for a submitted workspace (testing / recovery). */
export async function POST(_request: Request, context: RouteParams) {
  try {
    const { workspaceId } = await context.params;
    await assertWorkspaceOwner(workspaceId);
    const persisted = await evaluateWorkspace(workspaceId);
    return NextResponse.json({
      evaluation: persisted.evaluation,
      report: persisted.report,
      evidenceCount: persisted.evidenceCount,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run evaluation.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
