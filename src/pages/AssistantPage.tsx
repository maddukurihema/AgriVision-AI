import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Loader2, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ChatMessageRecord } from '../services/api';

const STARTER_PROMPTS = {
  en: [
    'Why are my tomato leaves turning yellow?',
    'How can I prevent fungal diseases?',
    'What should I do after detecting leaf blight?',
    'How does humidity affect crop health?',
  ],
  te: [
    'నా టమాటా ఆకులు పసుపు రంగులోకి ఎందుకు మారుతున్నాయి?',
    'పంటలలో శిలీంధ్ర వ్యాధులను (fungal diseases) ఎలా నివారించాలి?',
    'ఆకు ఎండు తెగులు (leaf blight) గుర్తించిన తర్వాత ఏమి చేయాలి?',
    'గాలిలో తేమ (humidity) పంట ఆరోగ్యంపై ఎలా ప్రభావం చూపుతుంది?',
  ],
};

const TIER_LABELS: Record<
  ChatMessageRecord['guidanceTier'],
  { label: string; style: string }
> = {
  educational: {
    label: 'General Educational Guidance',
    style: 'text-stone-700 bg-stone-100 border-stone-200',
  },
  verified_extension: {
    label: 'Verified Extension & Cultural Practice',
    style: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  },
  expert_consult_advised: {
    label: 'Expert / KVK Consultation Advised',
    style: 'text-amber-900 bg-amber-50 border-amber-200',
  },
};

export default function AssistantPage() {
  const { apiFetch } = useAuth();
  const [language, setLanguage] = useState<'en' | 'te'>('en');
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await apiFetch<{ messages: ChatMessageRecord[] }>('/api/assistant/history');
      setMessages(data.messages);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load conversation history.');
    } finally {
      setLoadingHistory(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendQuestion = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || sending) return;
    setError(null);
    setSending(true);
    setInput('');

    try {
      const data = await apiFetch<{
        userMessage: ChatMessageRecord;
        assistantMessage: ChatMessageRecord;
      }>('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: clean, language }),
      });

      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
      setInput(clean);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await apiFetch('/api/assistant/history', { method: 'DELETE' });
      setMessages([]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to clear chat history.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: Language & Quick Questions */}
      <div className="lg:col-span-4 rounded-xl border border-stone-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-stone-950">Response Language</h2>
          <p className="mt-1 text-xs text-stone-500">
            Switch between English and Telugu (తెలుగు) at any point in the conversation.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                language === 'en'
                  ? 'bg-white text-stone-950 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('te')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                language === 'te'
                  ? 'bg-white text-stone-950 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              తెలుగు (Telugu)
            </button>
          </div>
        </div>

        <div className="border-t border-stone-200 pt-4">
          <h3 className="text-xs font-semibold text-stone-800 mb-2.5">
            Common Farmer Questions
          </h3>
          <div className="space-y-2">
            {STARTER_PROMPTS[language].map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendQuestion(q)}
                className="w-full text-left rounded-lg border border-stone-200 bg-[#f7f9f7] px-3.5 py-2.5 text-xs font-medium text-stone-800 hover:border-emerald-700 hover:bg-emerald-50/50 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-stone-200 pt-4 text-xs text-stone-500 leading-relaxed">
          <p className="font-semibold text-stone-700 mb-1">Safety &amp; Agronomy Notice</p>
          Answers retrieve agricultural extension references via RAG and never invent chemical spray dosages. Always verify registered pesticide rates with your local agricultural officer or Krishi Vigyan Kendra (KVK).
        </div>
      </div>

      {/* Right: Chat Workspace */}
      <div className="lg:col-span-8 rounded-xl border border-stone-200 bg-white flex flex-col h-[72vh] min-h-[520px]">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-stone-950">
              AgriVision AI Agronomy Assistant
            </h2>
            <p className="text-xs text-stone-500">
              Context-aware guidance grounded in your active crop plots and recent leaf scans
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loadingHistory ? (
            <div className="flex items-center gap-2 text-sm text-stone-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading conversation history...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center max-w-md mx-auto">
              <p className="text-sm font-semibold text-stone-900">
                Ask any crop health, irrigation, or disease prevention question
              </p>
              <p className="mt-1.5 text-xs text-stone-500 leading-relaxed">
                Choose a prompt on the left or type your own question below in English or Telugu.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.role === 'user';
              const tierInfo = TIER_LABELS[m.guidanceTier] ?? TIER_LABELS.educational;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-emerald-900 text-white'
                        : 'border border-stone-200 bg-[#f7f9f7] text-stone-900'
                    }`}
                  >
                    {!isUser && (
                      <div className="mb-2 pb-1.5 border-b border-stone-200 flex items-center justify-between gap-2 text-[11px]">
                        <span className={`rounded px-2 py-0.5 border font-medium ${tierInfo.style}`}>
                          {tierInfo.label}
                        </span>
                        <span className="text-stone-400 font-mono tabular-nums">
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    )}
                    <p>{m.content}</p>

                    {!isUser && m.sources && m.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-stone-200">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-700 mb-1">
                          <BookOpen className="h-3.5 w-3.5 text-emerald-800" />
                          <span>Retrieved Agricultural References</span>
                        </div>
                        <ul className="space-y-0.5 text-[11px] text-stone-600">
                          {m.sources.map((src) => (
                            <li key={src.id}>
                              • {src.title} ({src.publisher})
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={scrollEndRef} />
        </div>

        {error && (
          <div className="mx-6 mb-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="border-t border-stone-200 p-4 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'te'
                ? 'మీ పంట సమస్యను తెలుగులో లేదా ఇంగ్లీష్‌లో అడగండి...'
                : 'Ask about yellowing leaves, fungal prevention, irrigation, or blight...'
            }
            className="flex-1 rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
