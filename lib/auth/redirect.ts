/**
 * Only allow same-origin relative paths. Blocks open redirects like //evil.com.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback = "/workplace",
): string {
  if (!next || typeof next !== "string") {
    return fallback;
  }

  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  if (trimmed.includes("\\") || trimmed.includes("@")) {
    return fallback;
  }

  return trimmed;
}
