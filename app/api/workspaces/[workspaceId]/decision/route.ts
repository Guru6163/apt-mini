import { NextResponse } from "next/server";
import { z } from "zod";

import { apiErrorResponse } from "@/lib/api/errors";
import { decisionDraftSchema } from "@/lib/decision/schema";
import {
  getDecision,
  saveDecisionDraft,
  submitDecision,
} from "@/lib/decision/save";
import { evaluateWorkspace } from "@/lib/evaluation/evaluate";

const saveBodySchema = z.object({
  draft: decisionDraftSchema,
  source: z.enum(["autosave", "manual_save"]).default("autosave"),
});

const submitBodySchema = z.object({
  draft: decisionDraftSchema,
});

export async function GET(
  _request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/decision">,
) {
  try {
    const { workspaceId } = await context.params;
    const decision = await getDecision(workspaceId);
    return NextResponse.json({ decision });
  } catch (error) {
    return apiErrorResponse(error, "Failed to load decision.");
  }
}

export async function PUT(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/decision">,
) {
  try {
    const { workspaceId } = await context.params;
    const body = saveBodySchema.parse(await request.json());
    const decision = await saveDecisionDraft(workspaceId, {
      draft: body.draft,
      source: body.source,
    });
    return NextResponse.json({ decision });
  } catch (error) {
    return apiErrorResponse(error, "Failed to save decision.");
  }
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/decision">,
) {
  try {
    const { workspaceId } = await context.params;
    const body = submitBodySchema.parse(await request.json());
    const decision = await submitDecision(workspaceId, body.draft);

    let evaluation = null;
    let evaluationError: string | null = null;

    try {
      const persisted = await evaluateWorkspace(workspaceId);
      evaluation = {
        id: persisted.evaluation.id,
        model: persisted.evaluation.model,
        hireSignal: persisted.report.recommendedHireSignal,
        evidenceCount: persisted.evidenceCount,
      };
    } catch (error) {
      evaluationError =
        process.env.NODE_ENV === "production"
          ? "Evaluation failed. Refresh the report page shortly."
          : error instanceof Error
            ? error.message
            : "Evaluation failed.";
    }

    return NextResponse.json({
      decision,
      evaluation,
      evaluationError,
    });
  } catch (error) {
    return apiErrorResponse(error, "Failed to submit decision.");
  }
}
