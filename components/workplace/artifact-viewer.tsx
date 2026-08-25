"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CodeViewer } from "@/components/workplace/code-viewer";
import { getArtifactDisplayType } from "@/lib/artifacts/classify";
import type { WorkplaceArtifact } from "@/lib/scenarios/northstar/types";

type ArtifactViewerProps = {
  artifact: WorkplaceArtifact | null;
  placeholder?: string;
};

function metaString(
  metadata: WorkplaceArtifact["metadata"],
  key: string,
): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

export function ArtifactViewer({
  artifact,
  placeholder = "Select an item from the list to inspect it.",
}: ArtifactViewerProps) {
  if (!artifact) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center overflow-hidden bg-[#fafafa] p-8 text-center">
        <div className="max-w-sm space-y-2">
          <p className="text-sm font-medium text-foreground">Nothing open</p>
          <p className="text-sm leading-6 text-muted-foreground">{placeholder}</p>
        </div>
      </div>
    );
  }

  const displayType = getArtifactDisplayType(artifact);

  if (displayType === "report") {
    return (
      <ScrollArea className="h-full min-h-0 bg-background">
        <div className="space-y-6 p-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">Customer report</Badge>
              {metaString(artifact.metadata, "severity") && (
                <Badge variant="outline">
                  {metaString(artifact.metadata, "severity")}
                </Badge>
              )}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {metaString(artifact.metadata, "subject") ?? artifact.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {[
                metaString(artifact.metadata, "customer"),
                metaString(artifact.metadata, "plan"),
                metaString(artifact.metadata, "reportedAt"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 text-sm md:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Invoice</p>
              <p className="font-medium">
                {metaString(artifact.metadata, "invoiceId") ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Amount</p>
              <p className="font-medium">
                {metaString(artifact.metadata, "amount") ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Reported</p>
              <p className="font-medium">
                {metaString(artifact.metadata, "reportedAt") ?? "—"}
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <p className="whitespace-pre-wrap text-sm leading-7">
              {artifact.content}
            </p>
          </div>
        </div>
      </ScrollArea>
    );
  }

  if (displayType === "slack" || displayType === "incident" || displayType === "doc") {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <div className="shrink-0 border-b bg-background px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{displayType}</Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {artifact.path}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-semibold">{artifact.name}</h2>
          {artifact.description && (
            <p className="mt-1 text-sm text-muted-foreground">
              {artifact.description}
            </p>
          )}
        </div>
        <ScrollArea className="min-h-0 flex-1 bg-[#fbfbfa]">
          <article className="mx-auto max-w-3xl px-6 py-6">
            <div className="rounded-xl border bg-white p-6 shadow-sm">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-foreground">
                {artifact.content}
              </pre>
            </div>
          </article>
        </ScrollArea>
      </div>
    );
  }

  // code + log → shared read-only viewer
  return <CodeViewer artifact={artifact} />;
}
