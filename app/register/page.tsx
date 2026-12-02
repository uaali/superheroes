import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm } from "@/components/action-form";
import { PinField } from "@/components/pin-field";
import { Field, Select } from "@/components/ui";
import { registerAction } from "@/app/actions/auth";

export const metadata = { title: "Register | Superheroes Holiday Challenge" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Register your child"
      intro="You will get a tracker for your child and a number to identify them. You can add more children later."
      footer={<>Already registered? <Link href="/login" className="font-bold underline">Log in</Link></>}
    >
      <ActionForm action={registerAction} submitLabel="Register" pendingLabel="Registering…" className="grid gap-10">
        <fieldset className="grid gap-4">
          <legend className="mb-1 font-display text-2xl font-bold">About you</legend>
          <Field label="Your full name" name="parent_name" autoComplete="name" />
          <Select label="You are the child's" name="relationship" options={["Parent", "Guardian"]} />
          <Field label="WhatsApp number" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" hint="This is how you will log in." />
          <Field label="Area of residence" name="area" />
          <PinField label="Choose a 6-digit PIN" name="pin" autoComplete="new-password" placeholder="6 digits" />
          <PinField label="Type the PIN again" name="pin2" autoComplete="new-password" />
        </fieldset>
        <fieldset className="grid gap-4">
          <legend className="mb-1 font-display text-2xl font-bold">About your child</legend>
          <Field label="Full name, as on their ID or school record" name="child_name" />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Age" name="age" type="number" inputMode="numeric" min={1} max={16} />
            <Select label="Gender" name="gender" options={["Male", "Female"]} />
          </div>
          <Field label="School" name="school" required={false} />
          <Field label="Class or grade" name="class_grade" required={false} />
        </fieldset>
      </ActionForm>
    </AuthShell>
  );
}
