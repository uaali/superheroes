import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading, StatusPill } from "@/components/ui";
import { Wall } from "@/components/wall";
import { ActionForm } from "@/components/action-form";
import { resetPinAction } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/auth";
import { TARGET } from "@/lib/config";
import { childCode, money, shortDate, statusOf } from "@/lib/format";
import { displayPhone } from "@/lib/phone";
import type { ChildRow, PaymentRow, TaskRow } from "@/lib/types";

export default function AdminChildPage({ params }: PageProps<"/admin/children/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [c, t, p] = await Promise.all([
    supabase.from("child_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("tasks").select("*").eq("child_id", id).order("created_at", { ascending: false }),
    supabase.from("payments").select("*").eq("child_id", id).order("submitted_at", { ascending: false }),
  ]);
  const child = c.data as ChildRow | null;
  if (!child) notFound();
  const tasks = (t.data ?? []) as TaskRow[];
  const payments = (p.data ?? []) as PaymentRow[];

  const info: [string, string][] = [
    ["Age", String(child.age)],
    ["Gender", child.gender],
    ["School", child.school ?? "Not given"],
    ["Class", child.class_grade ?? "Not given"],
    ["Area", child.area],
  ];

  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <Link href="/admin" className="w-fit font-semibold underline underline-offset-4">All children</Link>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{child.full_name}</h1>
        <p className="text-midnight/80">Child number <strong>{childCode(child.participant_no)}</strong></p>
      </div>

      <section className="grid items-center gap-6 sm:grid-cols-[13rem_1fr] sm:gap-10">
        <Wall total={child.total} className="mx-auto w-full max-w-[13rem]" />
        <div className="grid gap-3">
          <p className="font-display text-4xl font-extrabold sm:text-5xl">{money(child.total)}</p>
          <p className="text-midnight/80">of {money(TARGET)} from {child.task_count} {child.task_count === 1 ? "task" : "tasks"}</p>
          <div><StatusPill status={statusOf(child)} /></div>
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-2xl font-bold">Child</h2>
          <dl className="divide-y divide-mortar border-y border-mortar">
            {info.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-midnight/75">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="mb-3 text-2xl font-bold">Parent</h2>
          <dl className="divide-y divide-mortar border-y border-mortar">
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-midnight/75">Name</dt><dd className="text-right font-semibold">{child.parent_name} ({child.relationship})</dd></div>
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-midnight/75">Phone</dt><dd className="text-right font-semibold">{displayPhone(child.phone)}</dd></div>
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-midnight/75">WhatsApp</dt><dd><a className="font-semibold underline underline-offset-4" href={`https://wa.me/${child.phone}`}>Open chat</a></dd></div>
          </dl>
          <details className="mt-4 border-b border-mortar pb-4">
            <summary className="min-h-11 cursor-pointer py-2.5 font-semibold underline underline-offset-4">Parent forgot their PIN?</summary>
            <div className="mt-3 grid gap-3">
              <p className="text-midnight/80">
                This replaces their PIN with a temporary one. Their old PIN stops working, and they choose a new PIN when they next log in.
              </p>
              <ActionForm action={resetPinAction.bind(null, child.id)} submitLabel="Reset PIN" pendingLabel="Resetting…" buttonStyle="secondary" okDisplay="inline" />
            </div>
          </details>
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="text-2xl font-bold">Payments</h2>
        {payments.length === 0 ? (
          <p className="text-midnight/75">No payment sent yet.</p>
        ) : (
          <ul className="divide-y divide-mortar border-y border-mortar">
            {payments.map((x) => (
              <li key={x.id} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-3">
                <span className="font-bold">{x.mpesa_code}</span>
                <span>{money(x.amount)}</span>
                <span>Sent {shortDate(x.submitted_at)}</span>
                <span className={x.status === "confirmed" ? "font-bold text-midnight" : x.status === "rejected" ? "font-bold text-alert" : "font-bold text-cape"}>
                  {x.status === "confirmed" ? "Confirmed" : x.status === "rejected" ? "Rejected" : "Waiting"}
                </span>
                {x.note && <span className="text-midnight/70">{x.note}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-2xl font-bold">Tasks</h2>
        {tasks.length === 0 ? (
          <p className="text-midnight/75">No tasks recorded yet.</p>
        ) : (
          <ul className="divide-y divide-mortar border-y border-mortar">
            {tasks.map((x) => (
              <li key={x.id} className="flex items-baseline gap-4 py-3">
                <span className="min-w-0 flex-1 font-semibold">{x.description}</span>
                <span className="text-sm text-midnight/70">{shortDate(x.done_on + "T00:00:00Z")}</span>
                <span className="font-bold">{money(x.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
