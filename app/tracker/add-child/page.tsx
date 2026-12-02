import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Field, Loading, Select } from "@/components/ui";
import { addChildAction } from "@/app/actions/tracker";
import { requireParent } from "@/lib/auth";

export const metadata = { title: "Add a child | Superheroes Holiday Challenge" };

export default function AddChildPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Form />
    </Suspense>
  );
}

async function Form() {
  await requireParent();
  return (
    <div className="grid gap-6">
      <Link href="/tracker" className="w-fit font-semibold underline underline-offset-4">All children</Link>
      <h1 className="text-3xl font-extrabold sm:text-4xl">Add another child</h1>
      <ActionForm action={addChildAction} submitLabel="Add child" pendingLabel="Adding…">
        <Field label="Full name, as on their ID or school record" name="child_name" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Age" name="age" type="number" inputMode="numeric" min={1} max={16} />
          <Select label="Gender" name="gender" options={["Male", "Female"]} />
        </div>
        <Field label="School" name="school" required={false} />
        <Field label="Class or grade" name="class_grade" required={false} />
      </ActionForm>
    </div>
  );
}
