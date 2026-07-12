import Link from "next/link";

export function Pagination({
  page,
  pageCount,
  makeHref,
}: {
  page: number;
  pageCount: number;
  makeHref: (page: number) => string;
}): JSX.Element | null {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      {page > 1 && <Link href={makeHref(page - 1)} className="btn-ghost px-4 py-2 text-sm">Previous</Link>}
      <span className="font-tag text-sm text-pine/60">page {page} of {pageCount}</span>
      {page < pageCount && <Link href={makeHref(page + 1)} className="btn-ghost px-4 py-2 text-sm">Next</Link>}
    </nav>
  );
}
