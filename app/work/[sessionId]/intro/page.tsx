import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { briefing } from "@/lib/scenarios/northstar/briefing";
import { getWorkspace } from "@/lib/workspaces/start";

const PUBLIC_COPY = {
  company: "Northstar",
  incident:
    "Several customers reported inconsistent invoice payment status after checkout — payments that succeeded with the provider later appear failed or unpaid in Northstar.",
};

export default async function IntroPage({
  params,
}: PageProps<"/work/[sessionId]/intro">) {
  const { sessionId: workspaceId } = await params;
  const workspace = await getWorkspace(workspaceId);

  if (!workspace) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Card>
        <CardHeader>
          <CardDescription>{PUBLIC_COPY.company}</CardDescription>
          <CardTitle className="text-3xl">{briefing.headline}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="space-y-4 text-sm leading-7 text-muted-foreground">
            {briefing.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="rounded-xl border bg-muted/20 p-5">
            <p className="text-sm font-medium">Incident</p>
            <p className="mt-2 text-sm leading-7">{PUBLIC_COPY.incident}</p>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium">What we expect</p>
            <ul className="space-y-2 text-sm leading-6 text-muted-foreground">
              {briefing.expectations.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button nativeButton={false} render={<Link href={`/work/${workspaceId}`} />}>
              Enter the workplace
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/workplace" />}
            >
              Back
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
