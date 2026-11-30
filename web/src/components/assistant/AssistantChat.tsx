'use client';

import { ProductCard } from '@/components/products/ProductCard';
import { apiClient } from '@/lib/api';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, X } from 'lucide-react';
const CLOSE_NAV_EVENT = 'jaz:close-nav';
const CLOSE_ASSISTANT_EVENT = 'jaz:close-assistant';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Array<{
    id: string;
    name: string;
    slug: string;
    priceLkr: number;
    images: Array<{ url: string }>;
    category: { id: string; name: string; slug: string } | null;
    seller: {
      id: string;
      name: string;
      sellerProfile: { storeName: string; slug: string } | null;
    } | null;
    stock: number;
  }>;
}

const QUICK_CHIPS = ['Show me watches', 'Under Rs. 2,000', 'Gift ideas', 'Caps'];

function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(query);
    setMatch(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMatch(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [query]);
  return match;
}

export function AssistantChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; retryable: boolean } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastInputRef = useRef('');
  const isMobile = useMediaQuery('(max-width: 640px)');

  const close = () => setOpen(false);

  // Lock body scroll when the assistant is open and ask the nav drawer to close.
  // Only one overlay at a time.
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      window.dispatchEvent(new Event(CLOSE_NAV_EVENT));
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const handleCloseAssistant = () => setOpen(false);
    window.addEventListener(CLOSE_ASSISTANT_EVENT, handleCloseAssistant);
    return () => window.removeEventListener(CLOSE_ASSISTANT_EVENT, handleCloseAssistant);
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (message?: string) => {
    const text = message ?? input;
    if (!text.trim() || loading) return;
    lastInputRef.current = text;
    const history = messages.slice(-6);
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await apiClient.post('/assistant/chat', { message: text, messages: history });
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.reply,
        products: res.products,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      const retryable = err.status !== 429;
      const msg =
        err.status === 429
          ? 'Too many messages, please wait a moment.'
          : 'Sorry, I could not reach the assistant. Please try again later.';
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: msg,
        products: [],
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setError({ message: msg, retryable });
    } finally {
      setLoading(false);
    }
  };

  const retry = () => {
    if (!lastInputRef.current.trim() || loading) return;
    setError(null);
    sendMessage(lastInputRef.current);
  };

  const toggle = () => {
    const next = !open;
    if (next) {
      window.dispatchEvent(new Event(CLOSE_NAV_EVENT));
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    setOpen(next);
    if (next) scrollToBottom();
  };

  const renderProducts = (products: ChatMessage['products']) => {
    if (!products || products.length === 0) return null;
    return (
      <div className="mt-3 flex flex-col gap-3">
        {products.map((p) => {
          return (
            <ProductCard
              key={p.id}
              product={{
                id: p.id,
                name: p.name,
                slug: p.slug,
                category: p.category ? { name: p.category.name } : null,
                price: p.priceLkr,
                stock: p.stock,
                images: p.images,
                seller: p.seller
                  ? {
                      name: p.seller.name,
                      sellerProfile: p.seller.sellerProfile,
                    }
                  : undefined,
              }}
              wishlistEnabled={false}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className={`fixed right-6 z-50 ${isMobile ? 'bottom-10' : 'bottom-6'}`}>
      <button
        onClick={toggle}
        className="bg-accent hover:bg-accent-hover rounded-full p-3 text-white shadow-lg transition-all hover:scale-105"
        aria-label={open ? 'Close assistant' : 'Open assistant'}
      >
        {open ? <X size={20} strokeWidth={2.5} /> : <Bot size={20} strokeWidth={2.5} />}
      </button>

      <AnimatePresence>
        {open && (
          <>
            {isMobile && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={close}
                className="fixed inset-0 z-[59] bg-black/40 backdrop-blur-sm"
              />
            )}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`
                bg-background flex flex-col overflow-hidden border border-white/10 shadow-2xl
                ${isMobile
                  ? 'fixed left-0 right-0 bottom-0 z-[60] h-[85dvh] rounded-t-3xl pb-[env(safe-area-inset-bottom)]'
                  : 'absolute bottom-[80px] right-0 w-[320px] max-w-[420px] max-h-[640px] rounded-2xl'}
              `}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Bot size={16} strokeWidth={2} className="text-accent" />
                  <span className="text-text text-sm font-semibold">AI Assistant</span>
                </div>
                <button
                  onClick={toggle}
                  className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Close assistant"
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 && (
                  <div className="py-4 text-center">
                    <p className="text-muted text-center text-xs">
                      Ask about our products. AI assistant, may make mistakes.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {QUICK_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          onClick={() => sendMessage(chip)}
                          className="text-muted rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={cnProducts(
                        'max-w-[80%] break-words rounded-lg p-3 text-sm shadow-sm',
                        msg.role === 'user'
                          ? 'bg-accent text-right text-white'
                          : 'text-text border border-white/10 bg-white/5',
                      )}
                    >
                      {msg.content}
                      {msg.products && renderProducts(msg.products)}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex gap-2">
                    <div className="bg-accent h-3 w-3 animate-pulse rounded-full" />
                    <span className="text-muted text-xs">Assistant is typing...</span>
                  </div>
                )}
                {error && (
                  <div className="flex gap-2">
                    <span className="text-xs text-red-400">{error.message}</span>
                    {error.retryable && (
                      <button
                        onClick={retry}
                        disabled={loading}
                        className="text-accent hover:text-accent-hover text-xs underline underline-offset-4"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="border-t border-white/10 p-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    aria-label="Ask about products"
                    placeholder="Ask about products..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                    className="focus:border-accent focus:ring-accent placeholder:text-muted flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="bg-accent hover:bg-accent-hover rounded-md px-3 py-2 text-sm text-white transition-colors disabled:opacity-50"
                  >
                    <Send size={16} strokeWidth={2} />
                  </button>
                </form>
                <p className="text-muted mt-2 text-center text-xs">
                  AI assistant, may make mistakes.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function cnProducts(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
