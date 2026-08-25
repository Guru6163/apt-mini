"use client";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DIMENSION_KEYS,
  DIMENSION_LABELS,
  type AptEvaluationReport,
} from "@/types/evaluation";
import { cn } from "@/lib/utils";

type AptCapabilityReportProps = {
  report: AptEvaluationReport;
  workspaceId: string;
  model: string;
  evidenceCount: number;
};

const hireSignalLabels = {
  no: "No",
  lean_no: "Lean no",
  lean_yes: "Lean yes",
  yes: "Yes",
} as const;

function scoreTone(score: number) {
  if (score >= 70) return "text-emerald-700";
  if (score >= 40) return "text-amber-700";
  return "text-rose-700";
}

export function AptCapabilityReport({
  report,
  workspaceId,
  model,
  evidenceCount,
}: AptCapabilityReportProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-10">
      <div className="space-y-3">
        <Badge variant="outline">Capability report</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Evidence from your work
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          {report.overallSummary}
        </p>
        <p className="text-xs text-muted-foreground">
          Model · {model} · {evidenceCount} evidence claim
          {evidenceCount === 1 ? "" : "s"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {DIMENSION_KEYS.map((key) => {
          const dimension = report.dimensions[key];
          return (
            <Card key={key} className="shadow-none">
              <CardHeader className="pb-2">
                <CardDescription>{DIMENSION_LABELS[key]}</CardDescription>
                <CardTitle
                  className={cn(
                    "text-3xl font-semibold tabular-nums",
                    scoreTone(dimension.score),
                  )}
                >
                  {dimension.score}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    / 100
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-6 text-muted-foreground">
                  {dimension.explanation}
                </p>
                {dimension.uncertainty && (
                  <p className="rounded-lg border border-dashed px-3 py-2 text-xs leading-5 text-muted-foreground">
                    Uncertainty · {dimension.uncertainty}
                  </p>
                )}
                {dimension.evidence.length > 0 && (
                  <ul className="space-y-1.5 text-xs leading-5 text-muted-foreground">
                    {dimension.evidence.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-foreground/30" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>Process quality</CardTitle>
            <CardDescription>
              How they investigated — independent of the final answer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-7 text-muted-foreground">
              {report.processQualitySummary}
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>Answer quality</CardTitle>
            <CardDescription>
              Strength of the written decision — independent of the process.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-7 text-muted-foreground">
              {report.answerQualitySummary}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-none">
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

      <div className="flex flex-wrap gap-3">
        <Link
          href="/workplace"
          className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground"
        >
          Back to workplace intro
        </Link>
        <Link
          href={`/work/${workspaceId}`}
          className="inline-flex h-8 items-center justify-center rounded-lg border px-2.5 text-sm font-medium"
        >
          Review workspace
        </Link>
      </div>
    </div>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">None recorded.</p>
        ) : (
          <ul className="space-y-2 text-sm leading-6 text-muted-foreground">
            {items.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/25" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
