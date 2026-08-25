"use client";

import {
  Activity,
  ClipboardList,
  FolderOpen,
  History,
  MessagesSquare,
  PenLine,
  ScrollText,
  Ticket,
  Users,
  FileText,
} from "lucide-react";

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

const NAV_ITEMS: {
  id: WorkplaceSection;
  label: string;
  icon: typeof FolderOpen;
}[] = [
  { id: "task", label: "Task", icon: ClipboardList },
  { id: "source", label: "Source", icon: FolderOpen },
  { id: "logs", label: "Logs", icon: ScrollText },
  { id: "reports", label: "Customer Reports", icon: Ticket },
  { id: "slack", label: "Slack", icon: MessagesSquare },
  { id: "incidents", label: "Previous Incidents", icon: History },
  { id: "decision", label: "Decision", icon: PenLine },
  { id: "team", label: "Team", icon: Users },
  { id: "activity", label: "Work Trace", icon: Activity },
];

type WorkplaceNavProps = {
  active: WorkplaceSection;
  onChange: (section: WorkplaceSection) => void;
};

export function WorkplaceNav({ active, onChange }: WorkplaceNavProps) {
  return (
    <nav className="flex h-full min-h-0 flex-col overflow-hidden border-r bg-[#f7f8fa]">
      <div className="shrink-0 border-b px-4 py-4">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Northstar
        </p>
        <p className="mt-1 text-sm font-medium">Internal Tools</p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                isActive
                  ? "bg-white font-medium text-foreground shadow-sm ring-1 ring-black/5"
                  : "text-muted-foreground hover:bg-white/70 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="leading-snug">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="shrink-0 border-t px-4 py-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <FileText className="size-3.5" />
          Payments · Workspace
        </div>
      </div>
    </nav>
  );
}
