"use client";

import { useEffect, useState } from "react";

import { describeActivityEvent } from "@/lib/activity/describe";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Tables } from "@/types/database";

type ActivityPanelProps = {
  workspaceId: string;
  refreshKey?: number;
};

export function ActivityPanel({ workspaceId, refreshKey = 0 }: ActivityPanelProps) {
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
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [workspaceId, refreshKey]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h2 className="text-lg font-semibold">Activity</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Live work trace recorded for this investigation
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-3 p-6">
          {error && <p className="text-sm text-destructive">{error}</p>}

          {!error && events.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No activity yet. Open files, inspect logs, or message the team.
            </p>
          )}

          {events.map((event) => (
            <div
              key={event.id}
              className="flex gap-3 border-b pb-3 text-sm leading-6 last:border-b-0"
            >
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {new Date(event.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
              <div>
                <p>{describeActivityEvent(event)}</p>
                <p className="text-xs text-muted-foreground">
                  {event.event_type}
                </p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
