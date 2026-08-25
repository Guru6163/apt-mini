export const WORK_EVENT_TYPES = [
  "session.started",
  "intro.completed",
  "file.opened",
  "log.inspected",
  "report.viewed",
  "note.added",
  "chat.alex",
  "chat.sarah",
  "submission.started",
  "submission.completed",
] as const;

export type WorkEventType = (typeof WORK_EVENT_TYPES)[number];

export type WorkEvent = {
  id: string;
  session_id: string;
  type: WorkEventType;
  payload: Record<string, unknown>;
  created_at: string;
};

export type WorkEventInput = {
  type: WorkEventType;
  payload?: Record<string, unknown>;
};
