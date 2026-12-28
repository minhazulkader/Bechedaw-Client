import {createAuthClient} from 'better-auth/react';import {jwtClient} from 'better-auth/client/plugins';
export const authClient=createAuthClient({plugins:[jwtClient()]});export const{signIn,signUp,signOut,useSession}=authClient;
let cache:{token:string;exp:number}|null=null;
export async function getAccessToken():Promise<string|null>{if(cache&&cache.exp>Date.now()+30000)return cache.token;try{const r=await fetch('/api/auth/token',{credentials:'include'});if(!r.ok)return null;const j=await r.json();if(j.token)cache={token:j.token,exp:Date.now()+240000};return j.token||null}catch{return null}}
export function clearTokenCache(){cache=null}
