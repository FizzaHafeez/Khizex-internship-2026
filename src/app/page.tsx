import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCategoriesTree } from "@/services/catalog";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { TiltCard } from "@/components/TiltCard";
import { Hero3DLazy } from "@/components/Hero3DLazy";

export const revalidate = 60;

export default async function HomePage(): Promise<JSX.Element> {
  const [featured, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: { popularity: "desc" },
      take: 4,
      include: { category: { select: { name: true } } },
    }),
    getCategoriesTree(),
  ]);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-mist">
        <div className="absolute inset-0 -z-0 opacity-90">
          <Hero3DLazy />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-28 md:py-36">
          <p className="font-tag text-sm uppercase tracking-[0.25em] text-moss">open daily · same-day delivery</p>
          <h1 className="mt-4 max-w-2xl font-display text-5xl leading-[1.05] md:text-7xl">
            The market stall that comes to <span className="text-moss">your door</span>.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-pine/70">
            Ripe produce, warm bakery, cold dairy — picked at open, delivered in a two-hour slot you choose.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/products" className="btn-primary">Shop the aisles</Link>
            <Link href="/products?sort=newest" className="btn-ghost">What&apos;s new</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <h2 className="font-display text-3xl">Shop by aisle</h2>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-5">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.05}>
              <TiltCard>
                <Link href={`/products?category=${c.slug}`} className="card block p-5 transition hover:border-moss">
                  <p className="font-tag text-2xl text-moss">{String(i + 1).padStart(2, "0")}</p>
                  <p className="mt-3 font-medium">{c.name}</p>
                  <p className="mt-1 text-xs text-pine/50">{c.children.length > 0 ? `${c.children.length} sub-aisles` : "browse"}</p>
                </Link>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8">
        <Reveal>
          <div className="flex items-end justify-between">
            <h2 className="font-display text-3xl">Most loved this week</h2>
            <Link href="/products" className="text-sm font-medium text-moss hover:underline">View all</Link>
          </div>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.06}>
              <ProductCard
                product={{
                  id: p.id,
                  slug: p.slug,
                  name: p.name,
                  imageUrl: p.imageUrl,
                  priceCents: p.priceCents,
                  unit: p.unit,
                  stock: p.stock,
                  categoryName: p.category.name,
                }}
              />
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
