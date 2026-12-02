import Link from "next/link";
import { Brand } from "@/components/brand";
import { logoutAction } from "@/app/actions/auth";
import { HELP_LINK, HELP_PHONE } from "@/lib/config";

export default function TrackerLayout({ children }: LayoutProps<"/tracker">) {
  return (
    <>
      <header className="border-b border-mortar bg-white">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-5 sm:py-3">
          <Link href="/tracker" aria-label="My children">
            <Brand />
          </Link>
          <div className="-mr-3 flex items-center">
            <Link href="/tracker/change-pin" className="flex min-h-11 items-center rounded-lg px-3 font-semibold underline underline-offset-4">Change PIN</Link>
            <form action={logoutAction}>
              <button className="min-h-11 rounded-lg px-3 font-semibold underline underline-offset-4">Log out</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-6 sm:px-5 sm:pt-8">{children}</div>
      <footer className="mx-auto w-full max-w-3xl px-4 pb-10 sm:px-5 text-midnight/75">
        Need help? <a className="font-bold underline" href={HELP_LINK}>WhatsApp {HELP_PHONE}</a>
      </footer>
    </>
  );
}
