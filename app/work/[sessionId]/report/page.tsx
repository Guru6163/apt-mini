import Link from "next/link";
import { notFound } from "next/navigation";

import { AptCapabilityReport } from "@/components/report/apt-capability-report";
import { ReportPendingRefresh } from "@/components/report/report-pending-refresh";
import { Button } from "@/components/ui/button";
import { getDecision } from "@/lib/decision/save";
import { loadReportPageData } from "@/lib/evaluation/report-data";
import { getWorkspace } from "@/lib/workspaces/start";

export default async function ReportPage({
  params,
}: PageProps<"/work/[sessionId]/report">) {
  const { sessionId } = await params;

  const workspace = await getWorkspace(sessionId);

  if (!workspace) {
    notFound();
  }

  const reportData = await loadReportPageData(sessionId);

  if (reportData) {
    return (
      <main>
        <AptCapabilityReport
          report={reportData.report}
          workspaceId={reportData.workspaceId}
          overallScore={reportData.overallScore}
          evidenceFromWork={reportData.evidenceFromWork}
          workDemonstrated={reportData.workDemonstrated}
          timeline={reportData.timeline}
          decision={reportData.decision}
          evaluatedAt={reportData.evaluatedAt}
        />
      </main>
    );
  }

  const decision = await getDecision(sessionId);

  if (workspace.status === "submitted" || decision?.status === "submitted") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
        <ReportPendingRefresh />
        <p className="apt-eyebrow" aria-live="polite">
          Evaluating
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Investigation received.
        </h1>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          Apt is evaluating your final write-up together with the work trace.
          This page refreshes automatically.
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
