import type { Tables } from "@/types/database";

export type ActivityEventRow = Tables<"activity_events">;

export function describeActivityEvent(event: ActivityEventRow): string {
  const payload = event.payload as Record<string, unknown>;
  const name =
    (typeof payload.name === "string" && payload.name) ||
    (typeof payload.path === "string" && payload.path) ||
    (typeof payload.customer === "string" && payload.customer) ||
    null;
  const artifactType =
    typeof payload.artifact_type === "string" ? payload.artifact_type : null;

  switch (event.event_type) {
    case "task_started":
      return "Started investigation task";
    case "file_opened":
      if (artifactType === "slack") {
        return name ? `Opened Slack thread ${name}` : "Opened Slack thread";
      }
      if (artifactType === "incident") {
        return name ? `Opened incident note ${name}` : "Opened incident note";
      }
      return name
        ? `Opened ${artifactType ?? "file"} ${name}`
        : "Opened a file";
    case "log_viewed":
      return name ? `Viewed log ${name}` : "Viewed a log";
    case "customer_report_viewed":
      return name ? `Viewed customer report · ${name}` : "Viewed customer report";
    case "artifact_viewed":
      return name ? `Viewed ${name}` : "Viewed an artifact";
    case "message_sent":
      return "Sent a message";
    case "ai_message_received":
      return "Received teammate reply";
    case "note_added":
      return "Added a working note";
    case "submission_started":
      return "Started submission";
    case "submission_created":
      return "Submitted investigation";
    default:
      return event.event_type.replaceAll("_", " ");
  }
}
