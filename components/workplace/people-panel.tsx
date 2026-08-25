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
  const [messages, setMessages] = useState<Tables<"messages">[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeAgent) return;

    let cancelled = false;

    async function loadMessages() {
      const response = await fetch(
        `/api/workspaces/${workspaceId}/chat?agentId=${activeAgent!.id}`,
      );
      const data = await response.json();

      if (!cancelled && response.ok) {
        setMessages(data.messages ?? []);
      }
    }

    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, [workspaceId, activeAgent?.id]);

  async function sendMessage() {
    if (!activeAgent || !message.trim() || loading) return;

    const nextMessage = message.trim();
    setMessage("");
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: activeAgent.id,
          message: nextMessage,
        }),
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
    <aside className="flex h-full flex-col border-l bg-background">
      <div className="border-b px-4 py-4">
        <p className="text-sm font-medium">People</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Message teammates on the Payments team
        </p>
      </div>

      <div className="space-y-1 border-b p-2">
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

      <div className="border-b px-4 py-3">
        <p className="text-sm font-medium">
          {activeAgent ? `Chat · ${activeAgent.display_name}` : "Chat"}
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-3 p-4">
          {messages.length === 0 && (
            <p className="text-sm leading-6 text-muted-foreground">
              {activeAgent
                ? `Start a conversation with ${activeAgent.display_name}. Ask about recent changes, ownership, or where to look — not for the answer.`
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
        </div>
      </ScrollArea>

      <div className="border-t p-3">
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
