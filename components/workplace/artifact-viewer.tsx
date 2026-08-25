"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
      <div className="flex h-full items-center justify-center p-8 text-center">
        <p className="max-w-sm text-sm text-muted-foreground">{placeholder}</p>
      </div>
    );
  }

  if (artifact.kind === "report") {
    return (
      <ScrollArea className="h-full">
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
            <h2 className="text-2xl font-semibold">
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

          <div className="rounded-xl border bg-card p-5">
            <p className="whitespace-pre-wrap text-sm leading-7">
              {artifact.content}
            </p>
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
            <Badge variant="outline">{artifact.kind}</Badge>
            <span className="font-mono text-sm text-muted-foreground">
              {artifact.path}
            </span>
          </div>
          <h2 className="text-2xl font-semibold">{artifact.name}</h2>
          {artifact.description && (
            <p className="text-sm text-muted-foreground">
              {artifact.description}
            </p>
          )}
        </div>

        <pre className="overflow-x-auto rounded-xl border bg-zinc-950 p-5 text-sm leading-7 text-zinc-100">
          <code>{artifact.content}</code>
        </pre>
      </div>
    </ScrollArea>
  );
}
