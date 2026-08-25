import { NextResponse } from "next/server";
import { z } from "zod";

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

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/decision">,
) {
  try {
    const { workspaceId } = await context.params;
    const decision = await getDecision(workspaceId);
    return NextResponse.json({ decision });
  } catch (error) {
    const message = errorMessage(error, "Failed to load decision.");
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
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
    const message = errorMessage(error, "Failed to save decision.");
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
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
        error instanceof Error ? error.message : "Evaluation failed.";
    }

    return NextResponse.json({
      decision,
      evaluation,
      evaluationError,
    });
  } catch (error) {
    const message = errorMessage(error, "Failed to submit decision.");
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
