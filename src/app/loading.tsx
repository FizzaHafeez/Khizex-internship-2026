import { ProductGridSkeleton } from "@/components/Skeletons";

export default function Loading(): JSX.Element {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="mb-8 h-8 w-56 animate-pulse rounded-full bg-mist" />
      <ProductGridSkeleton />
    </div>
  );
}
