"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { ActivityPanel } from "@/components/workplace/activity-panel";
import { ArtifactList } from "@/components/workplace/artifact-list";
import { ArtifactViewer } from "@/components/workplace/artifact-viewer";
import { DecisionWorkspace } from "@/components/workplace/decision-workspace";
import { PeoplePanel } from "@/components/workplace/people-panel";
import {
  WorkplaceNav,
  type WorkplaceSection,
} from "@/components/workplace/workplace-nav";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { logActivity } from "@/lib/activity/client";
import {
  eventTypeForArtifact,
  getArtifactDisplayType,
  getInvestigationCategory,
  groupArtifacts,
  type InvestigationCategory,
} from "@/lib/artifacts/classify";
import type {
  WorkplaceAgent,
  WorkplaceArtifact,
} from "@/lib/scenarios/northstar/types";
import type { Scenario } from "@/types/scenario";

type WorkspaceClientProps = {
  workspaceId: string;
  scenario: Scenario;
  agents: WorkplaceAgent[];
  artifacts: WorkplaceArtifact[];
};

const CATEGORY_TO_SECTION: Record<InvestigationCategory, WorkplaceSection> = {
  source: "source",
  logs: "logs",
  reports: "reports",
  slack: "slack",
  incidents: "incidents",
};

const SECTION_COPY: Record<
  InvestigationCategory,
  { title: string; empty: string; placeholder: string }
> = {
  source: {
    title: "Source",
    empty: "No source files available.",
    placeholder: "Open a payments source file or README to inspect it.",
  },
  logs: {
    title: "Logs",
    empty: "No logs available.",
    placeholder: "Inspect production payment and invoice logs.",
  },
  reports: {
    title: "Customer Reports",
    empty: "No customer reports available.",
    placeholder: "Review escalated customer reports.",
  },
  slack: {
    title: "Slack",
    empty: "No Slack threads available.",
    placeholder: "Read internal Slack discussion about the incident.",
  },
  incidents: {
    title: "Previous Incidents",
    empty: "No prior incident notes available.",
    placeholder: "Review previous incident write-ups for context.",
  },
};

