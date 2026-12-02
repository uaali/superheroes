import Link from "next/link";
import { Suspense } from "react";
import { Wall } from "@/components/wall";
import { Loading, StatusPill } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { TARGET } from "@/lib/config";
import { childCode, money, statusOf } from "@/lib/format";
import type { ChildRow } from "@/lib/types";

export const metadata = { title: "My children | Superheroes Holiday Challenge" };

export default function TrackerHome({ searchParams }: PageProps<"/tracker">) {
  return (
    <Suspense fallback={<Loading />}>
      <Children searchParams={searchParams} />
    </Suspense>
  );
}

async function Children({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const welcome = (await searchParams).welcome === "1";
  const { supabase, parent } = await requireParent();
  const { data } = await supabase.from("child_overview").select("*").order("participant_no");
  const kids = (data ?? []) as ChildRow[];
  const first = parent.full_name.split(" ")[0];

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Hello, {first}</h1>
        <p className="mt-2 text-midnight/80">Open a tracker to add tasks for your child.</p>
      </div>

      {welcome && (
        <p role="status" className="border-l-8 border-gold bg-white px-5 py-4 text-lg">
          <strong>You are registered.</strong> Press <strong>Open tracker</strong> below to start adding tasks.
        </p>
      )}

      <ul className="divide-y divide-mortar border-y border-mortar">
        {kids.map((k) => (
          <li key={k.id}>
            <Link href={`/tracker/${k.id}`} className="group grid grid-cols-[4.5rem_1fr] items-center gap-4 py-5 hover:bg-white/60">
              <Wall total={k.total} className="w-full" />
              <div className="grid justify-items-start gap-1.5">
                <p className="font-display text-2xl font-bold">{k.full_name}</p>
                <p className="text-midnight/75">
                  {childCode(k.participant_no)}: {money(k.total)} of {money(TARGET)}
                </p>
                <StatusPill status={statusOf(k)} />
                <span className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-xl bg-gold px-5 py-2 text-lg font-bold text-midnight group-hover:bg-[#ffc83a]">
                  Open tracker
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 4l6 6-6 6" />
                  </svg>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Link href="/tracker/add-child" className="min-h-12 w-fit rounded-xl border-2 border-cape px-6 py-3 text-lg font-bold text-cape hover:bg-white">
        Add another child
      </Link>
    </div>
  );
}
