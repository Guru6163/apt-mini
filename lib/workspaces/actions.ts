"use server";

import { redirect } from "next/navigation";

import { startNorthstarWorkspace } from "@/lib/workspaces/start";

export type EnterWorkspaceState = {
  error: string | null;
};

export async function enterWorkspace(
  _prev: EnterWorkspaceState,
  _formData: FormData,
): Promise<EnterWorkspaceState> {
  let workspaceId: string;

  try {
    ({ workspaceId } = await startNorthstarWorkspace());
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to enter the workplace.",
    };
  }

  redirect(`/work/${workspaceId}`);
}
