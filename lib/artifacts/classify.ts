import type { WorkplaceArtifact } from "@/lib/scenarios/northstar/types";
import type { z } from "zod";
import { clientActivityEventTypeSchema } from "@/lib/activity/client-types";

export type InvestigationCategory =
  | "source"
  | "logs"
  | "reports"
  | "slack"
  | "incidents";

export type ArtifactDisplayType =
  | "code"
  | "doc"
  | "log"
  | "report"
  | "slack"
  | "incident";

export type ClientViewEventType = z.infer<typeof clientActivityEventTypeSchema>;

export function getInvestigationCategory(
  artifact: WorkplaceArtifact,
): InvestigationCategory {
  const path = artifact.path.toLowerCase();

  if (artifact.kind === "log" || path.includes("/logs/") || path.startsWith("logs/")) {
    return "logs";
  }

  if (artifact.kind === "report" || path.includes("/reports/")) {
    return "reports";
  }

  if (path.includes("/slack/") || path.includes("slack-")) {
    return "slack";
  }

  if (
    path.includes("/notes/") ||
    path.includes("incident-") ||
    path.includes("prior-incident")
  ) {
    return "incidents";
  }

  return "source";
}

export function getArtifactDisplayType(
  artifact: WorkplaceArtifact,
): ArtifactDisplayType {
  const category = getInvestigationCategory(artifact);

  if (category === "slack") return "slack";
  if (category === "incidents") return "incident";
  if (category === "logs") return "log";
  if (category === "reports") return "report";
  if (artifact.kind === "code" || /\.(ts|tsx|js|jsx|py|go|rs)$/i.test(artifact.path)) {
    return "code";
  }

  return "doc";
}

export function eventTypeForArtifact(
  artifact: WorkplaceArtifact,
): ClientViewEventType {
  const category = getInvestigationCategory(artifact);

  if (category === "logs") return "log_viewed";
  if (category === "reports") return "customer_report_viewed";
  return "file_opened";
}

export function languageFromPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();

  switch (ext) {
    case "ts":
    case "tsx":
      return "TypeScript";
    case "js":
    case "jsx":
      return "JavaScript";
    case "md":
      return "Markdown";
    case "log":
      return "Log";
    case "json":
      return "JSON";
    case "sql":
      return "SQL";
    default:
      return "Text";
  }
}

export function groupArtifacts(artifacts: WorkplaceArtifact[]) {
  const groups: Record<InvestigationCategory, WorkplaceArtifact[]> = {
    source: [],
    logs: [],
    reports: [],
    slack: [],
    incidents: [],
  };

  for (const artifact of artifacts) {
    groups[getInvestigationCategory(artifact)].push(artifact);
  }

  return groups;
}
