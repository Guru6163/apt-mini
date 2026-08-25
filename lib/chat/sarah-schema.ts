import { z } from "zod";

export const sarahReplySchema = z.object({
  reply: z
    .string()
    .trim()
    .min(1)
    .max(900)
    .describe("Sarah's spoken reply to the candidate"),
  focus: z
    .enum([
      "evidence",
      "assumptions",
      "tradeoffs",
      "risks",
      "rollout",
      "constraints",
      "clarification",
    ])
    .describe("What managerial angle Sarah is pushing on"),
});

export type SarahReply = z.infer<typeof sarahReplySchema>;

export const sarahChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});
