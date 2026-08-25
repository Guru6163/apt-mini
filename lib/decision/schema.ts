import { z } from "zod";

export const confidenceSchema = z.enum(["low", "medium", "high"]);

export const decisionDraftSchema = z.object({
  problemStatement: z.string(),
  rootCause: z.string(),
  proposedSolution: z.string(),
  risks: z.string(),
  validationPlan: z.string(),
  confidence: confidenceSchema.nullable(),
});

export const decisionSubmitSchema = z.object({
  problemStatement: z.string().trim().min(20, "Problem statement is too short."),
  rootCause: z.string().trim().min(20, "Root cause is too short."),
  proposedSolution: z.string().trim().min(20, "Proposed solution is too short."),
  risks: z.string().trim().min(10, "Risks section is too short."),
  validationPlan: z.string().trim().min(20, "Validation plan is too short."),
  confidence: confidenceSchema,
});

export type DecisionDraft = z.infer<typeof decisionDraftSchema>;
export type DecisionConfidence = z.infer<typeof confidenceSchema>;

export const emptyDecisionDraft = (): DecisionDraft => ({
  problemStatement: "",
  rootCause: "",
  proposedSolution: "",
  risks: "",
  validationPlan: "",
  confidence: null,
});

export function filledDecisionFields(draft: DecisionDraft): string[] {
  const fields: Array<[keyof DecisionDraft, string | null]> = [
    ["problemStatement", draft.problemStatement],
    ["rootCause", draft.rootCause],
    ["proposedSolution", draft.proposedSolution],
    ["risks", draft.risks],
    ["validationPlan", draft.validationPlan],
    ["confidence", draft.confidence],
  ];

  return fields
    .filter(([, value]) => typeof value === "string" && value.trim().length > 0)
    .map(([key]) => key);
}

export function changedDecisionFields(
  previous: DecisionDraft,
  next: DecisionDraft,
): string[] {
  const keys: Array<keyof DecisionDraft> = [
    "problemStatement",
    "rootCause",
    "proposedSolution",
    "risks",
    "validationPlan",
    "confidence",
  ];

  return keys.filter((key) => {
    const before = previous[key];
    const after = next[key];
    const normalize = (value: string | null) =>
      typeof value === "string" ? value.trim() : value;
    return normalize(before) !== normalize(after);
  });
}
