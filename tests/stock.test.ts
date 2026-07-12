import { describe, expect, it } from "vitest";
import { reserveStock, OutOfStockError, type StockTx } from "@/services/stock";
import { computeTotals } from "@/lib/money";

// In-memory fake that behaves like the database's atomic conditional UPDATE:
// the check and the decrement happen as one indivisible step per call, which
// is exactly the guarantee `UPDATE ... WHERE stock >= qty` gives in Postgres.
function makeFakeTx(stocks: Record<string, number>): { tx: StockTx; stocks: Record<string, number> } {
  const state = { ...stocks };
  const tx: StockTx = {
    product: {
      updateMany: ({ where, data }) => {
        const current = state[where.id];
        if (current === undefined || current < where.stock.gte) {
          return Promise.resolve({ count: 0 });
        }
        state[where.id] = current - data.stock.decrement;
        return Promise.resolve({ count: 1 });
      },
    },
  };
  return { tx, stocks: state };
}

describe("reserveStock (concurrency-safe decrement)", () => {
  it("decrements stock when enough is available", async () => {
    const { tx, stocks } = makeFakeTx({ p1: 10 });
    await reserveStock(tx, [{ productId: "p1", name: "Avocado", quantity: 3 }]);
    expect(stocks["p1"]).toBe(7);
  });

  it("throws OutOfStockError when a request exceeds stock", async () => {
    const { tx } = makeFakeTx({ p1: 2 });
    await expect(
      reserveStock(tx, [{ productId: "p1", name: "Avocado", quantity: 3 }]),
    ).rejects.toBeInstanceOf(OutOfStockError);
  });

  it("never oversells the last units under many simultaneous attempts", async () => {
    const { tx, stocks } = makeFakeTx({ p1: 5 });
    // 20 buyers race for 5 units, one unit each.
    const attempts = Array.from({ length: 20 }, () =>
      reserveStock(tx, [{ productId: "p1", name: "Avocado", quantity: 1 }]).then(
        () => "ok" as const,
        () => "sold-out" as const,
      ),
    );
    const results = await Promise.all(attempts);
    expect(results.filter((r) => r === "ok")).toHaveLength(5);
    expect(results.filter((r) => r === "sold-out")).toHaveLength(15);
    expect(stocks["p1"]).toBe(0); // exactly zero — never negative
  });

  it("rejects the whole reservation if any line is short (transaction rolls back)", async () => {
    const { tx } = makeFakeTx({ p1: 10, p2: 0 });
    await expect(
      reserveStock(tx, [
        { productId: "p1", name: "Milk", quantity: 2 },
        { productId: "p2", name: "Eggs", quantity: 1 },
      ]),
    ).rejects.toBeInstanceOf(OutOfStockError);
    // In production this runs inside prisma.$transaction, so the p1 decrement
    // above is rolled back by Postgres when the error is thrown.
  });
});

describe("computeTotals", () => {
  it("sums lines and applies tax in integer cents", () => {
    const t = computeTotals([
      { unitPriceCents: 199, quantity: 2 },
      { unitPriceCents: 450, quantity: 1 },
    ]);
    expect(t.subtotalCents).toBe(848);
    expect(t.taxCents).toBe(68); // round(848 * 0.08)
    expect(t.deliveryCents).toBe(499);
    expect(t.totalCents).toBe(848 + 68 + 499);
  });

  it("waives the delivery fee over the free-delivery threshold", () => {
    const t = computeTotals([{ unitPriceCents: 6000, quantity: 1 }]);
    expect(t.deliveryCents).toBe(0);
  });

  it("charges nothing for an empty cart", () => {
    const t = computeTotals([]);
    expect(t.totalCents).toBe(0);
  });
});
