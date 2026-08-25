"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  enterWorkspace,
  type EnterWorkspaceState,
} from "@/lib/workspaces/actions";

const initialState: EnterWorkspaceState = { error: null };

type WorkplaceIntroProps = {
  companyName: string;
  companyDescription: string;
  role: string;
  team: string;
  incident: string;
  timeLimitMinutes: number;
};

export function WorkplaceIntro({
  companyName,
  companyDescription,
  role,
  team,
  incident,
  timeLimitMinutes,
}: WorkplaceIntroProps) {
  const [state, formAction, pending] = useActionState(
    enterWorkspace,
    initialState,
  );

  const details = [
    { label: "Company", value: companyName },
    { label: "Role", value: role },
    { label: "Team", value: team },
    { label: "Time limit", value: `${timeLimitMinutes} minutes` },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(29,48,69,0.08),_transparent_55%)]">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
        <div className="space-y-10">
          <div className="space-y-4">
            <p className="text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
              Joining
            </p>
            <h1 className="text-5xl font-semibold tracking-tight md:text-6xl">
              {companyName}
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
              {companyDescription}
            </p>
          </div>

          <dl className="grid gap-4 border-y py-6 sm:grid-cols-2">
            {details.map((item) => (
              <div key={item.label} className="space-y-1">
                <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {item.label}
                </dt>
                <dd className="text-base font-medium">{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="space-y-3">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Incident
            </p>
            <p className="max-w-2xl text-xl leading-8 font-medium text-balance">
              {incident}
            </p>
          </div>

          <div className="max-w-xl space-y-2 rounded-2xl border bg-background/80 p-5">
            <p className="text-base font-medium">
              You have {timeLimitMinutes} minutes.
            </p>
            <p className="text-sm leading-6 text-muted-foreground">
              How you investigate the problem is up to you.
            </p>
          </div>

          <form action={formAction} className="flex flex-col items-start gap-3">
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Opening workspace..." : "Enter Workspace"}
              {!pending && <ArrowRight data-icon="inline-end" />}
            </Button>
            {state.error && (
              <p className="text-sm text-destructive">{state.error}</p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
