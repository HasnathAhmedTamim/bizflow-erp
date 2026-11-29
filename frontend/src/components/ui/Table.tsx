import type { ReactNode } from "react";

type Align = "left" | "right";
const alignClass = (align: Align) => (align === "right" ? "text-right" : "");

/** Card-style table. `loading` fades the current rows while new data arrives. */
export function Table({ loading = false, children }: { loading?: boolean; children: ReactNode }) {
  return (
    <div
      className={`overflow-x-auto rounded-lg border bg-white transition-opacity ${loading ? "opacity-60" : ""}`}
    >
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({ align = "left", children }: { align?: Align; children?: ReactNode }) {
  return <th className={`px-4 py-3 ${alignClass(align)}`}>{children}</th>;
}

type TdProps = { align?: Align; className?: string; children?: ReactNode };

export function Td({ align = "left", className = "", children }: TdProps) {
  return <td className={`px-4 py-3 ${alignClass(align)} ${className}`}>{children}</td>;
}

/** Full-width row for "Loading…" / "Nothing found" states. */
export function MessageRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8 text-center text-gray-500">
        {children}
      </td>
    </tr>
  );
}
