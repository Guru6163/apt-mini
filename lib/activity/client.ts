"use client";

import { clientActivityEventTypeSchema } from "@/lib/activity/client-types";
import type { z } from "zod";

export type ClientActivityInput = {
  eventType: z.infer<typeof clientActivityEventTypeSchema>;
  artifactId?: string | null;
  agentId?: string | null;
  messageId?: string | null;
  taskId?: string | null;
  submissionId?: string | null;
  payload?: Record<string, unknown>;
};

/**
 * Client helper that posts to the server-authoritative activity API.
 * Do not insert activity_events directly from the browser.
 */
export async function logActivity(
  workspaceId: string,
  input: ClientActivityInput,
) {
  const response = await fetch(`/api/workspaces/${workspaceId}/activity`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? "Failed to log activity.");
  }

  return data.event;
}
