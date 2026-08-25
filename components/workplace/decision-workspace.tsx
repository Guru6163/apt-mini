"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  emptyDecisionDraft,
  type DecisionConfidence,
  type DecisionDraft,
} from "@/lib/decision/schema";
import { cn } from "@/lib/utils";

type DecisionWorkspaceProps = {
  workspaceId: string;
  variant?: "embedded" | "page";
  onActivity?: () => void;
};

type SaveState = "idle" | "saving" | "saved" | "error";

const CONFIDENCE_OPTIONS: {
  value: DecisionConfidence;
  label: string;
  hint: string;
}[] = [
  { value: "low", label: "Low", hint: "Still forming" },
  { value: "medium", label: "Medium", hint: "Directionally sound" },
  { value: "high", label: "High", hint: "Ready to defend" },
];

const SECTIONS: {
  key: keyof Omit<DecisionDraft, "confidence">;
  label: string;
  prompt: string;
  placeholder: string;
  rows: number;
}[] = [
  {
    key: "problemStatement",
    label: "Problem statement",
    prompt: "What is broken, who is affected, and why it matters now?",
    placeholder:
      "Customers on Growth plans are seeing paid invoices flip back to unpaid after webhook processing…",
    rows: 5,
  },
  {
    key: "rootCause",
    label: "Root cause",
    prompt: "What evidence-backed explanation best fits what you found?",
    placeholder:
      "Out-of-order payment webhooks overwrite a successful payment because…",
    rows: 6,
  },
  {
    key: "proposedSolution",
    label: "Proposed solution",
    prompt: "What should Engineering change, and why this approach?",
    placeholder:
      "Ignore stale provider events by comparing event time to lastEventAt, and…",
    rows: 6,
  },
  {
    key: "risks",
    label: "Risks",
    prompt: "What could go wrong with this diagnosis or fix?",
    placeholder:
      "False positives if clocks skew; temporary invoice flicker during rollout;…",
    rows: 5,
  },
  {
    key: "validationPlan",
    label: "Validation plan",
    prompt: "How would you prove the fix works before and after ship?",
    placeholder:
      "Replay the Helix / Nova webhook pairs in staging; assert invoice status stays paid when…",
    rows: 6,
  },
];

