import type { WorkEventInput, WorkEventType } from "@/types/work-event";
import { WORK_EVENT_TYPES } from "@/types/work-event";

export function isWorkEventType(value: string): value is WorkEventType {
  return WORK_EVENT_TYPES.includes(value as WorkEventType);
}

export async function emitWorkEvent(
  sessionId: string,
  input: WorkEventInput,
): Promise<void> {
  await fetch(`/api/sessions/${sessionId}/events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
}

export function workEventFromFileOpen(file: {
  id: string;
  path: string;
  kind: string;
}) {
  const type: WorkEventType =
    file.kind === "log" ? "log.inspected" : "file.opened";

  return {
    type,
    payload: {
      fileId: file.id,
      path: file.path,
      kind: file.kind,
    },
  } satisfies WorkEventInput;
}

export function workEventFromReportView(report: {
  id: string;
  customer: string;
}) {
  return {
    type: "report.viewed" as const,
    payload: {
      reportId: report.id,
      customer: report.customer,
    },
  } satisfies WorkEventInput;
}
