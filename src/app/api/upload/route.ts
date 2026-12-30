import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

function hasValidImageSignature(bytes: Uint8Array, mime: string): boolean {
  if (bytes.length < 12) return false;
  if (mime === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Please sign in to upload images.' },
        { status: 401 }
      );
    }

    const user = session.user as {
      role?: string;
      sellerStatus?: string;
      banned?: boolean;
    };
    if (user.banned) {
      return NextResponse.json(
        { error: 'Your account is banned and cannot upload images.' },
        { status: 403 }
      );
    }
    const purpose = req.nextUrl.searchParams.get('purpose') === 'profile' ? 'profile' : 'listing';
    const isAllowed =
      purpose === 'profile'
        ? true
        : user.role === 'admin' ||
          (user.role === 'seller' && user.sellerStatus === 'approved');
    if (!isAllowed) {
      return NextResponse.json(
        { error: 'Only approved sellers can upload listing images.' },
        { status: 403 }
      );
    }

    const apiKey = process.env.IMGBB_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Image upload service is not configured. Please add IMGBB_API_KEY to web/.env.local and restart the server.',
        },
        { status: 503 }
      );
    }

    const formData = await req.formData().catch(() => null);
    const file = formData?.get('image');
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'No image file provided. Please select an image.' },
        { status: 400 }
      );
    }

    const mime = file.type.toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.test(file.name)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP image.' },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: 'The selected file is empty.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Image is too large. Maximum allowed size is 5 MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidImageSignature(new Uint8Array(buffer.subarray(0, 12)), mime)) {
      return NextResponse.json(
        { error: 'File contents do not match a valid JPG, PNG, or WEBP image.' },
        { status: 400 }
      );
    }

    const payload = new FormData();
    payload.append('image', buffer.toString('base64'));
    const safeName = file.name.replace(/\.[^.]+$/, '').slice(0, 64) || 'listing-image';
    payload.append('name', safeName);

    const upstream = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      { method: 'POST', body: payload }
    );

    const json = await upstream.json().catch(() => null);
    const uploadedUrl: string | undefined = json?.data?.url || json?.data?.display_url;

    if (!upstream.ok || !json?.success || !uploadedUrl) {
      const msg =
        json?.error?.message ||
        `Image host rejected the upload (status ${upstream.status}).`;
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    return NextResponse.json({ url: uploadedUrl });
  } catch (err) {
    console.error('Image upload error:', err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: 'Failed to upload image. Please try again.' },
      { status: 500 }
    );
  }
}
