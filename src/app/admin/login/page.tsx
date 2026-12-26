import type { Metadata } from "next";
import { signIn } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { Wordmark } from "@/components/site/wordmark";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center px-5">
      <Wordmark />
      <h1 className="display-md mt-10 mb-6">Sign in</h1>
      <AdminForm action={signIn} submit="Sign in" className="space-y-4">
        <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" autoComplete="username" required className="field" /></div>
        <div><label htmlFor="password" className="label">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required className="field" /></div>
      </AdminForm>
    </main>
  );
}
