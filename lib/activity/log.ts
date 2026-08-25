import "server-only";

import { z } from "zod";

import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActivityEventType, Json, Tables } from "@/types/database";

export { describeActivityEvent } from "@/lib/activity/describe";
export type { ActivityEventRow } from "@/lib/activity/describe";

/** Events the browser may request via POST /activity. */
export const clientActivityEventTypeSchema = z.enum([
  "file_opened",
  "artifact_viewed",
  "log_viewed",
  "customer_report_viewed",
  "note_added",
]);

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

const activityPayloadSchema = z.record(z.string(), z.unknown()).optional();

export const clientLogActivityInputSchema = z.object({
  eventType: clientActivityEventTypeSchema,
  taskId: z.string().uuid().optional().nullable(),
  artifactId: z.string().uuid().optional().nullable(),
  agentId: z.string().uuid().optional().nullable(),
  messageId: z.string().uuid().optional().nullable(),
  submissionId: z.string().uuid().optional().nullable(),
  payload: activityPayloadSchema,
});

export const logActivityInputSchema = z.object({
  eventType: activityEventTypeSchema,
  taskId: z.string().uuid().optional().nullable(),
  artifactId: z.string().uuid().optional().nullable(),
  agentId: z.string().uuid().optional().nullable(),
  messageId: z.string().uuid().optional().nullable(),
  submissionId: z.string().uuid().optional().nullable(),
  payload: activityPayloadSchema,
});

export type LogActivityInput = z.infer<typeof logActivityInputSchema>;
export type ClientLogActivityInput = z.infer<typeof clientLogActivityInputSchema>;

const ARTIFACT_VIEW_TYPES = new Set([
  "file_opened",
  "artifact_viewed",
  "log_viewed",
  "customer_report_viewed",
]);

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

async function enrichArtifactPayload(
  scenarioId: string,
  artifactId: string | null | undefined,
  requireArtifact: boolean,
  basePayload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if (!artifactId) {
    if (requireArtifact) {
      throw new Error("artifactId is required for this event type.");
    }
    return basePayload;
  }

  const admin = createServiceClient();
  const { data: artifact, error } = await admin
    .from("artifacts")
    .select("id, scenario_id, name, path, kind, description, metadata")
    .eq("id", artifactId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!artifact || artifact.scenario_id !== scenarioId) {
    throw new Error("Artifact not found in this workspace.");
  }

  const metadata =
    artifact.metadata &&
    typeof artifact.metadata === "object" &&
    !Array.isArray(artifact.metadata)
      ? (artifact.metadata as Record<string, unknown>)
      : {};

  return {
    ...basePayload,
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

async function insertActivityEvent(args: {
  workspaceId: string;
  userId: string;
  taskId: string | null;
  scenarioId: string;
  input: LogActivityInput;
  /** When true, writes via service role (bypasses client-only RLS). */
  privileged: boolean;
}): Promise<Tables<"activity_events">> {
  const parsed = logActivityInputSchema.parse(args.input);
  const requireArtifact = ARTIFACT_VIEW_TYPES.has(parsed.eventType);

  const enrichedPayload = await enrichArtifactPayload(
    args.scenarioId,
    parsed.artifactId,
    requireArtifact,
    {
      ...(parsed.payload ?? {}),
      type: parsed.eventType,
      opened_at: new Date().toISOString(),
    },
  );

  const client = args.privileged
    ? createServiceClient()
    : await createClient();

  const { data, error } = await client
    .from("activity_events")
    .insert({
      workspace_id: args.workspaceId,
      user_id: args.userId,
      event_type: parsed.eventType as ActivityEventType,
      task_id: parsed.taskId ?? args.taskId,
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

  return data as Tables<"activity_events">;
}

/**
 * Client-allowlisted activity only (artifact/views/notes).
 * Uses the user-scoped client so RLS enforces the type allowlist.
 */
export async function logClientActivityEvent(
  workspaceId: string,
  input: ClientLogActivityInput,
): Promise<Tables<"activity_events">> {
  const parsed = clientLogActivityInputSchema.parse(input);
  const { user, workspace } = await assertWorkspaceOwner(workspaceId);

  return insertActivityEvent({
    workspaceId,
    userId: user.id,
    taskId: workspace.task_id,
    scenarioId: workspace.scenario_id,
    input: parsed,
    privileged: false,
  });
}

/**
 * Server-authoritative activity (messages, decisions, submissions, lifecycle).
 * Ownership is checked first; insert uses the service role.
 */
export async function logActivityEvent(
  workspaceId: string,
  input: LogActivityInput,
): Promise<Tables<"activity_events">> {
  const { user, workspace } = await assertWorkspaceOwner(workspaceId);

  return insertActivityEvent({
    workspaceId,
    userId: user.id,
    taskId: workspace.task_id,
    scenarioId: workspace.scenario_id,
    input,
    privileged: true,
  });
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
