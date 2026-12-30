'use client';

import { useCallback, useEffect, useState } from 'react';
import Shell, { adminLinks } from '@/components/DashboardShell';
import ConfirmDialog from '@/components/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { Empty } from '@/components/ui';
import { useToast } from '@/components/toast';
import { useRealtimeSync } from '@/lib/realtime';

type Category = {
  _id: string;
  name: string;
  icon?: string;
  description?: string;
  image?: string;
  isActive?: boolean;
};

export default function AdminCats() {
  const toast = useToast();
  const [items, setItems] = useState<Category[]>([]);
  const [f, setF] = useState({ name: '', description: '', icon: '🏷️', image: '', isActive: true });
  const [editId, setEditId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const j = await apiFetch('/categories', {}, false);
      setItems(j.data);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useRealtimeSync(['category:updated'], () => {
    void load();
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editId) await apiFetch(`/categories/${editId}`, { method: 'PUT', body: JSON.stringify(f) });
      else await apiFetch('/categories', { method: 'POST', body: JSON.stringify(f) });
      toast('Category saved');
      setF({ name: '', description: '', icon: '🏷️', image: '', isActive: true });
      setEditId('');
      void load();
    } catch (err) {
      toast((err as Error).message, false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/categories/${deleteTarget._id}`, { method: 'DELETE' });
      toast('Deleted');
      setDeleteTarget(null);
      void load();
    } catch (e) {
      toast((e as Error).message, false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Shell
      title="Manage Categories"
      description="Create, update, and organize marketplace categories."
      links={adminLinks}
      guard={(m) => m.role === 'admin'}
    >
      <form onSubmit={submit} className="card mb-6 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <input
          required
          className="input"
          placeholder="Name"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <input
          className="input"
          placeholder="Icon emoji"
          value={f.icon}
          onChange={(e) => setF({ ...f, icon: e.target.value })}
        />
        <input
          className="input"
          placeholder="Description"
          value={f.description}
          onChange={(e) => setF({ ...f, description: e.target.value })}
        />
        <input
          className="input"
          placeholder="Image URL (optional)"
          value={f.image}
          onChange={(e) => setF({ ...f, image: e.target.value })}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.isActive}
            onChange={(e) => setF({ ...f, isActive: e.target.checked })}
          />
          Active
        </label>
        <button className="btn-primary">{editId ? 'Update' : 'Add Category'}</button>
      </form>
      <div className="space-y-2">
        {items.length ? items.map((c) => (
          <div key={c._id} className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-brand-200">
            <p className="min-w-[200px] flex-1">
              <b className="text-slate-900">
                {c.icon} {c.name}
              </b>{' '}
              <span className="text-sm text-stone-400">{c.description}</span>
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                className="btn-outline btn-sm"
                onClick={() => {
                  setEditId(c._id);
                  setF({
                    name: c.name,
                    description: c.description || '',
                    icon: c.icon || '🏷️',
                    image: c.image || '',
                    isActive: c.isActive !== false,
                  });
                }}
              >
                Edit
              </button>
              <button
                className="btn-ghost btn-sm !text-red-600 hover:!bg-red-50"
                onClick={() => setDeleteTarget(c)}
              >
                Delete
              </button>
            </div>
          </div>
        )) : (
          <Empty msg="No categories created yet." />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={`Delete "${deleteTarget?.name || 'this category'}"? Deletion is blocked automatically if any listings still use it.`}
        confirmLabel="Delete category"
        tone="danger"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </Shell>
  );
}