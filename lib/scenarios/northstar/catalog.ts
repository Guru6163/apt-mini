import "server-only";

import { createServiceClient } from "@/lib/supabase/admin";
import { knowledge } from "@/lib/scenarios/northstar/knowledge";
import { customerReports } from "@/lib/scenarios/northstar/customer-reports";
import { files } from "@/lib/scenarios/northstar/files";
import type {
  WorkplaceAgent,
  WorkplaceArtifact,
} from "@/lib/scenarios/northstar/types";
import { NORTHSTAR_SCENARIO_SLUG } from "@/lib/workspaces/start";
import type { ArtifactKind, Json } from "@/types/database";

export type { WorkplaceAgent, WorkplaceArtifact };

const SCENARIO_UUID = "b2222222-2222-4222-8222-222222222222";

const AGENT_IDS = {
  alex: "d4444444-4444-4444-8444-444444444444",
  sarah: "d5555555-5555-4555-8555-555555555555",
} as const;

/** Ensures Northstar agents + artifacts exist for activity FK integrity. */
export async function ensureNorthstarCatalog() {
  const admin = createServiceClient();

  const { data: scenario } = await admin
    .from("scenarios")
    .select("id")
    .eq("slug", NORTHSTAR_SCENARIO_SLUG)
    .maybeSingle();

  const scenarioId = scenario?.id ?? SCENARIO_UUID;

  await admin.from("agents").upsert(
    [
      {
        id: AGENT_IDS.alex,
        scenario_id: scenarioId,
        slug: "alex",
        display_name: "Alex",
        title: "Backend Engineer",
        agent_kind: "coworker",
        system_prompt: knowledge.alexPersona,
      },
      {
        id: AGENT_IDS.sarah,
        scenario_id: scenarioId,
        slug: "sarah",
        display_name: "Sarah",
        title: "Engineering Manager",
        agent_kind: "manager",
        system_prompt: knowledge.sarahPersona,
      },
    ],
    { onConflict: "scenario_id,slug" },
  );

  const desiredPaths = new Set<string>([
    ...files.map((file) => file.path),
    ...customerReports.map((report) => `support/reports/${report.id}.md`),
  ]);

  const { data: existing } = await admin
    .from("artifacts")
    .select("id, path")
    .eq("scenario_id", scenarioId);

  const staleIds = (existing ?? [])
    .filter((row) => !desiredPaths.has(row.path))
    .map((row) => row.id);

  if (staleIds.length > 0) {
    await admin.from("artifacts").delete().in("id", staleIds);
  }

  const fileArtifacts = files.map((file, index) => ({
    scenario_id: scenarioId,
    kind: file.kind as ArtifactKind,
    name: file.name,
    path: file.path,
    description: file.description,
    content: file.content,
    metadata: { sourceId: file.id } as Json,
    sort_order: index,
  }));

  const reportArtifacts = customerReports.map((report, index) => ({
    scenario_id: scenarioId,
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
    } as Json,
    sort_order: 100 + index,
  }));

  for (const artifact of [...fileArtifacts, ...reportArtifacts]) {
    await admin.from("artifacts").upsert(artifact, {
      onConflict: "scenario_id,path",
    });
  }

  return scenarioId;
}

export async function loadWorkplaceCatalog(scenarioId: string) {
  await ensureNorthstarCatalog();
  const admin = createServiceClient();

  const [{ data: agents }, { data: artifacts }] = await Promise.all([
    admin
      .from("agents")
      .select("id, slug, display_name, title, agent_kind")
      .eq("scenario_id", scenarioId)
      .order("slug"),
    admin
      .from("artifacts")
      .select("*")
      .eq("scenario_id", scenarioId)
      .order("sort_order", { ascending: true }),
  ]);

  return {
    agents: (agents ?? []) as WorkplaceAgent[],
    artifacts: (artifacts ?? []) as WorkplaceArtifact[],
  };
}
