import type { Scenario } from "@/types/scenario";
import { customerReports } from "./customer-reports";
import { files } from "./files";
import { briefing, knowledge } from "./briefing";

export const northstarScenario: Scenario = {
  id: "northstar-invoice-incident",
  company: "Northstar",
  role: "Software Engineer",
  team: "Payments",
  title: "Invoice status mismatch investigation",
  incident:
    "Several customers reported that invoices are sometimes marked as paid even though the payment provider rejected the transaction.",
  timeLimitMinutes: 45,
  briefing,
  files,
  customerReports,
  knowledge,
};

export function getScenario(scenarioIdOrSlug: string): Scenario | null {
  if (
    scenarioIdOrSlug === northstarScenario.id ||
    scenarioIdOrSlug === "northstar-invoice-incident"
  ) {
    return northstarScenario;
  }

  return null;
}

export function getScenarioFile(scenario: Scenario, fileId: string) {
  return scenario.files.find((file) => file.id === fileId) ?? null;
}

export function getCustomerReport(scenario: Scenario, reportId: string) {
  return scenario.customerReports.find((report) => report.id === reportId) ?? null;
}
