import { NextResponse } from "next/server";

import {
  assertWorkspaceOwner,
  listActivityEvents,
  logActivityEvent,
} from "@/lib/activity/log";
import { generateAlexReply } from "@/lib/chat/alex";
import { alexChatRequestSchema } from "@/lib/chat/alex-schema";
import { createServiceClient } from "@/lib/supabase/admin";

const ALEX_SLUG = "alex";

async function getAlexAgent(scenarioId: string) {
  const admin = createServiceClient();
  const { data, error } = await admin
    .from("agents")
    .select("id, slug, display_name, title")
    .eq("scenario_id", scenarioId)
    .eq("slug", ALEX_SLUG)
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message ?? "Alex is not available in this workplace.");
  }

  return data;
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/alex">,
) {
  try {
    const { workspaceId } = await context.params;
    const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);
    const { message } = alexChatRequestSchema.parse(await request.json());

    const alex = await getAlexAgent(workspace.scenario_id);

    const { data: candidateMessage, error: candidateError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspaceId,
        agent_id: alex.id,
        sender: "candidate",
        content: message,
      })
      .select("id, content, sender, created_at")
      .single();

    if (candidateError || !candidateMessage) {
      throw new Error(candidateError?.message ?? "Failed to save message.");
    }

    await logActivityEvent(workspaceId, {
      eventType: "message_sent",
      agentId: alex.id,
      messageId: candidateMessage.id,
      payload: {
        agentSlug: ALEX_SLUG,
        agentName: alex.display_name,
        preview: message.slice(0, 120),
      },
    });

    const { data: historyRows } = await supabase
      .from("messages")
      .select("sender, content")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", alex.id)
      .order("created_at", { ascending: true })
      .limit(20);

    const history = (historyRows ?? [])
      .slice(0, -1)
      .map((row) => ({
        role:
          row.sender === "candidate"
            ? ("user" as const)
            : ("assistant" as const),
        content: row.content,
      }))
      .slice(-8);

    const activityEvents = await listActivityEvents(workspaceId);
    const alexReply = await generateAlexReply({
      scenarioId: workspace.scenario_id,
      message,
      history,
      activityEvents,
    });

    const { data: agentMessage, error: agentMessageError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspaceId,
        agent_id: alex.id,
        sender: "agent",
        content: alexReply.reply,
      })
      .select("id, content, sender, created_at")
      .single();

    if (agentMessageError || !agentMessage) {
      throw new Error(agentMessageError?.message ?? "Failed to save Alex reply.");
    }

    await logActivityEvent(workspaceId, {
      eventType: "ai_message_received",
      agentId: alex.id,
      messageId: agentMessage.id,
      payload: {
        agentSlug: ALEX_SLUG,
        agentName: alex.display_name,
        confidence: alexReply.confidence,
        suggestedLooks: alexReply.suggestedLooks,
        preview: alexReply.reply.slice(0, 120),
      },
    });

    return NextResponse.json({
      reply: alexReply.reply,
      confidence: alexReply.confidence,
      suggestedLooks: alexReply.suggestedLooks,
      candidateMessage,
      agentMessage,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to message Alex.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/alex">,
) {
  try {
    const { workspaceId } = await context.params;
    const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);
    const alex = await getAlexAgent(workspace.scenario_id);

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", alex.id)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({
      agent: alex,
      messages: data ?? [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load Alex chat.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
