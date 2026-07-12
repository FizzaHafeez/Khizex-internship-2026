"use client";

import dynamic from "next/dynamic";

const ProductViewer3D = dynamic(() => import("@/components/ProductViewer3D"), {
  ssr: false,
  loading: () => <div aria-hidden className="h-full w-full animate-pulse bg-mist/50" />,
});

export function ProductViewer3DLazy({ categoryName }: { categoryName: string }): JSX.Element {
  return <ProductViewer3D categoryName={categoryName} />;
}
