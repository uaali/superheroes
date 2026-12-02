import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm } from "@/components/action-form";
import { PinField } from "@/components/pin-field";
import { Field } from "@/components/ui";
import { loginAction } from "@/app/actions/auth";
import { HELP_LINK, HELP_PHONE } from "@/lib/config";

export const metadata = { title: "Log in | Superheroes Holiday Challenge" };

const FORGOT_MESSAGE = "Hello Masjid Al-ameen, I forgot my PIN for the Superheroes Holiday Challenge. My child's name is: ";

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in"
      intro="Use the phone number and PIN you registered with."
      footer={<>New here? <Link href="/register" className="font-bold underline">Register your child</Link></>}
    >
      <ActionForm action={loginAction} submitLabel="Log in" pendingLabel="Logging in…">
        <Field label="Phone number" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" />
        <PinField label="PIN" name="pin" autoComplete="current-password" placeholder="6 digits" />
        <a href="#help" className="flex min-h-11 w-fit items-center font-semibold underline underline-offset-4">Forgot your PIN?</a>
      </ActionForm>

      <section id="help" className="mt-10 grid scroll-mt-6 gap-3 border-l-8 border-gold bg-white px-5 py-5">
        <h2 className="text-2xl font-bold">Forgot your PIN or need help?</h2>
        <p className="text-midnight/80">
          Message us on WhatsApp from the number you registered with. An organiser will send you a temporary PIN, and you choose your own PIN when you log in.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={`${HELP_LINK}?text=${encodeURIComponent(FORGOT_MESSAGE)}`}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-gold px-6 py-3 text-lg font-bold text-midnight hover:bg-[#ffc83a]"
          >
            Message us on WhatsApp
          </a>
          <a
            href={`tel:${HELP_PHONE.replace(/\s/g, "")}`}
            className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-cape px-6 py-3 text-lg font-bold text-cape hover:bg-sky"
          >
            Call {HELP_PHONE}
          </a>
        </div>
      </section>
    </AuthShell>
  );
}
