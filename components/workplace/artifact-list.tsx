"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getArtifactDisplayType } from "@/lib/artifacts/classify";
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
      <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="space-y-0.5 p-2">
        {artifacts.map((artifact) => {
          const displayType = getArtifactDisplayType(artifact);
          const selected = selectedId === artifact.id;

          return (
            <button
              key={artifact.id}
              type="button"
              onClick={() => onSelect(artifact)}
              className={cn(
                "flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors",
                selected
                  ? "bg-white shadow-sm ring-1 ring-black/5"
                  : "hover:bg-white/80",
              )}
            >
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium">{artifact.name}</p>
                <Badge variant="outline" className="shrink-0 text-[10px]">
                  {displayType}
                </Badge>
              </div>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {artifact.path}
              </p>
            </button>
          );
        })}
      </div>
    </ScrollArea>
  );
}
