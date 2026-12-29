'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Loader2, Trash2, Upload } from 'lucide-react';
import { useToast } from '@/components/toast';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const ACCEPT_ATTR = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) || !ALLOWED_EXTENSIONS.test(file.name)) {
    return 'Please select a JPG, JPEG, PNG, or WEBP image.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_FILE_SIZE) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is ${mb} MB. Maximum allowed size is 5 MB.`;
  }
  return null;
}

function uploadAvatar(file: File, onProgress: (pct: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('image', file);

    xhr.open('POST', '/api/upload?purpose=profile');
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
      reject(new Error('Network error while uploading photo. Please try again.'));
    };

    xhr.send(formData);
  });
}

export default function AvatarUpload({
  value,
  name,
  onChange,
  onUploadingChange,
}: {
  value?: string;
  name?: string;
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [preview, setPreview] = useState<string>(value || '');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [uploaded, setUploaded] = useState(false);

  useEffect(() => {
    if (!uploading) {
      setPreview(value || '');
    }
  }, [value, uploading]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function openPicker() {
    if (!uploading) inputRef.current?.click();
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');
    setUploaded(false);

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      toast(validationError, false);
      return;
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const localUrl = URL.createObjectURL(file);
    objectUrlRef.current = localUrl;
    setPreview(localUrl);
    setUploading(true);
    setProgress(0);
    onUploadingChange?.(true);

    try {
      const remoteUrl = await uploadAvatar(file, setProgress);
      setPreview(remoteUrl);
      setUploaded(true);
      onChange(remoteUrl);
      toast('Profile photo uploaded — click Save Profile to apply.');
    } catch (err) {
      const msg = (err as Error).message || 'Could not upload profile photo.';
      setError(msg);
      setPreview(value || '');
      toast(msg, false);
    } finally {
      setUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
    }
  }

  function removePhoto() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreview('');
    setError('');
    setUploaded(false);
    onChange('');
  }

  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

  return (
    <div>
      <label className="label">Profile Photo</label>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="flex flex-col items-center gap-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
        <button
          type="button"
          onClick={openPicker}
          disabled={uploading}
          aria-label="Choose profile photo"
          className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-white bg-emerald-600 shadow-md ring-2 ring-emerald-200 transition hover:ring-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:cursor-wait"
        >
          {preview && failedSrc !== preview ? (
            <img
              src={preview}
              alt={name || 'Profile photo'}
              referrerPolicy="no-referrer"
              onError={() => setFailedSrc(preview)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-bold text-white">
              {initial}
            </span>
          )}

          {uploading ? (
            <span className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/65 text-white">
              <Loader2 size={20} className="animate-spin" />
              <span className="mt-1 text-[11px] font-semibold">
                {progress < 100 ? `${progress}%` : 'Saving…'}
              </span>
            </span>
          ) : (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/45 group-hover:opacity-100 group-focus-visible:bg-slate-900/45 group-focus-visible:opacity-100">
              <Camera size={22} />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={openPicker}
              disabled={uploading}
              className="btn-outline min-h-[40px] !px-4 !py-2 text-xs sm:text-sm"
            >
              {uploading ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Uploading…
                </>
              ) : (
                <>
                  <Upload size={15} /> {preview ? 'Change Photo' : 'Choose Photo'}
                </>
              )}
            </button>
            {preview && !uploading && (
              <button
                type="button"
                onClick={removePhoto}
                className="btn-ghost min-h-[40px] !px-3 !py-2 text-xs !text-red-600 hover:!bg-red-50 sm:text-sm"
              >
                <Trash2 size={15} /> Remove
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            JPG, JPEG, PNG, or WEBP • Max 5 MB. Click the avatar or button to choose a file.
          </p>
          {uploaded && !error && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 size={13} /> Photo ready — save your profile to keep this change.
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="mt-2 flex items-start justify-center gap-1.5 text-xs font-medium text-red-600 sm:justify-start"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}