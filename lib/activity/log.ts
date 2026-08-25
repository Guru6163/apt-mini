import "server-only";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { ActivityEventType, Json, Tables } from "@/types/database";

export { describeActivityEvent } from "@/lib/activity/describe";
export type { ActivityEventRow } from "@/lib/activity/describe";

export const activityEventTypeSchema = z.enum([
  "workspace_started",
  "intro_completed",
  "task_started",
  "file_opened",
  "artifact_viewed",
  "log_viewed",
  "customer_report_viewed",
  "note_added",
  "message_sent",
  "ai_message_received",
  "decision_created",
  "decision_updated",
  "submission_started",
  "submission_created",
]);

export const logActivityInputSchema = z.object({
  eventType: activityEventTypeSchema,
  taskId: z.string().uuid().optional().nullable(),
  artifactId: z.string().uuid().optional().nullable(),
  agentId: z.string().uuid().optional().nullable(),
  messageId: z.string().uuid().optional().nullable(),
  submissionId: z.string().uuid().optional().nullable(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type LogActivityInput = z.infer<typeof logActivityInputSchema>;

export async function assertWorkspaceOwner(workspaceId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, user_id, task_id, scenario_id, status")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!workspace || workspace.user_id !== user.id) {
    throw new Error("Workspace not found.");
  }

  return { supabase, user, workspace };
}

export async function logActivityEvent(
  workspaceId: string,
  input: LogActivityInput,
): Promise<Tables<"activity_events">> {
  const parsed = logActivityInputSchema.parse(input);
  const { supabase, user, workspace } = await assertWorkspaceOwner(workspaceId);

  let enrichedPayload: Record<string, unknown> = {
    ...(parsed.payload ?? {}),
  };

  if (parsed.artifactId) {
    const { data: artifact } = await supabase
      .from("artifacts")
      .select("id, name, path, kind, description, metadata")
      .eq("id", parsed.artifactId)
      .maybeSingle();

    if (artifact) {
      const metadata =
        artifact.metadata &&
        typeof artifact.metadata === "object" &&
        !Array.isArray(artifact.metadata)
          ? (artifact.metadata as Record<string, unknown>)
          : {};

      enrichedPayload = {
        ...enrichedPayload,
        artifact_id: artifact.id,
        artifact_type: artifact.kind,
        name: artifact.name,
        path: artifact.path,
        description: artifact.description,
        customer: metadata.customer,
        invoice_id: metadata.invoiceId,
        severity: metadata.severity,
      };
    }
  }

  enrichedPayload = {
    ...enrichedPayload,
    type: parsed.eventType,
    opened_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("activity_events")
    .insert({
      workspace_id: workspaceId,
      user_id: user.id,
      event_type: parsed.eventType as ActivityEventType,
      task_id: parsed.taskId ?? workspace.task_id,
      artifact_id: parsed.artifactId ?? null,
      agent_id: parsed.agentId ?? null,
      message_id: parsed.messageId ?? null,
      submission_id: parsed.submissionId ?? null,
      payload: enrichedPayload as Json,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to log activity event.");
  }

  return data;
}

export async function listActivityEvents(
  workspaceId: string,
): Promise<Tables<"activity_events">[]> {
  const { supabase } = await assertWorkspaceOwner(workspaceId);

  const { data, error } = await supabase
    .from("activity_events")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}
