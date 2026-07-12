import { Suspense } from "react";
import { productQuerySchema } from "@/lib/validation";
import { listProducts, getCategoriesTree } from "@/services/catalog";
import { ProductCard } from "@/components/ProductCard";
import { FiltersBar } from "@/components/FiltersBar";
import { Pagination } from "@/components/Pagination";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Record<string, string | string[] | undefined>;
}

export default async function ProductsPage({ searchParams }: Props): Promise<JSX.Element> {
  const parsed = productQuerySchema.safeParse(searchParams);
  const query = parsed.success ? parsed.data : productQuerySchema.parse({});
  const [result, categories] = await Promise.all([listProducts(query), getCategoriesTree()]);
  const flatCategories = categories.flatMap((c) => [
    { slug: c.slug, name: c.name },
    ...c.children.map((ch) => ({ slug: ch.slug, name: `— ${ch.name}` })),
  ]);

  const makeHref = (page: number): string => {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.category) params.set("category", query.category);
    if (query.min !== undefined) params.set("min", String(query.min));
    if (query.max !== undefined) params.set("max", String(query.max));
    if (query.inStock) params.set("inStock", "true");
    params.set("sort", query.sort);
    params.set("page", String(page));
    return `/products?${params.toString()}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl">{query.q ? `Results for “${query.q}”` : "All groceries"}</h1>
      <p className="mt-1 text-sm text-pine/60">{result.total} product{result.total === 1 ? "" : "s"}</p>
      <div className="mt-6">
        <Suspense>
          <FiltersBar categories={flatCategories} />
        </Suspense>
      </div>
      {result.items.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <h2 className="font-display text-2xl">No results in this aisle.</h2>
          <p className="mt-2 text-pine/60">Try a different spelling, widen the price range, or clear the filters.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {result.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      <Pagination page={result.page} pageCount={result.pageCount} makeHref={makeHref} />
    </div>
  );
}
