/**
 * Candidate-facing scenario fields only.
 * Never include ground truth, personas, or other evaluator secrets.
 */
export type PublicScenario = {
  id: string;
  company: string;
  role: string;
  team: string;
  title: string;
  incident: string;
  timeLimitMinutes: number;
};

export type ScenarioFile = {
  id: string;
  name: string;
  path: string;
  kind: "doc" | "log" | "code" | "report";
  description: string;
  content: string;
};

export type CustomerReport = {
  id: string;
  customer: string;
  plan: string;
  subject: string;
  reportedAt: string;
  severity: "low" | "medium" | "high";
  body: string;
  invoiceId: string;
  amount: string;
};

export type Scenario = PublicScenario & {
  briefing: {
    headline: string;
    paragraphs: string[];
    expectations: string[];
  };
  files: ScenarioFile[];
  customerReports: CustomerReport[];
  knowledge: {
    groundTruth: string;
    alexPersona: string;
    sarahPersona: string;
  };
};

export function toPublicScenario(scenario: Scenario): PublicScenario {
  return {
    id: scenario.id,
    company: scenario.company,
    role: scenario.role,
    team: scenario.team,
    title: scenario.title,
    incident: scenario.incident,
    timeLimitMinutes: scenario.timeLimitMinutes,
  };
}
