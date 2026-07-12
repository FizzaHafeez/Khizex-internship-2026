"use client";

import dynamic from "next/dynamic";

// Client wrapper: `ssr: false` dynamic imports must live in a client component.
// The 3D scene loads after hydration and never blocks first paint.
const Hero3D = dynamic(() => import("@/components/Hero3D"), { ssr: false });

export function Hero3DLazy(): JSX.Element {
  return <Hero3D />;
}
