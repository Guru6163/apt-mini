import { z } from "zod";

export const alexReplySchema = z.object({
  reply: z
    .string()
    .trim()
    .min(1)
    .max(1200)
    .describe("Alex's spoken reply to the candidate"),
  confidence: z
    .enum(["low", "medium", "high"])
    .describe("How sure Alex feels about what he said"),
  suggestedLooks: z
    .array(z.string().trim().min(1).max(120))
    .max(3)
    .describe(
      "Optional short hints of places to inspect next (paths or artifact names). Never the root cause.",
    ),
});

export type AlexReply = z.infer<typeof alexReplySchema>;

export const alexChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export const alexChatResponseSchema = z.object({
  reply: z.string(),
  confidence: z.enum(["low", "medium", "high"]),
  suggestedLooks: z.array(z.string()),
  candidateMessage: z.object({
    id: z.string().uuid(),
    content: z.string(),
    sender: z.literal("candidate"),
    created_at: z.string(),
  }),
  agentMessage: z.object({
    id: z.string().uuid(),
    content: z.string(),
    sender: z.literal("agent"),
    created_at: z.string(),
  }),
});
