'use client';import {createContext,useContext,useState,useCallback,ReactNode} from 'react';
const Ctx=createContext<(m:string,ok?:boolean)=>void>(()=>{});
export const useToast=()=>useContext(Ctx);
export function ToastProvider({children}:{children:ReactNode}){const[toasts,setToasts]=useState<{id:number;msg:string;ok:boolean}[]>([]);const push=useCallback((msg:string,ok=true)=>{const id=Date.now()+Math.random();setToasts(t=>[...t,{id,msg,ok}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),3500)},[]);return(<Ctx.Provider value={push}>{children}<div className="fixed bottom-5 right-5 z-[100] space-y-2">{toasts.map(t=><div key={t.id} className={`px-4 py-3 rounded-xl shadow-lg text-sm text-white ${t.ok?'bg-emerald-600':'bg-red-600'}`}>{t.msg}</div>)}</div></Ctx.Provider>)}
