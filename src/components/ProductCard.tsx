"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { formatCents } from "@/lib/money";
import type { ProductListItem } from "@/services/catalog";
import { AddToCartButton } from "@/components/AddToCartButton";

export function ProductCard({ product }: { product: ProductListItem }): JSX.Element {
  const reduced = useReducedMotion();
  const soldOut = product.stock <= 0;
  return (
    <motion.div whileHover={reduced ? undefined : { y: -4 }} transition={{ duration: 0.2 }} className="card group overflow-hidden">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-mist/40">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className={`object-cover transition duration-500 group-hover:scale-105 ${soldOut ? "grayscale" : ""}`}
          />
          {soldOut && (
            <span className="absolute left-3 top-3 rounded-full bg-pine px-3 py-1 font-tag text-xs text-paper">sold out</span>
          )}
        </div>
        <div className="p-4">
          <p className="font-tag text-xs uppercase tracking-wider text-moss">{product.categoryName}</p>
          <h3 className="mt-1 font-medium">{product.name}</h3>
          <p className="mt-2">
            <span className="tag-price">{formatCents(product.priceCents)}</span>
            <span className="ml-2 text-xs text-pine/50">/ {product.unit}</span>
          </p>
        </div>
      </Link>
      <div className="px-4 pb-4">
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
          compact
        />
      </div>
    </motion.div>
  );
}
