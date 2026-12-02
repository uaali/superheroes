import Link from "next/link";
import { Suspense } from "react";
import { Loading, StatusPill } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { TARGET } from "@/lib/config";
import { childCode, money, statusOf, STATUS_LABEL, type Status } from "@/lib/format";
import { displayPhone } from "@/lib/phone";
import type { ChildRow } from "@/lib/types";

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().toLowerCase();
  const filter = typeof sp.status === "string" ? sp.status : "";

  const { supabase } = await requireAdmin();
  const [kidsRes, paidRes] = await Promise.all([
    supabase.from("child_overview").select("*").order("participant_no"),
    supabase.from("payments").select("amount").eq("status", "confirmed"),
  ]);
  const all = (kidsRes.data ?? []) as ChildRow[];
  const collected = (paidRes.data ?? []).reduce((s, r) => s + (r.amount as number), 0);

  const counts: Record<Status, number> = { building: 0, ready: 0, awaiting: 0, superhero: 0 };
  all.forEach((k) => counts[statusOf(k)]++);
  const tracked = all.reduce((s, k) => s + k.total, 0);

  const rows = all.filter((k) => {
    if (filter && statusOf(k) !== filter) return false;
    if (!q) return true;
    return [k.full_name, k.parent_name, k.phone, childCode(k.participant_no), k.area, k.school ?? ""].join(" ").toLowerCase().includes(q);
  });

  const stats: [string, string][] = [
    ["Children registered", String(all.length)],
    ["Recorded in trackers", money(tracked)],
    ["Awaiting confirmation", String(counts.awaiting)],
    ["Superheroes", String(counts.superhero)],
    ["Payments confirmed", money(collected)],
  ];

  return (
    <div className="grid gap-10">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Overview</h1>

      <dl className="grid grid-cols-2 gap-y-6 border-y border-mortar py-6 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="pr-4">
            <dd className="font-display text-2xl font-extrabold sm:text-3xl">{value}</dd>
            <dt className="text-midnight/75">{label}</dt>
          </div>
        ))}
      </dl>

      <section className="grid gap-4">
        <form className="flex flex-wrap items-end gap-3" role="search">
          <label className="grid w-full gap-1 sm:min-w-64 sm:flex-1 sm:w-auto">
            <span className="font-semibold">Search</span>
            <input name="q" defaultValue={q} placeholder="Child, parent, phone, number or area" className="min-h-12 rounded-xl border-2 border-mortar bg-white px-4 text-lg" />
          </label>
          <label className="grid w-full gap-1 sm:w-auto">
            <span className="font-semibold">Status</span>
            <select name="status" defaultValue={filter} className="min-h-12 rounded-xl border-2 border-mortar bg-white px-4 text-lg">
              <option value="">All</option>
              {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </select>
          </label>
          <button className="min-h-12 w-full rounded-xl bg-cape px-6 text-lg font-bold text-white hover:bg-cape-deep sm:w-auto">Search</button>
          {(q || filter) && <Link href="/admin" className="min-h-12 px-3 py-3 font-semibold underline underline-offset-4">Clear</Link>}
        </form>

        <p className="text-midnight/75">Showing {rows.length} of {all.length}</p>

        <ul className="divide-y divide-mortar border-y border-mortar md:hidden">
          {rows.map((k) => (
            <li key={k.id} className="grid gap-1 py-4">
              <Link href={`/admin/children/${k.id}`} className="w-fit text-lg font-bold underline underline-offset-4">{k.full_name}</Link>
              <p className="text-sm text-midnight/70">{childCode(k.participant_no)}, age {k.age}{k.school ? `, ${k.school}` : ""}</p>
              <p>{k.parent_name}, {displayPhone(k.phone)}</p>
              <p className="text-midnight/80">{k.area}</p>
              <p className="font-semibold">{money(k.total)} <span className="font-normal text-midnight/70">of {money(TARGET)}</span></p>
              <div className="mt-1"><StatusPill status={statusOf(k)} /></div>
            </li>
          ))}
          {rows.length === 0 && <li className="py-10 text-midnight/75">{all.length === 0 ? "No one has registered yet." : "No children match this search."}</li>}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-midnight text-sm">
                <th className="py-2 pr-4 font-bold">No.</th>
                <th className="py-2 pr-4 font-bold">Child</th>
                <th className="py-2 pr-4 font-bold">Parent</th>
                <th className="py-2 pr-4 font-bold">Area</th>
                <th className="py-2 pr-4 text-right font-bold">Total</th>
                <th className="py-2 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((k) => (
                <tr key={k.id} className="border-b border-mortar align-top hover:bg-white/70">
                  <td className="py-3 pr-4 font-semibold">{childCode(k.participant_no)}</td>
                  <td className="py-3 pr-4">
                    <Link href={`/admin/children/${k.id}`} className="font-bold underline underline-offset-4">{k.full_name}</Link>
                    <p className="text-sm text-midnight/70">Age {k.age}{k.school ? `, ${k.school}` : ""}</p>
                  </td>
                  <td className="py-3 pr-4">
                    {k.parent_name}
                    <p className="text-sm text-midnight/70">{displayPhone(k.phone)}</p>
                  </td>
                  <td className="py-3 pr-4">{k.area}</td>
                  <td className="py-3 pr-4 text-right font-semibold">{money(k.total)}<p className="text-sm font-normal text-midnight/70">of {money(TARGET)}</p></td>
                  <td className="py-3"><StatusPill status={statusOf(k)} /></td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-midnight/75">{all.length === 0 ? "No one has registered yet." : "No children match this search."}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
