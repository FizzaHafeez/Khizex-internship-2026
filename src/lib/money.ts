// All money is integer cents. These are the only places totals are computed —
// the client never sends prices; the server recomputes from the database.
export const TAX_RATE = 0.08;
export const DELIVERY_FEE_CENTS = 499;
export const FREE_DELIVERY_OVER_CENTS = 5000;

export interface Totals {
  subtotalCents: number;
  taxCents: number;
  deliveryCents: number;
  totalCents: number;
}

export function computeTotals(items: ReadonlyArray<{ unitPriceCents: number; quantity: number }>): Totals {
  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const deliveryCents = subtotalCents === 0 || subtotalCents >= FREE_DELIVERY_OVER_CENTS ? 0 : DELIVERY_FEE_CENTS;
  return { subtotalCents, taxCents, deliveryCents, totalCents: subtotalCents + taxCents + deliveryCents };
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
