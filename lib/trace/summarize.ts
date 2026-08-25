import type { WorkEvent } from "@/types/work-event";

const EVENT_LABELS: Record<string, string> = {
  "session.started": "Session started",
  "intro.completed": "Completed company introduction",
  "file.opened": "Opened file",
  "log.inspected": "Inspected log",
  "report.viewed": "Viewed customer report",
  "note.added": "Added note",
  "chat.alex": "Messaged Alex",
  "chat.sarah": "Messaged Sarah",
  "submission.started": "Started submission",
  "submission.completed": "Submitted investigation",
};

export function describeWorkEvent(event: WorkEvent): string {
  const label = EVENT_LABELS[event.type] ?? event.type;
  const payload = event.payload;

  switch (event.type) {
    case "file.opened":
    case "log.inspected":
      return `${label}: ${String(payload.path ?? payload.fileId ?? "unknown")}`;
    case "report.viewed":
      return `${label}: ${String(payload.customer ?? payload.reportId ?? "unknown")}`;
    case "note.added":
      return `${label}`;
    case "chat.alex":
    case "chat.sarah":
      return `${label}`;
    default:
      return label;
  }
}

export function summarizeWorkTrace(events: WorkEvent[]): string {
  if (events.length === 0) {
    return "No work events recorded yet.";
  }

  return events
    .map((event) => {
      const timestamp = new Date(event.created_at).toISOString();
      return `[${timestamp}] ${describeWorkEvent(event)}`;
    })
    .join("\n");
}

export function getTraceStats(events: WorkEvent[]) {
  const filesOpened = events.filter((event) => event.type === "file.opened").length;
  const logsInspected = events.filter((event) => event.type === "log.inspected").length;
  const reportsViewed = events.filter((event) => event.type === "report.viewed").length;
  const alexMessages = events.filter((event) => event.type === "chat.alex").length;
  const sarahMessages = events.filter((event) => event.type === "chat.sarah").length;
  const notesAdded = events.filter((event) => event.type === "note.added").length;

  return {
    filesOpened,
    logsInspected,
    reportsViewed,
    alexMessages,
    sarahMessages,
    notesAdded,
    totalEvents: events.length,
  };
}
