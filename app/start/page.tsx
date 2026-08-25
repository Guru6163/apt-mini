"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function StartPage() {
  const router = useRouter();
  const [candidateName, setCandidateName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startSession(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: candidateName.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to create session.");
      }

      router.push(`/work/${data.session.id}/intro`);
    } catch (startError) {
      setError(
        startError instanceof Error
          ? startError.message
          : "Failed to create session.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6 py-16">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Start the Northstar simulation</CardTitle>
          <CardDescription>
            You&apos;ll join as a Software Engineer investigating a billing
            incident. Apt will observe your work and generate a capability
            report afterward.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void startSession(event)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="candidateName">Your name (optional)</Label>
              <Input
                id="candidateName"
                value={candidateName}
                onChange={(event) => setCandidateName(event.target.value)}
                placeholder="Alex Chen"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Creating session..." : "Enter Northstar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
