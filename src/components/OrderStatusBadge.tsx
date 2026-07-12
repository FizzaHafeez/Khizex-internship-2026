import type { OrderStatus } from "@prisma/client";

export const statusSteps: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];

const styles: Record<OrderStatus, string> = {
  PENDING: "bg-mandarin/10 text-mandarin",
  CONFIRMED: "bg-moss/10 text-moss",
  PACKED: "bg-moss/10 text-moss",
  OUT_FOR_DELIVERY: "bg-pine/10 text-pine",
  DELIVERED: "bg-moss text-paper",
  CANCELLED: "bg-beet/10 text-beet",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }): JSX.Element {
  return (
    <span className={`rounded-full px-3 py-1 font-tag text-xs uppercase tracking-wide ${styles[status]}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
