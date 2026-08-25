import { notFound } from "next/navigation";

import { WorkspaceClient } from "@/components/workplace/workspace-client";
import { loadWorkplaceCatalog } from "@/lib/scenarios/northstar/catalog";
import { getScenario } from "@/lib/scenarios/northstar";
import { getWorkspace } from "@/lib/workspaces/start";
import { toPublicScenario } from "@/types/scenario";

export default async function WorkspacePage({
  params,
}: PageProps<"/work/[sessionId]">) {
  const { sessionId: workspaceId } = await params;
  const workspace = await getWorkspace(workspaceId);

  if (!workspace) {
    notFound();
  }

  const scenario = getScenario(workspace.scenario_slug);

  if (!scenario) {
    notFound();
  }

  const { agents, artifacts } = await loadWorkplaceCatalog(
    workspace.scenario_id,
  );

  return (
    <WorkspaceClient
      workspaceId={workspace.id}
      scenario={toPublicScenario(scenario)}
      agents={agents}
      artifacts={artifacts}
    />
  );
}
