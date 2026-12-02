import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { Logo } from "@/components/logo";
import { Wall } from "@/components/wall";
import { ACCOUNT, HELP_LINK, HELP_PHONE, PAYBILL, TARGET } from "@/lib/config";
import { money } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main>
      <section className="on-dark bg-midnight text-white">
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-5 sm:pt-6">
          <div className="flex items-center justify-between gap-4">
            <Brand tone="dark" />
            <Suspense fallback={<LoginLink />}>
              <SessionLink />
            </Suspense>
          </div>
        </div>
        <div className="mx-auto grid w-full max-w-5xl gap-10 px-4 pb-12 pt-8 sm:px-5 md:grid-cols-[1.1fr_0.9fr] md:items-center md:gap-14 md:pb-20">
          <div className="grid content-start gap-7">
            <div className="grid gap-4">
              <h1 className="text-4xl font-extrabold sm:text-6xl">Superheroes Holiday Challenge</h1>
              <p className="max-w-[34ch] text-xl text-white/90">
                Your child does tasks at home. You pay them and record it here. At {money(TARGET)}, they become a Champion of Al-ameen.
              </p>
              <p className="text-white/75">Open to children aged 16 and below. Runs 10 November to 31 December.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-gold px-7 py-3 text-center text-lg font-bold text-midnight hover:bg-[#ffc83a] sm:flex-none">
                Register your child
              </Link>
              <Link href="/login" className="flex min-h-12 flex-1 items-center justify-center rounded-xl border-2 border-white/60 px-7 py-3 text-center text-lg font-bold hover:bg-white/10 sm:flex-none">
                Log in
              </Link>
            </div>
          </div>
          <figure className="mx-auto grid w-full max-w-[22rem] gap-3">
            <Wall total={3650} tone="dark" className="w-full" />
            <figcaption className="text-center text-white/80">Every KSh 100 your child earns lays one brick.</figcaption>
          </figure>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-5 sm:py-14">
        <h2 className="text-3xl font-bold">How it works</h2>
        <ol className="mt-6 grid max-w-2xl divide-y divide-mortar border-y border-mortar">
          {[
            ["Register your child", "It takes two minutes. Pick a 6-digit PIN to log in later."],
            ["Record each task", "When your child finishes a task and you pay them, add the task and the amount."],
            ["Send at " + money(TARGET), "Pay by M-Pesa, then enter the confirmation code in the tracker."],
            ["Become a Superhero", "Masjid Al-ameen confirms your payment and contacts you with the next steps."],
          ].map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-x-3 py-5 sm:grid-cols-[2.5rem_1fr] sm:gap-x-4">
              <span className="font-display text-3xl font-extrabold text-cape">{i + 1}</span>
              <div>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-1 text-midnight/80">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-gold">
        <div className="mx-auto grid w-full max-w-5xl gap-1 px-4 py-7 sm:px-5 sm:py-8 sm:grid-cols-[auto_1fr] sm:items-baseline sm:gap-x-10">
          <p className="font-display text-xl font-bold">Pay by M-Pesa</p>
          <p className="text-xl font-bold">Paybill {PAYBILL}, account {ACCOUNT}</p>
        </div>
      </section>

      <footer className="mx-auto grid w-full max-w-5xl gap-5 px-4 py-10 text-midnight/80 sm:px-5">
        <p>Need help? <a className="font-bold underline" href={HELP_LINK}>WhatsApp {HELP_PHONE}</a></p>
        <Logo className="h-12 w-auto" />
      </footer>
    </main>
  );
}

function LoginLink() {
  return (
    <Link href="/login" className="rounded-lg px-3 py-2 font-semibold text-white/90 underline underline-offset-4">
      Log in
    </Link>
  );
}

async function SessionLink() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return <LoginLink />;
  return (
    <Link href="/tracker" className="rounded-lg bg-white/15 px-4 py-2 font-semibold text-white hover:bg-white/25">
      My tracker
    </Link>
  );
}
