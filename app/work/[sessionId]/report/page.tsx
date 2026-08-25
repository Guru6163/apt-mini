import { notFound, redirect } from "next/navigation";

import { CapabilityReport } from "@/components/report/capability-report";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/sessions/create";
import { evaluationReportSchema } from "@/types/evaluation";

export default async function ReportPage({
  params,
}: PageProps<"/work/[sessionId]/report">) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);

  if (!session) {
    notFound();
  }

  if (session.status !== "evaluated") {
    redirect(`/work/${sessionId}/submit`);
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
