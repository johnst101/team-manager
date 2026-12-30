import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/server/auth/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await getSession()) {
    redirect("/roster");
  }

  return (
    <main className="mx-auto max-w-sm p-4">
      <h1 className="mb-4 text-2xl font-bold">Sign in</h1>
      <LoginForm />
      <p className="mt-4 text-sm">
        <Link href="/" className="text-blue-600 hover:underline">
          ← Home
        </Link>
      </p>
    </main>
  );
}
