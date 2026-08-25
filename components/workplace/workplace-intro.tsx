"use client";

import { useActionState } from "react";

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
    <main className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-6 py-16">
        <div className="space-y-10">
          <div className="space-y-4">
            <p className="apt-eyebrow">Joining</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {companyName}
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              {companyDescription}
            </p>
          </div>

          <dl className="grid gap-5 border-y py-6 sm:grid-cols-2">
            {details.map((item) => (
              <div key={item.label} className="space-y-1">
                <dt className="apt-eyebrow">{item.label}</dt>
                <dd className="text-base font-medium">{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="space-y-3">
            <p className="apt-eyebrow">Incident</p>
            <p className="max-w-xl text-lg leading-8 font-medium text-balance sm:text-xl">
              {incident}
            </p>
            <p className="text-sm leading-6 text-muted-foreground">
              How you investigate the problem is up to you.
            </p>
          </div>

          <form action={formAction} className="flex flex-col items-start gap-3">
            <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>
              {pending ? "Opening workspace…" : "Enter Workspace"}
            </Button>
            {state.error && (
              <p role="alert" className="text-sm text-destructive">
                {state.error}
              </p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
