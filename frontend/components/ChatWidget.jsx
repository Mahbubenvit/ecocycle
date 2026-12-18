'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Loader2, MessageCircle, Send, X, Leaf } from 'lucide-react';
import { api } from '@/lib/api';

const BOLD = /\*\*(.+?)\*\*/g;
function Rich({ text }) {
  const parts = String(text).split(BOLD);
  return parts.map((p, i) => (i % 2 ? <b key={i}>{p}</b> : <span key={i}>{p}</span>));
}

const SUGGESTIONS = ['Which category fits old phone chargers?', 'How is plastic recycled?', 'How do I request a pickup?', 'Give me waste reduction tips'];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', content: "Hi, I'm Eco 🌱 Ask me about recycling, which category your waste belongs to, or how to request a pickup." }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, open]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError('');
    setLoading(true);
    try {
      // the first greeting is UI only – never sent to the model
      const payload = next.slice(1).slice(-14).map((m) => ({ role: m.role, content: m.content }));
      const res = await api('/ai/chat', { method: 'POST', body: { messages: payload }, auth: false });
      setMode(res.data.mode || '');
      setMessages((m) => [...m, { role: 'assistant', content: res.data.reply, suggestions: res.data.suggestions || [] }]);
    } catch (e) {
      setError(e.message || 'The assistant is unavailable right now.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close assistant' : 'Open waste assistant'} className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-content shadow-xl transition hover:scale-105">
        {open ? <X /> : <MessageCircle />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-3 z-50 flex h-[min(560px,calc(100vh-8rem))] w-[min(380px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl sm:right-5"
            aria-label="Waste management assistant"
          >
            <header className="flex items-center gap-3 bg-secondary px-4 py-3 text-secondary-content">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-content"><Leaf size={18} /></span>
              <div>
                <p className="font-display text-base font-semibold leading-tight">Eco Assistant</p>
                <p className="text-xs text-secondary-content/70">{mode === "built-in" ? "Recycling guide · instant answers" : "AI recycling guide"}</p>
              </div>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/50 p-4">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && <span className="mr-2 mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><Bot size={15} /></span>}
                  <p className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-br-sm bg-primary text-primary-content' : 'rounded-bl-sm border border-base-300 bg-base-100'}`}><Rich text={m.content} /></p>
                </div>
              ))}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-primary/30 bg-base-100 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10">{s}</button>
                  ))}
                </div>
              )}
              {!loading && messages.length > 1 && messages[messages.length - 1].role === 'assistant' && messages[messages.length - 1].suggestions?.length > 0 && (
                <div className="flex flex-wrap gap-2 pl-9">
                  {messages[messages.length - 1].suggestions.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-primary/30 bg-base-100 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10">{s}</button>
                  ))}
                </div>
              )}
              {loading && (
                <div className="flex items-center gap-2 text-sm text-base-content/60" aria-live="polite">
                  <span className="loading loading-dots loading-sm text-primary" /> Eco is thinking…
                </div>
              )}
              {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm">{error}</div>}
              <div ref={endRef} />
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2 border-t border-base-300 bg-base-100 p-3">
              <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} placeholder="Ask about recycling…" className="input input-bordered input-sm h-10 flex-1" aria-label="Message" />
              <button type="submit" disabled={loading || !input.trim()} className="btn btn-primary btn-sm h-10 w-10 p-0" aria-label="Send">{loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}</button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
