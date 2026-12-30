'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { ErrorBox, Empty } from '@/components/ui';
import { StaggerGroup, StaggerItem } from '@/components/motion';
import { useRealtimeSync } from '@/lib/realtime';

type C = { _id: string; name: string; icon?: string; description?: string };

export default function Categories() {
  const [cats, setCats] = useState<C[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    apiFetch('/categories', {}, false)
      .then((j) => {
        setCats(Array.isArray(j.data) ? j.data : []);
        setErr('');
      })
      .catch((e) => setErr((e as Error).message || 'Could not load categories.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeSync(['category:updated'], load);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        Categories
      </h1>
      <p className="mt-1 text-sm text-stone-500">Browse approved listings by category.</p>

      {err && (
        <div className="mt-6">
          <ErrorBox msg={err} />
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-36 animate-pulse bg-stone-100" />
          ))}
        </div>
      ) : cats.length ? (
        <StaggerGroup className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <StaggerItem key={c._id}>
              <Link
                href={`/listings?category=${c._id}`}
                className="card flex h-full flex-col p-6 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
              >
                <div className="text-4xl" aria-hidden="true">
                  {c.icon || '🏷️'}
                </div>
                <h2 className="mt-3 text-lg font-bold text-slate-900">{c.name}</h2>
                {c.description && (
                  <p className="mt-1 flex-1 text-sm leading-relaxed text-stone-500">
                    {c.description}
                  </p>
                )}
                <span className="mt-3 text-sm font-semibold text-brand-700">
                  View listings →
                </span>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        !err && (
          <div className="mt-8">
            <Empty msg="No categories available yet." />
          </div>
        )
      )}
    </div>
  );
}
