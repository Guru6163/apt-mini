import { NextResponse } from "next/server";

import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/sessions/create";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/sessions/[sessionId]/evaluation">,
) {
  try {
    const { sessionId } = await context.params;
    const session = await getSession(sessionId);

    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    const supabase = createServiceClient();

    const [{ data: evaluation }, { data: submission }, { data: events }] =
      await Promise.all([
        supabase
          .from("evaluations")
          .select("*")
          .eq("session_id", sessionId)
          .maybeSingle(),
        supabase
          .from("submissions")
          .select("*")
          .eq("session_id", sessionId)
          .maybeSingle(),
        supabase
          .from("work_events")
          .select("*")
          .eq("session_id", sessionId)
          .order("created_at", { ascending: true }),
      ]);

    return NextResponse.json({
      session,
      evaluation,
      submission,
      events: events ?? [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch evaluation.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
