import "server-only";

import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export const NORTHSTAR_SCENARIO_SLUG = "northstar-invoice-incident";

export type WorkplaceBriefing = {
  companyName: string;
  companyDescription: string;
  role: string;
  team: string;
  incident: string;
  timeLimitMinutes: number;
  scenarioId: string;
  taskId: string;
  scenarioSlug: string;
};

export async function getNorthstarBriefing(): Promise<WorkplaceBriefing> {
  const supabase = await createClient();

  const { data: scenario, error: scenarioError } = await supabase
    .from("scenarios_public")
    .select("id, slug, company_id, role_title, team, summary, incident")
    .eq("slug", NORTHSTAR_SCENARIO_SLUG)
    .maybeSingle();

  if (scenarioError || !scenario) {
    throw new Error(scenarioError?.message ?? "Northstar scenario not found.");
  }

  const [{ data: company, error: companyError }, { data: task, error: taskError }] =
    await Promise.all([
      supabase
        .from("companies")
        .select("name, description")
        .eq("id", scenario.company_id)
        .maybeSingle(),
      supabase
        .from("tasks")
        .select("id")
        .eq("scenario_id", scenario.id)
        .order("sort_order", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);

  if (companyError) {
    throw new Error(companyError.message);
  }

  if (taskError || !task) {
    throw new Error(taskError?.message ?? "Northstar task not found.");
  }

  return {
    companyName: company?.name ?? "Northstar",
    companyDescription:
      company?.description ??
      scenario.summary ??
      "A growing SaaS company helping small businesses manage invoices and payments.",
    role: scenario.role_title,
    team: scenario.team,
    incident: scenario.incident,
    timeLimitMinutes: 45,
    scenarioId: scenario.id,
    taskId: task.id,
    scenarioSlug: scenario.slug,
  };
}

export async function getWorkspace(workspaceId: string): Promise<
  | (Tables<"workspaces"> & {
      scenario_slug: string;
    })
  | null
> {
  const supabase = await createClient();

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!workspace) {
    return null;
  }

  const { data: scenario } = await supabase
    .from("scenarios_public")
    .select("slug")
    .eq("id", workspace.scenario_id)
    .maybeSingle();

  return {
    ...workspace,
    scenario_slug: scenario?.slug ?? NORTHSTAR_SCENARIO_SLUG,
  };
}

async function ensureUserProfile(
  userId: string,
  email: string,
  fullName?: string,
) {
  const admin = createServiceClient();

  const { error } = await admin.from("users").upsert(
    {
      id: userId,
      email,
      full_name: fullName || null,
    },
    { onConflict: "id" },
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function startNorthstarWorkspace(): Promise<{
  workspaceId: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    throw new Error("You must be signed in to enter the workplace.");
  }

  await ensureUserProfile(
    user.id,
    user.email,
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : undefined,
  );

  const briefing = await getNorthstarBriefing();

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .insert({
      user_id: user.id,
      scenario_id: briefing.scenarioId,
      task_id: briefing.taskId,
      status: "active",
    })
    .select("id")
    .single();

  if (workspaceError || !workspace) {
    throw new Error(workspaceError?.message ?? "Failed to create workspace.");
  }

  // Privileged lifecycle event — service role (RLS blocks client inserts).
  const admin = createServiceClient();
  const { error: eventError } = await admin.from("activity_events").insert({
    workspace_id: workspace.id,
    user_id: user.id,
    event_type: "task_started",
    task_id: briefing.taskId,
    payload: {
      scenarioSlug: briefing.scenarioSlug,
      timeLimitMinutes: briefing.timeLimitMinutes,
    },
  });

  if (eventError) {
    throw new Error(eventError.message);
  }

  return { workspaceId: workspace.id };
}
