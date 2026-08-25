"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { WorkplaceArtifact } from "@/lib/scenarios/northstar/types";

type ArtifactListProps = {
  artifacts: WorkplaceArtifact[];
  selectedId?: string | null;
  emptyLabel: string;
  onSelect: (artifact: WorkplaceArtifact) => void;
};

export function ArtifactList({
  artifacts,
  selectedId,
  emptyLabel,
  onSelect,
}: ArtifactListProps) {
  if (artifacts.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="space-y-1 p-3">
        {artifacts.map((artifact) => (
          <button
            key={artifact.id}
            type="button"
            onClick={() => onSelect(artifact)}
            className={cn(
              "flex w-full flex-col gap-1 rounded-lg border px-3 py-3 text-left transition-colors",
              selectedId === artifact.id
                ? "border-foreground/20 bg-muted/40"
                : "border-transparent hover:bg-muted/30",
            )}
          >
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium">{artifact.name}</p>
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {artifact.kind}
              </Badge>
            </div>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {artifact.path}
            </p>
            {artifact.description && (
              <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                {artifact.description}
              </p>
            )}
          </button>
        ))}
      </div>
    </ScrollArea>
  );
}
