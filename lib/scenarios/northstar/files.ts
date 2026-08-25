import type { ScenarioFile } from "@/types/scenario";

export const files: ScenarioFile[] = [
  {
    id: "billing-overview",
    name: "billing-service-overview.md",
    path: "docs/billing/billing-service-overview.md",
    kind: "doc",
    description: "Architecture overview for the billing platform",
    content: `# Billing Service Overview

Northstar billing is composed of three primary services:

1. **billing-api** — customer-facing invoice and subscription APIs
2. **billing-worker** — async jobs including invoice sync and dunning
3. **billing-webhooks** — Stripe webhook ingestion and invoice status updates

## Data flow

\`\`\`
Stripe -> billing-webhooks -> Postgres (invoices)
                           -> Redis (invoice status cache)
billing-worker (hourly) -> reconciles invoice status from cache + provider
\`\`\`

## Important tables

- \`invoices\` — source of truth for customer invoice status
- \`payment_intents\` — provider payment state linked to invoices
- \`webhook_events\` — raw Stripe events for replay/debugging

Recent release **v2.14** changed webhook handling to reduce "pending payment" support tickets.`,
  },
  {
    id: "runbook-payments",
    name: "runbook-payments.md",
    path: "docs/runbooks/runbook-payments.md",
    kind: "doc",
    description: "Payments incident runbook",
    content: `# Payments Runbook

## Common issues

### Provider outage
Symptoms: spike in webhook retries, elevated 5xx from Stripe.
Action: pause dunning, post status page update, replay webhooks after recovery.

### Duplicate webhook delivery
Symptoms: repeated event IDs in webhook_events.
Action: handlers are idempotent by event ID — verify no duplicate invoice transitions.

### Invoice stuck in pending
Symptoms: customer paid but invoice still pending.
Action: check payment_intent status, manually reconcile via admin tool.

> Note: During the current incident window, Stripe status page showed no outages.`,
  },
  {
    id: "webhook-handler",
    name: "webhook-handler.ts",
    path: "services/billing-webhooks/src/handlers/webhook-handler.ts",
    kind: "code",
    description: "Stripe webhook handler implementation",
    content: `import { updateInvoiceStatus } from "../db/invoices";

const PAID_STATES = new Set(["processing", "succeeded"]);

export async function handlePaymentIntentEvent(event: Stripe.Event) {
  const paymentIntent = event.data.object as Stripe.PaymentIntent;
  const invoiceId = paymentIntent.metadata.invoice_id;

  if (!invoiceId) return;

  // v2.14: mark paid early so finance dashboard stops showing false "pending"
  if (PAID_STATES.has(paymentIntent.status)) {
    await updateInvoiceStatus(invoiceId, "paid");
    return;
  }

  if (paymentIntent.status === "requires_payment_method") {
    await updateInvoiceStatus(invoiceId, "open");
  }

  // BUG: no rollback path when status transitions processing -> requires_payment_method
}`,
  },
  {
    id: "payment-webhook-log",
    name: "payment-webhook.log",
    path: "logs/production/payment-webhook.log",
    kind: "log",
    description: "Recent Stripe webhook processing log",
    content: `2026-08-24T08:12:04Z INFO  event=payment_intent.processing invoice=inv_8f2a status->paid pi=pi_91kd
2026-08-24T08:12:18Z WARN  event=payment_intent.payment_failed invoice=inv_8f2a pi=pi_91kd error=card_declined
2026-08-24T08:12:18Z INFO  invoice=inv_8f2a status remains paid
2026-08-24T09:03:11Z INFO  event=payment_intent.processing invoice=inv_3bb1 status->paid pi=pi_a82m
2026-08-24T09:03:26Z WARN  event=payment_intent.payment_failed invoice=inv_3bb1 pi=pi_a82m error=insufficient_funds
2026-08-24T09:03:26Z INFO  invoice=inv_3bb1 status remains paid
2026-08-24T10:44:02Z INFO  event=payment_intent.processing invoice=inv_c901 status->paid pi=pi_z11q
2026-08-24T10:44:02Z INFO  event=payment_intent.succeeded invoice=inv_c901 status->paid pi=pi_z11q
2026-08-24T11:15:33Z INFO  event=payment_intent.processing invoice=inv_771x status->paid pi=pi_m77x
2026-08-24T11:15:49Z WARN  event=payment_intent.payment_failed invoice=inv_771x pi=pi_m77x error=expired_card
2026-08-24T11:15:49Z INFO  invoice=inv_771x status remains paid`,
  },
  {
    id: "invoice-sync-log",
    name: "invoice-sync-job.log",
    path: "logs/production/invoice-sync-job.log",
    kind: "log",
    description: "Hourly invoice reconciliation job log",
    content: `2026-08-24T09:00:01Z INFO  invoice-sync-job started window=hourly
2026-08-24T09:00:04Z INFO  cache hit invoice=inv_8f2a cached_status=paid
2026-08-24T09:00:04Z INFO  reconciled invoice=inv_8f2a status->paid source=redis_cache
2026-08-24T09:00:05Z INFO  cache hit invoice=inv_3bb1 cached_status=paid
2026-08-24T09:00:05Z INFO  reconciled invoice=inv_3bb1 status->paid source=redis_cache
2026-08-24T10:00:01Z INFO  invoice-sync-job started window=hourly
2026-08-24T10:00:03Z INFO  cache hit invoice=inv_771x cached_status=paid
2026-08-24T10:00:03Z INFO  reconciled invoice=inv_771x status->paid source=redis_cache
2026-08-24T11:00:01Z WARN  provider_status=requires_payment_method invoice=inv_771x cached_status=paid
2026-08-24T11:00:01Z INFO  reconciled invoice=inv_771x status->paid source=redis_cache`,
  },
  {
    id: "deploy-notes",
    name: "deploy-notes-v2.14.md",
    path: "docs/releases/deploy-notes-v2.14.md",
    kind: "doc",
    description: "Release notes for billing v2.14",
    content: `# Billing Platform v2.14

Released: 2026-08-20

## Changes

- Webhook handler now marks invoices paid on \`payment_intent.processing\`
- Added Redis cache write on invoice status transitions
- Invoice sync job prefers cache for reconciliation speed

## Rationale

Finance teams complained about invoices appearing unpaid during normal async card processing.
The change reduces support tickets during the 10-30s settlement window.

## Rollout

Deployed to 100% of production traffic on 2026-08-21.`,
  },
];
