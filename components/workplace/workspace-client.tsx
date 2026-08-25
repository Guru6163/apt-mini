"use client";

import Link from "next/link";
import { useState } from "react";

import { ActivityTrace } from "@/components/workplace/activity-trace";
import { ChatPanel } from "@/components/workplace/chat-panel";
import { FileBrowser } from "@/components/workplace/file-browser";
import { FileViewer } from "@/components/workplace/file-viewer";
import { NotesPanel } from "@/components/workplace/notes-panel";
import { Button } from "@/components/ui/button";
import {
  emitWorkEvent,
  workEventFromFileOpen,
  workEventFromReportView,
} from "@/lib/trace/emit";
import type { Scenario } from "@/types/scenario";
import type { CustomerReport, ScenarioFile } from "@/types/scenario";

type WorkspaceClientProps = {
  sessionId: string;
  scenario: Scenario;
};

export function WorkspaceClient({ sessionId, scenario }: WorkspaceClientProps) {
  const [selectedFile, setSelectedFile] = useState<ScenarioFile | null>(
    scenario.files[0] ?? null,
  );
  const [selectedReport, setSelectedReport] = useState<CustomerReport | null>(
    null,
  );

  async function handleSelectFile(file: ScenarioFile) {
    setSelectedReport(null);
    setSelectedFile(file);
    await emitWorkEvent(sessionId, workEventFromFileOpen(file));
  }

  async function handleSelectReport(report: CustomerReport) {
    setSelectedFile(null);
    setSelectedReport(report);
    await emitWorkEvent(sessionId, workEventFromReportView(report));
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {scenario.company} · {scenario.role}
          </p>
          <h1 className="text-xl font-semibold">{scenario.title}</h1>
        </div>
        <Button
          nativeButton={false}
          render={<Link href={`/work/${sessionId}/submit`} />}
        >
          Submit investigation
        </Button>
      </header>

      <div className="grid flex-1 lg:grid-cols-[280px_minmax(0,1fr)_320px]">
        <FileBrowser
          files={scenario.files}
          reports={scenario.customerReports}
          selectedFileId={selectedFile?.id}
          selectedReportId={selectedReport?.id}
          onSelectFile={(file) => void handleSelectFile(file)}
          onSelectReport={(report) => void handleSelectReport(report)}
        />

        <div className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1">
            <FileViewer file={selectedFile} report={selectedReport} />
          </div>
          <NotesPanel sessionId={sessionId} />
          <ActivityTrace sessionId={sessionId} />
        </div>

        <ChatPanel sessionId={sessionId} />
      </div>
    </div>
  );
}