export function WorkspaceClient({
  workspaceId,
  scenario,
  agents,
  artifacts,
}: WorkspaceClientProps) {
  const [section, setSection] = useState<WorkplaceSection>("task");
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(
    null,
  );
  const [activeAgentId, setActiveAgentId] = useState<string | null>(
    agents[0]?.id ?? null,
  );
  const [activityKey, setActivityKey] = useState(0);
  const [, startTransition] = useTransition();

  const groups = useMemo(() => groupArtifacts(artifacts), [artifacts]);

  const selectedArtifact =
    artifacts.find((artifact) => artifact.id === selectedArtifactId) ?? null;

  function bumpActivity() {
    setActivityKey((value) => value + 1);
  }

  function openArtifact(artifact: WorkplaceArtifact) {
    const category = getInvestigationCategory(artifact);
    const nextSection = CATEGORY_TO_SECTION[category];

    // Optimistic UI — show content immediately.
    startTransition(() => {
      setSelectedArtifactId(artifact.id);
      setSection(nextSection);
    });

    // Skip duplicate open of the same artifact in a row.
    if (artifact.id === selectedArtifactId) {
      return;
    }

    const displayType = getArtifactDisplayType(artifact);

    void logActivity(workspaceId, {
      eventType: eventTypeForArtifact(artifact),
      artifactId: artifact.id,
      payload: {
        type: eventTypeForArtifact(artifact),
        artifact_id: artifact.id,
        artifact_type: displayType,
        name: artifact.name,
        path: artifact.path,
        kind: artifact.kind,
        category,
      },
    }).then(bumpActivity);
  }

  function handleSectionChange(next: WorkplaceSection) {
    setSection(next);
    if (next === "team" && !activeAgentId && agents[0]) {
      setActiveAgentId(agents[0].id);
    }
  }

  function renderBrowseSection(category: InvestigationCategory) {
    const copy = SECTION_COPY[category];
    const list = groups[category];
    const visibleArtifact =
      selectedArtifact && getInvestigationCategory(selectedArtifact) === category
        ? selectedArtifact
        : null;

    return (
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(200px,280px)_minmax(0,1fr)] overflow-hidden">
        <div className="flex min-h-0 flex-col overflow-hidden border-r bg-[#f7f8fa]">
          <div className="shrink-0 border-b px-4 py-3">
            <p className="text-sm font-medium">{copy.title}</p>
            <p className="text-xs text-muted-foreground">
              {list.length} item{list.length === 1 ? "" : "s"}
            </p>
          </div>
          <ArtifactList
            artifacts={list}
            selectedId={selectedArtifactId}
            emptyLabel={copy.empty}
            onSelect={openArtifact}
          />
        </div>
        <div className="min-h-0 overflow-hidden">
          <ArtifactViewer
            artifact={visibleArtifact}
            placeholder={copy.placeholder}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 items-center justify-between border-b px-5 py-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {scenario.company} · {scenario.team} · {scenario.role}
          </p>
          <h1 className="text-lg font-semibold">{scenario.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <p className="hidden text-sm text-muted-foreground sm:block">
            {scenario.timeLimitMinutes} min investigation
          </p>
          <Button
            variant="outline"
            onClick={() => setSection("decision")}
          >
            Decision
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={`/work/${workspaceId}/submit`} />}
          >
            Submit investigation
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[min(180px,28vw)_minmax(0,1fr)_min(300px,32vw)] overflow-hidden lg:grid-cols-[220px_minmax(0,1fr)_320px]">
        <div className="min-h-0 overflow-hidden">
          <WorkplaceNav active={section} onChange={handleSectionChange} />
        </div>

        <section className="flex min-h-0 flex-col overflow-hidden border-r">
          {section === "task" && (
            <ScrollArea className="min-h-0 flex-1">
              <div className="space-y-6 p-6">
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Assigned task
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                    {scenario.title}
                  </h2>
                </div>

                <div className="rounded-xl border bg-muted/20 p-5">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Incident
                  </p>
                  <p className="mt-2 text-base leading-7">{scenario.incident}</p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">How to investigate</p>
                  <p className="text-sm leading-7 text-muted-foreground">
                    You have {scenario.timeLimitMinutes} minutes. Inspect source,
                    logs, customer reports, Slack, and prior incidents. Message
                    teammates on the right when you need context.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {(
                    [
                      ["source", "Source"],
                      ["logs", "Logs"],
                      ["reports", "Reports"],
                      ["slack", "Slack"],
                      ["incidents", "Incidents"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSection(key)}
                      className="rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted/40"
                    >
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="mt-1 text-lg font-semibold">
                        {groups[key].length}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </ScrollArea>
          )}

          {section === "source" && renderBrowseSection("source")}
          {section === "logs" && renderBrowseSection("logs")}
          {section === "reports" && renderBrowseSection("reports")}
          {section === "slack" && renderBrowseSection("slack")}
          {section === "incidents" && renderBrowseSection("incidents")}

          {section === "decision" && (
            <DecisionWorkspace
              workspaceId={workspaceId}
              onActivity={bumpActivity}
            />
          )}

          {section === "team" && (
            <ScrollArea className="min-h-0 flex-1">
              <div className="space-y-4 p-6">
                <div>
                  <h2 className="text-lg font-semibold">Team</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Message teammates from the right panel.
                  </p>
                </div>
                <div className="space-y-3">
                  {agents.map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setActiveAgentId(agent.id)}
                      className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted/40"
                    >
                      <div className="flex size-10 items-center justify-center rounded-full bg-[#1D3045] text-sm font-semibold text-white">
                        {agent.display_name.slice(0, 1)}
                      </div>
                      <div>
                        <p className="font-medium">{agent.display_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {agent.title}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </ScrollArea>
          )}

          {section === "activity" && (
            <ActivityPanel
              workspaceId={workspaceId}
              refreshKey={activityKey}
            />
          )}
        </section>

        <div className="min-h-0 overflow-hidden">
          <PeoplePanel
            workspaceId={workspaceId}
            agents={agents}
            activeAgentId={activeAgentId}
            onSelectAgent={setActiveAgentId}
            onActivity={bumpActivity}
          />
        </div>
      </div>
    </div>
  );
}
