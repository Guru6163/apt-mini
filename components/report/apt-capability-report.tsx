import type { ReactNode } from "react";
import Link from "next/link";

import {
  DIMENSION_KEYS,
  DIMENSION_LABELS,
  type AptEvaluationReport,
} from "@/types/evaluation";
import type { DecisionRecord } from "@/lib/decision/save";
import type { ReportTimelineItem } from "@/lib/evaluation/report-data";
import { formatEventTime } from "@/lib/activity/describe";
import { cn } from "@/lib/utils";
import type { WorkDemonstratedObservation } from "@/types/evaluation";

type AptCapabilityReportProps = {
  report: AptEvaluationReport;
  workspaceId: string;
  overallScore: number;
  evidenceFromWork: string[];
  workDemonstrated: WorkDemonstratedObservation[];
  timeline: ReportTimelineItem[];
  decision: DecisionRecord | null;
  evaluatedAt: string;
};

const DECISION_SECTIONS: {
  key: keyof DecisionRecord["draft"];
  label: string;
}[] = [
  { key: "problemStatement", label: "Problem statement" },
  { key: "rootCause", label: "Root cause" },
  { key: "proposedSolution", label: "Proposed solution" },
  { key: "risks", label: "Risks" },
  { key: "validationPlan", label: "Validation plan" },
  { key: "confidence", label: "Confidence" },
];

function scoreLabel(score: number) {
  if (score >= 80) return "Strong";
  if (score >= 65) return "Solid";
  if (score >= 45) return "Developing";
  return "Limited evidence";
}

