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

export type Scenario = {
  id: string;
  company: string;
  role: string;
  team: string;
  title: string;
  incident: string;
  timeLimitMinutes: number;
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
