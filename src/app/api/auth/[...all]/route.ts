import {auth,authDb} from '@/lib/auth';
import {toNextJsHandler} from 'better-auth/next-js';
import {ObjectId} from 'mongodb';
import {NextRequest,NextResponse} from 'next/server';

const handler=toNextJsHandler(auth.handler);
export const GET=handler.GET;

export async function POST(req:NextRequest){
  let requestedSeller=false;
  if(req.nextUrl.pathname.endsWith('/sign-up/email')){
    try{
      const body=await req.clone().json();
      requestedSeller=body?.role==='seller';
    }catch{}
  }
  const res=await handler.POST(req);
  if(requestedSeller&&res.ok){
    try{
      const data=await res.clone().json();
      const userId=data?.user?.id;
      if(userId){
        const filter=ObjectId.isValid(userId)?{_id:new ObjectId(userId)}:{id:userId};
        await authDb.collection('user').updateOne(filter,{$set:{role:'seller',sellerStatus:'pending'}});
        data.user.role='seller';
        data.user.sellerStatus='pending';
        const headers=new Headers(res.headers);
        headers.delete('content-length');
        return NextResponse.json(data,{status:res.status,headers});
      }
    }catch{}
  }
  return res;
}
