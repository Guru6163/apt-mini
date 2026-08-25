export type Submission = {
  session_id: string;
  summary: string;
  root_cause: string;
  evidence: string[];
  recommended_actions: string[];
  risk_assessment: string | null;
  created_at: string;
};

export type SubmissionInput = {
  summary: string;
  rootCause: string;
  evidence: string[];
  recommendedActions: string[];
  riskAssessment?: string;
};
