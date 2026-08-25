"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { northstarScenario } from "@/lib/scenarios/northstar";
import { emitWorkEvent } from "@/lib/trace/emit";

export default function IntroPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const scenario = northstarScenario;

  async function enterWorkspace() {
    await emitWorkEvent(params.sessionId, { type: "intro.completed" });
    router.push(`/work/${params.sessionId}`);
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Card>
        <CardHeader>
          <CardDescription>{scenario.company}</CardDescription>
          <CardTitle className="text-3xl">{scenario.briefing.headline}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="space-y-4 text-sm leading-7 text-muted-foreground">
            {scenario.briefing.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="rounded-xl border bg-muted/20 p-5">
            <p className="text-sm font-medium">Incident</p>
            <p className="mt-2 text-sm leading-7">{scenario.incident}</p>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium">What we expect</p>
            <ul className="space-y-2 text-sm leading-6 text-muted-foreground">
              {scenario.briefing.expectations.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void enterWorkspace()}>
              Enter the workplace
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/start" />}
            >
              Back
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
