"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import type { FormState } from "@/lib/form";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  submitLabel: string;
  pendingLabel?: string;
  resetOnSuccess?: boolean;
  /** "toast" (default) pops a short message. "inline" keeps it on the page, for text people must copy. */
  okDisplay?: "toast" | "inline";
  tone?: "light" | "dark";
  buttonStyle?: "primary" | "secondary" | "danger";
  className?: string;
  children?: React.ReactNode;
};

const BUTTON = {
  primary: "bg-gold text-midnight hover:bg-[#ffc83a]",
  secondary: "bg-cape text-white hover:bg-cape-deep",
  danger: "bg-white text-alert border-2 border-alert hover:bg-red-50",
};

export function ActionForm({ action, submitLabel, pendingLabel, resetOnSuccess, okDisplay = "toast", tone = "light", buttonStyle = "primary", className, children }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  // Next keeps a visited page's state alive. Without this, coming back to the page would show the old "Task added" message again.
  const handled = useRef<FormState>(undefined);

  useEffect(() => {
    if (!state?.ok || handled.current === state) return;
    handled.current = state;
    if (okDisplay === "toast") toast.success(state.ok);
    if (resetOnSuccess) ref.current?.reset();
  }, [state, okDisplay, resetOnSuccess]);

  return (
    <form
      ref={ref}
      // Submit by hand so a failed attempt keeps what the person typed.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className={className ?? "grid gap-4"}
    >
      {children}
      {state?.error && (
        <p role="alert" className={`rounded-lg px-4 py-3 font-medium ${tone === "dark" ? "bg-white text-alert" : "bg-red-50 text-alert border border-alert/30"}`}>
          {state.error}
        </p>
      )}
      {okDisplay === "inline" && state?.ok && (
        <p role="status" className="border-l-8 border-gold bg-white px-4 py-3 font-semibold">
          {state.ok}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={`min-h-12 rounded-xl px-6 py-3 text-lg font-bold transition-colors disabled:opacity-60 ${BUTTON[buttonStyle]}`}
      >
        {pending ? (pendingLabel ?? "Please wait…") : submitLabel}
      </button>
    </form>
  );
}
