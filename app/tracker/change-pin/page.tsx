import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { PinField } from "@/components/pin-field";
import { Loading } from "@/components/ui";
import { changePinAction } from "@/app/actions/auth";
import { requireParent } from "@/lib/auth";

export const metadata = { title: "Choose a new PIN | Superheroes Holiday Challenge" };

export default function ChangePinPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ChangePin />
    </Suspense>
  );
}

async function ChangePin() {
  const { user } = await requireParent({ allowTempPin: true });
  const forced = Boolean(user.app_metadata?.must_change_pin);
  return (
    <div className="grid max-w-xl gap-6">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{forced ? "Choose a new PIN" : "Change your PIN"}</h1>
      <p className="text-midnight/80">
        {forced
          ? "An organiser gave you a temporary PIN. Choose your own 6-digit PIN to continue."
          : "Choose a new 6-digit PIN. You will use it the next time you log in."}
      </p>
      <ActionForm action={changePinAction} submitLabel="Save new PIN" pendingLabel="Saving…">
        <PinField label="New PIN" name="pin" autoComplete="new-password" placeholder="6 digits" />
        <PinField label="Type the new PIN again" name="pin2" autoComplete="new-password" />
      </ActionForm>
    </div>
  );
}
