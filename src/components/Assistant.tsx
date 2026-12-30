'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Send, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { fmtBDT } from '@/lib/api';

type Msg = {
  role: 'u' | 'a';
  text: string;
  links?: { id: string; title: string; price: number }[];
  isWelcome?: boolean;
};

const WELCOME_MESSAGE =
  "Hello! I'm Bechedaw Assistant. I'm here to help you find the right products, explore listings, and make buying and selling easier on Bechedaw. How may I help you today?\n\nI use AI to generate responses, so there may occasionally be inaccuracies. Please double-check important information before making a decision.";

export default function Assistant() {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: 'a',
      text: WELCOME_MESSAGE,
      isWelcome: true,
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [msgs, open, reduced]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'u', text: q }]);
    setBusy(true);
    try {
      const history = msgs.filter((m) => !m.isWelcome).slice(-6);
      const r = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, history }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) {
        throw new Error(`HTTP ${r.status}`);
      }
      const j = await r.json();
      setMsgs((m) => [
        ...m,
        {
          role: 'a',
          text: j.reply || j.message || 'Sorry, I could not answer.',
          links: j.listings,
        },
      ]);
    } catch (err) {
      const isTimeout =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      setMsgs((m) => [
        ...m,
        {
          role: 'a',
          text: isTimeout
            ? 'The assistant took too long to respond. Please try again or browse listings directly.'
            : 'Assistant is unavailable right now. Please browse listings directly.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Bechedaw AI Shopping Assistant"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="card fixed bottom-36 right-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden shadow-2xl md:bottom-24"
          >
            <div className="flex items-center justify-between bg-brand-700 px-4 py-3 text-white">
              <p className="font-bold">Bechedaw Assistant</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="-mr-1.5 rounded-lg p-2 transition hover:bg-brand-600"
              >
                <X size={18} />
              </button>
            </div>
            <div className="h-80 space-y-3 overflow-y-auto bg-stone-50 p-3">
              {msgs.map((m, i) => (
                <div key={i} className={m.role === 'u' ? 'flex justify-end' : 'flex'}>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                      m.role === 'u'
                        ? 'rounded-br-sm bg-brand-700 text-white'
                        : 'rounded-bl-sm border border-stone-200 bg-white text-slate-800'
                    }`}
                  >
                    {m.text}
                    {m.links?.map((l) => (
                      <Link
                        key={l.id}
                        href={`/listings/${l.id}`}
                        className="mt-2 block font-semibold text-brand-700 underline underline-offset-2"
                      >
                        • {l.title} — {fmtBDT(Number(l.price))}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex items-center gap-2 text-sm text-stone-500">
                  <Loader2 className="animate-spin" size={16} /> Searching real listings…
                </div>
              )}
              <div ref={endRef} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-stone-200 bg-white p-3">
              <input
                aria-label="Ask Bechedaw Assistant"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for a product…"
                className="input !py-2"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="btn-primary !px-3"
                disabled={busy}
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Open Bechedaw Assistant"
        className="fixed bottom-20 right-4 z-[90] flex items-center gap-2 rounded-full bg-brand-700 p-3.5 text-white shadow-xl transition hover:bg-brand-800 md:bottom-5 md:right-5 md:p-4"
      >
        <MessageCircle size={22} />
        <span className="hidden pr-1 text-sm font-semibold sm:inline">Assistant</span>
      </button>
    </>
  );
}
