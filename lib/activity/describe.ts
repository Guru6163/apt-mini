import type { Tables } from "@/types/database";

export type ActivityEventRow = Tables<"activity_events">;

function payloadRecord(
  payload: ActivityEventRow["payload"],
): Record<string, unknown> {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }
  return payload as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function basename(pathOrName: string): string {
  const parts = pathOrName.split("/");
  return parts[parts.length - 1] || pathOrName;
}

function artifactLabel(payload: Record<string, unknown>): string | null {
  const path = asString(payload.path);
  const name = asString(payload.name);
  if (path) return basename(path);
  if (name) return name;
  const customer = asString(payload.customer);
  return customer;
}

function truncate(text: string, max = 72): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1).trimEnd()}…`;
}

const FIELD_LABELS: Record<string, string> = {
  problemStatement: "problem statement",
  rootCause: "root cause",
  proposedSolution: "proposed solution",
  risks: "risks",
  validationPlan: "validation plan",
  confidence: "confidence",
};

function describeFilledFields(fields: string[]): string | null {
  const labels = fields
    .map((field) => FIELD_LABELS[field] ?? null)
    .filter((label): label is string => Boolean(label));

  if (labels.length === 0) return null;
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

/**
 * Human-readable timeline line for a real activity_event.
 * Never invents investigation conclusions — only describes recorded actions.
 */
export function describeActivityEvent(event: ActivityEventRow): string {
  const payload = payloadRecord(event.payload);
  const label = artifactLabel(payload);
  const artifactType = asString(payload.artifact_type);
  const agentName =
    asString(payload.agentName) ?? asString(payload.agent_name) ?? "teammate";
  const preview = asString(payload.preview);

  switch (event.event_type) {
    case "workspace_started":
      return "Entered workspace";
    case "intro_completed":
      return "Completed briefing";
    case "task_started":
      return "Started investigation";
    case "file_opened": {
      if (artifactType === "slack") {
        return label ? `Read Slack · ${label}` : "Read Slack thread";
      }
      if (artifactType === "incident") {
        return label
          ? `Reviewed prior incident · ${label}`
          : "Reviewed prior incident notes";
      }
      if (artifactType === "doc") {
        return label ? `Opened ${label}` : "Opened a document";
      }
      return label ? `Opened ${label}` : "Opened a file";
    }
    case "log_viewed":
      return label ? `Reviewed ${label}` : "Reviewed payment logs";
    case "customer_report_viewed":
      return label
        ? `Reviewed customer report · ${label}`
        : "Reviewed customer report";
    case "artifact_viewed":
      return label ? `Inspected ${label}` : "Inspected an artifact";
    case "message_sent": {
      if (preview) {
        return `Asked ${agentName} — ${truncate(preview)}`;
      }
      return `Asked ${agentName}`;
    }
    case "ai_message_received":
      return `${agentName} replied`;
    case "note_added":
      return preview
        ? `Added note · ${truncate(preview)}`
        : "Added a working note";
    case "decision_created": {
      const fields = describeFilledFields(
        asStringArray(payload.changed_fields).length > 0
          ? asStringArray(payload.changed_fields)
          : asStringArray(payload.filled_fields),
      );
      return fields ? `Drafted ${fields}` : "Started decision write-up";
    }
    case "decision_updated": {
      const fields = describeFilledFields(
        asStringArray(payload.changed_fields).length > 0
          ? asStringArray(payload.changed_fields)
          : asStringArray(payload.filled_fields),
      );
      return fields ? `Updated ${fields}` : "Updated decision write-up";
    }
    case "submission_started":
      return "Opened decision workspace";
    case "submission_created":
      return "Submitted investigation";
    default: {
      const fallback: string = event.event_type;
      return fallback.replaceAll("_", " ");
    }
  }
}

/** Candidate-facing timeline entries (excludes noisy AI echo events). */
export function isTimelineEvent(event: ActivityEventRow): boolean {
  return event.event_type !== "ai_message_received";
}

export function eventTimestamp(event: ActivityEventRow): string {
  const payload = payloadRecord(event.payload);
  return asString(payload.opened_at) ?? event.created_at;
}

export function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
