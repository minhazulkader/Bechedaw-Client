export default function ListingDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 h-4 w-44 animate-pulse rounded bg-stone-200" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="aspect-[4/3] max-h-[460px] animate-pulse rounded-2xl bg-stone-200 sm:aspect-[16/10] sm:rounded-3xl" />
          <div className="flex gap-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 w-20 animate-pulse rounded-xl bg-stone-200" />
            ))}
          </div>
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-stone-200" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-stone-100" />
            ))}
          </div>
        </div>
        <div className="card h-96 animate-pulse bg-stone-100 lg:col-span-5 xl:col-span-4" />
      </div>
    </div>
  );
}
