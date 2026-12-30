import {NextRequest,NextResponse} from 'next/server';import {getAuth} from '@/lib/auth';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){
  try{
    const body=await req.json().catch(()=>({}));const history=Array.isArray(body.history)?body.history.slice(-6):[];const rawMsg=body.message||[...(Array.isArray(body.messages)?body.messages:[])].reverse().find((m:any)=>m.role==='user')?.content||'';const message=String(rawMsg).trim().slice(0,500);
    if(!message)return NextResponse.json({reply:'Please tell me what you are looking for.'});
    const rawApi=(process.env.NEXT_PUBLIC_API_URL||'http://localhost:5000/api').trim().replace(/\/+$/,'');
    const api=rawApi.endsWith('/api')?rawApi:`${rawApi}/api`;
    const ctxRes=await fetch(`${api}/assistant/context?q=${encodeURIComponent(message)}`).catch(()=>null);
    const ctx=ctxRes?.ok?await ctxRes.json():{data:[]};
    const listings=ctx.data||[];
    const key=process.env.GEMINI_API_KEY;
    if(!key)return NextResponse.json({reply:listings.length?`I found ${listings.length} real listing(s). Open them below — prices and availability are from the live catalogue.`:'No matching approved listings found right now. Try browsing categories.',listings:listings.slice(0,6)});
    // Verify session if present (assistant works for guests with public data only)
    try{const auth=await getAuth();await auth.api.getSession({headers:req.headers})}catch{}
    const prompt=`You are the Bechedaw Assistant for a Bangladeshi buy/sell marketplace. Answer helpfully about buying, selling, payments (Stripe checkout), and reviews. ONLY recommend products from this verified list — never invent products, prices or availability. If nothing matches, say so and suggest categories.\nVERIFIED LISTINGS:\n${JSON.stringify(listings)}\nConversation:\n${[...history.map((h:never)=>JSON.stringify(h)),JSON.stringify(message)].join('\n')}`;
    const model=process.env.GEMINI_MODEL||'gemini-3.8-flash';
    const fallback=()=>NextResponse.json({reply:listings.length?`I found ${listings.length} real listing(s). Open them below — prices and availability are from the live catalogue.`:'No matching approved listings found right now. Try browsing categories.',listings:listings.slice(0,6)});
    try{
      const g=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});
      if(!g.ok){console.error('Gemini API error status',g.status,'model',model);return fallback();}
      const gj=await g.json();const reply=gj.candidates?.[0]?.content?.parts?.[0]?.text||'';
      return NextResponse.json({reply:reply||fallbackReply(),listings:listings.slice(0,6)});
    }catch(ge){console.error('Gemini request failed',String(ge).slice(0,120));return fallback();}
    function fallbackReply(){return listings.length?'Here are matching real listings from Bechedaw:':'No matching approved listings found right now. Try browsing categories.';}
  }catch(e){return NextResponse.json({reply:'The assistant hit an error. Please try browsing listings directly at /listings.',listings:[]},{status:200})}
}
