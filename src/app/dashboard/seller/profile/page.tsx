'use client';

import { useEffect, useState } from 'react';
import Shell, { sellerLinks } from '@/components/DashboardShell';
import AvatarUpload from '@/components/AvatarUpload';
import { emitProfileUpdated } from '@/components/ProfileAvatar';
import { ErrorBox } from '@/components/ui';
import { apiFetch, type Me } from '@/lib/api';
import { useToast } from '@/components/toast';

export default function SellerProfile() {
  const toast = useToast();
  const [f, setF] = useState<Me | null>(null);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/users/me')
      .then((j) => setF(j.data))
      .catch((e) => setLoadError((e as Error).message || 'Could not load seller profile.'));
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
      toast('Seller profile updated');
    } catch (err) {
      toast((err as Error).message, false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Shell
      title="Seller Profile"
      description="Update your store logo, business description, and contact information."
      links={sellerLinks}
      guard={(m) => m.role === 'seller' && m.sellerStatus === 'approved'}
    >
      {f ? (
        <form onSubmit={save} className="card max-w-xl space-y-5 p-5 sm:p-6">
          <AvatarUpload
            value={f.image}
            name={f.businessName || f.name}
            onChange={(url) => setF({ ...f, image: url })}
            onUploadingChange={setUploading}
          />
          <div>
            <label className="label">Business name</label>
            <input
              className="input min-h-[44px]"
              value={f.businessName || ''}
              onChange={(e) => setF({ ...f, businessName: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Business description</label>
            <textarea
              rows={4}
              className="input"
              value={f.businessDescription || ''}
              onChange={(e) => setF({ ...f, businessDescription: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Contact phone</label>
            <input
              className="input min-h-[44px]"
              value={f.phone || ''}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Address</label>
            <input
              className="input min-h-[44px]"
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
          <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
          <div className="h-10 animate-pulse rounded-xl bg-stone-100" />
        </div>
      )}
    </Shell>
  );
}