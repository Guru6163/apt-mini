"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { WorkplaceAgent } from "@/lib/scenarios/northstar/types";
import type { Tables } from "@/types/database";

type PeoplePanelProps = {
  workspaceId: string;
  agents: WorkplaceAgent[];
  activeAgentId: string | null;
  onSelectAgent: (agentId: string) => void;
  onActivity: () => void;
};

type ChatMessage = Pick<
  Tables<"messages">,
  "id" | "content" | "sender" | "created_at"
>;

export function PeoplePanel({
  workspaceId,
  agents,
  activeAgentId,
  onSelectAgent,
  onActivity,
}: PeoplePanelProps) {
  const activeAgent =
    agents.find((agent) => agent.id === activeAgentId) ?? agents[0] ?? null;

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestedLooks, setSuggestedLooks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeAgent) return;

    let cancelled = false;
    setSuggestedLooks([]);

    async function loadMessages() {
      const endpoint =
        activeAgent!.slug === "alex"
          ? `/api/workspaces/${workspaceId}/alex`
          : activeAgent!.slug === "sarah"
            ? `/api/workspaces/${workspaceId}/sarah`
            : `/api/workspaces/${workspaceId}/chat?agentId=${activeAgent!.id}`;

      const response = await fetch(endpoint);
      const data = await response.json();

      if (!cancelled && response.ok) {
        setMessages(data.messages ?? []);
      }
    }

    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, [workspaceId, activeAgent?.id, activeAgent?.slug]);

  async function sendMessage() {
    if (!activeAgent || !message.trim() || loading) return;

    const nextMessage = message.trim();
    setMessage("");
    setLoading(true);
    setError(null);

    try {
      const isAlex = activeAgent.slug === "alex";
      const isSarah = activeAgent.slug === "sarah";
      const endpoint = isAlex
        ? `/api/workspaces/${workspaceId}/alex`
        : isSarah
          ? `/api/workspaces/${workspaceId}/sarah`
          : `/api/workspaces/${workspaceId}/chat`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isAlex || isSarah
            ? { message: nextMessage }
            : { agentId: activeAgent.id, message: nextMessage },
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send message.");
      }

      setMessages((current) => [
        ...current,
        data.candidateMessage,
        data.agentMessage,
      ]);
      setSuggestedLooks(
        isAlex && Array.isArray(data.suggestedLooks)
          ? data.suggestedLooks
          : [],
      );
      onActivity();
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Failed to send message.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden border-l bg-background">
      <div className="shrink-0 border-b px-4 py-4">
        <p className="text-sm font-medium">People</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Message teammates on the Payments team
        </p>
      </div>

      <div className="shrink-0 space-y-1 border-b p-2">
        {agents.map((agent) => {
          const selected = agent.id === activeAgent?.id;

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => onSelectAgent(agent.id)}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                selected ? "bg-muted" : "hover:bg-muted/50",
              )}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#1D3045] text-xs font-semibold text-white">
                {agent.display_name.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{agent.display_name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {agent.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="shrink-0 border-b px-4 py-3">
        <p className="text-sm font-medium">
          {activeAgent ? `Chat · ${activeAgent.display_name}` : "Chat"}
        </p>
        {activeAgent?.slug === "alex" && (
          <p className="mt-1 text-xs text-muted-foreground">
            Backend Engineer · helpful, concise, won&apos;t spoiler the answer
          </p>
        )}
        {activeAgent?.slug === "sarah" && (
          <p className="mt-1 text-xs text-muted-foreground">
            Engineering Manager · asks for evidence, risks, and rollout thinking
          </p>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 p-4">
          {messages.length === 0 && (
            <p className="text-sm leading-6 text-muted-foreground">
              {activeAgent?.slug === "alex"
                ? "Ask Alex about the codebase, logs, or where he'd look next. He won't hand you the solution."
                : activeAgent?.slug === "sarah"
                  ? "Update Sarah with your thinking. She'll push on evidence, trade-offs, and rollout — not the answer."
                  : activeAgent
                    ? `Start a conversation with ${activeAgent.display_name}.`
                    : "No teammates available."}
            </p>
          )}

          {messages.map((entry) => (
            <div
              key={entry.id}
              className={
                entry.sender === "agent"
                  ? "rounded-xl border bg-muted/40 p-3 text-sm leading-6"
                  : "ml-6 rounded-xl bg-[#1D3045] px-3 py-2 text-sm leading-6 text-white"
              }
            >
              {entry.content}
            </div>
          ))}

          {suggestedLooks.length > 0 && activeAgent?.slug === "alex" && (
            <div className="rounded-xl border border-dashed px-3 py-2">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Alex might look at
              </p>
              <ul className="mt-1 space-y-1">
                {suggestedLooks.map((look) => (
                  <li
                    key={look}
                    className="font-mono text-[11px] text-muted-foreground"
                  >
                    {look}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="shrink-0 border-t p-3">
        {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
        >
          <Input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={
              activeAgent
                ? `Message ${activeAgent.display_name}...`
                : "Select a teammate"
            }
            disabled={loading || !activeAgent}
          />
          <Button
            type="submit"
            disabled={loading || !activeAgent || !message.trim()}
          >
            Send
          </Button>
        </form>
      </div>
    </aside>
  );
}
