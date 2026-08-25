import { NextResponse } from "next/server";

import { assertWorkspaceOwner } from "@/lib/activity/log";
import { apiErrorResponse } from "@/lib/api/errors";
import { getWorkspaceEvaluation } from "@/lib/evaluation/evaluate";

type RouteParams = {
  params: Promise<{ workspaceId: string }>;
};

/** Read-only. Evaluations are created only by the submit path (server-side). */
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
    return apiErrorResponse(error, "Failed to load evaluation.");
  }
}
