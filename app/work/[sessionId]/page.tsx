import { notFound } from "next/navigation";

import { WorkspaceClient } from "@/components/workplace/workspace-client";
import { getSession } from "@/lib/sessions/create";
import { getScenario } from "@/lib/scenarios/northstar";

export default async function WorkspacePage({
  params,
}: PageProps<"/work/[sessionId]">) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);

  if (!session) {
    notFound();
  }

  const scenario = getScenario(session.scenario_id);

  if (!scenario) {
    notFound();
  }

  return <WorkspaceClient sessionId={sessionId} scenario={scenario} />;
}
