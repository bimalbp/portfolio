"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/admin/actions";

/** A form bound to a server action that shows its success/error message. */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  className = "card",
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {state?.error && (
          <span className="error" role="alert">
            {state.error}
          </span>
        )}
        {state?.ok && state.message && (
          <span className="muted" role="status">
            ✓ {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
