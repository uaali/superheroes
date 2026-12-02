import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Field, Loading } from "@/components/ui";
import { reviewPaymentAction } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/auth";
import { HELP_LINK } from "@/lib/config";
import { childCode, money, shortDate } from "@/lib/format";
import { displayPhone } from "@/lib/phone";

type Pay = {
  id: string;
  mpesa_code: string;
  amount: number;
  status: "pending" | "confirmed" | "rejected";
  note: string | null;
  submitted_at: string;
  child_id: string;
  children: { participant_no: number; full_name: string; parents: { full_name: string; phone: string } };
};

export default function PaymentsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Payments />
    </Suspense>
  );
}

async function Payments() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("payments")
    .select("id, mpesa_code, amount, status, note, submitted_at, child_id, children(participant_no, full_name, parents(full_name, phone))")
    .order("submitted_at", { ascending: false });
  const all = (data ?? []) as unknown as Pay[];
  const pending = all.filter((p) => p.status === "pending").reverse(); // oldest first
  const done = all.filter((p) => p.status !== "pending").slice(0, 40);

  return (
    <div className="grid gap-12">
      <section className="grid gap-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Payments to confirm</h1>
        <p className="max-w-[60ch] text-midnight/80">
          Find each code in the M-Pesa statement for the paybill. Confirm only when the code and the amount both match. Confirming makes the child a Superhero.
        </p>
        {pending.length === 0 ? (
          <p className="border-y border-mortar py-8 text-midnight/75">Nothing waiting. New payment codes appear here.</p>
        ) : (
          <ul className="divide-y divide-mortar border-y border-mortar">
            {pending.map((p) => (
              <li key={p.id} className="grid gap-4 py-6 lg:grid-cols-[1fr_auto] lg:items-start">
                <div className="grid gap-1">
                  <p className="font-display text-3xl font-extrabold tracking-wide">{p.mpesa_code}</p>
                  <p className="text-xl font-bold">{money(p.amount)}</p>
                  <p>
                    <Link href={`/admin/children/${p.child_id}`} className="font-semibold underline underline-offset-4">
                      {p.children.full_name}
                    </Link>{" "}
                    ({childCode(p.children.participant_no)})
                  </p>
                  <p className="text-midnight/75">
                    {p.children.parents.full_name}, {displayPhone(p.children.parents.phone)}. Sent {shortDate(p.submitted_at)}.
                  </p>
                </div>
                <div className="grid items-end gap-3 sm:grid-cols-2 lg:w-[26rem]">
                  <ActionForm action={reviewPaymentAction.bind(null, p.id, "confirmed")} submitLabel="Confirm payment" pendingLabel="Confirming…" />
                  <ActionForm action={reviewPaymentAction.bind(null, p.id, "rejected")} submitLabel="Reject" pendingLabel="Rejecting…" buttonStyle="danger">
                    <Field label="Reason for the parent" name="note" required={false} placeholder="Amount does not match" />
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="text-2xl font-bold">Reviewed</h2>
        {done.length === 0 ? (
          <p className="text-midnight/75">Nothing reviewed yet.</p>
        ) : (
          <ul className="divide-y divide-mortar border-y border-mortar">
            {done.map((p) => (
              <li key={p.id} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-3">
                <span className="font-bold">{p.mpesa_code}</span>
                <span>{money(p.amount)}</span>
                <Link href={`/admin/children/${p.child_id}`} className="underline underline-offset-4">{p.children.full_name}</Link>
                <span className={p.status === "confirmed" ? "font-bold text-midnight" : "font-bold text-alert"}>
                  {p.status === "confirmed" ? "Confirmed" : "Rejected"}
                </span>
                {p.note && <span className="text-midnight/70">{p.note}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-midnight/70">Parents ask for help on <a className="font-semibold underline" href={HELP_LINK}>WhatsApp</a>.</p>
    </div>
  );
}
