import { z } from "zod";

export const qualityRatingSchema = z.enum(["low", "medium", "high"]);

export const hireSignalSchema = z.enum([
  "no",
  "lean_no",
  "lean_yes",
  "yes",
]);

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
