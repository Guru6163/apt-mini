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
import type { PublicScenario } from "@/types/scenario";

type WorkspaceClientProps = {
  workspaceId: string;
  scenario: PublicScenario;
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

    startTransition(() => {
      setSelectedArtifactId(artifact.id);
      setSection(nextSection);
    });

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
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(140px,36%)_minmax(0,1fr)] overflow-hidden md:grid-rows-none md:grid-cols-[minmax(200px,260px)_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col overflow-hidden border-b bg-apt-surface md:border-r md:border-b-0">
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
      <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="apt-eyebrow truncate">
            {scenario.company} · {scenario.team}
          </p>
          <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
            {scenario.title}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <p className="hidden text-sm text-muted-foreground md:block">
            {scenario.timeLimitMinutes} min
          </p>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={`/work/${workspaceId}/submit`} />}
          >
            Submit
          </Button>
        </div>
      </header>

      {/* Mobile / tablet navigation */}
      <div className="shrink-0 lg:hidden">
        <WorkplaceNav
          active={section}
          onChange={handleSectionChange}
          orientation="horizontal"
        />
      </div>

      <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[200px_minmax(0,1fr)_300px] xl:grid-cols-[220px_minmax(0,1fr)_320px]">
        <div className="hidden min-h-0 overflow-hidden lg:block">
          <WorkplaceNav active={section} onChange={handleSectionChange} />
        </div>

        <section
          aria-label="Main workplace"
          className="flex min-h-0 flex-col overflow-hidden border-r-0 lg:border-r"
        >
          {section === "task" && (
            <ScrollArea className="min-h-0 flex-1">
              <div className="space-y-8 p-5 sm:p-6">
                <div>
                  <p className="apt-eyebrow">Assigned task</p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
                    {scenario.title}
                  </h2>
                </div>

                <div className="space-y-2 border-y py-5">
                  <p className="apt-eyebrow">Incident</p>
                  <p className="text-[15px] leading-7 text-foreground/90">
                    {scenario.incident}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">How to investigate</p>
                  <p className="text-sm leading-7 text-muted-foreground">
                    You have {scenario.timeLimitMinutes} minutes. Inspect source,
                    logs, customer reports, Slack, and prior incidents. Message
                    teammates when you need context.
                  </p>
                </div>

                <ul className="divide-y border-y">
                  {(
                    [
                      ["source", "Source"],
                      ["logs", "Logs"],
                      ["reports", "Customer Reports"],
                      ["slack", "Slack"],
                      ["incidents", "Previous Incidents"],
                    ] as const
                  ).map(([key, label]) => (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() => setSection(key)}
                        className="flex w-full items-center justify-between py-3 text-left transition-colors hover:bg-muted/30"
                      >
                        <span className="text-sm font-medium">{label}</span>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {groups[key].length}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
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
            <div className="min-h-0 flex-1 lg:hidden">
              <PeoplePanel
                workspaceId={workspaceId}
                agents={agents}
                activeAgentId={activeAgentId}
                onSelectAgent={setActiveAgentId}
                onActivity={bumpActivity}
              />
            </div>
          )}

          {section === "team" && (
            <ScrollArea className="hidden min-h-0 flex-1 lg:block">
              <div className="space-y-4 p-6">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">People</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Message teammates from the panel on the right.
                  </p>
                </div>
                <ul className="divide-y border-y">
                  {agents.map((agent) => (
                    <li key={agent.id}>
                      <button
                        type="button"
                        onClick={() => setActiveAgentId(agent.id)}
                        className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-muted/30"
                      >
                        <div className="flex size-9 items-center justify-center rounded-full bg-apt-ink text-xs font-semibold text-white">
                          {agent.display_name.slice(0, 1)}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {agent.display_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {agent.title}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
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

        <div className="hidden min-h-0 overflow-hidden lg:block">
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
