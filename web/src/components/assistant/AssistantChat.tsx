'use client';

import { apiClient } from '@/lib/api';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, ChevronDown, Send, X } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Array<{ id: string; name: string; slug: string; price: number }>;
}

export function AssistantChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastInputRef = useRef('');

  const close = () => setOpen(false);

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
      const res = await apiClient.post('/assistant/chat', { message: text });
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.reply,
        products: res.products,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      const msg =
        err.status === 429
          ? 'Too many messages, try again later.'
          : 'Sorry, I could not reach the assistant. Please try again later.';
      setError({ message: msg, status: err.status });
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: msg,
        },
      ]);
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
    setOpen((o) => {
      if (!o) scrollToBottom();
      return !o;
    });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <button
        onClick={toggle}
        className="bg-accent hover:bg-accent-hover rounded-full p-3 text-white shadow-lg transition-all hover:scale-105"
        aria-label={open ? 'Close assistant' : 'Open assistant'}
      >
        {open ? <X size={20} strokeWidth={2.5} /> : <Bot size={20} strokeWidth={2.5} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-background absolute bottom-20 right-0 flex w-80 flex-col overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2">
                <Bot size={16} strokeWidth={2} className="text-accent" />
                <span className="text-text text-sm font-semibold">AI Assistant</span>
              </div>
              <button
                onClick={toggle}
                className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <div className="py-4 text-center">
                  <p className="text-muted text-xs">
                    Ask about our products. AI assistant, may make mistakes.
                  </p>
                </div>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={cn(
                      'max-w-[80%] break-words rounded-lg p-3 text-sm shadow-sm',
                      msg.role === 'user'
                        ? 'bg-accent text-right text-white'
                        : 'text-text border border-white/10 bg-white/5',
                    )}
                  >
                    {msg.content}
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
                  <button
                    onClick={retry}
                    disabled={loading}
                    className="text-accent hover:text-accent-hover text-xs underline underline-offset-4"
                  >
                    Retry
                  </button>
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
                  aria-label="Ask about products..."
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
