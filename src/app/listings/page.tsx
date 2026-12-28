'use client';import {Suspense,useEffect,useState} from 'react';import {useSearchParams,useRouter} from 'next/navigation';import {apiFetch} from '@/lib/api';import {ListingCard,SkeletonGrid,Empty,ErrorBox,type Listing} from '@/components/ui';
type Cat={_id:string;name:string;icon?:string};type Page={data:Listing[];pagination:{page:number;totalPages:number;totalResults:number;pageSize:number}};
function Browse(){const sp=useSearchParams(),r=useRouter();const[items,setItems]=useState<Listing[]>([]);const[page,setPage]=useState<Page|null>(null);const[cats,setCats]=useState<Cat[]>([]);const[loading,setLoading]=useState(true);const[err,setErr]=useState('');
const params=new URLSearchParams(sp.toString());
function set(k:string,v:string){const p=new URLSearchParams(sp.toString());if(v)p.set(k,v);else p.delete(k);if(k!=='page')p.delete('page');r.push(`/listings?${p.toString()}`)}
useEffect(()=>{apiFetch('/categories',{},false).then(j=>setCats(j.data)).catch(()=>{})},[]);
useEffect(()=>{setLoading(true);setErr('');const qs=params.toString();apiFetch(`/listings?${qs}`,{},false).then((j:Page)=>{setItems(j.data);setPage(j)}).catch(e=>setErr(e.message)).finally(()=>setLoading(false))},[sp.toString()]);
const val=(k:string)=>sp.get(k)||'';
return(<div className="mx-auto max-w-7xl px-4 py-8"><h1 className="text-3xl font-bold">Browse Listings</h1>{val('payment')==='cancelled'&&<p className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">Checkout was cancelled — no payment was taken and you are still logged in. You can try again from any listing.</p>}<p className="text-stone-500 mt-1">{page?`${page.pagination.totalResults} approved listings found`:'Search the marketplace'}</p>
<div className="card p-4 mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
<input className="input lg:col-span-2" placeholder="Search title or description…" defaultValue={val('search')} onKeyDown={e=>{if(e.key==='Enter')set('search',(e.target as HTMLInputElement).value)}}/>
<select className="input" value={val('category')} onChange={e=>set('category',e.target.value)}><option value="">All categories</option>{cats.map(c=><option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}</select>
<select className="input" value={val('condition')} onChange={e=>set('condition',e.target.value)}><option value="">All conditions</option><option>new</option><option>like-new</option><option>used</option><option>refurbished</option></select>
<input className="input" placeholder="Location (e.g. Dhaka)" defaultValue={val('location')} onKeyDown={e=>{if(e.key==='Enter')set('location',(e.target as HTMLInputElement).value)}}/>
<select className="input" value={val('sort')||'newest'} onChange={e=>set('sort',e.target.value)}><option value="newest">Newest first</option><option value="price-asc">Price: Low to High</option><option value="price-desc">Price: High to Low</option><option value="popular">Most popular</option></select>
<input type="number" className="input" placeholder="Min ৳" defaultValue={val('minPrice')} onKeyDown={e=>{if(e.key==='Enter')set('minPrice',(e.target as HTMLInputElement).value)}}/>
<input type="number" className="input" placeholder="Max ৳" defaultValue={val('maxPrice')} onKeyDown={e=>{if(e.key==='Enter')set('maxPrice',(e.target as HTMLInputElement).value)}}/>
<button className="btn-ghost" onClick={()=>r.push('/listings')}>Clear filters</button>
</div>
<div className="mt-8">{err?<ErrorBox msg={err}/>:loading?<SkeletonGrid/>:items.length?<div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">{items.map(l=><ListingCard key={l._id} l={l}/>)}</div>:<Empty msg="No listings match your filters. Try widening the price or location."/>}</div>
{page&&page.pagination.totalPages>1&&<div className="flex justify-center gap-2 mt-10">{Array.from({length:page.pagination.totalPages}).map((_,i)=><button key={i} onClick={()=>set('page',String(i+1))} className={`px-4 py-2 rounded-full text-sm font-semibold ${page.pagination.page===i+1?'bg-emerald-600 text-white':'bg-white border'}`}>{i+1}</button>)}</div>}
</div>)}
export default function Page(){return<Suspense fallback={<div className="p-8 text-center">Loading listings…</div>}><Browse/></Suspense>}
