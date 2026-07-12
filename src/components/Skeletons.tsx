export function ProductCardSkeleton(): JSX.Element {
  return (
    <div className="card overflow-hidden">
      <div className="aspect-square animate-pulse bg-mist" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-mist" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-mist" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton(): JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