export function AptCapabilityReport({
  report,
  workspaceId,
  overallScore,
  evidenceFromWork,
  workDemonstrated,
  timeline,
  decision,
  evaluatedAt,
}: AptCapabilityReportProps) {
  const evaluatedLabel = new Date(evaluatedAt).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="report-shell relative min-h-dvh overflow-x-hidden bg-[#f4f5f6] text-[#15202b]">
      <div className="relative mx-auto max-w-3xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {/* Header */}
        <header className="report-reveal space-y-6 border-b border-[#1D3045]/10 pb-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="apt-eyebrow">Your Apt Report</p>
              <h1 className="mt-3 max-w-xl text-[2rem] leading-[1.1] font-semibold tracking-[-0.03em] text-[#121a22] sm:text-4xl">
                Capability assessment
              </h1>
            </div>

            <div className="min-w-[8.5rem] text-right">
              <p className="apt-eyebrow">Overall</p>
              <p className="mt-1 text-5xl leading-none font-semibold tracking-[-0.04em] tabular-nums text-apt-ink sm:text-6xl">
                {overallScore}
              </p>
              <p className="mt-2 text-sm text-[#1D3045]/55">
                {scoreLabel(overallScore)} · / 100
              </p>
            </div>
          </div>

          <p className="max-w-2xl text-[15px] leading-7 text-[#3a4654]">
            {report.overallSummary}
          </p>
          <p className="text-[11px] tracking-wide text-[#1D3045]/40">
            Evaluated {evaluatedLabel}
          </p>
        </header>

        {/* What your work demonstrated */}
        {workDemonstrated.length > 0 && (
          <section
            className="report-reveal mt-14"
            style={{ animationDelay: "40ms" }}
          >
            <SectionLabel>What your work demonstrated</SectionLabel>
            <h2
              className="mt-3 max-w-xl text-2xl leading-snug font-semibold tracking-[-0.02em] text-[#121a22] sm:text-[1.75rem]"
            >
              Observations grounded in your activity — not personality claims.
            </h2>
            <ul className="mt-10 space-y-0 border-t border-[#1D3045]/10">
              {workDemonstrated.map((item) => (
                <li
                  key={item.observation}
                  className="border-b border-[#1D3045]/08 py-6"
                >
                  <p
                    className="text-[18px] leading-7 text-[#15202b] sm:text-[19px] sm:leading-8"
                  >
                    {item.observation}
                  </p>
                  <ul className="mt-3 space-y-1.5">
                    {item.evidence.map((cite) => (
                      <li
                        key={cite}
                        className="flex gap-2 text-[13px] leading-5 text-[#5b6572]"
                      >
                        <span
                          aria-hidden
                          className="mt-[7px] size-1 shrink-0 rounded-full bg-[#1D3045]/30"
                        />
                        <span>{cite}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Capability cards */}
        <section className="report-reveal mt-14" style={{ animationDelay: "60ms" }}>
          <SectionLabel>Capabilities</SectionLabel>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {DIMENSION_KEYS.map((key) => {
              const dimension = report.dimensions[key];
              return (
                <article
                  key={key}
                  className="flex flex-col border border-[#1D3045]/10 bg-white px-5 py-5"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3
                      className="text-[15px] font-semibold tracking-tight text-[#15202b]"
                    >
                      {DIMENSION_LABELS[key]}
                    </h3>
                    <p className="text-2xl font-semibold tabular-nums tracking-tight text-[#1D3045]">
                      {dimension.score}
                    </p>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[#4a5563]">
                    {dimension.explanation}
                  </p>
                  {dimension.uncertainty && (
                    <p className="mt-3 border border-dashed border-[#1D3045]/15 px-3 py-2 text-[12px] leading-5 text-[#6b7280]">
                      Insufficient evidence · {dimension.uncertainty}
                    </p>
                  )}
                  {dimension.evidence.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-[#1D3045]/08 pt-4">
                      {dimension.evidence.slice(0, 3).map((item) => (
                        <li
                          key={item}
                          className="flex gap-2.5 text-[13px] leading-5 text-[#3f4b5a]"
                        >
                          <span
                            aria-hidden
                            className="mt-[7px] size-1 shrink-0 rounded-full bg-[#1D3045]/35"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Evidence from your work — focal section */}
        <section
          className="report-reveal mt-20"
          style={{ animationDelay: "120ms" }}
        >
          <SectionLabel>Evidence from your work</SectionLabel>
          <h2
            className="mt-3 max-w-lg text-2xl leading-snug font-semibold tracking-[-0.02em] text-[#121a22] sm:text-[1.75rem]"
          >
            What Apt observed in how you investigated.
          </h2>

          {evidenceFromWork.length === 0 ? (
            <p className="mt-8 text-sm leading-7 text-[#6b7280]">
              Not enough concrete work-trace evidence was recorded to highlight
              specific moments.
            </p>
          ) : (
            <ol className="mt-10 space-y-0 border-t border-[#1D3045]/10">
              {evidenceFromWork.map((item, index) => (
                <li
                  key={item}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 border-b border-[#1D3045]/08 py-5 sm:grid-cols-[3rem_minmax(0,1fr)] sm:gap-6"
                >
                  <span className="pt-1 font-mono text-[11px] tabular-nums text-[#1D3045]/35">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p
                    className="text-[17px] leading-7 text-[#1a2430] sm:text-[18px] sm:leading-8"
                  >
                    {item}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Work trace */}
        <section
          className="report-reveal mt-20"
          style={{ animationDelay: "180ms" }}
        >
          <SectionLabel>Work Trace</SectionLabel>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[#5b6572]">
            A chronological record of your actual actions in the workplace.
          </p>

          {timeline.length === 0 ? (
            <p className="mt-8 text-sm text-[#6b7280]">No activity recorded.</p>
          ) : (
            <ol className="relative mt-10 ml-1">
              {timeline.map((item, index) => {
                const isLast = index === timeline.length - 1;
                return (
                  <li
                    key={item.id}
                    className="relative grid grid-cols-[3.25rem_1rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0"
                  >
                    <time
                      dateTime={item.at}
                      className="pt-0.5 text-right font-mono text-[12px] tabular-nums text-[#1D3045]/45"
                    >
                      {formatEventTime(item.at)}
                    </time>
                    <div className="relative flex justify-center">
                      {!isLast && (
                        <span
                          aria-hidden
                          className="absolute top-2.5 bottom-[-1.25rem] w-px bg-[#1D3045]/12"
                        />
                      )}
                      <span
                        aria-hidden
                        className={cn(
                          "relative z-[1] mt-1.5 size-1.5 rounded-full bg-[#1D3045]/40 ring-[3px] ring-[#f3f4f6]",
                          isLast && "bg-[#1D3045]",
                        )}
                      />
                    </div>
                    <p className="pt-0 text-[14px] leading-6 text-[#2c3642]">
                      {item.description}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Final decision */}
        <section
          className="report-reveal mt-20"
          style={{ animationDelay: "240ms" }}
        >
          <SectionLabel>Final Decision</SectionLabel>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[#5b6572]">
            Your submitted investigation — the written answer Apt evaluated
            alongside the work trace.
          </p>

          {!decision ? (
            <p className="mt-8 text-sm text-[#6b7280]">
              Submission could not be loaded.
            </p>
          ) : (
            <div className="mt-10 space-y-8 border border-[#1D3045]/10 bg-white px-5 py-7 sm:px-7">
              {DECISION_SECTIONS.map((section) => {
                const value = decision.draft[section.key];
                const display =
                  section.key === "confidence"
                    ? value
                      ? String(value)
                      : "—"
                    : typeof value === "string" && value.trim()
                      ? value
                      : "—";

                return (
                  <div key={section.key}>
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-[#1D3045]/45 uppercase">
                      {section.label}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-[#24303c]">
                      {display}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Process vs answer — quiet secondary */}
        <section className="mt-16 grid gap-6 border-t border-[#1D3045]/10 pt-10 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#1D3045]/45 uppercase">
              Process
            </p>
            <p className="mt-3 text-sm leading-7 text-[#4a5563]">
              {report.processQualitySummary}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#1D3045]/45 uppercase">
              Answer
            </p>
            <p className="mt-3 text-sm leading-7 text-[#4a5563]">
              {report.answerQualitySummary}
            </p>
          </div>
        </section>

        {/* Closing */}
        <footer className="report-reveal mt-24 border-t border-[#1D3045]/10 pt-12 text-center">
          <p
            className="text-2xl font-semibold tracking-[-0.02em] text-[#1D3045] sm:text-3xl"
          >
            Your work is the application.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href={`/work/${workspaceId}`}
              className="inline-flex h-9 items-center justify-center border border-[#1D3045]/15 bg-white px-4 text-sm font-medium text-[#1D3045] transition-colors hover:bg-[#1D3045]/5"
            >
              Review workspace
            </Link>
            <Link
              href="/workplace"
              className="inline-flex h-9 items-center justify-center bg-[#1D3045] px-4 text-sm font-medium text-white transition-colors hover:bg-[#162536]"
            >
              Done
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="apt-eyebrow">{children}</p>;
}
