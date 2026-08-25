"use client";

import {
  FileText,
  FolderOpen,
  ScrollText,
  Ticket,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { CustomerReport, ScenarioFile } from "@/types/scenario";

type FileBrowserProps = {
  files: ScenarioFile[];
  reports: CustomerReport[];
  selectedFileId?: string;
  selectedReportId?: string;
  onSelectFile: (file: ScenarioFile) => void;
  onSelectReport: (report: CustomerReport) => void;
};

function kindIcon(kind: ScenarioFile["kind"]) {
  switch (kind) {
    case "log":
      return ScrollText;
    case "report":
      return Ticket;
    case "code":
      return FileText;
    default:
      return FolderOpen;
  }
}

export function FileBrowser({
  files,
  reports,
  selectedFileId,
  selectedReportId,
  onSelectFile,
  onSelectReport,
}: FileBrowserProps) {
  return (
    <div className="flex h-full flex-col border-r bg-muted/20">
      <div className="border-b px-4 py-3">
        <p className="text-sm font-medium">Artifacts</p>
        <p className="text-xs text-muted-foreground">
          Files, logs, and customer reports
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-6 p-3">
          <section>
            <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Internal files
            </p>
            <div className="space-y-1">
              {files.map((file) => {
                const Icon = kindIcon(file.kind);

                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => onSelectFile(file)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted",
                      selectedFileId === file.id && "bg-muted",
                    )}
                  >
                    <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{file.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {file.path}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Customer reports
            </p>
            <div className="space-y-1">
              {reports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => onSelectReport(report)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted",
                    selectedReportId === report.id && "bg-muted",
                  )}
                >
                  <Ticket className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {report.customer}
                      </p>
                      <Badge variant="outline" className="text-[10px]">
                        {report.severity}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {report.subject}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </ScrollArea>
    </div>
  );
}
