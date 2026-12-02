import Link from "next/link";
import { Brand } from "./brand";

export function AuthShell({ title, intro, children, footer }: { title: string; intro?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-5 sm:px-5 sm:pt-6">
      <Link href="/" aria-label="Back to the home page" className="inline-block">
        <Brand />
      </Link>
      <h1 className="mt-7 text-3xl font-extrabold sm:mt-8 sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 text-midnight/80">{intro}</p>}
      <div className="mt-8">{children}</div>
      {footer && <p className="mt-8 text-midnight/80">{footer}</p>}
    </main>
  );
}
