import type { ReactNode } from "react";

type Props = { label: string; error?: string; className?: string; children: ReactNode };

/** Label + control + the backend's validation message for that field. */
export function FormField({ label, error, className = "", children }: Props) {
  return (
    <label className={`block text-sm ${className}`}>
      {label}
      <div className="mt-1">{children}</div>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
