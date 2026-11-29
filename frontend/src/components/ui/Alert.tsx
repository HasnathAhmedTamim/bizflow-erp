import type { ReactNode } from "react";

type Tone = "error" | "success";

const TONES: Record<Tone, string> = {
  error: "bg-red-50 text-red-700",
  success: "bg-green-50 text-green-800",
};

type Props = { tone?: Tone; children: ReactNode; onDismiss?: () => void };

export function Alert({ tone = "error", children, onDismiss }: Props) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded p-3 text-sm ${TONES[tone]}`}>
      {children}
      {onDismiss && (
        <button type="button" className="ml-2 underline" onClick={onDismiss}>
          dismiss
        </button>
      )}
    </div>
  );
}
