import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirectPath } from "@/lib/auth/redirect";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const params = await searchParams;
  const nextParam = params.next;
  const nextPath = safeRedirectPath(
    typeof nextParam === "string" ? nextParam : undefined,
    "/workplace",
  );

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-16">
      <AuthForm nextPath={nextPath} />
    </main>
  );
}
