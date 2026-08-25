import Link from "next/link";
import { ArrowRight, Briefcase, Eye, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.08),_transparent_55%)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-20 md:py-28">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
          <Sparkles className="size-3.5" />
          Apt Mini proof of concept
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div className="space-y-6">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-6xl">
              Work is the application.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
              Apt puts candidates inside a realistic simulated workplace and
              observes how they investigate, collaborate, decide, and produce
              work. After the task, their activity becomes evidence of
              capability.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button nativeButton={false} render={<Link href="/start" />}>
                Start Northstar simulation
                <ArrowRight data-icon="inline-end" />
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="#how-it-works" />}
              >
                See how it works
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <p className="text-sm font-medium text-muted-foreground">
              First scenario
            </p>
            <h2 className="mt-2 text-2xl font-semibold">Northstar</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              A SaaS billing incident: invoices marked paid after payment
              provider rejections. You join as a Software Engineer and
              investigate like it is your first day on the job.
            </p>
            <div className="mt-6 flex items-center gap-3 text-sm">
              <Briefcase className="size-4 text-muted-foreground" />
              Software Engineer
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    {
      title: "Work",
      description:
        "Explore files, logs, customer reports, and internal docs inside a simulated company.",
    },
    {
      title: "Observe",
      description:
        "Every meaningful action is captured as a work trace — what was opened, asked, and decided.",
    },
    {
      title: "Collaborate",
      description:
        "Talk to AI coworkers and your manager the way you would in a real incident.",
    },
    {
      title: "Evaluate",
      description:
        "Submit your findings and receive an evidence-based capability report.",
    },
  ];

  return (
    <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20">
      <div className="mb-10 max-w-2xl">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Eye className="size-4" />
          Product loop
        </div>
        <h2 className="text-3xl font-semibold tracking-tight">
          From work to evidence
        </h2>
        <p className="mt-3 text-muted-foreground">
          This MVP is intentionally small: one company, one role, one incident,
          one report. But the loop is the product.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => (
          <div
            key={step.title}
            className="rounded-2xl border bg-card p-5 shadow-sm"
          >
            <div className="mb-4 flex size-8 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              {index + 1}
            </div>
            <h3 className="text-lg font-semibold">{step.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
