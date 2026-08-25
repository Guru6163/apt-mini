import "server-only";

import {
  describeActivityEvent,
  eventTimestamp,
  isTimelineEvent,
  type ActivityEventRow,
} from "@/lib/activity/describe";
import { getDecision, type DecisionRecord } from "@/lib/decision/save";
import { getWorkspaceEvaluation } from "@/lib/evaluation/evaluate";
import { createClient } from "@/lib/supabase/server";
import {
  averageScore,
  DIMENSION_KEYS,
  type AptEvaluationReport,
  type WorkDemonstratedObservation,
} from "@/types/evaluation";
import type { Tables } from "@/types/database";
import { deriveWorkDemonstrated } from "@/lib/evaluation/observations";

export type ReportTimelineItem = {
  id: string;
  at: string;
  description: string;
};

export type ReportPageData = {
  workspaceId: string;
  report: AptEvaluationReport;
  overallScore: number;
  model: string;
  evidenceFromWork: string[];
  workDemonstrated: WorkDemonstratedObservation[];
  timeline: ReportTimelineItem[];
  decision: DecisionRecord | null;
  evaluatedAt: string;
};

function dedupeClaims(claims: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const claim of claims) {
    const cleaned = claim.replace(/\s+/g, " ").trim();
    if (cleaned.length < 8) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

/**
 * Prefer evaluator evidence that reads like observed work,
 * then fall back to strengths / dimension bullets.
 */
export function collectEvidenceFromWork(
  report: AptEvaluationReport,
  evidenceRows: Tables<"evaluation_evidence">[],
): string[] {
  const fromRows = evidenceRows
    .filter((row) => row.confidence !== "low" || row.signal)
    .map((row) => row.claim);

  const fromDimensions = DIMENSION_KEYS.flatMap(
    (key) => report.dimensions[key].evidence,
  );

  const merged = dedupeClaims([
    ...fromRows,
    ...report.strengths,
    ...fromDimensions,
  ]);

  // Prefer sentence-like evidence (contains a verb-ish space + length).
  const ranked = [...merged].sort((a, b) => {
    const score = (value: string) => {
      let points = Math.min(value.length, 120);
      if (/[.!]/.test(value)) points += 20;
      if (/\b(inspected|opened|asked|changed|reviewed|updated|identified)\b/i.test(value)) {
        points += 40;
      }
      return points;
    };
    return score(b) - score(a);
  });

  return ranked.slice(0, 10);
}

export async function loadReportPageData(
  workspaceId: string,
): Promise<ReportPageData | null> {
  const evaluation = await getWorkspaceEvaluation(workspaceId);
  if (!evaluation) return null;

  const supabase = await createClient();
  const [{ data: events }, { data: messages }, { data: agents }, decision] =
    await Promise.all([
      supabase
        .from("activity_events")
        .select("*")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: true }),
      supabase
        .from("messages")
        .select("id, agent_id, sender, content, created_at")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: true }),
      supabase.from("agents").select("id, slug, agent_kind, display_name"),
      getDecision(workspaceId),
    ]);

  const agentById = new Map(
    (agents ?? []).map((agent) => [agent.id, agent] as const),
  );

  const timeline = ((events ?? []) as ActivityEventRow[])
    .filter(isTimelineEvent)
    .map((event) => ({
      id: event.id,
      at: eventTimestamp(event),
      description: describeActivityEvent(event),
    }));

  const scores = DIMENSION_KEYS.map(
    (key) => evaluation.report.dimensions[key].score,
  );

  const artifactViewEvents = ((events ?? []) as ActivityEventRow[]).filter(
    (event) =>
      [
        "file_opened",
        "log_viewed",
        "customer_report_viewed",
        "artifact_viewed",
      ].includes(event.event_type) && event.artifact_id,
  );

  const artifactIds = [
    ...new Set(
      artifactViewEvents
        .map((event) => event.artifact_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const { data: artifacts } =
    artifactIds.length > 0
      ? await supabase
          .from("artifacts")
          .select("id, name, path, kind")
          .in("id", artifactIds)
      : { data: [] as Array<{ id: string; name: string; path: string; kind: string }> };

  const artifactById = new Map(
    (artifacts ?? []).map((artifact) => [artifact.id, artifact] as const),
  );

  const seenArtifact = new Set<string>();
  const artifactsViewed = [];
  for (const event of artifactViewEvents) {
    if (!event.artifact_id || seenArtifact.has(event.artifact_id)) continue;
    const artifact = artifactById.get(event.artifact_id);
    if (!artifact) continue;
    seenArtifact.add(event.artifact_id);
    artifactsViewed.push({
      path: artifact.path,
      name: artifact.name,
      kind: artifact.kind,
      viewedAt: event.created_at,
    });
  }

  const enrichedMessages = (messages ?? []).map((message) => {
    const agent = agentById.get(message.agent_id);
    return {
      sender: message.sender,
      content: message.content,
      createdAt: message.created_at,
      slug: agent?.slug ?? "",
      kind: agent?.agent_kind ?? "",
    };
  });

  const workDemonstrated =
    evaluation.report.workDemonstrated.length > 0
      ? evaluation.report.workDemonstrated
      : deriveWorkDemonstrated({
          artifactsViewed,
          activityEvents: ((events ?? []) as ActivityEventRow[]).map(
            (event) => ({
              id: event.id,
              eventType: event.event_type,
              createdAt: event.created_at,
              description: describeActivityEvent(event),
            }),
          ),
          coworkerInteractions: enrichedMessages
            .filter((message) => message.slug === "alex" || message.kind === "coworker")
            .map(({ sender, content, createdAt }) => ({
              sender,
              content,
              createdAt,
            })),
          managerInteractions: enrichedMessages
            .filter((message) => message.slug === "sarah" || message.kind === "manager")
            .map(({ sender, content, createdAt }) => ({
              sender,
              content,
              createdAt,
            })),
          decisions: ((events ?? []) as ActivityEventRow[])
            .filter((event) =>
              [
                "decision_created",
                "decision_updated",
                "submission_started",
                "submission_created",
              ].includes(event.event_type),
            )
            .map((event) => ({
              eventType: event.event_type,
              createdAt: event.created_at,
              description: describeActivityEvent(event),
            })),
          submission: {
            risks: decision?.draft.risks ?? "",
            validationPlan: decision?.draft.validationPlan ?? "",
            proposedSolution: decision?.draft.proposedSolution ?? "",
            confidence: decision?.draft.confidence ?? null,
          },
        });

  return {
    workspaceId,
    report: evaluation.report,
    overallScore: averageScore(scores),
    model: evaluation.evaluation.model,
    evidenceFromWork: collectEvidenceFromWork(
      evaluation.report,
      evaluation.evidence,
    ),
    workDemonstrated: workDemonstrated.slice(0, 5),
    timeline,
    decision,
    evaluatedAt: evaluation.evaluation.created_at,
  };
}
