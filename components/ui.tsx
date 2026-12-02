import { STATUS_LABEL, type Status } from "@/lib/format";

export const INPUT =
  "w-full min-h-12 rounded-xl border-2 border-mortar bg-white px-4 py-3 text-lg text-midnight placeholder:text-midnight/45 focus-visible:border-cape";

export function Field({
  label,
  name,
  hint,
  type = "text",
  required = true,
  ...rest
}: { label: string; name: string; hint?: string; type?: string; required?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "type">) {
  return (
    <label className="grid gap-1.5">
      <span className="font-semibold">{label}{!required && <span className="font-normal text-midnight/60"> (optional)</span>}</span>
      <input name={name} type={type} required={required} className={INPUT} {...rest} />
      {hint && <span className="text-sm text-midnight/70">{hint}</span>}
    </label>
  );
}

export function Select({
  label,
  name,
  options,
  required = true,
}: { label: string; name: string; options: string[]; required?: boolean }) {
  return (
    <label className="grid gap-1.5">
      <span className="font-semibold">{label}</span>
      <select name={name} required={required} defaultValue="" className={INPUT}>
        <option value="" disabled>Choose</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

const PILL: Record<Status, string> = {
  building: "bg-mortar text-midnight",
  ready: "bg-gold text-midnight",
  awaiting: "bg-cape text-white",
  superhero: "bg-midnight text-gold",
};

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold ${PILL[status]}`}>
      {status === "superhero" && (
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" fill="currentColor">
          <path d="M10 1.5l2.5 5.3 5.8.8-4.2 4.1 1 5.8L10 14.7 4.9 17.5l1-5.8L1.7 7.6l5.8-.8z" />
        </svg>
      )}
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Loading() {
  return <p role="status" className="mx-auto w-full max-w-xl px-5 py-16 text-midnight/70">Loading…</p>;
}
