import { z } from "zod";

export const hireSignalSchema = z.enum([
  "no",
  "lean_no",
  "lean_yes",
  "yes",
]);

export const qualityRatingSchema = z.enum(["low", "medium", "high"]);

export const evaluationDimensionKeySchema = z.enum([
  "problemSolving",
  "technicalJudgment",
  "investigation",
  "communication",
  "adaptability",
  "execution",
]);

export type EvaluationDimensionKey = z.infer<
  typeof evaluationDimensionKeySchema
>;

export const DIMENSION_LABELS: Record<EvaluationDimensionKey, string> = {
  problemSolving: "Problem Solving",
  technicalJudgment: "Technical Judgment",
  investigation: "Investigation",
  communication: "Communication",
  adaptability: "Adaptability",
  execution: "Execution",
};

export const DIMENSION_KEYS = evaluationDimensionKeySchema.options;

/** One scored capability dimension with evidence and optional uncertainty. */
export const dimensionResultSchema = z.object({
  score: z.number().int().min(0).max(100),
  explanation: z.string().trim().min(1).max(800),
  evidence: z.array(z.string().trim().min(1).max(400)).max(8),
  /** Non-null when evidence is insufficient to support a confident score. */
  uncertainty: z.string().trim().min(1).max(400).nullable(),
});

export type DimensionResult = z.infer<typeof dimensionResultSchema>;

/** Evidence-backed capability observation (not personality praise). */
export const workDemonstratedObservationSchema = z.object({
  observation: z
    .string()
    .trim()
    .min(1)
    .max(220)
    .describe(
      "Concise observation of demonstrated work behavior, e.g. 'You inspected three independent sources before proposing a fix.'",
    ),
  evidence: z
    .array(z.string().trim().min(1).max(300))
    .min(1)
    .max(4)
    .describe("Concrete activity/submission citations that justify the observation"),
});

export type WorkDemonstratedObservation = z.infer<
  typeof workDemonstratedObservationSchema
>;

export const aptEvaluationReportSchema = z.object({
  overallSummary: z.string().trim().min(1).max(2000),
  processQualitySummary: z
    .string()
    .trim()
    .min(1)
    .max(1200)
    .describe("Quality of how they investigated — independent of final answer"),
  answerQualitySummary: z
    .string()
    .trim()
    .min(1)
    .max(1200)
    .describe("Quality of the final written decision — independent of process"),
  dimensions: z.object({
    problemSolving: dimensionResultSchema,
    technicalJudgment: dimensionResultSchema,
    investigation: dimensionResultSchema,
    communication: dimensionResultSchema,
    adaptability: dimensionResultSchema,
    execution: dimensionResultSchema,
  }),
  workDemonstrated: z
    .array(workDemonstratedObservationSchema)
    .max(5)
    .default([])
    .describe(
      "3–5 capability observations, each backed by real activity evidence. No generic praise.",
    ),
  strengths: z.array(z.string().trim().min(1).max(300)).max(8),
  gaps: z.array(z.string().trim().min(1).max(300)).max(8),
  recommendedHireSignal: hireSignalSchema,
});

export type AptEvaluationReport = z.infer<typeof aptEvaluationReportSchema>;

/** OpenAI strict JSON Schema matching aptEvaluationReportSchema. */
export const aptEvaluationJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    overallSummary: { type: "string" },
    processQualitySummary: { type: "string" },
    answerQualitySummary: { type: "string" },
    dimensions: {
      type: "object",
      additionalProperties: false,
      properties: {
        problemSolving: dimensionJsonSchema(),
        technicalJudgment: dimensionJsonSchema(),
        investigation: dimensionJsonSchema(),
        communication: dimensionJsonSchema(),
        adaptability: dimensionJsonSchema(),
        execution: dimensionJsonSchema(),
      },
      required: [
        "problemSolving",
        "technicalJudgment",
        "investigation",
        "communication",
        "adaptability",
        "execution",
      ],
    },
    strengths: { type: "array", items: { type: "string" } },
    gaps: { type: "array", items: { type: "string" } },
    workDemonstrated: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          observation: { type: "string" },
          evidence: { type: "array", items: { type: "string" } },
        },
        required: ["observation", "evidence"],
      },
    },
    recommendedHireSignal: {
      type: "string",
      enum: ["no", "lean_no", "lean_yes", "yes"],
    },
  },
  required: [
    "overallSummary",
    "processQualitySummary",
    "answerQualitySummary",
    "dimensions",
    "workDemonstrated",
    "strengths",
    "gaps",
    "recommendedHireSignal",
  ],
} as const;

function dimensionJsonSchema() {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      score: { type: "integer", minimum: 0, maximum: 100 },
      explanation: { type: "string" },
      evidence: { type: "array", items: { type: "string" } },
      uncertainty: { type: ["string", "null"] },
    },
    required: ["score", "explanation", "evidence", "uncertainty"],
  } as const;
}

export function scoreToQualityRating(
  score: number,
): z.infer<typeof qualityRatingSchema> {
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export function averageScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  return Math.round(
    scores.reduce((sum, score) => sum + score, 0) / scores.length,
  );
}

/* -------------------------------------------------------------------------- */
/* Legacy Phase-1 report (sessions / work_events) — kept for old routes        */
/* -------------------------------------------------------------------------- */

export const evaluationReportSchema = z.object({
  overallSummary: z.string(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  evidenceUsed: z.array(z.string()),
  investigationQuality: qualityRatingSchema,
  communicationQuality: qualityRatingSchema,
  decisionQuality: qualityRatingSchema,
  aiCollaborationQuality: qualityRatingSchema,
  capabilitySignals: z.array(
    z.object({
      signal: z.string(),
      confidence: qualityRatingSchema,
      supportingEvents: z.array(z.string()),
    }),
  ),
  recommendedHireSignal: hireSignalSchema,
});

export type EvaluationReport = z.infer<typeof evaluationReportSchema>;

export type Evaluation = {
  session_id: string;
  report: EvaluationReport;
  model: string;
  created_at: string;
};
