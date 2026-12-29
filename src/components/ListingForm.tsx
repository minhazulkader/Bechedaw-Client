'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/toast';

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const ACCEPT_ATTR = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

type ImageItem = {
  id: string;
  previewUrl: string;
  remoteUrl?: string;
  isObjectUrl: boolean;
  file?: File;
  name?: string;
  status: 'uploading' | 'uploaded' | 'error';
  progress: number;
  error?: string;
};

type InitialListing = {
  _id?: string;
  title: string;
  description: string;
  price: number;
  stock?: number;
  category: string;
  condition: string;
  location: string;
  images: string[];
};

function validateImageFile(file: File): string | null {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.test(file.name)) {
    return `"${file.name}" is not supported. Please select a JPG, JPEG, PNG, or WEBP image.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty. Please select a valid image file.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `"${file.name}" is ${mb} MB. Maximum allowed size is 5 MB.`;
  }
  return null;
}

function uploadImageWithProgress(
  file: File,
  onProgress: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('image', file);

    xhr.open('POST', '/api/upload');
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let json: { url?: string; error?: string } = {};
      try {
        json = JSON.parse(xhr.responseText || '{}');
      } catch {
        json = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && json.url) {
        resolve(json.url);
      } else {
        reject(new Error(json.error || `Upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading image. Please check your connection and try again.'));
    };

    xhr.onabort = () => {
      reject(new Error('Upload was cancelled.'));
    };

    xhr.send(formData);
  });
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function ListingForm({ initial }: { initial?: InitialListing }) {
  const r = useRouter();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const itemsRef = useRef<ImageItem[]>([]);

  const [cats, setCats] = useState<{ _id: string; name: string }[]>([]);
  const [f, setF] = useState(
    initial
      ? { ...initial, stock: typeof initial.stock === 'number' ? initial.stock : 1 }
      : {
          title: '',
          description: '',
          price: 0,
          stock: 1,
          category: '',
          condition: 'used',
          location: '',
          images: [] as string[],
        }
  );
  const [images, setImages] = useState<ImageItem[]>(() =>
    (initial?.images || []).filter(Boolean).map((url) => ({
      id: makeId(),
      previewUrl: url,
      remoteUrl: url,
      isObjectUrl: false,
      status: 'uploaded' as const,
      progress: 100,
    }))
  );
  const [uploadError, setUploadError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  itemsRef.current = images;

  useEffect(() => {
    apiFetch('/categories', {}, false)
      .then((j) => {
        setCats(j.data);
        if (j.data[0] && !f.category) {
          setF((x) => ({ ...x, category: j.data[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        if (item.isObjectUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const isUploading = images.some((item) => item.status === 'uploading');
  const hasImageErrors = images.some((item) => item.status === 'error');

  async function startUpload(id: string, file: File) {
    try {
      const url = await uploadImageWithProgress(file, (percent) => {
        setImages((prev) =>
          prev.map((item) => (item.id === id ? { ...item, progress: percent } : item))
        );
      });
      setImages((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, remoteUrl: url, status: 'uploaded', progress: 100, error: undefined }
            : item
        )
      );
    } catch (err) {
      const msg = (err as Error).message || 'Image upload failed.';
      setImages((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: 'error', progress: 0, error: msg } : item
        )
      );
      setUploadError(msg);
      toast(msg, false);
    }
  }

  function openPicker(replaceId: string | null = null) {
    replaceTargetRef.current = replaceId;
    if (fileInputRef.current) {
      fileInputRef.current.multiple = replaceId === null;
      fileInputRef.current.click();
    }
  }

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');

    const replaceId = replaceTargetRef.current;
    replaceTargetRef.current = null;

    if (replaceId) {
      const file = fileList[0];
      const validationError = validateImageFile(file);
      if (validationError) {
        setUploadError(validationError);
        toast(validationError, false);
        return;
      }

      const existing = itemsRef.current.find((item) => item.id === replaceId);
      if (existing?.isObjectUrl) URL.revokeObjectURL(existing.previewUrl);

      const newPreview = URL.createObjectURL(file);
      setImages((prev) =>
        prev.map((item) =>
          item.id === replaceId
            ? {
                ...item,
                previewUrl: newPreview,
                remoteUrl: undefined,
                isObjectUrl: true,
                file,
                name: file.name,
                status: 'uploading',
                progress: 0,
                error: undefined,
              }
            : item
        )
      );
      void startUpload(replaceId, file);
      return;
    }

    const remainingSlots = MAX_IMAGES - itemsRef.current.length;
    if (remainingSlots <= 0) {
      const msg = `You can upload up to ${MAX_IMAGES} images per listing.`;
      setUploadError(msg);
      toast(msg, false);
      return;
    }

    const files = Array.from(fileList);
    const errors: string[] = [];
    const accepted: ImageItem[] = [];

    if (files.length > remainingSlots) {
      errors.push(
        `Only ${remainingSlots} more image${remainingSlots === 1 ? '' : 's'} can be added (max ${MAX_IMAGES}).`
      );
    }

    for (const file of files.slice(0, remainingSlots)) {
      const validationError = validateImageFile(file);
      if (validationError) {
        errors.push(validationError);
        continue;
      }
      accepted.push({
        id: makeId(),
        previewUrl: URL.createObjectURL(file),
        isObjectUrl: true,
        file,
        name: file.name,
        status: 'uploading',
        progress: 0,
      });
    }

    if (errors.length > 0) {
      setUploadError(errors[0]);
      toast(errors[0], false);
    }

    if (accepted.length > 0) {
      setImages((prev) => [...prev, ...accepted]);
      accepted.forEach((item) => {
        if (item.file) void startUpload(item.id, item.file);
      });
    }
  }

  function removeImage(id: string) {
    setImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.isObjectUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
    setUploadError('');
  }

  function retryImage(item: ImageItem) {
    if (!item.file) return;
    setUploadError('');
    setImages((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, status: 'uploading', progress: 0, error: undefined } : x
      )
    );
    void startUpload(item.id, item.file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isUploading) {
      toast('Please wait for images to finish uploading.', false);
      return;
    }
    if (hasImageErrors) {
      toast('Please retry or remove failed images before submitting.', false);
      return;
    }

    const uploadedUrls = images
      .map((item) => item.remoteUrl)
      .filter((u): u is string => Boolean(u));

    const body = {
      ...f,
      price: Number(f.price),
      stock: Math.max(initial?._id ? 0 : 1, Math.floor(Number(f.stock ?? 1))),
      images: uploadedUrls,
    };
    setSubmitting(true);
    try {
      if (initial?._id) {
        await apiFetch(`/listings/${initial._id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        toast('Listing updated (re-review if it was rejected)');
      } else {
        await apiFetch('/listings', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        toast('Listing created — pending admin approval');
      }
      r.push('/dashboard/seller/listings');
    } catch (err) {
      toast((err as Error).message, false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-6 space-y-4 max-w-2xl">
      <div>
        <label className="label">Title *</label>
        <input
          required
          className="input"
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
      </div>
      <div>
        <label className="label">Description *</label>
        <textarea
          required
          rows={5}
          className="input"
          value={f.description}
          onChange={(e) => setF({ ...f, description: e.target.value })}
        />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label">Price (BDT) *</label>
          <input
            required
            type="number"
            min={1}
            className="input"
            value={f.price || ''}
            onChange={(e) => setF({ ...f, price: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Quantity / Stock *</label>
          <input
            required
            type="number"
            min={initial?._id ? 0 : 1}
            max={10000}
            className="input"
            value={f.stock ?? 1}
            onChange={(e) => setF({ ...f, stock: Number(e.target.value) })}
          />
          <p className="mt-1 text-xs text-stone-400">
            {initial?._id
              ? 'Set above 0 to restock a sold-out listing.'
              : 'Number of available units for buyers.'}
          </p>
        </div>
        <div>
          <label className="label">Category *</label>
          <select
            className="input"
            value={f.category}
            onChange={(e) => setF({ ...f, category: e.target.value })}
          >
            {cats.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Condition</label>
          <select
            className="input"
            value={f.condition}
            onChange={(e) => setF({ ...f, condition: e.target.value })}
          >
            <option>new</option>
            <option>like-new</option>
            <option>used</option>
            <option>refurbished</option>
          </select>
        </div>
        <div>
          <label className="label">Location *</label>
          <input
            required
            className="input"
            value={f.location}
            onChange={(e) => setF({ ...f, location: e.target.value })}
            placeholder="Dhaka"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="label !mb-0">
            Product Images ({images.length}/{MAX_IMAGES})
          </label>
          <span className="text-xs text-stone-400">JPG, JPEG, PNG, WEBP • Max 5 MB</span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_ATTR}
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {images.length < MAX_IMAGES && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload product images"
            onClick={() => openPicker(null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openPicker(null);
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              replaceTargetRef.current = null;
              handleFiles(e.dataTransfer.files);
            }}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition focus:outline-none focus:ring-2 focus:ring-brand-200 ${
              dragging
                ? 'border-brand-600 bg-brand-50'
                : 'border-stone-300 bg-stone-50 hover:border-brand-500 hover:bg-brand-50/40'
            }`}
          >
            <ImagePlus className="mx-auto mb-2 text-brand-700" size={28} />
            <p className="text-sm font-medium text-slate-800">
              Click to select image{MAX_IMAGES - images.length > 1 ? 's' : ''} or drag and drop
            </p>
            <p className="text-xs text-stone-500 mt-1">
              JPG, JPEG, PNG, or WEBP up to 5 MB each (max {MAX_IMAGES} images)
            </p>
          </div>
        )}

        {uploadError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {images.length > 0 && (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {images.map((item, idx) => (
              <div
                key={item.id}
                className="relative overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
              >
                <div className="relative aspect-[4/3]">
                  <img
                    src={item.previewUrl}
                    alt={item.name || `Listing image ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />

                  {idx === 0 && (
                    <span className="absolute top-2 left-2 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Cover
                    </span>
                  )}

                  {item.status === 'uploading' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/55 px-3 text-white">
                      <Loader2 size={20} className="animate-spin mb-1.5" />
                      <span className="text-xs font-medium">
                        {item.progress < 100
                          ? `Uploading ${item.progress}%`
                          : 'Saving…'}
                      </span>
                      <div className="mt-2 h-1.5 w-full max-w-[120px] overflow-hidden rounded-full bg-white/30">
                        <div
                          className="h-full bg-brand-400 transition-all duration-150"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {item.status === 'error' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/75 px-2 text-center text-white">
                      <AlertCircle size={18} className="mb-1 text-red-300" />
                      <span className="text-[11px] font-medium line-clamp-2">
                        {item.error || 'Upload failed'}
                      </span>
                      {item.file && (
                        <button
                          type="button"
                          onClick={() => retryImage(item)}
                          className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                        >
                          <RefreshCw size={11} />
                          Retry
                        </button>
                      )}
                    </div>
                  )}

                  {item.status === 'uploaded' && (
                    <span
                      title="Uploaded"
                      className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-brand-700/90 px-2 py-0.5 text-[10px] font-semibold text-white"
                    >
                      <CheckCircle2 size={10} />
                      Ready
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 bg-white px-2 py-1.5 border-t border-stone-200">
                  <button
                    type="button"
                    disabled={item.status === 'uploading'}
                    onClick={() => openPicker(item.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                  >
                    <RefreshCw size={12} />
                    Replace
                  </button>
                  <button
                    type="button"
                    disabled={item.status === 'uploading'}
                    onClick={() => removeImage(item.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <X size={12} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        disabled={submitting || isUploading}
        className="btn-primary"
      >
        {isUploading
          ? 'Uploading images…'
          : submitting
            ? 'Saving…'
            : initial?._id
              ? 'Save Changes'
              : 'Submit for Approval'}
      </button>
    </form>
  );
}
