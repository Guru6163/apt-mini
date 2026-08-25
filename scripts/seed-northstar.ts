import { createClient } from "@supabase/supabase-js";

import { briefing } from "../lib/scenarios/northstar/briefing";
import { knowledge } from "../lib/scenarios/northstar/knowledge";
import { customerReports } from "../lib/scenarios/northstar/customer-reports";
import { files } from "../lib/scenarios/northstar/files";

const COMPANY_ID = "a1111111-1111-4111-8111-111111111111";
const SCENARIO_ID = "b2222222-2222-4222-8222-222222222222";
const TASK_ID = "c3333333-3333-4333-8333-333333333333";

const AGENT_IDS = {
  alex: "d4444444-4444-4444-8444-444444444444",
  sarah: "d5555555-5555-4555-8555-555555555555",
} as const;

const INCIDENT =
  "Several customers reported inconsistent invoice payment status after checkout — payments that succeeded with the provider later appear failed or unpaid in Northstar.";

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

async function main() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("Seeding Northstar company…");
  const { error: companyError } = await supabase.from("companies").upsert(
    {
      id: COMPANY_ID,
      name: "Northstar",
      slug: "northstar",
      description:
        "A growing SaaS company helping small businesses manage invoices and payments.",
      industry: "SaaS",
    },
    { onConflict: "slug" },
  );
  if (companyError) throw companyError;

  console.log("Seeding scenario…");
  const { error: scenarioError } = await supabase.from("scenarios").upsert(
    {
      id: SCENARIO_ID,
      company_id: COMPANY_ID,
      slug: "northstar-invoice-incident",
      title: "Invoice payment status investigation",
      role_title: "Software Engineer",
      team: "Payments",
      summary:
        "A growing SaaS company helping small businesses manage invoices and payments.",
      incident: INCIDENT,
      briefing_headline: briefing.headline,
      briefing_body: briefing.paragraphs.join("\n\n"),
      expectations: briefing.expectations,
      ground_truth: knowledge.groundTruth,
      is_active: true,
    },
    { onConflict: "slug" },
  );
  if (scenarioError) throw scenarioError;

  console.log("Seeding task…");
  const { error: taskError } = await supabase.from("tasks").upsert(
    {
      id: TASK_ID,
      scenario_id: SCENARIO_ID,
      title: "Investigate inconsistent invoice payment status",
      description:
        "Determine why some invoices that paid successfully later appear failed or unpaid in Northstar.",
      instructions:
        "You have 45 minutes. Investigate freely using available artifacts and teammates, then submit your findings.",
      sort_order: 0,
    },
    { onConflict: "scenario_id,sort_order" },
  );
  if (taskError) throw taskError;

  console.log("Seeding agents…");
  const { error: agentsError } = await supabase.from("agents").upsert(
    [
      {
        id: AGENT_IDS.alex,
        scenario_id: SCENARIO_ID,
        slug: "alex",
        display_name: "Alex",
        title: "Backend Engineer",
        agent_kind: "coworker",
        system_prompt: knowledge.alexPersona,
      },
      {
        id: AGENT_IDS.sarah,
        scenario_id: SCENARIO_ID,
        slug: "sarah",
        display_name: "Sarah",
        title: "Engineering Manager",
        agent_kind: "manager",
        system_prompt: knowledge.sarahPersona,
      },
    ],
    { onConflict: "scenario_id,slug" },
  );
  if (agentsError) throw agentsError;

  console.log("Replacing artifacts…");
  const { error: deleteError } = await supabase
    .from("artifacts")
    .delete()
    .eq("scenario_id", SCENARIO_ID);
  if (deleteError) throw deleteError;

  const fileArtifacts = files.map((file, index) => ({
    scenario_id: SCENARIO_ID,
    kind: file.kind,
    name: file.name,
    path: file.path,
    description: file.description,
    content: file.content,
    metadata: { sourceId: file.id },
    sort_order: index,
  }));

  const reportArtifacts = customerReports.map((report, index) => ({
    scenario_id: SCENARIO_ID,
    kind: "report" as const,
    name: `${report.customer} — ${report.subject}`,
    path: `support/reports/${report.id}.md`,
    description: report.subject,
    content: report.body,
    metadata: {
      sourceId: report.id,
      customer: report.customer,
      plan: report.plan,
      subject: report.subject,
      reportedAt: report.reportedAt,
      severity: report.severity,
      invoiceId: report.invoiceId,
      amount: report.amount,
    },
    sort_order: 100 + index,
  }));

  const { error: artifactsError } = await supabase
    .from("artifacts")
    .insert([...fileArtifacts, ...reportArtifacts]);
  if (artifactsError) throw artifactsError;

  const { count } = await supabase
    .from("artifacts")
    .select("*", { count: "exact", head: true })
    .eq("scenario_id", SCENARIO_ID);

  console.log(`Seeded ${count ?? 0} artifacts for Northstar.`);
  console.log("Done.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
