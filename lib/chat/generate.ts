import { createOpenAIClient, getOpenAIModel } from "@/lib/openai/client";
import { describeActivityEvent } from "@/lib/activity/describe";
import type { ActivityEventRow } from "@/lib/activity/describe";
import { getScenario } from "@/lib/scenarios/northstar";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatPersona = "alex" | "sarah";

function getPersonaPrompt(persona: ChatPersona, scenarioId: string) {
  const scenario = getScenario(scenarioId);

  if (!scenario) {
    throw new Error("Scenario not found.");
  }

  return persona === "alex"
    ? scenario.knowledge.alexPersona
    : scenario.knowledge.sarahPersona;
}

function getFallbackReply(persona: ChatPersona) {
  if (persona === "alex") {
    return `Good question. I'd start with payment-webhook.log and the v2.14 deploy notes — that's where we'd see the optimistic paid status behavior. Happy to talk through the billing-webhooks service once you've looked at those.`;
  }

  return `Before we talk fix, walk me through what you've verified so far and which customer reports match the logs. I want evidence, not guesses.`;
}

function summarizeActivity(events: ActivityEventRow[]) {
  if (events.length === 0) {
    return "No activity recorded yet.";
  }

  return events
    .map((event) => {
      const timestamp = new Date(event.created_at).toISOString();
      return `[${timestamp}] ${describeActivityEvent(event)}`;
    })
    .join("\n");
}

export async function generateCoworkerReply(options: {
  persona: ChatPersona;
  scenarioId: string;
  message: string;
  history: ChatMessage[];
  activityEvents: ActivityEventRow[];
  systemPromptOverride?: string;
}) {
  const openai = createOpenAIClient();
  const scenario = getScenario(options.scenarioId);

  if (!scenario) {
    throw new Error("Scenario not found.");
  }

  if (!openai) {
    return getFallbackReply(options.persona);
  }

  const personaPrompt =
    options.systemPromptOverride ??
    getPersonaPrompt(options.persona, options.scenarioId);

  const systemPrompt = `${personaPrompt}

Scenario context:
Company: ${scenario.company}
Incident: ${scenario.incident}

Work trace so far:
${summarizeActivity(options.activityEvents)}

Respond as ${options.persona === "alex" ? "Alex" : "Sarah"}. Stay in character.`;

  const response = await openai.chat.completions.create({
    model: getOpenAIModel(),
    messages: [
      { role: "system", content: systemPrompt },
      ...options.history.map((entry) => ({
        role: entry.role,
        content: entry.content,
      })),
      { role: "user", content: options.message },
    ],
    temperature: 0.4,
  });

  return (
    response.choices[0]?.message?.content?.trim() ??
    "I'm here — could you rephrase that?"
  );
}
