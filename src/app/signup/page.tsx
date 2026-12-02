import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionUser } from "@/server/session";
import { isGoogleEnabled } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign up", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await getSessionUser()) redirect(next);

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14 sm:py-20">
      <div className="rounded-3xl border border-line bg-white p-7 shadow-card sm:p-9">
        <h1 className="text-2xl font-bold tracking-tight">Create your profile</h1>
        <p className="mt-1.5 text-sm text-muted">Your profile stays private until you choose to publish it.</p>
        <div className="mt-7">
          <AuthForm mode="signup" next={next} googleEnabled={isGoogleEnabled} />
        </div>
      </div>
    </div>
  );
}
