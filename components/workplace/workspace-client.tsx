"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ActivityPanel } from "@/components/workplace/activity-panel";
import { ArtifactList } from "@/components/workplace/artifact-list";
import { ArtifactViewer } from "@/components/workplace/artifact-viewer";
import { PeoplePanel } from "@/components/workplace/people-panel";
import {
  WorkplaceNav,
  type WorkplaceSection,
} from "@/components/workplace/workplace-nav";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { logActivity } from "@/lib/activity/client";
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

function eventTypeForArtifact(artifact: WorkplaceArtifact) {
  if (artifact.kind === "log") return "log_viewed" as const;
  if (artifact.kind === "report") return "customer_report_viewed" as const;
  return "file_opened" as const;
}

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

  const files = useMemo(
    () => artifacts.filter((artifact) => artifact.kind !== "log" && artifact.kind !== "report"),
    [artifacts],
  );
  const logs = useMemo(
    () => artifacts.filter((artifact) => artifact.kind === "log"),
    [artifacts],
  );
  const reports = useMemo(
    () => artifacts.filter((artifact) => artifact.kind === "report"),
    [artifacts],
  );

  const selectedArtifact =
    artifacts.find((artifact) => artifact.id === selectedArtifactId) ?? null;

  async function openArtifact(artifact: WorkplaceArtifact) {
    setSelectedArtifactId(artifact.id);

    if (artifact.kind === "log") {
      setSection("logs");
    } else if (artifact.kind === "report") {
      setSection("reports");
    } else {
      setSection("files");
    }

    await logActivity(workspaceId, {
      eventType: eventTypeForArtifact(artifact),
      artifactId: artifact.id,
      payload: {
        name: artifact.name,
        path: artifact.path,
        kind: artifact.kind,
        customer:
          artifact.kind === "report" &&
          artifact.metadata &&
          typeof artifact.metadata === "object" &&
          !Array.isArray(artifact.metadata) &&
          typeof (artifact.metadata as Record<string, unknown>).customer ===
            "string"
            ? (artifact.metadata as Record<string, unknown>).customer
            : undefined,
      },
    });

    setActivityKey((value) => value + 1);
  }

  function handleSectionChange(next: WorkplaceSection) {
    setSection(next);
    if (next === "team" && !activeAgentId && agents[0]) {
      setActiveAgentId(agents[0].id);
    }
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b px-5 py-3">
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
            nativeButton={false}
            render={<Link href={`/work/${workspaceId}/submit`} />}
          >
            Submit investigation
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[220px_minmax(0,1fr)_320px]">
        <WorkplaceNav active={section} onChange={handleSectionChange} />

        <section className="flex min-h-0 flex-col border-r">
          {section === "task" && (
            <ScrollArea className="h-full">
              <div className="space-y-6 p-6">
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Assigned task
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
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
                  <p className="text-sm font-medium">Guidance</p>
                  <p className="text-sm leading-7 text-muted-foreground">
                    You have {scenario.timeLimitMinutes} minutes. How you
                    investigate is up to you. Use Files, Logs, Customer Reports,
                    and your teammates on the right.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { label: "Files", count: files.length, section: "files" as const },
                    { label: "Logs", count: logs.length, section: "logs" as const },
                    {
                      label: "Reports",
                      count: reports.length,
                      section: "reports" as const,
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setSection(item.section)}
                      className="rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted/40"
                    >
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="mt-1 text-lg font-semibold">{item.count}</p>
                    </button>
                  ))}
                </div>
              </div>
            </ScrollArea>
          )}

          {section === "files" && (
            <div className="grid min-h-0 flex-1 md:grid-cols-[260px_minmax(0,1fr)]">
              <div className="border-r">
                <div className="border-b px-4 py-3">
                  <p className="text-sm font-medium">Files</p>
                </div>
                <ArtifactList
                  artifacts={files}
                  selectedId={selectedArtifactId}
                  emptyLabel="No files available."
                  onSelect={(artifact) => void openArtifact(artifact)}
                />
              </div>
              <ArtifactViewer
                artifact={
                  selectedArtifact?.kind !== "log" &&
                  selectedArtifact?.kind !== "report"
                    ? selectedArtifact
                    : null
                }
                placeholder="Open a file from the Payments codebase or docs."
              />
            </div>
          )}

          {section === "logs" && (
            <div className="grid min-h-0 flex-1 md:grid-cols-[260px_minmax(0,1fr)]">
              <div className="border-r">
                <div className="border-b px-4 py-3">
                  <p className="text-sm font-medium">Logs</p>
                </div>
                <ArtifactList
                  artifacts={logs}
                  selectedId={selectedArtifactId}
                  emptyLabel="No logs available."
                  onSelect={(artifact) => void openArtifact(artifact)}
                />
              </div>
              <ArtifactViewer
                artifact={
                  selectedArtifact?.kind === "log" ? selectedArtifact : null
                }
                placeholder="Inspect production logs related to payments."
              />
            </div>
          )}

          {section === "reports" && (
            <div className="grid min-h-0 flex-1 md:grid-cols-[260px_minmax(0,1fr)]">
              <div className="border-r">
                <div className="border-b px-4 py-3">
                  <p className="text-sm font-medium">Customer Reports</p>
                </div>
                <ArtifactList
                  artifacts={reports}
                  selectedId={selectedArtifactId}
                  emptyLabel="No customer reports available."
                  onSelect={(artifact) => void openArtifact(artifact)}
                />
              </div>
              <ArtifactViewer
                artifact={
                  selectedArtifact?.kind === "report" ? selectedArtifact : null
                }
                placeholder="Review escalated customer reports."
              />
            </div>
          )}

          {section === "team" && (
            <ScrollArea className="h-full">
              <div className="space-y-4 p-6">
                <div>
                  <h2 className="text-lg font-semibold">Team</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    People available in this workplace. Message them from the
                    right panel.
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

        <PeoplePanel
          workspaceId={workspaceId}
          agents={agents}
          activeAgentId={activeAgentId}
          onSelectAgent={setActiveAgentId}
          onActivity={() => setActivityKey((value) => value + 1)}
        />
      </div>
    </div>
  );
}
