"use client";

import { useEffect, useRef, useState } from "react";

import {
  describeActivityEvent,
  eventTimestamp,
  formatEventTime,
  isTimelineEvent,
} from "@/lib/activity/describe";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { Tables } from "@/types/database";

type ActivityPanelProps = {
  workspaceId: string;
  refreshKey?: number;
};

export function ActivityPanel({
  workspaceId,
  refreshKey = 0,
}: ActivityPanelProps) {
  const [events, setEvents] = useState<Tables<"activity_events">[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const previousCount = useRef(0);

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
          setLoaded(true);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load activity.",
          );
          setLoaded(true);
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

  const timeline = events.filter(isTimelineEvent);

  useEffect(() => {
    if (timeline.length > previousCount.current) {
      endRef.current?.scrollIntoView({ block: "end" });
    }
    previousCount.current = timeline.length;
  }, [timeline.length]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#fbfbfa]">
      <header className="shrink-0 border-b border-black/[0.06] bg-background px-6 py-5">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Work trace
        </p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">Activity</h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
          A chronological record of what you opened, asked, and decided. The
          work itself is evidence.
        </p>
      </header>

      <ScrollArea className="min-h-0 flex-1">
        <div className="px-6 py-6">
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {loaded && !error && timeline.length === 0 && (
            <div className="rounded-xl border border-dashed border-black/10 bg-white/60 px-5 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No activity yet
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Open source, logs, reports, or message a teammate. Each action
                will appear here in order.
              </p>
            </div>
          )}

          {!loaded && !error && (
            <p className="text-sm text-muted-foreground">Loading work trace…</p>
          )}

          {timeline.length > 0 && (
            <ol className="relative ml-1">
              {timeline.map((event, index) => {
                const isLast = index === timeline.length - 1;
                const time = formatEventTime(eventTimestamp(event));
                const description = describeActivityEvent(event);

                return (
                  <li
                    key={event.id}
                    className="relative grid grid-cols-[3.25rem_1rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0"
                  >
                    <time
                      dateTime={eventTimestamp(event)}
                      className="pt-0.5 text-right font-mono text-[12px] tabular-nums tracking-tight text-muted-foreground/80"
                    >
                      {time}
                    </time>

                    <div className="relative flex justify-center">
                      {!isLast && (
                        <span
                          aria-hidden
                          className="absolute top-2.5 bottom-[-1.25rem] w-px bg-black/[0.08]"
                        />
                      )}
                      <span
                        aria-hidden
                        className={cn(
                          "relative z-[1] mt-1.5 size-2 rounded-full bg-[#1D3045]/55 ring-[3px] ring-[#fbfbfa]",
                          isLast && "bg-[#1D3045]",
                        )}
                      />
                    </div>

                    <p className="min-w-0 pt-0 text-[14px] leading-6 text-foreground/90">
                      {description}
                    </p>
                  </li>
                );
              })}
              <div ref={endRef} />
            </ol>
          )}
        </div>
      </ScrollArea>

      {timeline.length > 0 && (
        <footer className="shrink-0 border-t border-black/[0.06] px-6 py-3">
          <p className="text-[11px] tracking-wide text-muted-foreground">
            {timeline.length} recorded step{timeline.length === 1 ? "" : "s"} ·
            live from your workspace
          </p>
        </footer>
      )}
    </div>
  );
}
