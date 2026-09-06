"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logIn, type FormState } from "../actions";
import { Alert, Button, Card, Field, Input } from "@/components/ui";
import { PasswordField } from "@/components/password-field";

const initial: FormState = {};

export default function LoginPage() {
  const [state, action, pending] = useActionState(logIn, initial);

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Log in to your jinder account.</p>

      <form action={action} className="mt-6 space-y-4">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        <Field label="Email or username" required>
          <Input name="email" autoComplete="username" required placeholder="username or email" />
        </Field>
        {/* View button, no meter: there is nothing useful to say about a password you already have. */}
        <PasswordField required meter={false} autoComplete="current-password" />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        No account?{" "}
        <Link href="/signup" className="font-medium text-accent hover:underline">
          Sign up
        </Link>
      </p>
    </Card>
  );
}
