import "server-only";

import type { EvaluationContext } from "@/lib/evaluation/context";
import { deriveWorkDemonstratedFromContext } from "@/lib/evaluation/observations";
import {
  aptEvaluationReportSchema,
  type AptEvaluationReport,
  type DimensionResult,
} from "@/types/evaluation";

function dim(
  score: number,
  explanation: string,
  evidence: string[],
  uncertainty: string | null = null,
): DimensionResult {
  return { score, explanation, evidence, uncertainty };
}

function pathHit(context: EvaluationContext, needle: string) {
  const lower = needle.toLowerCase();
  return context.artifactsViewed.some(
    (artifact) =>
      artifact.path.toLowerCase().includes(lower) ||
      artifact.name.toLowerCase().includes(lower),
  );
}

function eventHit(context: EvaluationContext, type: string) {
  return context.activityEvents.some((event) => event.eventType === type);
}

function textBlob(context: EvaluationContext) {
  return [
    context.submission.problemStatement,
    context.submission.rootCause,
    context.submission.proposedSolution,
    context.submission.risks,
    context.submission.validationPlan,
  ]
    .join("\n")
    .toLowerCase();
}

/**
 * Deterministic offline evaluation for tests / missing API key.
 * Uses only observed activity + submission text — never invents actions.
 */
