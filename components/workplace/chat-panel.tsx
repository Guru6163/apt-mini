"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { emitWorkEvent } from "@/lib/trace/emit";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatPanelProps = {
  sessionId: string;
};

export function ChatPanel({ sessionId }: ChatPanelProps) {
  const [activePersona, setActivePersona] = useState<"alex" | "sarah">("alex");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [alexHistory, setAlexHistory] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hey — I’m Alex on Billing Platform. If you’re digging into the invoice status issue, I can help with context on recent changes and where to look.",
    },
  ]);
  const [sarahHistory, setSarahHistory] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi — Sarah here. Take your time, but I need an evidence-backed picture of customer impact before we talk about fixes.",
    },
  ]);

  const history = activePersona === "alex" ? alexHistory : sarahHistory;
  const setHistory =
    activePersona === "alex" ? setAlexHistory : setSarahHistory;

  async function sendMessage() {
    if (!message.trim() || loading) return;

    const nextMessage = message.trim();
    setMessage("");
    setLoading(true);

    const optimisticHistory = [
      ...history,
      { role: "user" as const, content: nextMessage },
    ];
    setHistory(optimisticHistory);

    try {
      const response = await fetch(
        `/api/chat/${activePersona}?sessionId=${sessionId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: nextMessage,
            history: history.slice(-8),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send message.");
      }

      setHistory([
        ...optimisticHistory,
        { role: "assistant", content: data.reply },
      ]);
    } catch (error) {
      setHistory([
        ...optimisticHistory,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong. Try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col border-l bg-background">
      <Tabs
        value={activePersona}
        onValueChange={(value) => setActivePersona(value as "alex" | "sarah")}
        className="flex h-full flex-col gap-0"
      >
        <div className="border-b px-4 py-3">
          <p className="text-sm font-medium">People</p>
          <TabsList className="mt-3 w-full">
            <TabsTrigger value="alex">Alex · Coworker</TabsTrigger>
            <TabsTrigger value="sarah">Sarah · Manager</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="alex" className="flex min-h-0 flex-1 flex-col">
          <ChatThread history={alexHistory} />
        </TabsContent>
        <TabsContent value="sarah" className="flex min-h-0 flex-1 flex-col">
          <ChatThread history={sarahHistory} />
        </TabsContent>
      </Tabs>

      <div className="border-t p-3">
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
            placeholder={`Message ${activePersona === "alex" ? "Alex" : "Sarah"}...`}
            disabled={loading}
          />
          <Button type="submit" disabled={loading || !message.trim()}>
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}

function ChatThread({ history }: { history: ChatMessage[] }) {
  return (
    <ScrollArea className="flex-1">
      <div className="space-y-4 p-4">
        {history.map((entry, index) => (
          <div
            key={`${entry.role}-${index}`}
            className={
              entry.role === "assistant"
                ? "rounded-xl border bg-muted/40 p-3 text-sm leading-6"
                : "ml-8 rounded-xl bg-primary px-3 py-2 text-sm leading-6 text-primary-foreground"
            }
          >
            {entry.content}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
