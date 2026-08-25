"use client";

import { useEffect, useId, useState } from "react";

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

  return (
    <aside
      aria-label="People and chat"
      className="flex h-full min-h-0 flex-col overflow-hidden border-l bg-background"
    >
      <div className="shrink-0 border-b px-4 py-3.5">
        <p className="text-sm font-medium">People</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Payments team</p>
      </div>

      <div
        role="listbox"
        aria-label="Teammates"
        className="shrink-0 space-y-0.5 border-b p-1.5"
      >
        {agents.map((agent) => {
          const selected = agent.id === activeAgent?.id;

          return (
            <button
              key={agent.id}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => onSelectAgent(agent.id)}
              className={cn(
                "flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors duration-150",
                selected ? "bg-muted" : "hover:bg-muted/50",
              )}
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-apt-ink text-[11px] font-semibold text-white">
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

      {activeAgent ? (
        <AgentChatThread
          key={activeAgent.id}
          workspaceId={workspaceId}
          agent={activeAgent}
          onActivity={onActivity}
        />
      ) : (
        <div className="flex flex-1 items-center px-4 text-sm text-muted-foreground">
          No teammates available.
        </div>
      )}
    </aside>
  );
}

function AgentChatThread({
  workspaceId,
  agent,
  onActivity,
}: {
  workspaceId: string;
  agent: WorkplaceAgent;
  onActivity: () => void;
}) {
  const inputId = useId();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestedLooks, setSuggestedLooks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      try {
        const endpoint =
          agent.slug === "alex"
            ? `/api/workspaces/${workspaceId}/alex`
            : agent.slug === "sarah"
              ? `/api/workspaces/${workspaceId}/sarah`
              : `/api/workspaces/${workspaceId}/chat?agentId=${agent.id}`;

        const response = await fetch(endpoint);
        const data = await response.json();

        if (cancelled) return;

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load messages.");
        }

        setMessages(data.messages ?? []);
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load messages.",
          );
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    }

    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, [workspaceId, agent.id, agent.slug]);

  async function sendMessage() {
    if (!message.trim() || loading) return;

    const nextMessage = message.trim();
    setMessage("");
    setLoading(true);
    setError(null);

    try {
      const isAlex = agent.slug === "alex";
      const isSarah = agent.slug === "sarah";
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
            : { agentId: agent.id, message: nextMessage },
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
    <>
      <div className="shrink-0 border-b px-4 py-3">
        <p className="text-sm font-medium">{agent.display_name}</p>
        {agent.slug === "alex" && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Backend Engineer · helpful, won&apos;t spoiler the answer
          </p>
        )}
        {agent.slug === "sarah" && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Engineering Manager · evidence, risks, rollout
          </p>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 p-4" aria-live="polite">
          {historyLoading && (
            <p className="text-sm text-muted-foreground">
              Loading conversation…
            </p>
          )}

          {!historyLoading && messages.length === 0 && !error && (
            <p className="text-sm leading-6 text-muted-foreground">
              {agent.slug === "alex"
                ? "Ask Alex about the codebase, logs, or where he'd look next."
                : agent.slug === "sarah"
                  ? "Update Sarah with your thinking. She'll push on evidence and risks."
                  : `Start a conversation with ${agent.display_name}.`}
            </p>
          )}

          {messages.map((entry) => (
            <div
              key={entry.id}
              className={
                entry.sender === "agent"
                  ? "rounded-md border bg-muted/30 p-3 text-sm leading-6"
                  : "ml-4 rounded-md bg-apt-ink px-3 py-2 text-sm leading-6 text-white"
              }
            >
              {entry.content}
            </div>
          ))}

          {suggestedLooks.length > 0 && agent.slug === "alex" && (
            <div className="border border-dashed px-3 py-2">
              <p className="apt-eyebrow">Alex might look at</p>
              <ul className="mt-1.5 space-y-1">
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
        {error && (
          <p role="alert" className="mb-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
        >
          <label htmlFor={inputId} className="sr-only">
            Message {agent.display_name}
          </label>
          <Input
            id={inputId}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={`Message ${agent.display_name}…`}
            disabled={loading || historyLoading}
            aria-busy={loading}
          />
          <Button type="submit" disabled={loading || !message.trim()}>
            {loading ? "…" : "Send"}
          </Button>
        </form>
      </div>
    </>
  );
}
