"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { CustomerReport, ScenarioFile } from "@/types/scenario";

type FileViewerProps = {
  file?: ScenarioFile | null;
  report?: CustomerReport | null;
};

export function FileViewer({ file, report }: FileViewerProps) {
  if (!file && !report) {
    return (
      <div className="flex h-full items-center justify-center bg-background p-8 text-center">
        <div className="max-w-md space-y-2">
          <p className="text-lg font-medium">Select an artifact</p>
          <p className="text-sm text-muted-foreground">
            Open a file, log, or customer report from the left panel to begin
            your investigation.
          </p>
        </div>
      </div>
    );
  }

  if (report) {
    return (
      <ScrollArea className="h-full">
        <div className="space-y-6 p-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">Customer report</Badge>
              <Badge variant="outline">{report.severity}</Badge>
            </div>
            <h2 className="text-2xl font-semibold">{report.subject}</h2>
            <p className="text-sm text-muted-foreground">
              {report.customer} · {report.plan} · {report.reportedAt}
            </p>
          </div>

          <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 text-sm md:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Invoice</p>
              <p className="font-medium">{report.invoiceId}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Amount</p>
              <p className="font-medium">{report.amount}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Reported</p>
              <p className="font-medium">{report.reportedAt}</p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5">
            <p className="whitespace-pre-wrap text-sm leading-7">{report.body}</p>
          </div>
        </div>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="space-y-4 p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{file!.kind}</Badge>
            <span className="text-sm text-muted-foreground">{file!.path}</span>
          </div>
          <h2 className="text-2xl font-semibold">{file!.name}</h2>
          <p className="text-sm text-muted-foreground">{file!.description}</p>
        </div>

        <pre className="overflow-x-auto rounded-xl border bg-zinc-950 p-5 text-sm leading-7 text-zinc-100">
          <code>{file!.content}</code>
        </pre>
      </div>
    </ScrollArea>
  );
}
