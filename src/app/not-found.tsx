import Link from "next/link";

export default function NotFound(): JSX.Element {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-32 text-center">
      <p className="font-tag text-sm uppercase tracking-widest text-moss">Aisle not found</p>
      <h1 className="mt-4 font-display text-5xl">This shelf is empty.</h1>
      <p className="mt-4 text-pine/70">
        The page you were looking for has been moved, sold out, or never stocked. Let&apos;s get you back to the fresh stuff.
      </p>
      <Link href="/products" className="btn-primary mt-8">Browse the store</Link>
    </div>
  );
}
