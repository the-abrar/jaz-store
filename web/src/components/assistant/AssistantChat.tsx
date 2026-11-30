'use client';

import { ProductImage } from '@/components/ui/image';
import { PriceDisplay } from '@/components/ui/price-display';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

const CLOSE_NAV_EVENT = 'jaz:close-nav';
const CLOSE_ASSISTANT_EVENT = 'jaz:close-assistant';
const STORAGE_KEY = 'jaz_assistant_chat';

export interface AssistantAction {
  label: string;
  href: string;
}

interface AssistantProduct {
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
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: AssistantProduct[];
  actions?: AssistantAction[];
}

type AssistantRole = 'GUEST' | 'BUYER' | 'SELLER' | 'ADMIN';

const EMPTY_CHIPS: Record<AssistantRole, string[]> = {
  GUEST: ['Show me watches', 'Under Rs. 2,000', 'Gift ideas', 'Caps'],
  BUYER: ["Track my order", 'My wishlist', 'Checkout help', 'Return an item'],
  SELLER: [
    'How do I add a product',
    'Upload product images',
    'Orders to fulfil',
    'Payouts',
  ],
  ADMIN: ['Approve sellers', 'Moderate products', 'Orders overview', 'Platform stats'],
};

function roleOf(user: { role: string } | null | undefined): AssistantRole {
  if (!user) return 'GUEST';
  const r = String(user.role).toUpperCase();
  if (r === 'BUYER' || r === 'SELLER' || r === 'ADMIN') return r as AssistantRole;
  return 'GUEST';
}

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

function loadPersisted(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as ChatMessage[];
  } catch {
    /* ignore */
  }
  return [];
}

function savePersisted(messages: ChatMessage[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    /* ignore */
  }
}

function inlineNodes(text: string): React.ReactNode[] {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/);
  const nodes: React.ReactNode[] = [];
  for (const part of parts) {
    if (part === '') continue;
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (m) {
      nodes.push(
        <a key={m[2]} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-hover underline">
          {m[1]}
        </a>,
      );
    } else {
      const boldParts = part.split(/(\*\*[^*]+\*\*)/);
      for (const bp of boldParts) {
        if (bp === '') continue;
        const bm = bp.match(/^\*\*([^*]+)\*\*$/);
        if (bm) {
          nodes.push(<strong key={bp}>{bm[1]}</strong>);
        } else {
          nodes.push(bp);
        }
      }
    }
  }
  return nodes;
}

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const children: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  const flushList = () => {
    if (listItems.length) {
      children.push(<ul className="list-disc pl-4 my-2" key="list">
        {listItems}
      </ul>);
      listItems = [];
    }
  };
  for (const line of lines) {
    if (/^\s*[-*]\s+/.test(line)) {
      listItems.push(<li key={listItems.length}>{inlineNodes(line.replace(/^\s*[-*]\s+/, ''))}</li>);
    } else {
      flushList();
      if (line.trim() === '') {
        children.push(<br key="br" />);
      } else {
        children.push(<p key={`p-${children.length}`} className="my-1">{inlineNodes(line)}</p>);
      }
    }
  }
  flushList();
  return <>{children}</>;
}

