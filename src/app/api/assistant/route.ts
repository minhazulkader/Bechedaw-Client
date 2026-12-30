import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PRIMARY_DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-flash-lite-latest';
const CONTEXT_TIMEOUT_MS = 5000;
const PRIMARY_TIMEOUT_MS = 8000;
const FALLBACK_TIMEOUT_MS = 6000;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const rawMsg =
      body.message ||
      [...(Array.isArray(body.messages) ? body.messages : [])]
        .reverse()
        .find((m: { role?: string; content?: string }) => m.role === 'user')?.content ||
      '';
    const message = String(rawMsg).trim().slice(0, 500);
    if (!message) {
      return NextResponse.json({ reply: 'Please tell me what you are looking for.' });
    }

    const rawApi = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api')
      .trim()
      .replace(/\/+$/, '');
    const api = rawApi.endsWith('/api') ? rawApi : `${rawApi}/api`;

    const ctxRes = await fetch(`${api}/assistant/context?q=${encodeURIComponent(message)}`, {
      signal: AbortSignal.timeout(CONTEXT_TIMEOUT_MS),
    }).catch(() => null);
    const ctx = ctxRes?.ok ? await ctxRes.json().catch(() => ({ data: [] })) : { data: [] };
    const listings = Array.isArray(ctx?.data) ? ctx.data : [];

    const fallback = () =>
      NextResponse.json({
        reply: listings.length
          ? `I found ${listings.length} real listing(s). Open them below — prices and availability are from the live catalogue.`
          : 'No matching approved listings found right now. Try browsing categories.',
        listings: listings.slice(0, 6),
      });

    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) return fallback();

    const prompt = `You are the Bechedaw Assistant for a Bangladeshi buy/sell marketplace. Answer helpfully about buying, selling, payments (Stripe checkout), and reviews. ONLY recommend products from this verified list — never invent products, prices or availability. If nothing matches, say so and suggest categories.\nVERIFIED LISTINGS:\n${JSON.stringify(listings)}\nConversation:\n${[...history.map((h: unknown) => JSON.stringify(h)), JSON.stringify(message)].join('\n')}`;

    const configuredModel = process.env.GEMINI_MODEL?.trim() || PRIMARY_DEFAULT_MODEL;
    const candidates: Array<{ model: string; timeoutMs: number }> = [
      { model: configuredModel, timeoutMs: PRIMARY_TIMEOUT_MS },
    ];
    if (configuredModel !== FALLBACK_MODEL) {
      candidates.push({ model: FALLBACK_MODEL, timeoutMs: FALLBACK_TIMEOUT_MS });
    }

    for (const { model, timeoutMs } of candidates) {
      try {
        const g = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
            signal: AbortSignal.timeout(timeoutMs),
          }
        );

        if (!g.ok) {
          console.error('Gemini API error status', g.status, 'model', model);
          continue;
        }

        const gj = await g.json().catch(() => null);
        const reply = gj?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
        if (!reply) {
          console.error('Gemini API empty reply for model', model);
          continue;
        }

        return NextResponse.json({ reply, listings: listings.slice(0, 6) });
      } catch (ge) {
        const errName = ge instanceof Error ? ge.name : 'Error';
        console.error('Gemini request failed', errName, 'model', model);
      }
    }

    return fallback();
  } catch {
    return NextResponse.json(
      {
        reply: 'The assistant hit an error. Please try browsing listings directly at /listings.',
        listings: [],
      },
      { status: 200 }
    );
  }
}