function formatSavedAt(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DecisionWorkspace({
  workspaceId,
  variant = "embedded",
  onActivity,
}: DecisionWorkspaceProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<DecisionDraft>(emptyDecisionDraft);
  const [status, setStatus] = useState<"draft" | "submitted">("draft");
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const draftRef = useRef(draft);
  const dirtyRef = useRef(false);
  const statusRef = useRef(status);
  const autosaveTimer = useRef<number | null>(null);
  const persistRef = useRef<(source: "autosave" | "manual_save") => Promise<void>>(
    async () => undefined,
  );

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const persist = useCallback(
    async (source: "autosave" | "manual_save") => {
      setSaveState("saving");
      setError(null);

      try {
        const response = await fetch(
          `/api/workspaces/${workspaceId}/decision`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              draft: draftRef.current,
              source,
            }),
          },
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to save draft.");
        }

        dirtyRef.current = false;
        setStatus(data.decision.status);
        setSavedAt(data.decision.updatedAt);
        setSaveState("saved");
        if (source === "manual_save") {
          onActivity?.();
        }
      } catch (saveError) {
        setSaveState("error");
        setError(
          saveError instanceof Error
            ? saveError.message
            : "Failed to save draft.",
        );
      }
    },
    [workspaceId, onActivity],
  );

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  function scheduleAutosave() {
    if (statusRef.current === "submitted") return;
    if (autosaveTimer.current) {
      window.clearTimeout(autosaveTimer.current);
    }
    autosaveTimer.current = window.setTimeout(() => {
      if (!dirtyRef.current) return;
      void persistRef.current("autosave");
    }, 1400);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(
          `/api/workspaces/${workspaceId}/decision`,
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load decision.");
        }

        if (cancelled) return;

        if (data.decision) {
          setDraft(data.decision.draft);
          setStatus(data.decision.status);
          setSavedAt(data.decision.updatedAt);
          setSaveState("saved");
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load decision.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
      if (autosaveTimer.current) {
        window.clearTimeout(autosaveTimer.current);
      }
    };
  }, [workspaceId]);

  function updateField<K extends keyof DecisionDraft>(
    key: K,
    value: DecisionDraft[K],
  ) {
    if (status === "submitted") return;

    setDraft((current) => ({ ...current, [key]: value }));
    dirtyRef.current = true;
    setSaveState("idle");
    scheduleAutosave();
  }

  async function handleSaveDraft() {
    if (autosaveTimer.current) {
      window.clearTimeout(autosaveTimer.current);
    }
    await persist("manual_save");
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      if (autosaveTimer.current) {
        window.clearTimeout(autosaveTimer.current);
      }

      const response = await fetch(
        `/api/workspaces/${workspaceId}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ draft: draftRef.current }),
        },
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to submit investigation.");
      }

      setStatus("submitted");
      setSavedAt(data.decision.updatedAt);
      setSaveState("saved");
      setConfirmOpen(false);
      dirtyRef.current = false;
      onActivity?.();
      router.push(`/work/${workspaceId}/report`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to submit investigation.",
      );
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  const readOnly = status === "submitted";
  const savedLabel = formatSavedAt(savedAt);

  useEffect(() => {
    if (!confirmOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        setConfirmOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, submitting]);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-apt-paper",
        variant === "page" && "min-h-dvh",
      )}
    >
      <div className="shrink-0 border-b bg-background px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="apt-eyebrow">Decision workspace</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">
              Write your investigation
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
              Capture how you reason — revise freely. Drafts autosave as you
              write.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {saveState === "saving" && (
              <span className="inline-flex items-center gap-1.5">
                <LoaderCircle className="size-3.5 animate-spin" />
                Saving…
              </span>
            )}
            {saveState === "saved" && savedLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-600" />
                Saved · {savedLabel}
              </span>
            )}
            {saveState === "error" && (
              <span className="text-destructive">Save failed</span>
            )}
            {readOnly && (
              <span className="rounded-md border bg-muted/40 px-2 py-1 font-medium text-foreground">
                Submitted
              </span>
            )}
          </div>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div
          className={cn(
            "mx-auto w-full space-y-8 px-6 py-8",
            variant === "page" ? "max-w-3xl" : "max-w-3xl",
          )}
        >
          {loading ? (
            <div className="space-y-6" aria-busy="true" aria-live="polite">
              <p className="text-sm text-muted-foreground">Loading draft…</p>
              <div className="h-28 animate-pulse rounded-md bg-muted/50" />
              <div className="h-36 animate-pulse rounded-md bg-muted/40" />
              <div className="h-28 animate-pulse rounded-md bg-muted/30" />
            </div>
          ) : (
            <>
              {SECTIONS.map((section, index) => (
                <section key={section.key} className="space-y-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[11px] text-muted-foreground" aria-hidden>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <label
                        htmlFor={`decision-${section.key}`}
                        className="text-base font-semibold tracking-tight"
                      >
                        {section.label}
                      </label>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {section.prompt}
                      </p>
                    </div>
                  </div>
                  <textarea
                    id={`decision-${section.key}`}
                    aria-label={section.label}
                    value={draft[section.key]}
                    onChange={(event) =>
                      updateField(section.key, event.target.value)
                    }
                    placeholder={section.placeholder}
                    rows={section.rows}
                    disabled={readOnly || loading}
                    className={cn(
                      "w-full resize-y rounded-md border border-black/10 bg-white px-4 py-3.5 text-[15px] leading-7 text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/70",
                      "focus-visible:border-apt-ink/40 focus-visible:ring-3 focus-visible:ring-apt-ink/10",
                      "disabled:cursor-not-allowed disabled:bg-muted/30 disabled:opacity-80",
                    )}
                  />
                </section>
              ))}

              <section className="space-y-3 border-t pt-8">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    06
                  </span>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight">
                      Confidence level
                    </h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      How sure are you in this write-up?
                    </p>
                  </div>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Confidence level"
                  className="grid gap-2 sm:grid-cols-3"
                >
                  {CONFIDENCE_OPTIONS.map((option) => {
                    const selected = draft.confidence === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={readOnly}
                        onClick={() => updateField("confidence", option.value)}
                        className={cn(
                          "rounded-md border px-4 py-3 text-left transition-colors duration-150",
                          selected
                            ? "border-apt-ink bg-apt-ink text-white"
                            : "border-black/10 bg-white hover:bg-muted/40",
                          readOnly && "cursor-not-allowed opacity-80",
                        )}
                      >
                        <p className="text-sm font-medium">{option.label}</p>
                        <p
                          className={cn(
                            "mt-0.5 text-xs",
                            selected
                              ? "text-white/70"
                              : "text-muted-foreground",
                          )}
                        >
                          {option.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
        </div>
      </ScrollArea>

      <div className="shrink-0 border-t bg-background px-6 py-4">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          {variant === "page" ? (
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href={`/work/${workspaceId}`} />}
            >
              Back to workspace
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              You can keep investigating and come back to revise.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={readOnly || loading || saveState === "saving"}
              onClick={() => void handleSaveDraft()}
            >
              Save Draft
            </Button>
            <Button
              type="button"
              disabled={readOnly || loading || submitting}
              onClick={() => setConfirmOpen(true)}
            >
              Submit Investigation
            </Button>
          </div>
        </div>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6"
          onClick={() => {
            if (!submitting) setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
            className="w-full max-w-md rounded-lg border bg-background p-6 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="submit-confirm-title"
              className="text-lg font-semibold tracking-tight"
            >
              Submit investigation?
            </h3>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Once submitted, your work will be evaluated based on both your
              final answer and how you worked.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
              >
                Keep editing
              </Button>
              <Button
                type="button"
                disabled={submitting}
                aria-busy={submitting}
                onClick={() => void handleSubmit()}
              >
                {submitting ? "Evaluating…" : "Confirm submit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
