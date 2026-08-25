import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const DARK = "#1D3045";

const LOOP = [
  "Work",
  "Observe",
  "Reason",
  "Collaborate",
  "Decide",
  "Evidence",
] as const;

export function LandingBelowFold() {
  return (
    <div style={{ backgroundColor: "#F7F8FA", color: DARK }}>
      {/* Core loop */}
      <section className="mx-auto max-w-5xl px-6 py-20 sm:px-8 md:py-28">
        <p className="mb-8 text-xs font-medium tracking-[0.25em] uppercase opacity-60">
          The loop
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-4 sm:gap-x-4">
          {LOOP.map((step, index) => (
            <div key={step} className="flex items-center gap-3 sm:gap-4">
              <span className="text-sm font-medium tracking-[0.12em] uppercase sm:text-base">
                {step}
              </span>
              {index < LOOP.length - 1 && (
                <span className="text-sm opacity-30" aria-hidden>
                  →
                </span>
              )}
            </div>
          ))}
        </div>

        <Separator className="my-12 opacity-40" />

        <p className="max-w-2xl text-lg leading-8 opacity-80 sm:text-xl sm:leading-9">
          Apt places people inside realistic workplaces and turns their actual
          work into evidence of capability.
        </p>
      </section>

      {/* Northstar */}
      <section className="border-t border-black/5">
        <div className="mx-auto max-w-5xl px-6 py-20 sm:px-8 md:py-28">
          <p className="mb-3 text-xs font-medium tracking-[0.25em] uppercase opacity-60">
            First simulation
          </p>
          <h2 className="text-3xl font-light tracking-tight sm:text-4xl">
            Northstar
          </h2>
          <p className="mt-5 max-w-xl text-base leading-7 opacity-75 sm:text-lg sm:leading-8">
            A SaaS billing incident. Invoices marked paid after payment provider
            rejections. You join as a Software Engineer and investigate like it
            is your first day on the job.
          </p>

          <div className="mt-10">
            <Button
              nativeButton={false}
              size="lg"
              className="h-11 gap-2 rounded-full px-6 text-xs tracking-[0.2em] uppercase"
              style={{ backgroundColor: DARK, color: "#fff" }}
              render={<Link href="/login" />}
            >
              Enter the workplace
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
