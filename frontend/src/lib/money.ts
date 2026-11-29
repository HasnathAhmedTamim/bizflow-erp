// Money is handled in integer cents: floats can't represent 0.1 exactly.
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** "899.99" (DRF decimal string) -> 89999 */
export function toCents(amount: string): number {
  return Math.round(Number(amount) * 100);
}

/** 89999 -> "$899.99" */
export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}

/** "1799.98" -> "$1,799.98" */
export function formatMoney(amount: string): string {
  return formatCents(toCents(amount));
}
