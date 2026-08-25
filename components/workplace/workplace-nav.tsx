"use client";

import { cn } from "@/lib/utils";

export type WorkplaceSection =
  | "task"
  | "source"
  | "logs"
  | "reports"
  | "slack"
  | "incidents"
  | "decision"
  | "team"
  | "activity";

const NAV_ITEMS: { id: WorkplaceSection; label: string }[] = [
  { id: "task", label: "Task" },
  { id: "source", label: "Source" },
  { id: "logs", label: "Logs" },
  { id: "reports", label: "Reports" },
  { id: "slack", label: "Slack" },
  { id: "incidents", label: "Incidents" },
  { id: "decision", label: "Decision" },
  { id: "team", label: "People" },
  { id: "activity", label: "Work Trace" },
];

type WorkplaceNavProps = {
  active: WorkplaceSection;
  onChange: (section: WorkplaceSection) => void;
  orientation?: "vertical" | "horizontal";
};

export function WorkplaceNav({
  active,
  onChange,
  orientation = "vertical",
}: WorkplaceNavProps) {
  const horizontal = orientation === "horizontal";

  return (
    <nav
      aria-label="Workplace sections"
      className={cn(
        "flex min-h-0 overflow-hidden bg-apt-surface",
        horizontal
          ? "w-full flex-row border-b"
          : "h-full flex-col border-r",
      )}
    >
      {!horizontal && (
        <div className="shrink-0 border-b px-4 py-4">
          <p className="apt-eyebrow">Northstar</p>
          <p className="mt-1 text-sm font-medium text-foreground">
            Internal Tools
          </p>
        </div>
      )}

      <div
        role="list"
        className={cn(
          horizontal
            ? "flex min-w-0 flex-1 gap-0.5 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2",
        )}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.id;

          return (
            <button
              key={item.id}
              type="button"
              role="listitem"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onChange(item.id)}
              className={cn(
                "shrink-0 text-left text-sm transition-colors duration-150 ease-out",
                horizontal
                  ? "rounded-md px-3 py-2 whitespace-nowrap"
                  : "rounded-md px-3 py-2.5",
                isActive
                  ? "bg-black/[0.06] font-medium text-foreground"
                  : "text-muted-foreground hover:bg-black/[0.03] hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {!horizontal && (
        <div className="shrink-0 border-t px-4 py-3 text-xs text-muted-foreground">
          Payments · Workspace
        </div>
      )}
    </nav>
  );
}
