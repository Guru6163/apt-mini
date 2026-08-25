"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { emitWorkEvent } from "@/lib/trace/emit";

type SubmissionFormProps = {
  sessionId: string;
};

export function SubmissionForm({ sessionId }: SubmissionFormProps) {
  const router = useRouter();
  const [summary, setSummary] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [evidence, setEvidence] = useState("");
  const [recommendedActions, setRecommendedActions] = useState("");
  const [riskAssessment, setRiskAssessment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    await emitWorkEvent(sessionId, { type: "submission.started" });

    try {
      const response = await fetch(`/api/sessions/${sessionId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          rootCause,
          evidence: evidence
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
          recommendedActions: recommendedActions
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
          riskAssessment: riskAssessment.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Submission failed.");
      }

      router.push(`/work/${sessionId}/report`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Submission failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="summary">Incident summary</Label>
        <Textarea
          id="summary"
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          placeholder="What happened, who is affected, and why it matters."
          rows={4}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rootCause">Root cause</Label>
        <Textarea
          id="rootCause"
          value={rootCause}
          onChange={(event) => setRootCause(event.target.value)}
          placeholder="Your best evidence-backed explanation."
          rows={4}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="evidence">Evidence</Label>
        <Textarea
          id="evidence"
          value={evidence}
          onChange={(event) => setEvidence(event.target.value)}
          placeholder={"One item per line\npayment-webhook.log shows status remains paid after payment_failed"}
          rows={5}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="recommendedActions">Recommended actions</Label>
        <Textarea
          id="recommendedActions"
          value={recommendedActions}
          onChange={(event) => setRecommendedActions(event.target.value)}
          placeholder={"One item per line\nStop marking invoices paid on processing\nAdd rollback on payment_failed"}
          rows={5}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="riskAssessment">Risk assessment</Label>
        <Input
          id="riskAssessment"
          value={riskAssessment}
          onChange={(event) => setRiskAssessment(event.target.value)}
          placeholder="Customer trust, revenue reporting, rollout risk"
        />
      </div>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit investigation"}
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={`/work/${sessionId}`} />}
        >
          Back to workspace
        </Button>
      </div>
    </form>
  );
}
