"use client";

import { useId, useState } from "react";
import { INPUT } from "./ui";

const PIN_INPUT = INPUT.replace("px-4", "pl-4 pr-14");

/** A 6-digit PIN input with an eye button that shows or hides what was typed. */
export function PinField({
  label,
  name,
  hint,
  autoComplete,
  placeholder,
}: { label: string; name: string; hint?: string; autoComplete: string; placeholder?: string }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          required
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={PIN_INPUT}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide PIN" : "Show PIN"}
          aria-pressed={shown}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-midnight/70 hover:text-midnight"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
            <circle cx="12" cy="12" r="3" />
            {shown && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
      {hint && <span className="text-sm text-midnight/70">{hint}</span>}
    </div>
  );
}
