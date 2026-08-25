import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { describeWorkEvent } from "@/lib/trace/summarize";
import type { EvaluationReport } from "@/types/evaluation";
import type { WorkEvent } from "@/types/work-event";

type CapabilityReportProps = {
  report: EvaluationReport;
  events: WorkEvent[];
  sessionId: string;
};

const hireSignalLabels = {
  no: "No",
  lean_no: "Lean no",
  lean_yes: "Lean yes",
  yes: "Yes",
} as const;

const qualityLabels = {
  low: "Low",
  medium: "Medium",
  high: "High",
} as const;

export function CapabilityReport({
  report,
  events,
  sessionId,
}: CapabilityReportProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-10">
      <div className="space-y-3">
        <Badge variant="outline">Capability report</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Evidence from your work
        </h1>
        <p className="max-w-3xl text-muted-foreground">{report.overallSummary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Investigation"
          value={qualityLabels[report.investigationQuality]}
        />
        <MetricCard
          label="Communication"
          value={qualityLabels[report.communicationQuality]}
        />
        <MetricCard
          label="Decision making"
          value={qualityLabels[report.decisionQuality]}
        />
        <MetricCard
          label="AI collaboration"
          value={qualityLabels[report.aiCollaborationQuality]}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hire signal</CardTitle>
          <CardDescription>
            Directional signal from this simulation, not a final hiring decision.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold">
            {hireSignalLabels[report.recommendedHireSignal]}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <ReportList title="Strengths" items={report.strengths} />
        <ReportList title="Gaps" items={report.gaps} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Capability signals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {report.capabilitySignals.map((signal) => (
            <div key={signal.signal} className="rounded-xl border p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium">{signal.signal}</p>
                <Badge variant="outline">
                  {qualityLabels[signal.confidence]} confidence
                </Badge>
              </div>
              {signal.supportingEvents.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                  {signal.supportingEvents.map((event) => (
                    <li key={event}>• {event}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Work trace</CardTitle>
          <CardDescription>
            The activity Apt observed during your investigation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {events.map((event) => (
            <div
              key={event.id}
              className="flex gap-3 text-sm leading-6 border-b pb-3 last:border-b-0 last:pb-0"
            >
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {new Date(event.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span>{describeWorkEvent(event)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/start"
          className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground"
        >
          Start another session
        </Link>
        <Link
          href={`/work/${sessionId}`}
          className="inline-flex h-8 items-center justify-center rounded-lg border px-2.5 text-sm font-medium"
        >
          Review workspace
        </Link>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle>{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 text-sm leading-6">
          {items.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
