import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { robots: { index: false } };

// The menu and everything else is only sent after the server has confirmed the visitor is an admin.
// Anyone else is redirected before any admin screen is rendered.
export default function ConsoleLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireAdmin();
  const { count } = await supabase.from("payments").select("id", { count: "exact", head: true }).eq("status", "pending");
  return (
    <>
      <header className="on-dark bg-midnight text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 sm:px-5 sm:py-3">
          <Link href="/admin" aria-label="Superheroes admin overview" className="order-1 py-1">
            <Brand tone="dark" />
          </Link>
          <form action={logoutAction} className="order-2 ml-auto md:order-3 md:ml-0">
            <button className="min-h-11 rounded-lg px-3 font-semibold underline underline-offset-4">Log out</button>
          </form>
          <nav aria-label="Admin" className="order-3 -mx-2 flex w-full items-center gap-1 overflow-x-auto md:order-2 md:mx-0 md:w-auto md:flex-1 md:overflow-visible">
            <Link href="/admin" className="flex min-h-11 shrink-0 items-center rounded-lg px-3 font-semibold hover:bg-white/10">Overview</Link>
            <Link href="/admin/payments" className="flex min-h-11 shrink-0 items-center rounded-lg px-3 font-semibold hover:bg-white/10">
              Payments
              {count ? <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-sm font-bold text-midnight">{count}</span> : null}
            </Link>
            <a href="/admin/export" className="flex min-h-11 shrink-0 items-center rounded-lg px-3 font-semibold hover:bg-white/10">Download Excel</a>
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-5 sm:pt-8">{children}</div>
    </>
  );
}
