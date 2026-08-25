import type { Tables } from "@/types/database";

export type WorkplaceAgent = Pick<
  Tables<"agents">,
  "id" | "slug" | "display_name" | "title" | "agent_kind"
>;

export type WorkplaceArtifact = Tables<"artifacts">;
