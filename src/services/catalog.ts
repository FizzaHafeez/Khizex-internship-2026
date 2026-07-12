import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { productQuerySchema } from "@/lib/validation";
import type { z } from "zod";

export const PAGE_SIZE = 12;

export type ProductQuery = z.infer<typeof productQuerySchema>;

export interface ProductListItem {
  id: string;
  slug: string;
  name: string;
  imageUrl: string;
  priceCents: number;
  unit: string;
  stock: number;
  categoryName: string;
}

export interface ProductListResult {
  items: ProductListItem[];
  total: number;
  page: number;
  pageCount: number;
}

const sortMap: Record<ProductQuery["sort"], Prisma.ProductOrderByWithRelationInput> = {
  "price-asc": { priceCents: "asc" },
  "price-desc": { priceCents: "desc" },
  newest: { createdAt: "desc" },
  popular: { popularity: "desc" },
};

export async function listProducts(query: ProductQuery): Promise<ProductListResult> {
  const where: Prisma.ProductWhereInput = {};

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
    ];
  }
  if (query.category) {
    // Match the category itself or any of its direct subcategories.
    where.category = { OR: [{ slug: query.category }, { parent: { slug: query.category } }] };
  }
  if (query.min !== undefined || query.max !== undefined) {
    where.priceCents = {
      ...(query.min !== undefined ? { gte: query.min } : {}),
      ...(query.max !== undefined ? { lte: query.max } : {}),
    };
  }
  if (query.inStock) where.stock = { gt: 0 };

  const [total, rows] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: sortMap[query.sort],
      skip: (query.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { category: { select: { name: true } } },
    }),
  ]);

  return {
    items: rows.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      imageUrl: p.imageUrl,
      priceCents: p.priceCents,
      unit: p.unit,
      stock: p.stock,
      categoryName: p.category.name,
    })),
    total,
    page: query.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getCategoriesTree() {
  return prisma.category.findMany({
    where: { parentId: null },
    include: { children: { orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  });
}
