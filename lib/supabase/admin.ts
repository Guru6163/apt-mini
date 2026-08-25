import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Privileged server client. Uses the service role key.
 * Never import this into Client Components or expose it to the browser.
 *
 * Untyped until legacy session/work_events call sites migrate to
 * workspaces/activity_events. Prefer createClient() from ./server for
 * user-scoped typed access.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase service role environment variables.");
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
