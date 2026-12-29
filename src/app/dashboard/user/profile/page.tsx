'use client';

import { useEffect, useState } from 'react';
import Shell, { userLinks } from '@/components/DashboardShell';
import AvatarUpload from '@/components/AvatarUpload';
import { emitProfileUpdated } from '@/components/ProfileAvatar';
import { ErrorBox } from '@/components/ui';
import { apiFetch, type Me } from '@/lib/api';
import { useToast } from '@/components/toast';

export default function Profile() {
  const toast = useToast();
  const [f, setF] = useState<Me | null>(null);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/users/me')
      .then((j) => setF(j.data))
      .catch((e) => setLoadError((e as Error).message || 'Could not load profile.'));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f || uploading) return;
    setSaving(true);
    try {
      const j = await apiFetch('/users/me', {
        method: 'PUT',
        body: JSON.stringify(f),
      });
      setF(j.data);
      emitProfileUpdated(j.data);
      toast('Profile updated');
    } catch (err) {
      toast((err as Error).message, false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Shell
      title="My Profile"
      description="Manage your photo, contact number, and shipping address."
      links={userLinks}
      guard={() => true}
    >
      {f ? (
        <form onSubmit={save} className="card max-w-xl space-y-5 p-5 sm:p-6">
          <AvatarUpload
            value={f.image}
            name={f.name}
            onChange={(url) => setF({ ...f, image: url })}
            onUploadingChange={setUploading}
          />
          <div>
            <label className="label">Name</label>
            <input
              className="input min-h-[44px]"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Email (account)</label>
            <input className="input min-h-[44px] bg-stone-50" disabled value={f.email} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input
              className="input min-h-[44px]"
              value={f.phone || ''}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Address</label>
            <textarea
              rows={3}
              className="input"
              value={f.address || ''}
              onChange={(e) => setF({ ...f, address: e.target.value })}
            />
          </div>
          <button disabled={saving || uploading} className="btn-primary min-h-[44px] w-full sm:w-auto">
            {uploading ? 'Uploading photo…' : saving ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      ) : loadError ? (
        <ErrorBox msg={loadError} />
      ) : (
        <div className="card max-w-xl space-y-4 p-6">
          <div className="h-20 w-20 animate-pulse rounded-full bg-stone-200" />
          <div className="h-10 animate-pulse rounded-xl bg-stone-100" />
          <div className="h-10 animate-pulse rounded-xl bg-stone-100" />
          <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
        </div>
      )}
    </Shell>
  );
}