import { NextResponse } from "next/server";
import { z } from "zod";

import {
  assertWorkspaceOwner,
  listActivityEvents,
  logActivityEvent,
} from "@/lib/activity/log";
import { generateAlexReply } from "@/lib/chat/alex";
import { generateCoworkerReply } from "@/lib/chat/generate";
import { createServiceClient } from "@/lib/supabase/admin";
import { NORTHSTAR_SCENARIO_SLUG } from "@/lib/workspaces/start";

const chatSchema = z.object({
  agentId: z.string().uuid(),
  message: z.string().trim().min(1).max(2000),
});

export async function POST(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/chat">,
) {
  try {
    const { workspaceId } = await context.params;
    const { supabase, workspace } = await assertWorkspaceOwner(workspaceId);
    const parsed = chatSchema.parse(await request.json());

    const admin = createServiceClient();
    const { data: agent, error: agentError } = await admin
      .from("agents")
      .select("id, slug, display_name, title, system_prompt")
      .eq("id", parsed.agentId)
      .eq("scenario_id", workspace.scenario_id)
      .maybeSingle();

    if (agentError || !agent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    const { data: candidateMessage, error: candidateError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspaceId,
        agent_id: agent.id,
        sender: "candidate",
        content: parsed.message,
      })
      .select("*")
      .single();

    if (candidateError || !candidateMessage) {
      throw new Error(candidateError?.message ?? "Failed to save message.");
    }

    await logActivityEvent(workspaceId, {
      eventType: "message_sent",
      agentId: agent.id,
      messageId: candidateMessage.id,
      payload: {
        agentSlug: agent.slug,
        preview: parsed.message.slice(0, 120),
      },
    });

    const { data: historyRows } = await supabase
      .from("messages")
      .select("sender, content")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", agent.id)
      .order("created_at", { ascending: true })
      .limit(20);

    const chatHistory = (historyRows ?? [])
      .slice(0, -1)
      .map((row) => ({
        role:
          row.sender === "candidate"
            ? ("user" as const)
            : ("assistant" as const),
        content: row.content,
      }));

    const events = await listActivityEvents(workspaceId);

    let reply: string;
    if (agent.slug === "alex") {
      const alexReply = await generateAlexReply({
        scenarioId: workspace.scenario_id,
        message: parsed.message,
        history: chatHistory.slice(-8),
        activityEvents: events,
      });
      reply = alexReply.reply;
    } else {
      reply = await generateCoworkerReply({
        persona: "sarah",
        scenarioId: NORTHSTAR_SCENARIO_SLUG,
        message: parsed.message,
        history: chatHistory.slice(-8),
        activityEvents: events,
        systemPromptOverride: agent.system_prompt,
      });
    }

    const { data: agentMessage, error: agentMessageError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspaceId,
        agent_id: agent.id,
        sender: "agent",
        content: reply,
      })
      .select("*")
      .single();

    if (agentMessageError || !agentMessage) {
      throw new Error(agentMessageError?.message ?? "Failed to save reply.");
    }

    await logActivityEvent(workspaceId, {
      eventType: "ai_message_received",
      agentId: agent.id,
      messageId: agentMessage.id,
      payload: {
        agentSlug: agent.slug,
        preview: reply.slice(0, 120),
      },
    });

    return NextResponse.json({
      reply,
      candidateMessage,
      agentMessage,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send message.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET(
  request: Request,
  context: RouteContext<"/api/workspaces/[workspaceId]/chat">,
) {
  try {
    const { workspaceId } = await context.params;
    const { supabase } = await assertWorkspaceOwner(workspaceId);
    const agentId = new URL(request.url).searchParams.get("agentId");

    let query = supabase
      .from("messages")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true });

    if (agentId) {
      query = query.eq("agent_id", agentId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ messages: data ?? [] });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load messages.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
