import { prisma } from "@/lib/db";
import { AdminProducts } from "@/components/AdminProducts";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage(): Promise<JSX.Element> {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({ orderBy: { name: "asc" }, include: { category: { select: { name: true } } } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <AdminProducts
      products={products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        imageUrl: p.imageUrl,
        priceCents: p.priceCents,
        unit: p.unit,
        stock: p.stock,
        lowStockAt: p.lowStockAt,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        nutrition: p.nutrition,
      }))}
      categories={categories}
    />
  );
}
