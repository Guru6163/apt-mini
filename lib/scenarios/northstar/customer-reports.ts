import type { CustomerReport } from "@/types/scenario";

export const customerReports: CustomerReport[] = [
  {
    id: "report-lumen",
    customer: "Lumen Analytics",
    plan: "Growth",
    subject: "Charged but invoice flipped back to unpaid",
    reportedAt: "2026-08-24T14:25:00Z",
    severity: "high",
    invoiceId: "inv_8f2a",
    amount: "$4,800.00",
    body: `We completed checkout for invoice inv_8f2a around 2:02pm UTC. Bank shows the charge, and we briefly saw "Paid" in the Northstar portal. About 15–20 minutes later the invoice shows Unpaid again and finance can't close the books.

Stripe customer portal (our side) still lists the payment as successful. Please advise — we do not want to pay twice.`,
  },
  {
    id: "report-orbit",
    customer: "Orbit Freight",
    plan: "Enterprise",
    subject: "Success email then unpaid invoice",
    reportedAt: "2026-08-24T14:35:00Z",
    severity: "high",
    invoiceId: "inv_3bb1",
    amount: "$12,250.00",
    body: `Receipt email said payment succeeded for inv_3bb1. Card statement has the charge. Northstar now shows the invoice as Open/Unpaid and is nudging us to pay again.

This happened once before last month but we couldn't reproduce. Happy to jump on a call.`,
  },
  {
    id: "report-nimbus",
    customer: "Nimbus Legal",
    plan: "Starter",
    subject: "Payment confirmed — all good?",
    reportedAt: "2026-08-24T14:50:00Z",
    severity: "low",
    invoiceId: "inv_c901",
    amount: "$890.00",
    body: `Just confirming inv_c901. We got the paid email and the portal still shows Paid. No issue on our side — filing only because Support asked customers who paid today to confirm status.

(Including in case you're correlating afternoon payments.)`,
  },
  {
    id: "report-helix",
    customer: "Helix Biotech",
    plan: "Growth",
    subject: "Card declined — invoice still open (expected?)",
    reportedAt: "2026-08-24T15:20:00Z",
    severity: "medium",
    invoiceId: "inv_771x",
    amount: "$2,100.00",
    body: `Our AP card was declined (expired card). Invoice inv_771x correctly still shows unpaid. We'll update the card and retry tomorrow.

Flagging only because we saw the other status threads in the status page comments.`,
  },
];
