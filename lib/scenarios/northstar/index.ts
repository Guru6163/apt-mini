import "server-only";

import type { Scenario } from "@/types/scenario";
import { briefing } from "./briefing";
import { customerReports } from "./customer-reports";
import { files } from "./files";
import { knowledge } from "./knowledge";

export const northstarScenario: Scenario = {
  id: "northstar-invoice-incident",
  company: "Northstar",
  role: "Software Engineer",
  team: "Payments",
  title: "Invoice payment status investigation",
  incident:
    "Several customers reported inconsistent invoice payment status after checkout — payments that succeeded with the provider later appear failed or unpaid in Northstar.",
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
  return (
    scenario.customerReports.find((report) => report.id === reportId) ?? null
  );
}
