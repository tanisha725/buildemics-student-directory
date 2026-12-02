"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/button";
import { Field, inputClass, Notice } from "@/components/form-fields";

export function AuthForm({ mode, next, googleEnabled }: { mode: "login" | "signup"; next: string; googleEnabled: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    if (mode === "signup" && name.length < 2) return setError("Please enter your full name.");
    if (password.length < 8) return setError("Your password must be at least 8 characters.");

    setPending(true);
    const result =
      mode === "signup"
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });
    setPending(false);

    if (result.error) {
      const code = result.error.code ?? "";
      setError(
        code.includes("USER_ALREADY_EXISTS")
          ? "An account with this email already exists. Try logging in instead."
          : code.includes("INVALID_EMAIL_OR_PASSWORD")
            ? "That email and password don't match. Please try again."
            : result.error.status === 429
              ? "Too many attempts. Please wait a minute and try again."
              : (result.error.message ?? "Something went wrong. Please try again."),
      );
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => authClient.signIn.social({ provider: "google", callbackURL: next })}
          >
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {mode === "signup" && (
          <Field label="Full name">
            <input name="name" autoComplete="name" required className={inputClass} placeholder="Your name" />
          </Field>
        )}
        <Field label="Email">
          <input name="email" type="email" autoComplete="email" required className={inputClass} placeholder="you@example.com" />
        </Field>
        <Field label="Password" hint={mode === "signup" ? "At least 8 characters." : undefined}>
          <input
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={8}
            className={inputClass}
          />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {mode === "signup" ? "Create account" : "Log in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-spark hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-spark hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
