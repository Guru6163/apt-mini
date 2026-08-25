"use client";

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
      <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="space-y-0.5 p-1.5" role="listbox" aria-label="Artifacts">
        {artifacts.map((artifact) => {
          const selected = selectedId === artifact.id;

          return (
            <button
              key={artifact.id}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => onSelect(artifact)}
              className={cn(
                "flex w-full flex-col gap-0.5 rounded-md px-3 py-2.5 text-left transition-colors duration-150",
                selected
                  ? "bg-black/[0.06]"
                  : "hover:bg-black/[0.03]",
              )}
            >
              <p className="truncate text-sm font-medium">{artifact.name}</p>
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
