import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { AddToCartButton } from "@/components/AddToCartButton";
import { Reveal } from "@/components/Reveal";
import { ProductViewer3DLazy } from "@/components/ProductViewer3DLazy";

export const revalidate = 30;

export default async function ProductDetailPage({ params }: { params: { slug: string } }): Promise<JSX.Element> {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: { category: { select: { name: true, slug: true } } },
  });
  if (!product) notFound();

  const low = product.stock > 0 && product.stock <= product.lowStockAt;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-4">
          <div className="card relative aspect-square overflow-hidden">
            <Image src={product.imageUrl} alt={product.name} fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" priority />
          </div>
          <div className="card h-56 overflow-hidden">
            <ProductViewer3DLazy categoryName={product.category.name} />
            <p className="sr-only">Interactive 3D crate — drag to rotate</p>
          </div>
        </div>
        <Reveal>
          <div>
            <p className="font-tag text-xs uppercase tracking-wider text-moss">{product.category.name}</p>
            <h1 className="mt-2 font-display text-4xl">{product.name}</h1>
            <p className="mt-4 text-pine/70">{product.description}</p>
            <p className="mt-6 text-2xl">
              <span className="tag-price text-xl">{formatCents(product.priceCents)}</span>
              <span className="ml-2 text-sm text-pine/50">per {product.unit}</span>
            </p>
            <p className="mt-3 text-sm">
              {product.stock <= 0 ? (
                <span className="font-medium text-beet">Sold out — back soon</span>
              ) : low ? (
                <span className="font-medium text-mandarin">Only {product.stock} left</span>
              ) : (
                <span className="text-moss">In stock</span>
              )}
            </p>
            <div className="mt-8 max-w-xs">
              <AddToCartButton
                product={{
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  imageUrl: product.imageUrl,
                  unit: product.unit,
                  unitPriceCents: product.priceCents,
                  stock: product.stock,
                }}
              />
            </div>
            {product.nutrition && (
              <div className="card mt-8 p-5">
                <h2 className="font-tag text-xs uppercase tracking-wider text-moss">Nutrition</h2>
                <p className="mt-2 text-sm text-pine/70">{product.nutrition}</p>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
