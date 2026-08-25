import Link from "next/link";
import { notFound } from "next/navigation";

import { DecisionWorkspace } from "@/components/workplace/decision-workspace";
import { Button } from "@/components/ui/button";
import { getDecision } from "@/lib/decision/save";
import { getWorkspace } from "@/lib/workspaces/start";

export default async function SubmitPage({
  params,
}: PageProps<"/work/[sessionId]/submit">) {
  const { sessionId: workspaceId } = await params;
  const workspace = await getWorkspace(workspaceId);

  if (!workspace) {
    notFound();
  }

  const decision = await getDecision(workspaceId);

  if (workspace.status === "submitted" || decision?.status === "submitted") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Investigation submitted
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Thanks — your work is in.
        </h1>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          Your final write-up and work trace are saved. Evaluation will use both
          how you investigated and what you concluded.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            nativeButton={false}
            render={<Link href={`/work/${workspaceId}`} />}
          >
            Back to workspace
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/work/${workspaceId}/report`} />}
          >
            View status
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="h-dvh overflow-hidden">
      <DecisionWorkspace workspaceId={workspaceId} variant="page" />
    </main>
  );
}
