import { redirect } from "next/navigation";
import { devPasswordInUse, isOwner } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in", robots: { index: false } };

export default async function Login() {
  if (await isOwner()) redirect("/admin");
  return (
    <div className="container" style={{ maxWidth: 420 }}>
      <h1>Sign in</h1>
      <p className="muted">Owner access to edit the site and see calendar details.</p>
      {devPasswordInUse() && (
        <p className="notice small">
          Local dev: no ADMIN_PASSWORD_HASH set, so the password is <code>admin</code>.
        </p>
      )}
      <LoginForm />
    </div>
  );
}
