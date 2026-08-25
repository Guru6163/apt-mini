import { createOpenAIClient, getOpenAIModel } from "@/lib/openai/client";
import { getScenario } from "@/lib/scenarios/northstar";
import { summarizeWorkTrace } from "@/lib/trace/summarize";
import {
  evaluationReportSchema,
  type EvaluationReport,
} from "@/types/evaluation";
import type { Submission } from "@/types/submission";
import type { WorkEvent } from "@/types/work-event";

function buildFallbackReport(
  submission: Submission,
  workEvents: WorkEvent[],
): EvaluationReport {
  const openedWebhookLog = workEvents.some(
    (event) =>
      event.type === "log.inspected" &&
      String(event.payload.fileId) === "payment-webhook-log",
  );
  const openedHandler = workEvents.some(
    (event) =>
      event.type === "file.opened" &&
      String(event.payload.fileId) === "webhook-handler",
  );
  const viewedReports = workEvents.filter(
    (event) => event.type === "report.viewed",
  ).length;

  const investigationQuality =
    openedWebhookLog && openedHandler && viewedReports >= 2
      ? "high"
      : openedWebhookLog || viewedReports >= 1
        ? "medium"
        : "low";

  return {
    overallSummary:
      "Evaluation generated in offline mode because OpenAI is not configured. This report is based on trace heuristics only.",
    strengths: [
      submission.summary ? "Provided a structured submission." : "Participated in the simulation.",
      openedWebhookLog
        ? "Inspected payment webhook logs."
        : "Engaged with the workplace environment.",
    ],
    gaps: [
      !openedHandler
        ? "Did not inspect the webhook handler implementation."
        : "Offline mode limits deeper reasoning.",
      !openedWebhookLog
        ? "Did not inspect production webhook logs."
        : "Manual review recommended once AI evaluation is enabled.",
    ],
    evidenceUsed: submission.evidence,
    investigationQuality,
    communicationQuality:
      workEvents.some((event) => event.type.startsWith("chat."))
        ? "medium"
        : "low",
    decisionQuality: submission.root_cause ? "medium" : "low",
    aiCollaborationQuality:
      workEvents.filter((event) => event.type.startsWith("chat.")).length >= 2
        ? "medium"
        : "low",
    capabilitySignals: [
      {
        signal: "Incident investigation thoroughness",
        confidence: investigationQuality,
        supportingEvents: workEvents
          .slice(0, 5)
          .map((event) => `${event.type}:${JSON.stringify(event.payload)}`),
      },
    ],
    recommendedHireSignal:
      investigationQuality === "high" ? "lean_yes" : "lean_no",
  };
}

export async function generateEvaluationReport(options: {
  scenarioId: string;
  submission: Submission;
  workEvents: WorkEvent[];
}): Promise<{ report: EvaluationReport; model: string }> {
  const scenario = getScenario(options.scenarioId);
  const openai = createOpenAIClient();

  if (!scenario) {
    throw new Error("Scenario not found.");
  }

  if (!openai) {
    return {
      report: buildFallbackReport(options.submission, options.workEvents),
      model: "offline-heuristic",
    };
  }

  const model = getOpenAIModel();

  const response = await openai.chat.completions.create({
    model,
    temperature: 0.2,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "capability_report",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            overallSummary: { type: "string" },
            strengths: { type: "array", items: { type: "string" } },
            gaps: { type: "array", items: { type: "string" } },
            evidenceUsed: { type: "array", items: { type: "string" } },
            investigationQuality: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            communicationQuality: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            decisionQuality: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            aiCollaborationQuality: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
            capabilitySignals: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  signal: { type: "string" },
                  confidence: {
                    type: "string",
                    enum: ["low", "medium", "high"],
                  },
                  supportingEvents: {
                    type: "array",
                    items: { type: "string" },
                  },
                },
                required: ["signal", "confidence", "supportingEvents"],
              },
            },
            recommendedHireSignal: {
              type: "string",
              enum: ["no", "lean_no", "lean_yes", "yes"],
            },
          },
          required: [
            "overallSummary",
            "strengths",
            "gaps",
            "evidenceUsed",
            "investigationQuality",
            "communicationQuality",
            "decisionQuality",
            "aiCollaborationQuality",
            "capabilitySignals",
            "recommendedHireSignal",
          ],
        },
      },
    },
    messages: [
      {
        role: "system",
        content: `You are Apt's capability evaluator. Turn a candidate's work trace and submission into evidence of how they work.

Ground truth (hidden from candidate, use for assessment):
${scenario.knowledge.groundTruth}

Evaluate based on:
- what they investigated
- quality of evidence used
- communication and collaboration
- decision quality in their submission
- whether they adapted when new information appeared

Be fair, specific, and cite supporting events from the trace.`,
      },
      {
        role: "user",
        content: `Work trace:
${summarizeWorkTrace(options.workEvents)}

Submission:
Summary: ${options.submission.summary}
Root cause: ${options.submission.root_cause}
Evidence: ${options.submission.evidence.join("; ")}
Recommended actions: ${options.submission.recommended_actions.join("; ")}
Risk assessment: ${options.submission.risk_assessment ?? "None provided"}`,
      },
    ],
  });

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new Error("Evaluation response was empty.");
  }

  const report = evaluationReportSchema.parse(JSON.parse(content));

  return { report, model };
}
