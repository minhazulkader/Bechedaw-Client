export default function ListingDetailLoading() {
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="h-4 w-40 animate-pulse rounded bg-stone-200" />
        <div className="aspect-[16/10] animate-pulse rounded-3xl bg-stone-200" />
        <div className="h-8 w-2/3 animate-pulse rounded-lg bg-stone-200" />
        <div className="h-7 w-28 animate-pulse rounded-lg bg-stone-200" />
        <div className="space-y-2 pt-2">
          <div className="h-4 w-full animate-pulse rounded bg-stone-100" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-stone-100" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-stone-100" />
        </div>
      </div>
      <div className="card h-80 animate-pulse bg-stone-100" />
    </div>
  );
}