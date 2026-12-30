import { getAuthContext } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';
import { ObjectId } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { auth } = await getAuthContext();
  return toNextJsHandler(auth.handler).GET(req);
}

export async function POST(req: NextRequest) {
  let requestedSeller = false;
  let businessName = '';
  let phone = '';
  let address = '';
  if (req.nextUrl.pathname.endsWith('/sign-up/email')) {
    try {
      const body = await req.clone().json();
      requestedSeller = body?.role === 'seller';
      if (typeof body?.businessName === 'string') businessName = body.businessName.trim().slice(0, 120);
      if (typeof body?.phone === 'string') phone = body.phone.trim().slice(0, 30);
      if (typeof body?.address === 'string') address = body.address.trim().slice(0, 300);
    } catch {}
  }
  const { auth, db: authDb } = await getAuthContext();
  const res = await toNextJsHandler(auth.handler).POST(req);
  if (requestedSeller && res.ok) {
    try {
      const data = await res.clone().json();
      const userId = data?.user?.id;
      if (userId) {
        const oid = ObjectId.isValid(userId) ? new ObjectId(userId) : null;
        const filter = oid ? { _id: oid } : { id: userId };
        await authDb
          .collection('user')
          .updateOne(filter, { $set: { role: 'seller', sellerStatus: 'pending' } });

        // Create a matching pending sellerApplications record so admins can review it
        // in Manage Sellers without duplicates.
        if (oid) {
          const existingApp = await authDb
            .collection('sellerapplications')
            .findOne({ user: oid, status: 'pending' });
          if (!existingApp) {
            const now = new Date();
            const fallbackName =
              businessName ||
              (typeof data?.user?.name === 'string' && data.user.name.trim()
                ? `${data.user.name.trim()}'s Shop`
                : 'New Seller Shop');
            await authDb.collection('sellerapplications').insertOne({
              user: oid,
              businessName: fallbackName.slice(0, 120),
              businessDescription: 'Submitted during seller account registration.',
              phone: phone || 'Not provided',
              address: address || 'Not provided',
              contactEmail: typeof data?.user?.email === 'string' ? data.user.email : '',
              nidOrDocument: '',
              reviewedBy: null,
              reviewedAt: null,
              status: 'pending',
              adminNote: '',
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        data.user.role = 'seller';
        data.user.sellerStatus = 'pending';
        const headers = new Headers(res.headers);
        headers.delete('content-length');
        return NextResponse.json(data, { status: res.status, headers });
      }
    } catch {}
  }
  return res;
}