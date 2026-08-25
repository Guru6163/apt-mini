import Link from "next/link";
import { notFound } from "next/navigation";

import { AptCapabilityReport } from "@/components/report/apt-capability-report";
import { CapabilityReport } from "@/components/report/capability-report";
import { Button } from "@/components/ui/button";
import { getDecision } from "@/lib/decision/save";
import { getWorkspaceEvaluation } from "@/lib/evaluation/evaluate";
import { createServiceClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/sessions/create";
import { getWorkspace } from "@/lib/workspaces/start";
import { evaluationReportSchema } from "@/types/evaluation";

export default async function ReportPage({
  params,
}: PageProps<"/work/[sessionId]/report">) {
  const { sessionId } = await params;

  const workspace = await getWorkspace(sessionId);

  if (workspace) {
    const evaluation = await getWorkspaceEvaluation(sessionId);

    if (evaluation) {
      return (
        <main>
          <AptCapabilityReport
            report={evaluation.report}
            workspaceId={sessionId}
            model={evaluation.evaluation.model}
            evidenceCount={evaluation.evidence.length}
          />
        </main>
      );
    }

    const decision = await getDecision(sessionId);

    if (
      workspace.status === "submitted" ||
      decision?.status === "submitted"
    ) {
      return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Evaluating
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Investigation received.
          </h1>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            Apt is evaluating your final write-up together with the work trace.
            Refresh this page in a moment.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              nativeButton={false}
              render={<Link href={`/work/${sessionId}/report`} />}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/work/${sessionId}`} />}
            >
              Back to workspace
            </Button>
          </div>
        </main>
      );
    }

    notFound();
  }

  const session = await getSession(sessionId);

  if (!session) {
    notFound();
  }

  if (session.status !== "evaluated") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">
          Investigation submitted
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          Evaluation is not ready yet.
        </p>
        <div className="mt-8">
          <Button
            nativeButton={false}
            render={<Link href={`/work/${sessionId}/submit`} />}
          >
            Review submission
          </Button>
        </div>
      </main>
    );
  }

  const supabase = createServiceClient();

  const [{ data: evaluation }, { data: events }] = await Promise.all([
    supabase
      .from("evaluations")
      .select("*")
      .eq("session_id", sessionId)
      .maybeSingle(),
    supabase
      .from("work_events")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true }),
  ]);

  if (!evaluation) {
    notFound();
  }

  const report = evaluationReportSchema.parse(evaluation.report);

  return (
    <main>
      <CapabilityReport
        report={report}
        events={events ?? []}
        sessionId={sessionId}
      />
    </main>
  );
}
