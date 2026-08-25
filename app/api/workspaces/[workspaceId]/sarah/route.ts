import { NextResponse } from "next/server";

import {
  assertWorkspaceOwner,
  listActivityEvents,
  logActivityEvent,
} from "@/lib/activity/log";
import { generateSarahReply } from "@/lib/chat/sarah";
import { sarahChatRequestSchema } from "@/lib/chat/sarah-schema";
import { createServiceClient } from "@/lib/supabase/admin";

const SARAH_SLUG = "sarah";

async function getSarahAgent(scenarioId: string) {
  const admin = createServiceClient();
  const { data, error } = await admin
    .from("agents")
    .select("id, slug, display_name, title")
    .eq("scenario_id", scenarioId)
    .eq("slug", SARAH_SLUG)
    .maybeSingle();

  if (error || !data) {
    throw new Error(
      error?.message ?? "Sarah is not available in this workplace.",
    );
  }

  return data;
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/sarah">,
) {
  try {
    const { workspaceId } = await context.params;
    const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);
    const { message } = sarahChatRequestSchema.parse(await request.json());

    const sarah = await getSarahAgent(workspace.scenario_id);

    const { data: candidateMessage, error: candidateError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspaceId,
        agent_id: sarah.id,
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
      agentId: sarah.id,
      messageId: candidateMessage.id,
      payload: {
        agentSlug: SARAH_SLUG,
        agentName: sarah.display_name,
        preview: message.slice(0, 120),
      },
    });

    const { data: historyRows } = await supabase
      .from("messages")
      .select("sender, content")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", sarah.id)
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
    const sarahReply = await generateSarahReply({
      scenarioId: workspace.scenario_id,
      message,
      history,
      activityEvents,
    });

    const { data: agentMessage, error: agentMessageError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspaceId,
        agent_id: sarah.id,
        sender: "agent",
        content: sarahReply.reply,
      })
      .select("id, content, sender, created_at")
      .single();

    if (agentMessageError || !agentMessage) {
      throw new Error(
        agentMessageError?.message ?? "Failed to save Sarah reply.",
      );
    }

    await logActivityEvent(workspaceId, {
      eventType: "ai_message_received",
      agentId: sarah.id,
      messageId: agentMessage.id,
      payload: {
        agentSlug: SARAH_SLUG,
        agentName: sarah.display_name,
        focus: sarahReply.focus,
        preview: sarahReply.reply.slice(0, 120),
      },
    });

    return NextResponse.json({
      reply: sarahReply.reply,
      focus: sarahReply.focus,
      candidateMessage,
      agentMessage,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to message Sarah.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/sarah">,
) {
  try {
    const { workspaceId } = await context.params;
    const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);
    const sarah = await getSarahAgent(workspace.scenario_id);

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", sarah.id)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({
      agent: sarah,
      messages: data ?? [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load Sarah chat.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
