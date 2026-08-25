import { NextResponse } from "next/server";
import { z } from "zod";

import { generateCoworkerReply } from "@/lib/chat/generate";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/sessions/create";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .max(20)
    .default([]),
});

async function handleChat(
  request: Request,
  context: RouteContext<"/api/chat/alex"> | RouteContext<"/api/chat/sarah">,
  persona: "alex" | "sarah",
) {
  try {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required." },
        { status: 400 },
      );
    }

    const session = await getSession(sessionId);

    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = chatSchema.parse(body);
    const supabase = createServiceClient();

    const { data: events, error: eventsError } = await supabase
      .from("work_events")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (eventsError) {
      throw new Error(eventsError.message);
    }

    const reply = await generateCoworkerReply({
      persona,
      scenarioId: session.scenario_id,
      message: parsed.message,
      history: parsed.history,
      workEvents: events ?? [],
    });

    await supabase.from("work_events").insert({
      session_id: sessionId,
      type: persona === "alex" ? "chat.alex" : "chat.sarah",
      payload: {
        message: parsed.message,
        reply,
      },
    });

    return NextResponse.json({ reply });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate reply.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/chat/alex">,
) {
  return handleChat(request, context, "alex");
}
