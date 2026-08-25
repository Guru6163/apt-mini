import type { Scenario } from "@/types/scenario";
import { customerReports } from "./customer-reports";
import { files } from "./files";
import { briefing, knowledge } from "./briefing";

export const northstarScenario: Scenario = {
  id: "northstar-invoice-incident",
  company: "Northstar",
  role: "Software Engineer",
  title: "Invoice status mismatch investigation",
  incident:
    "Several customers reported that invoices are sometimes marked as paid even though the payment provider rejected the transaction.",
  briefing,
  files,
  customerReports,
  knowledge,
};

export function getScenario(scenarioId: string): Scenario | null {
  if (scenarioId === northstarScenario.id) {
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
