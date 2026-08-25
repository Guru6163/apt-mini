"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  signIn,
  signUp,
  type AuthActionState,
} from "@/lib/auth/actions";

const initialState: AuthActionState = { error: null };

type AuthFormProps = {
  nextPath?: string;
};

export function AuthForm({ nextPath = "/workplace" }: AuthFormProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const action = mode === "signin" ? signIn : signUp;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <div className="w-full max-w-sm space-y-7">
      <div className="space-y-2">
        <p className="apt-eyebrow">Apt Mini</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {mode === "signin" ? "Sign in" : "Create account"}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Enter the workplace to begin the Northstar assessment.
        </p>
      </div>

      <form action={formAction} className="space-y-4" aria-busy={pending}>
        <input type="hidden" name="next" value={nextPath} />

        {mode === "signup" && (
          <div className="space-y-2">
            <Label htmlFor="fullName">Name</Label>
            <Input
              id="fullName"
              name="fullName"
              autoComplete="name"
              placeholder="Alex Chen"
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
            aria-invalid={Boolean(state.error)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            required
            minLength={6}
            placeholder="••••••••"
            aria-invalid={Boolean(state.error)}
          />
        </div>

        {state.error && (
          <p role="alert" aria-live="polite" className="text-sm text-destructive">
            {state.error}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending
            ? "Please wait…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        {mode === "signin" ? (
          <>
            No account?{" "}
            <button
              type="button"
              className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:underline"
              onClick={() => setMode("signup")}
            >
              Sign up
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:underline"
              onClick={() => setMode("signin")}
            >
              Sign in
            </button>
          </>
        )}
      </p>
    </div>
  );
}
