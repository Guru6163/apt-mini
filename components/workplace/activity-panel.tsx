"use client";

import { useEffect, useState } from "react";

import { describeActivityEvent } from "@/lib/activity/describe";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Tables } from "@/types/database";

type ActivityPanelProps = {
  workspaceId: string;
  refreshKey?: number;
};

function payloadString(
  payload: Tables<"activity_events">["payload"],
  key: string,
): string | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

export function ActivityPanel({
  workspaceId,
  refreshKey = 0,
}: ActivityPanelProps) {
  const [events, setEvents] = useState<Tables<"activity_events">[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/workspaces/${workspaceId}/activity`,
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load activity.");
        }

        if (active) {
          setEvents(data.events ?? []);
          setError(null);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load activity.",
          );
        }
      }
    }

    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 4000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [workspaceId, refreshKey]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="shrink-0 border-b px-6 py-4">
        <h2 className="text-lg font-semibold">Activity</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Live work trace with timestamps and artifact metadata
        </p>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 p-6">
          {error && <p className="text-sm text-destructive">{error}</p>}

          {!error && events.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No activity yet. Open source, logs, reports, Slack, or prior
              incidents to begin.
            </p>
          )}

          {events.map((event) => {
            const artifactType = payloadString(event.payload, "artifact_type");
            const path = payloadString(event.payload, "path");
            const openedAt =
              payloadString(event.payload, "opened_at") ?? event.created_at;

            return (
              <div
                key={event.id}
                className="flex gap-3 border-b pb-3 text-sm leading-6 last:border-b-0"
              >
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {new Date(openedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
                <div className="min-w-0 space-y-1">
                  <p>{describeActivityEvent(event)}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {event.event_type}
                    </Badge>
                    {artifactType && (
                      <Badge variant="outline" className="text-[10px]">
                        {artifactType}
                      </Badge>
                    )}
                  </div>
                  {path && (
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {path}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
