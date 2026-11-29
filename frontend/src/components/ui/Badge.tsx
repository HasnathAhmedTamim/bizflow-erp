import type { ReactNode } from "react";

export type BadgeTone = "gray" | "green" | "amber" | "red" | "indigo";

const TONES: Record<BadgeTone, string> = {
  gray: "bg-gray-100 text-gray-500",
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  indigo: "bg-indigo-100 text-indigo-700",
};

export function Badge({ tone = "gray", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`rounded px-2 py-0.5 text-xs ${TONES[tone]}`}>{children}</span>;
}
