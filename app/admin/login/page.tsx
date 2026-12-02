import { AuthShell } from "@/components/auth-shell";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { adminLoginAction } from "@/app/actions/auth";

export const metadata = { robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <AuthShell title="Admin log in" intro="For Masjid Al-ameen organisers only.">
      <ActionForm action={adminLoginAction} submitLabel="Log in" pendingLabel="Logging in…">
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
      </ActionForm>
    </AuthShell>
  );
}
