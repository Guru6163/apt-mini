import { NextResponse } from "next/server";
import { z } from "zod";

import { generateEvaluationReport } from "@/lib/evaluation/generate";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession, updateSessionStatus } from "@/lib/sessions/create";

const submissionSchema = z.object({
  summary: z.string().trim().min(20),
  rootCause: z.string().trim().min(20),
  evidence: z.array(z.string().trim().min(1)).min(1),
  recommendedActions: z.array(z.string().trim().min(1)).min(1),
  riskAssessment: z.string().trim().optional(),
});

export async function POST(
  request: Request,
  context: RouteContext<"/api/sessions/[sessionId]/submit">,
) {
  try {
    const { sessionId } = await context.params;
    const session = await getSession(sessionId);

    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    if (session.status === "submitted" || session.status === "evaluated") {
      return NextResponse.json(
        { error: "Session already submitted." },
        { status: 409 },
      );
    }

    const body = await request.json();
    const parsed = submissionSchema.parse(body);
    const supabase = createServiceClient();

    const { data: submission, error: submissionError } = await supabase
      .from("submissions")
      .insert({
        session_id: sessionId,
        summary: parsed.summary,
        root_cause: parsed.rootCause,
        evidence: parsed.evidence,
        recommended_actions: parsed.recommendedActions,
        risk_assessment: parsed.riskAssessment ?? null,
      })
      .select("*")
      .single();

    if (submissionError || !submission) {
      throw new Error(submissionError?.message ?? "Failed to save submission.");
    }

    await supabase.from("work_events").insert({
      session_id: sessionId,
      type: "submission.completed",
      payload: {
        evidenceCount: parsed.evidence.length,
      },
    });

    await updateSessionStatus(sessionId, "submitted");

    const { data: events, error: eventsError } = await supabase
      .from("work_events")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (eventsError) {
      throw new Error(eventsError.message);
    }

    const { report, model } = await generateEvaluationReport({
      scenarioId: session.scenario_id,
      submission,
      workEvents: events ?? [],
    });

    const { error: evaluationError } = await supabase.from("evaluations").insert({
      session_id: sessionId,
      report,
      model,
    });

    if (evaluationError) {
      throw new Error(evaluationError.message);
    }

    await updateSessionStatus(sessionId, "evaluated");

    return NextResponse.json({ submission, report, model });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to submit investigation.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/sessions/[sessionId]/submit">,
) {
  try {
    const { sessionId } = await context.params;
    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from("submissions")
      .select("*")
      .eq("session_id", sessionId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ submission: data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch submission.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
