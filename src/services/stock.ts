// Pure stock-reservation logic — deliberately free of any Prisma import so it
// can be unit-tested with an in-memory fake (tests/stock.test.ts) and reasoned
// about in isolation. orders.ts wires it into a real prisma.$transaction.

export class OutOfStockError extends Error {
  constructor(public productId: string, productName: string) {
    super(`"${productName}" just sold out or has less stock than you asked for. Adjust your cart and try again.`);
  }
}

// The minimal shape of a transaction client this logic needs.
export interface StockTx {
  product: {
    updateMany(args: {
      where: { id: string; stock: { gte: number } };
      data: { stock: { decrement: number } };
    }): Promise<{ count: number }>;
  };
}

// Concurrency-safe reservation. The conditional UPDATE ... WHERE stock >= qty
// is a single atomic statement: two racing checkouts for the last unit cannot
// both succeed — the row is locked while one decrements, and the other's WHERE
// clause then matches zero rows (count === 0). No read-check-write race exists.
export async function reserveStock(
  tx: StockTx,
  items: ReadonlyArray<{ productId: string; name: string; quantity: number }>,
): Promise<void> {
  for (const item of items) {
    const result = await tx.product.updateMany({
      where: { id: item.productId, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
    });
    if (result.count === 0) {
      // Throwing inside the surrounding transaction rolls back every earlier decrement.
      throw new OutOfStockError(item.productId, item.name);
    }
  }
}
