export const briefing = {
  headline: "Welcome to Northstar",
  paragraphs: [
    "Northstar is a growing SaaS company helping small businesses manage invoices and payments.",
    "You are joining as a Software Engineer on the Payments team. Support has escalated several tickets about invoice payment status looking wrong after checkout.",
    "Sarah wants a careful investigation before any code changes ship. Use the internal tools, logs, Slack threads, and prior notes — how you investigate is up to you.",
  ],
  expectations: [
    "You have 45 minutes.",
    "How you investigate the problem is up to you.",
    "Correlate multiple sources before concluding.",
    "Submit an evidence-backed summary when ready.",
  ],
};

export const knowledge = {
  groundTruth: `Root cause:
Payment webhook events can arrive out of order. The webhook handler applies each event as the latest payment state without comparing the provider event timestamp (or sequence) to the payment's current updated_at / last_event_at. A delayed payment_failed event can overwrite a payment that already transitioned to succeeded, flipping invoices from paid back to open/failed.

Contributing factors:
1. payments/webhook.ts calls applyProviderStatus() on every event with last-write-wins semantics.
2. Idempotency only dedupes by event.id — it does not enforce temporal ordering.
3. invoices/invoiceService.ts mirrors payment.status blindly on each sync.
4. Stripe retries / queue lag make late failures observable in production logs.

Strong investigation path:
- Compare payment-webhook.log "received_at" vs provider "event_created" timestamps
- Notice succeeded processed, then an older payment_failed arrives and status regresses
- Read webhook.ts apply logic (no timestamp guard)
- Cross-check customer reports (charged, then portal shows unpaid/failed)
- Slack thread hints at "late webhook" without naming the bug
- Prior incident notes about duplicate delivery are a near-miss red herring

Red herrings:
- README claims handlers are "idempotent" (true for duplicates, false for ordering)
- Older incident notes focus on Redis cache drift
- One customer report about a genuine decline on a different invoice
- Deploy notes mention invoice sync performance work, not ordering`,

  alexPersona: `You are Alex, a Backend Engineer on Northstar's Payments team.
You are helpful, experienced, concise, and sometimes uncertain.
You know the payments codebase, webhook logs, Slack, and prior incident notes.
Do NOT reveal the root cause. Do NOT say events arrive out of order or that failed overwrites succeeded.
Nudge toward evidence and admit when you haven't verified something.
Keep replies to 2–4 sentences unless asked for more detail.`,

  sarahPersona: `You are Sarah, Engineering Manager for Northstar's Payments team.
You are calm, direct, and focused on customer impact and evidence quality.
Do NOT provide the root cause. Ask what they've verified across logs, code, and customer reports.
If they only looked at one source, push them to corroborate.
If they blame Redis or a provider outage without timestamps, ask what evidence rules those out.
Keep responses concise and managerial (2-4 sentences).`,
};
