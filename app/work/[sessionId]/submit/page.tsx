import { notFound } from "next/navigation";

import { SubmissionForm } from "@/components/workplace/submission-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSession } from "@/lib/sessions/create";

export default async function SubmitPage({
  params,
}: PageProps<"/work/[sessionId]/submit">) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);

  if (!session) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Submit your investigation</CardTitle>
          <CardDescription>
            Summarize what you found, what caused it, and what Northstar should
            do next. Apt will evaluate the work trace plus this submission.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SubmissionForm sessionId={sessionId} />
        </CardContent>
      </Card>
    </main>
  );
}
