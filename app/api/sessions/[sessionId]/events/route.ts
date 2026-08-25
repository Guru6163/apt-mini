import { NextResponse } from "next/server";
import { z } from "zod";

import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/sessions/create";
import { isWorkEventType } from "@/lib/trace/emit";

const eventSchema = z.object({
  type: z.string(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(
  request: Request,
  context: RouteContext<"/api/sessions/[sessionId]/events">,
) {
  try {
    const { sessionId } = await context.params;
    const session = await getSession(sessionId);

    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = eventSchema.parse(body);

    if (!isWorkEventType(parsed.type)) {
      return NextResponse.json({ error: "Invalid event type." }, { status: 400 });
    }

    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from("work_events")
      .insert({
        session_id: sessionId,
        type: parsed.type,
        payload: parsed.payload ?? {},
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to record event.");
    }

    if (parsed.type === "intro.completed" && session.status === "intro") {
      await supabase
        .from("sessions")
        .update({ status: "active" })
        .eq("id", sessionId);
    }

    return NextResponse.json({ event: data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to record event.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/sessions/[sessionId]/events">,
) {
  try {
    const { sessionId } = await context.params;
    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from("work_events")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ events: data ?? [] });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch events.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