export function AssistantChat() {
  const { user } = useAuth();
  const router = useRouter();
  const role = roleOf(user);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; retryable: boolean } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastInputRef = useRef('');
  const [userScrolled, setUserScrolled] = useState(false);
  const isMounted = useRef(false);
  const isMobile = useMediaQuery('(max-width: 640px)');

  const close = () => setOpen(false);

  // Persist conversation in sessionStorage.
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      setMessages(loadPersisted());
      return;
    }
    savePersisted(messages);
  }, [messages]);

  // Lock body scroll when the assistant is open and ask the nav drawer to close.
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

  const clearChat = () => {
    setMessages([]);
    savePersisted([]);
    setError(null);
  };

  const scrollToBottom = () => {
    setUserScrolled(false);
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  // Auto-scroll to the bottom on new messages / while typing unless the user
  // scrolled up (then show a "↓ New" button instead).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (loading || !userScrolled) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading, userScrolled]);

  const onMessageScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setUserScrolled(!nearBottom);
  };

  const sendMessage = async (message?: string) => {
    const text = message ?? input;
    if (!text.trim() || loading) return;
    lastInputRef.current = text;
    const history = messages.slice(-10);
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
        actions: res.actions,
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
        actions: [],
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

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    sendMessage();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    // Shift+Enter inserts a newline naturally via the textarea.
  };

  const handleAction = (href: string) => {
    try {
      router.push(href);
    } catch {
      window.location.href = href;
    }
  };

  const renderProducts = (products: ChatMessage['products']) => {
    if (!products || products.length === 0) return null;
    return (
      <div className="mt-2 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        {products.map((p) => {
          const image = p.images?.[0]?.url ?? null;
          return (
            <div
              key={p.id}
              className="shrink-0 rounded-card border border-white/10 bg-white/5 p-3 w-48 flex flex-col"
            >
              <div className="relative h-20 w-full overflow-hidden rounded-md bg-white/5 mb-2 flex-shrink-0">
                <ProductImage
                  src={image}
                  alt={p.name}
                  width={900}
                  height={900}
                  className="h-full w-full object-cover"
                  purpose="card"
                />
              </div>
              <div className="flex-1">
                <h4 className="text-text text-sm font-semibold line-clamp-2">{p.name}</h4>
                <span className="text-text font-bold"><PriceDisplay amount={p.priceLkr} /></span>
                {p.stock === 0 && (
                  <span className="text-xs font-medium text-red-400 mt-1 block">Out of stock</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderActions = (actions: ChatMessage['actions']) => {
    if (!actions || actions.length === 0) return null;
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {actions.map((a) => (
          <button
            key={a.href}
            onClick={() => handleAction(a.href)}
            className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-text transition-colors hover:bg-white/10 hover:text-accent"
          >
            {a.label}
          </button>
        ))}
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
                <div className="flex items-center gap-1">
                  <button
                    onClick={clearChat}
                    className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/10 hover:text-white text-[10px]"
                    aria-label="Clear chat"
                  >
                    Clear
                  </button>
                  <button
                    onClick={toggle}
                    className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Close assistant"
                  >
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <div
                className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4"
                onScroll={onMessageScroll}
                ref={scrollRef}
              >
                {messages.length === 0 && (
                  <div className="py-4 text-center">
                    <p className="text-muted text-center text-xs mb-6">
                      Ask about our products. AI assistant, may make mistakes.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {EMPTY_CHIPS[role].map((chip) => (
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
                      className={
                        msg.role === 'user'
                          ? 'max-w-[80%] break-words rounded-lg p-3 text-sm shadow-sm bg-accent text-right text-white'
                          : 'max-w-[80%] break-words rounded-lg p-3 text-sm shadow-sm text-text border border-white/10 bg-white/5'
                      }
                    >
                      {renderMarkdown(msg.content)}
                      {msg.actions && renderActions(msg.actions)}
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

              {userScrolled && !loading && (
                <button
                  onClick={scrollToBottom}
                  className="absolute right-4 bottom-[calc(theme(spacing.4)+1px)] z-20 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-text transition-colors hover:bg-white/10"
                  aria-label="Jump to new messages"
                >
                  ↓ New
                </button>
              )}

              <div className="border-t border-white/10 p-3">
                <form onSubmit={handleSubmit} className="relative flex gap-2">
                  <textarea
                    aria-label="Ask about products"
                    placeholder="Ask about products..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    disabled={loading}
                    rows={1}
                    className="focus:border-accent focus:ring-accent placeholder:text-muted resize-none min-h-[36px] rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm text-white disabled:opacity-50"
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
