import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Field, Loading, StatusPill } from "@/components/ui";
import { Wall } from "@/components/wall";
import { addTaskAction, deleteTaskAction, submitPaymentAction } from "@/app/actions/tracker";
import { requireParent } from "@/lib/auth";
import { ACCOUNT, PAYBILL, TARGET } from "@/lib/config";
import { childCode, money, shortDate, statusOf } from "@/lib/format";
import type { ChildRow, PaymentRow, TaskRow } from "@/lib/types";

export default function ChildPage({ params }: PageProps<"/tracker/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Tracker params={params} />
    </Suspense>
  );
}

async function Tracker({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireParent();

  const [childRes, tasksRes, paymentsRes] = await Promise.all([
    supabase.from("child_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("*").eq("child_id", id).order("created_at", { ascending: false }),
    supabase.from("payments").select("*").eq("child_id", id).order("submitted_at", { ascending: false }),
  ]);
  const child = childRes.data as ChildRow | null;
  if (!child) notFound();
  const tasks = (tasksRes.data ?? []) as TaskRow[];
  const payments = (paymentsRes.data ?? []) as PaymentRow[];

  const status = statusOf(child);
  const remaining = Math.max(0, TARGET - child.total);
  const latest = payments[0];
  const rejected = latest?.status === "rejected" ? latest : undefined;

  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <Link href="/tracker" className="w-fit font-semibold underline underline-offset-4">All children</Link>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{child.full_name}</h1>
        <p className="text-midnight/80">Child number <strong>{childCode(child.participant_no)}</strong></p>
      </div>

      <section className="grid items-center gap-6 sm:grid-cols-[15rem_1fr] sm:gap-10">
        <Wall total={child.total} className="mx-auto w-full max-w-[15rem]" />
        <div className="grid gap-3">
          <p className="font-display text-4xl font-extrabold sm:text-5xl">{money(child.total)}</p>
          <p className="text-lg text-midnight/80">
            {remaining > 0 ? `${money(remaining)} to go until ${money(TARGET)}` : `You have reached ${money(TARGET)}`}
          </p>
          <div><StatusPill status={status} /></div>
        </div>
      </section>

      {status === "superhero" && (
        <section className="bg-midnight px-5 py-5 sm:px-6 sm:py-6 text-white">
          <h2 className="text-2xl font-bold sm:text-3xl text-gold">{child.full_name.split(" ")[0]} is a Superhero</h2>
          <p className="mt-2">Masjid Al-ameen confirmed your payment of {money(latest?.amount ?? child.total)}. We will contact you with the next steps.</p>
        </section>
      )}

      {status === "awaiting" && (
        <section className="bg-cape px-5 py-5 sm:px-6 sm:py-6 text-white">
          <h2 className="text-2xl font-bold">Payment sent, waiting for confirmation</h2>
          <p className="mt-2">M-Pesa code {latest?.mpesa_code}, amount {money(latest?.amount ?? child.total)}. You can keep adding tasks while you wait.</p>
        </section>
      )}

      {status === "ready" && (
        <section className="grid gap-5 border-l-8 border-gold bg-white px-5 py-5 sm:px-6 sm:py-6">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Send {money(child.total)} to Masjid Al-ameen</h2>
            {rejected && (
              <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-3 font-medium text-alert">
                We could not confirm code {rejected.mpesa_code}. {rejected.note}
              </p>
            )}
          </div>
          <ol className="grid list-decimal gap-1 pl-6 text-lg">
            <li>Open M-Pesa and choose Lipa na M-Pesa, then Pay Bill.</li>
            <li>Business number: <strong>{PAYBILL}</strong></li>
            <li>Account number: <strong>{ACCOUNT}</strong></li>
            <li>Amount: <strong>{money(child.total)}</strong></li>
          </ol>
          <ActionForm action={submitPaymentAction.bind(null, id)} submitLabel="Send payment code" pendingLabel="Sending…">
            <Field label="M-Pesa confirmation code" name="mpesa_code" autoCapitalize="characters" autoComplete="off" maxLength={50} placeholder="SLK4A7BC9D" hint="Copy the confirmation code from the M-Pesa message." />
          </ActionForm>
        </section>
      )}

      <section className="grid gap-4">
        <h2 className="text-2xl font-bold">Add a task</h2>
        <ActionForm action={addTaskAction.bind(null, id)} submitLabel="Add task" pendingLabel="Adding…" resetOnSuccess>
          <Field label="What did your child do?" name="description" maxLength={120} placeholder="Washed the dishes" />
          <Field label="Amount you paid (KSh)" name="amount" type="number" inputMode="numeric" min={1} placeholder="100" />
        </ActionForm>
      </section>

      <section className="grid gap-3">
        <h2 className="text-2xl font-bold">Tasks so far</h2>
        {tasks.length === 0 ? (
          <p className="text-midnight/75">No tasks yet. Add the first one above and a brick goes on the wall.</p>
        ) : (
          <ul className="divide-y divide-mortar border-y border-mortar">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-4 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.description}</p>
                  <p className="text-sm text-midnight/70">{shortDate(t.done_on + "T00:00:00Z")}</p>
                </div>
                <p className="font-display text-xl font-bold">{money(t.amount)}</p>
                <form action={deleteTaskAction.bind(null, id, t.id)}>
                  <button aria-label={`Remove ${t.description}`} className="min-h-11 rounded-lg px-3 font-semibold text-alert underline underline-offset-4">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