export function buildFallbackEvaluation(
  context: EvaluationContext,
): AptEvaluationReport {
  const openedWebhook = pathHit(context, "webhook");
  const openedPaymentService = pathHit(context, "paymentservice");
  const openedInvoice = pathHit(context, "invoice");
  const reviewedLogs = eventHit(context, "log_viewed") || pathHit(context, "log");
  const reviewedReports = eventHit(context, "customer_report_viewed");
  const askedAlex = context.coworkerInteractions.some(
    (message) => message.sender === "candidate",
  );
  const askedSarah = context.managerInteractions.some(
    (message) => message.sender === "candidate",
  );
  const revisedDecision = context.decisions.some(
    (decision) => decision.eventType === "decision_updated",
  );
  const decisionSaves = context.decisions.filter((decision) =>
    ["decision_created", "decision_updated"].includes(decision.eventType),
  ).length;

  const blob = textBlob(context);
  const mentionsOrdering =
    /\b(order|out[- ]of[- ]order|late|stale|timestamp|sequenc)/i.test(blob);
  const mentionsOverwrite =
    /\b(overwrite|last[- ]write|race|failed.*(after|over).*success)/i.test(
      blob,
    );
  const mentionsRisk =
    context.submission.risks.trim().length >= 20 ||
    /\b(risk|rollout|trade[- ]?off)/i.test(blob);
  const mentionsUncertainty =
    context.submission.confidence === "low" ||
    context.submission.confidence === "medium" ||
    /\b(uncertain|not sure|hypothesis|possible|might)\b/i.test(blob);

  const rootAligned =
    mentionsOrdering || mentionsOverwrite
      ? openedWebhook && reviewedLogs
        ? 78
        : 55
      : openedWebhook || reviewedLogs
        ? 35
        : 18;

  const investigationScore = Math.min(
    95,
    (reviewedLogs ? 22 : 0) +
      (openedWebhook ? 22 : 0) +
      (reviewedReports ? 14 : 0) +
      (openedPaymentService || openedInvoice ? 12 : 0) +
      (context.artifactsViewed.length >= 4 ? 12 : context.artifactsViewed.length * 2) +
      (askedAlex ? 6 : 0),
  );

  const problemSolvingScore = Math.min(
    92,
    Math.round(rootAligned * 0.7 + investigationScore * 0.3),
  );

  const technicalJudgmentScore = Math.min(
    90,
    (mentionsOrdering || mentionsOverwrite ? 40 : 10) +
      (openedWebhook ? 20 : 0) +
      (mentionsRisk ? 15 : 0) +
      (context.submission.validationPlan.trim().length >= 40 ? 15 : 5),
  );

  const communicationScore = Math.min(
    88,
    (context.submission.problemStatement.trim().length >= 40 ? 20 : 8) +
      (askedAlex ? 18 : 0) +
      (askedSarah ? 22 : 0) +
      (context.submission.rootCause.trim().length >= 40 ? 15 : 5) +
      (mentionsUncertainty ? 10 : 0),
  );

  const adaptabilityScore = Math.min(
    90,
    (revisedDecision ? 35 : 8) +
      (decisionSaves >= 2 ? 15 : 0) +
      (askedSarah ? 15 : 0) +
      (context.artifactsViewed.length >= 3 ? 15 : 5) +
      (mentionsUncertainty ? 12 : 0),
  );

  const executionScore = Math.min(
    90,
    (context.submission.proposedSolution.trim().length >= 40 ? 25 : 8) +
      (context.submission.validationPlan.trim().length >= 40 ? 25 : 8) +
      (mentionsRisk ? 20 : 5) +
      (context.submission.confidence ? 10 : 0) +
      (rootAligned >= 55 ? 15 : 0),
  );

  const insufficientInvestigation =
    context.artifactsViewed.length < 2
      ? "Fewer than two artifacts were viewed; investigation depth is under-evidenced."
      : null;

  const report = {
    overallSummary:
      "Offline heuristic evaluation (OpenAI not configured). Scores are derived only from recorded activity_events, messages, and the submitted decision — no fabricated work.",
    processQualitySummary: revisedDecision
      ? "The work trace shows revision of the written decision after investigation activity."
      : "Process quality is inferred from artifacts opened and teammate messages in the work trace.",
    answerQualitySummary: mentionsOrdering || mentionsOverwrite
      ? "The written answer engages ordering/staleness themes present in the ground truth."
      : "The written answer does not clearly engage the out-of-order webhook failure mode; treat alignment as uncertain.",
    dimensions: {
      problemSolving: dim(
        problemSolvingScore,
        mentionsOrdering || mentionsOverwrite
          ? "Submission engages a plausible causal mechanism related to event ordering or overwrite."
          : "Limited evidence that the candidate formed a grounded causal model from the trace.",
        [
          ...(openedWebhook ? ["Opened webhook-related source"] : []),
          ...(reviewedLogs ? ["Reviewed payment/log artifacts"] : []),
          `Root cause length ${context.submission.rootCause.trim().length} chars`,
        ],
        insufficientInvestigation,
      ),
      technicalJudgment: dim(
        technicalJudgmentScore,
        mentionsRisk
          ? "Mentions risks or trade-offs alongside a technical diagnosis."
          : "Technical judgment is weakly evidenced in risks/validation sections.",
        [
          ...(openedWebhook ? ["Inspected webhook implementation path"] : []),
          ...(mentionsRisk ? ["Risks section populated"] : []),
          ...(context.submission.validationPlan.trim()
            ? ["Validation plan provided"]
            : []),
        ],
        openedWebhook
          ? null
          : "Webhook handler source was not opened; technical judgment of the fix site is uncertain.",
      ),
      investigation: dim(
        investigationScore,
        `Recorded ${context.artifactsViewed.length} unique artifact view(s) and ${context.activityEvents.length} activity event(s).`,
        context.artifactsViewed.slice(0, 5).map(
          (artifact) => `Viewed ${artifact.path}`,
        ),
        insufficientInvestigation,
      ),
      communication: dim(
        communicationScore,
        askedAlex || askedSarah
          ? "Candidate communicated with teammates during the investigation."
          : "Little teammate communication recorded; written submission carries most communication signal.",
        [
          ...(askedAlex ? ["Messaged Alex (coworker)"] : []),
          ...(askedSarah ? ["Messaged Sarah (manager)"] : []),
          "Submission includes structured write-up sections",
        ],
        askedAlex || askedSarah
          ? null
          : "No coworker/manager messages recorded; collaboration communication is under-evidenced.",
      ),
      adaptability: dim(
        adaptabilityScore,
        revisedDecision
          ? "Decision draft was revised after earlier capture — evidence of updating thinking."
          : "No decision_updated events; adaptability must be inferred weakly from investigation breadth.",
        [
          ...(revisedDecision ? ["decision_updated event present"] : []),
          `Decision-related events: ${decisionSaves}`,
          ...(mentionsUncertainty
            ? ["Expressed uncertainty or moderate confidence"]
            : []),
        ],
        revisedDecision
          ? null
          : "No recorded revision of the decision draft; hypothesis change is not evidenced.",
      ),
      execution: dim(
        executionScore,
        "Execution judged from proposed solution, validation plan, and risk awareness in the submission.",
        [
          ...(context.submission.proposedSolution.trim()
            ? ["Proposed solution provided"]
            : []),
          ...(context.submission.validationPlan.trim()
            ? ["Validation plan provided"]
            : []),
          ...(mentionsRisk ? ["Risks identified"] : []),
        ],
        context.submission.proposedSolution.trim().length < 40
          ? "Proposed solution is thin; execution quality is uncertain."
          : null,
      ),
    },
    workDemonstrated: deriveWorkDemonstratedFromContext(context),
    strengths: [
      ...(reviewedLogs ? ["Inspected production logs"] : []),
      ...(openedWebhook ? ["Opened webhook-related code"] : []),
      ...(askedSarah ? ["Engaged manager on the investigation"] : []),
      ...(mentionsRisk ? ["Called out risks"] : []),
      "Completed a structured decision submission",
    ].slice(0, 5),
    gaps: [
      ...(!openedWebhook ? ["Did not open webhook handler source"] : []),
      ...(!reviewedLogs ? ["Did not review payment logs"] : []),
      ...(!mentionsOrdering && !mentionsOverwrite
        ? ["Written root cause does not clearly engage event ordering"]
        : []),
      ...(!revisedDecision
        ? ["No recorded revision of the decision draft"]
        : []),
    ].slice(0, 5),
    recommendedHireSignal:
      average([
        problemSolvingScore,
        technicalJudgmentScore,
        investigationScore,
        communicationScore,
        adaptabilityScore,
        executionScore,
      ]) >= 70
        ? ("lean_yes" as const)
        : average([
              problemSolvingScore,
              technicalJudgmentScore,
              investigationScore,
            ]) >= 50
          ? ("lean_no" as const)
          : ("no" as const),
  };

  return aptEvaluationReportSchema.parse(report);
}

function average(scores: number[]) {
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
