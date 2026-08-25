import type { ScenarioFile } from "@/types/scenario";

export const files: ScenarioFile[] = [
  {
    id: "readme",
    name: "README.md",
    path: "README.md",
    kind: "doc",
    description: "Payments service overview and local development notes",
    content: `# Northstar Payments Service

Internal service that records provider payment intents and keeps invoice status in sync.

## Responsibilities

- Accept Stripe webhooks for payment lifecycle events
- Persist payment attempts against invoices
- Mirror payment status onto invoices for the customer portal

## Design notes

Webhook handlers are **idempotent by \`event.id\`**. Replaying the same Stripe event is safe.

We treat the latest applied webhook as the source of truth for \`payments.status\`. Invoice status is derived from the linked payment.

## Layout

\`\`\`
payments/          provider webhook + payment domain
invoices/          invoice status helpers
database/          schema definitions
logs/              production excerpts (ops)
support/           escalations & prior notes
\`\`\`

## Local

\`\`\`bash
pnpm dev:payments
\`\`\`

Questions → #payments-platform on Slack.
`,
  },
  {
    id: "payment-ts",
    name: "payment.ts",
    path: "payments/payment.ts",
    kind: "code",
    description: "Payment domain types and status mapping",
    content: `export type PaymentStatus =
  | "requires_payment_method"
  | "processing"
  | "succeeded"
  | "failed";

export type Payment = {
  id: string;
  invoiceId: string;
  providerPaymentId: string;
  status: PaymentStatus;
  amountCents: number;
  currency: string;
  /** Last provider event time we believe is authoritative */
  lastEventAt: string | null;
  updatedAt: string;
};

export function mapStripeStatus(
  eventType: string,
): PaymentStatus | null {
  switch (eventType) {
    case "payment_intent.processing":
      return "processing";
    case "payment_intent.succeeded":
      return "succeeded";
    case "payment_intent.payment_failed":
      return "failed";
    case "payment_intent.requires_action":
      return "requires_payment_method";
    default:
      return null;
  }
}

export function isTerminal(status: PaymentStatus): boolean {
  return status === "succeeded" || status === "failed";
}
`,
  },
  {
    id: "webhook-ts",
    name: "webhook.ts",
    path: "payments/webhook.ts",
    kind: "code",
    description: "Stripe webhook ingress and status application",
    content: `import { db } from "../database/client";
import { mapStripeStatus } from "./payment";
import { applyProviderStatus } from "./paymentService";
import { syncInvoiceFromPayment } from "../invoices/invoiceService";

/**
 * Stripe may deliver events more than once. We store event.id to skip duplicates.
 * Ordering between different event ids is not handled here — see paymentService.
 */
export async function handleStripeWebhook(raw: Stripe.Event) {
  const alreadySeen = await db.webhookEvents.findByEventId(raw.id);
  if (alreadySeen) {
    return { ok: true, deduped: true };
  }

  await db.webhookEvents.insert({
    eventId: raw.id,
    type: raw.type,
    receivedAt: new Date().toISOString(),
    providerCreatedAt: new Date(raw.created * 1000).toISOString(),
    payload: raw,
  });

  const status = mapStripeStatus(raw.type);
  if (!status) {
    return { ok: true, ignored: true };
  }

  const paymentIntent = raw.data.object as Stripe.PaymentIntent;
  const payment = await db.payments.findByProviderId(paymentIntent.id);
  if (!payment) {
    return { ok: false, error: "payment_not_found" };
  }

  await applyProviderStatus({
    paymentId: payment.id,
    status,
    eventId: raw.id,
    // providerCreatedAt is recorded on webhook_events but not consulted below
    providerCreatedAt: new Date(raw.created * 1000),
  });

  await syncInvoiceFromPayment(payment.id);

  return { ok: true };
}
`,
  },
  {
    id: "payment-service",
    name: "paymentService.ts",
    path: "payments/paymentService.ts",
    kind: "code",
    description: "Applies provider status updates onto payments",
    content: `import { db } from "../database/client";
import type { PaymentStatus } from "./payment";

type ApplyArgs = {
  paymentId: string;
  status: PaymentStatus;
  eventId: string;
  providerCreatedAt: Date;
};

/**
 * Persists the provider-reported status onto the payment row.
 *
 * Note: product requirement from Q2 was "portal should reflect webhook truth quickly".
 * We always write the incoming status when the event id is new.
 */
export async function applyProviderStatus(args: ApplyArgs) {
  const payment = await db.payments.findById(args.paymentId);
  if (!payment) {
    throw new Error("payment_not_found");
  }

  // Intentionally simple: each new event id updates status.
  // We do not compare args.providerCreatedAt to payment.lastEventAt.
  await db.payments.update(args.paymentId, {
    status: args.status,
    lastEventAt: args.providerCreatedAt.toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await db.paymentStatusAudit.insert({
    paymentId: args.paymentId,
    eventId: args.eventId,
    fromStatus: payment.status,
    toStatus: args.status,
    at: new Date().toISOString(),
  });

  return { paymentId: args.paymentId, status: args.status };
}
`,
  },
  {
    id: "invoice-service",
    name: "invoiceService.ts",
    path: "invoices/invoiceService.ts",
    kind: "code",
    description: "Mirrors payment status onto invoices",
    content: `import { db } from "../database/client";

const PAYMENT_TO_INVOICE: Record<string, string> = {
  requires_payment_method: "open",
  processing: "open",
  succeeded: "paid",
  failed: "open",
};

/**
 * Keeps invoice.status aligned with the linked payment.
 * Customer portal reads invoices.status directly.
 */
export async function syncInvoiceFromPayment(paymentId: string) {
  const payment = await db.payments.findById(paymentId);
  if (!payment) {
    throw new Error("payment_not_found");
  }

  const nextStatus = PAYMENT_TO_INVOICE[payment.status] ?? "open";

  await db.invoices.update(payment.invoiceId, {
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  });

  return { invoiceId: payment.invoiceId, status: nextStatus };
}

export async function getInvoice(invoiceId: string) {
  return db.invoices.findById(invoiceId);
}
`,
  },
  {
    id: "schema",
    name: "schema.ts",
    path: "database/schema.ts",
    kind: "code",
    description: "Database table definitions for payments domain",
    content: `/**
 * Simplified schema excerpt used by the payments service.
 * (Full migrations live in supabase/migrations — this mirrors runtime models.)
 */

export type InvoiceRow = {
  id: string;
  customerId: string;
  status: "draft" | "open" | "paid" | "void";
  amountCents: number;
  updatedAt: string;
};

export type PaymentRow = {
  id: string;
  invoiceId: string;
  providerPaymentId: string;
  status: string;
  lastEventAt: string | null;
  updatedAt: string;
};

export type WebhookEventRow = {
  id: string;
  eventId: string; // unique — Stripe event id
  type: string;
  receivedAt: string;
  providerCreatedAt: string;
  payload: unknown;
};

export type PaymentStatusAuditRow = {
  id: string;
  paymentId: string;
  eventId: string;
  fromStatus: string;
  toStatus: string;
  at: string;
};

// Indexes (ops notes):
// - webhook_events(event_id) UNIQUE
// - payments(provider_payment_id) UNIQUE
// - payment_status_audit(payment_id, at)
`,
  },
  {
    id: "payment-webhook-log",
    name: "payment-webhook.log",
    path: "logs/production/payment-webhook.log",
    kind: "log",
    description: "Production webhook receive log (excerpt)",
    content: `2026-08-24T14:02:01.112Z INFO  received event_id=evt_9a1 type=payment_intent.succeeded payment=pi_88kq invoice=inv_8f2a provider_created=2026-08-24T14:01:58Z
2026-08-24T14:02:01.140Z INFO  apply status payment=pay_441 from=processing to=succeeded event_id=evt_9a1
2026-08-24T14:02:01.155Z INFO  invoice sync invoice=inv_8f2a status->paid payment=pay_441
2026-08-24T14:02:18.004Z INFO  received event_id=evt_9a0 type=payment_intent.payment_failed payment=pi_88kq invoice=inv_8f2a provider_created=2026-08-24T14:01:51Z
2026-08-24T14:02:18.031Z INFO  apply status payment=pay_441 from=succeeded to=failed event_id=evt_9a0
2026-08-24T14:02:18.048Z INFO  invoice sync invoice=inv_8f2a status->open payment=pay_441
2026-08-24T14:11:44.220Z INFO  received event_id=evt_b21 type=payment_intent.succeeded payment=pi_a82m invoice=inv_3bb1 provider_created=2026-08-24T14:11:40Z
2026-08-24T14:11:44.241Z INFO  apply status payment=pay_902 from=processing to=succeeded event_id=evt_b21
2026-08-24T14:11:44.259Z INFO  invoice sync invoice=inv_3bb1 status->paid payment=pay_902
2026-08-24T14:12:03.880Z INFO  received event_id=evt_b19 type=payment_intent.payment_failed payment=pi_a82m invoice=inv_3bb1 provider_created=2026-08-24T14:11:33Z
2026-08-24T14:12:03.901Z INFO  apply status payment=pay_902 from=succeeded to=failed event_id=evt_b19
2026-08-24T14:12:03.918Z INFO  invoice sync invoice=inv_3bb1 status->open payment=pay_902
2026-08-24T14:40:12.010Z INFO  received event_id=evt_c01 type=payment_intent.succeeded payment=pi_z11q invoice=inv_c901 provider_created=2026-08-24T14:40:10Z
2026-08-24T14:40:12.028Z INFO  apply status payment=pay_110 from=processing to=succeeded event_id=evt_c01
2026-08-24T14:40:12.041Z INFO  invoice sync invoice=inv_c901 status->paid payment=pay_110
2026-08-24T15:05:33.500Z WARN  stripe retry storm region=us-east-1 lag_p95=27s
2026-08-24T15:06:02.114Z INFO  received event_id=evt_d77 type=payment_intent.payment_failed payment=pi_m77x invoice=inv_771x provider_created=2026-08-24T15:05:50Z
2026-08-24T15:06:02.130Z INFO  apply status payment=pay_773 from=requires_payment_method to=failed event_id=evt_d77
2026-08-24T15:06:02.144Z INFO  invoice sync invoice=inv_771x status->open payment=pay_773
`,
  },
  {
    id: "invoice-status-audit-log",
    name: "invoice-status-audit.log",
    path: "logs/production/invoice-status-audit.log",
    kind: "log",
    description: "Invoice status transitions mirrored from payments",
    content: `2026-08-24T14:02:01Z invoice=inv_8f2a open -> paid   reason=payment_sync payment=pay_441
2026-08-24T14:02:18Z invoice=inv_8f2a paid -> open   reason=payment_sync payment=pay_441
2026-08-24T14:11:44Z invoice=inv_3bb1 open -> paid   reason=payment_sync payment=pay_902
2026-08-24T14:12:03Z invoice=inv_3bb1 paid -> open   reason=payment_sync payment=pay_902
2026-08-24T14:40:12Z invoice=inv_c901 open -> paid   reason=payment_sync payment=pay_110
2026-08-24T15:06:02Z invoice=inv_771x open -> open   reason=payment_sync payment=pay_773
`,
  },
  {
    id: "slack-payments",
    name: "slack-payments-thread.md",
    path: "support/slack/payments-thread-0824.md",
    kind: "doc",
    description: "Slack excerpt from #payments-platform",
    content: `# #payments-platform — Aug 24

**maya (support)** 2:18 PM
Seeing weird portal states on Growth accounts. Customer got a payment success email, card was charged, then an hour later portal shows invoice unpaid. Anyone else?

**alex** 2:21 PM
Hmm. Stripe dashboard for inv_8f2a still shows succeeded on my side. Checking webhook delivery lag — us-east had elevated retries this afternoon.

**priya** 2:24 PM
Reminder: we made webhook apply idempotent by event id last sprint. Dupes shouldn't double-apply. If status is flipping, it's probably two different event ids.

**alex** 2:26 PM
Yeah. Looking at receive order vs provider created time next. Don't hotpatch yet.

**sarah** 2:31 PM
Please gather timestamps before we talk about a fix. Also check whether invoice sync is just echoing payment status.

**maya** 2:40 PM
Orbit Freight escalated too — same pattern. Nimbus looks fine (paid and stayed paid). Helix is a hard decline, probably unrelated.

**jordan (infra)** 3:05 PM
FYI Redis invoice cache hit rate is normal. No eviction storm today.
`,
  },
  {
    id: "prior-incident-notes",
    name: "incident-2026-06-redis-drift.md",
    path: "support/notes/incident-2026-06-redis-drift.md",
    kind: "doc",
    description: "Prior incident write-up (June 2026)",
    content: `# Incident — June 12, 2026 — Stale invoice cache

## Summary
Customer portal showed \`paid\` for ~20 minutes after refunds while Postgres already had \`open\`. Root cause was Redis cache TTL of 30m on \`invoice:status:{id}\` without bust on refund webhook.

## Fix
- Bust cache keys in \`syncInvoiceFromPayment\`
- Lower TTL to 60s as belt-and-suspenders

## Follow-ups
- [x] Cache bust on all invoice status writes
- [ ] Consider removing status cache entirely
- [ ] Add audit log for invoice transitions (done July)

## Notes
This was **not** a Stripe ordering issue. Provider events were fine; we served stale reads from cache.

If you see wrong portal status, check cache headers / \`invoice-status-audit.log\` before assuming webhook bugs.
`,
  },
  {
    id: "deploy-notes",
    name: "deploy-notes-payments-2026-08.md",
    path: "docs/releases/deploy-notes-payments-2026-08.md",
    kind: "doc",
    description: "Recent payments deploy notes",
    content: `# Payments deploy notes — August 2026

## Aug 18 — webhook idempotency
- Persist Stripe \`event.id\` before applying status
- Skip duplicate deliveries (at-least-once)

## Aug 20 — invoice sync latency
- Batch invoice updates in worker
- No change to status mapping rules

## Aug 22 — observability
- Added \`provider_created\` field to webhook receive logs
- Added payment status audit rows

## Known gaps
Ops asked for "event ordering guarantees" — still open, parked behind Q3 reliability epic.
`,
  },
];
