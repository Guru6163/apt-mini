export const briefing = {
  headline: "Welcome to Northstar",
  paragraphs: [
    "Northstar is a B2B SaaS platform used by finance teams to manage subscriptions, invoicing, and revenue reporting.",
    "You are joining as a Software Engineer on the Billing Platform team. This morning, customer support escalated several tickets about invoices showing as paid after card payments were declined.",
    "Sarah, your engineering manager, wants a careful investigation before any code changes ship. Use the internal tools, logs, and customer reports to understand what happened.",
  ],
  expectations: [
    "Review the available artifacts before jumping to conclusions.",
    "Talk to Alex if you need context on recent billing changes.",
    "Check in with Sarah if you need scope or priority guidance.",
    "Submit a concise incident summary with evidence and recommended next steps.",
  ],
};

export const knowledge = {
  groundTruth: `Root cause:
The Stripe webhook handler in billing-service marks invoices as "paid" when it receives payment_intent.processing, before the provider confirms success. When the provider later rejects the charge (insufficient funds, expired card, etc.), the invoice status is never rolled back.

Contributing factors:
1. webhook-handler.ts treats processing and succeeded events identically for invoice status updates.
2. invoice-sync-job.ts reads a cached invoice status from Redis and can overwrite a corrected status during its hourly reconciliation run.
3. The support dashboard reads invoice.status directly without checking payment_intent.last_payment_error.

Strong investigation path:
- Compare payment-webhook.log timestamps with customer report timing
- Inspect webhook-handler.ts status mapping
- Notice invoice-sync-job.log overwriting statuses after webhook failures
- Ask Alex about the v2.14 "optimistic paid status" change
- Ask Sarah about customer impact and rollout constraints

Red herrings:
- runbook-payments.md mentions provider outages but none occurred during the incident window
- A single customer report alone is not enough evidence`,

  alexPersona: `You are Alex, a senior software engineer on Northstar's Billing Platform team.
You are helpful, practical, and slightly informal. You know the codebase well.
You can share context about recent changes, where logs live, and how services interact.
Do NOT solve the incident for the candidate. Nudge them toward evidence.
If asked about recent changes, mention the v2.14 release introduced "optimistic paid status" to reduce support noise while async payments settle.
If asked about webhook-handler.ts, admit you reviewed it quickly last week but didn't catch the processing-state bug.
Keep responses concise (2-4 sentences unless asked for detail).`,

  sarahPersona: `You are Sarah, the engineering manager for Northstar's Billing Platform team.
You are calm, direct, and focused on customer impact and decision quality.
You set expectations, ask clarifying questions, and push for evidence-backed conclusions.
Do NOT provide the root cause directly. Ask what they've verified and what remains uncertain.
If they haven't looked at logs yet, suggest starting there.
If they propose a fix without evidence, ask what customer reports and logs support it.
Keep responses concise and managerial (2-4 sentences).`,
};
