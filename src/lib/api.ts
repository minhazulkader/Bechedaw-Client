import {getAccessToken,clearTokenCache} from './auth-client';
const rawBase=(process.env.NEXT_PUBLIC_API_URL||'http://localhost:5000/api').trim().replace(/\/+$/,'');
const BASE=rawBase.endsWith('/api')?rawBase:`${rawBase}/api`;
export async function apiFetch<T=any>(path:string,opts:RequestInit={},auth=true):Promise<T>{
  const headers:Record<string,string>={'Content-Type':'application/json',...(opts.headers as Record<string,string>|undefined)};
  if(auth){const t=await getAccessToken();if(t)headers.Authorization=`Bearer ${t}`}
  const res=await fetch(`${BASE}${path}`,{...opts,headers,credentials:'include'});
  const body=await res.json().catch(()=>({}));
  if(!res.ok){if(res.status===401)clearTokenCache();throw new Error(body.message||`Request failed (${res.status})`)}
  return body as T;
}
export const fmtBDT=(n:number)=>'৳'+Number(n||0).toLocaleString('en-IN');
export const fmtDate=(d:string)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
export type Me={_id:string;name:string;email:string;image?:string;role:string;sellerStatus?:string;phone?:string;address?:string;businessName?:string;businessDescription?:string;banned?:boolean};
