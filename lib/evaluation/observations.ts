import type { EvaluationContext } from "@/lib/evaluation/context";
import type { WorkDemonstratedObservation } from "@/types/evaluation";

type ObservationSource = {
  artifactsViewed: Array<{ path: string; name: string; kind: string; viewedAt: string }>;
  activityEvents: Array<{
    id: string;
    eventType: string;
    createdAt: string;
    description: string;
  }>;
  coworkerInteractions: Array<{ sender: string; content: string; createdAt: string }>;
  managerInteractions: Array<{ sender: string; content: string; createdAt: string }>;
  decisions: Array<{ eventType: string; createdAt: string; description: string }>;
  submission: {
    risks: string;
    validationPlan: string;
    proposedSolution: string;
    confidence: string | null;
  };
};

function basename(path: string) {
  return path.split("/").pop() || path;
}

function countSources(source: ObservationSource) {
  const paths = new Set(source.artifactsViewed.map((a) => a.path));
  return paths.size;
}

function firstDecisionAt(source: ObservationSource): string | null {
  const created = source.decisions.find((d) =>
    ["decision_created", "submission_created"].includes(d.eventType),
  );
  return created?.createdAt ?? null;
}

function artifactsBefore(source: ObservationSource, iso: string) {
  return source.artifactsViewed.filter((a) => a.viewedAt <= iso);
}

/**
 * Build 3–5 capability observations only when concrete activity supports them.
 * Never emits personality praise or unsupported inference.
 */
export function deriveWorkDemonstrated(
  source: ObservationSource,
): WorkDemonstratedObservation[] {
  const observations: WorkDemonstratedObservation[] = [];
  const sourceCount = countSources(source);
  const decisionAt = firstDecisionAt(source);
  const revised = source.decisions.some((d) => d.eventType === "decision_updated");
  const logViews = source.activityEvents.filter((e) => e.eventType === "log_viewed");
  const reportViews = source.activityEvents.filter(
    (e) => e.eventType === "customer_report_viewed",
  );
  const codeOpens = source.artifactsViewed.filter(
    (a) =>
      a.kind === "code" ||
      /\.(ts|tsx|js|jsx)$/i.test(a.path) ||
      a.path.includes("webhook") ||
      a.path.includes("payment"),
  );
  const askedAlex = source.coworkerInteractions.filter((m) => m.sender === "candidate");
  const askedSarah = source.managerInteractions.filter((m) => m.sender === "candidate");
  const sarahRiskAsk = askedSarah.find((m) =>
    /\b(risk|rollout|deploy|trade-?off|production|impact)\b/i.test(m.content),
  );
  const risksWritten = source.submission.risks.trim().length >= 20;
  const validationWritten = source.submission.validationPlan.trim().length >= 20;

  if (decisionAt) {
    const prior = artifactsBefore(source, decisionAt);
    if (prior.length >= 3) {
      const samples = prior.slice(0, 3).map((a) => basename(a.path));
      observations.push({
        observation: `You inspected ${prior.length} independent sources before proposing a fix.`,
        evidence: [
          `Opened ${samples.join(", ")}${prior.length > 3 ? `, and ${prior.length - 3} more` : ""} before the first decision write-up.`,
        ],
      });
    } else if (prior.length >= 1 && logViews.length > 0) {
      observations.push({
        observation: "You investigated available signals before locking a written conclusion.",
        evidence: prior.slice(0, 2).map((a) => `Viewed ${basename(a.path)} prior to decision capture.`),
      });
    }
  } else if (sourceCount >= 3) {
    const samples = source.artifactsViewed.slice(0, 3).map((a) => basename(a.path));
    observations.push({
      observation: `You inspected ${sourceCount} independent sources during the investigation.`,
      evidence: [`Work trace includes ${samples.join(", ")}.`],
    });
  }

  if (logViews.length > 0 && codeOpens.length > 0) {
    const logNames = logViews
      .slice(0, 2)
      .map((e) => e.description.replace(/^Reviewed\s+/i, ""));
    observations.push({
      observation: "You cross-checked runtime logs against source before treating a cause as settled.",
      evidence: [
        `Log activity: ${logNames.join("; ") || "log_viewed events recorded"}.`,
        `Source inspected: ${codeOpens
          .slice(0, 2)
          .map((a) => basename(a.path))
          .join(", ")}.`,
      ],
    });
  } else if (logViews.length > 0 && reportViews.length > 0) {
    observations.push({
      observation: "You correlated production logs with customer-reported symptoms.",
      evidence: [
        `${logViews.length} log inspection event${logViews.length === 1 ? "" : "s"} recorded.`,
        `${reportViews.length} customer report review${reportViews.length === 1 ? "" : "s"} recorded.`,
      ],
    });
  }

  if (revised) {
    observations.push({
      observation: "You revised your hypothesis when the written decision changed.",
      evidence: source.decisions
        .filter((d) => d.eventType === "decision_updated")
        .slice(0, 2)
        .map((d) => d.description || "decision_updated event recorded"),
    });
  }

  if (sarahRiskAsk) {
    observations.push({
      observation: "You asked about operational risk before finalizing the solution.",
      evidence: [
        `Message to Sarah: “${sarahRiskAsk.content.slice(0, 120)}${sarahRiskAsk.content.length > 120 ? "…" : ""}”`,
      ],
    });
  } else if (askedSarah.length > 0 && risksWritten) {
    observations.push({
      observation: "You considered operational risk, not just implementation.",
      evidence: [
        `Messaged Sarah ${askedSarah.length} time${askedSarah.length === 1 ? "" : "s"} during the investigation.`,
        "Risks section in the submitted decision is populated.",
      ],
    });
  } else if (risksWritten && validationWritten) {
    observations.push({
      observation: "You paired a proposed fix with explicit risks and a validation plan.",
      evidence: [
        "Submitted risks section is non-empty.",
        "Submitted validation plan is non-empty.",
      ],
    });
  }

  if (askedAlex.length > 0 && sourceCount >= 2) {
    observations.push({
      observation: "You used teammate input without substituting it for primary investigation.",
      evidence: [
        `Messaged Alex ${askedAlex.length} time${askedAlex.length === 1 ? "" : "s"}.`,
        `Also opened ${sourceCount} distinct artifacts in the work trace.`,
      ],
    });
  }

  if (
    (source.submission.confidence === "low" ||
      source.submission.confidence === "medium") &&
    sourceCount > 0
  ) {
    observations.push({
      observation: `You registered ${source.submission.confidence} confidence instead of overstating certainty.`,
      evidence: [
        `Submission confidence set to ${source.submission.confidence}.`,
        `Work trace covers ${sourceCount} artifact source${sourceCount === 1 ? "" : "s"}.`,
      ],
    });
  }

  // Deduplicate by observation text; keep 3–5 max.
  const seen = new Set<string>();
  const unique: WorkDemonstratedObservation[] = [];
  for (const item of observations) {
    const key = item.observation.toLowerCase();
    if (seen.has(key)) continue;
    if (item.evidence.length === 0) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= 5) break;
  }

  return unique.slice(0, 5);
}

export function deriveWorkDemonstratedFromContext(
  context: EvaluationContext,
): WorkDemonstratedObservation[] {
  return deriveWorkDemonstrated({
    artifactsViewed: context.artifactsViewed,
    activityEvents: context.activityEvents,
    coworkerInteractions: context.coworkerInteractions,
    managerInteractions: context.managerInteractions,
    decisions: context.decisions,
    submission: context.submission,
  });
}
