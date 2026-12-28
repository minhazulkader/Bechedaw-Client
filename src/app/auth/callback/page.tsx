'use client';import {useEffect,useState} from 'react';import {useRouter} from 'next/navigation';import {useSession} from '@/lib/auth-client';import Link from 'next/link';
export default function AuthCallback(){
  const {data:session,isPending}=useSession();const r=useRouter();const[err,setErr]=useState('');
  const status=isPending?'loading':session?.user?'authenticated':'unauthenticated';
  useEffect(()=>{setErr(new URLSearchParams(window.location.search).get('error')||'');},[]);
  useEffect(()=>{
    if(err)return;
    if(status==='authenticated'&&session?.user){
      const u=session.user as never as {role?:string};
      r.replace(u.role==='admin'?'/dashboard/admin':u.role==='seller'?'/dashboard/seller':'/dashboard/user');
    }else if(status==='unauthenticated'){
      const t=setTimeout(()=>r.replace('/login'),2500); return ()=>clearTimeout(t);
    }
  },[status,session,err]);
  if(err)return(<div className="mx-auto max-w-md px-4 py-16"><div className="card p-7 text-center"><h1 className="text-xl font-bold">Google sign-in failed</h1><p className="mt-2 text-sm text-stone-500">Google returned an error. Please try again or use email/password.</p><Link href="/login" className="btn-primary mt-5">Back to Login</Link></div></div>);
  return(<div className="mx-auto max-w-md px-4 py-20 text-center"><span className="mx-auto block h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-emerald-700"/><h1 className="mt-5 text-lg font-bold">Signing you in…</h1><p className="mt-1 text-sm text-stone-500">Completing Google authentication and preparing your dashboard.</p>{status==='unauthenticated'&&<p className="mt-3 text-sm text-red-600">No session was created. Redirecting to login…</p>}</div>);
}
