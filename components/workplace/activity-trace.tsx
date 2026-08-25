"use client";

import { useEffect, useState } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { describeWorkEvent } from "@/lib/trace/summarize";
import type { WorkEvent } from "@/types/work-event";

type ActivityTraceProps = {
  sessionId: string;
};

export function ActivityTrace({ sessionId }: ActivityTraceProps) {
  const [events, setEvents] = useState<WorkEvent[]>([]);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      const response = await fetch(`/api/sessions/${sessionId}/events`);
      const data = await response.json();

      if (active && response.ok) {
        setEvents(data.events ?? []);
      }
    }

    void loadEvents();
    const interval = window.setInterval(() => {
      void loadEvents();
    }, 4000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [sessionId]);

  return (
    <div className="border-t bg-muted/20">
      <div className="border-b px-4 py-2">
        <p className="text-sm font-medium">Activity trace</p>
        <p className="text-xs text-muted-foreground">
          What you opened, inspected, and discussed
        </p>
      </div>
      <ScrollArea className="h-36">
        <div className="space-y-2 p-4">
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Your work will appear here as you investigate.
            </p>
          ) : (
            events.map((event) => (
              <div
                key={event.id}
                className="flex items-start gap-3 text-sm leading-6"
              >
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {new Date(event.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span>{describeWorkEvent(event)}</span>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
