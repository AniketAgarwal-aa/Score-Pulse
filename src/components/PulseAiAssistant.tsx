"use client";

import React, { useState } from "react";
import { Bot, Send, ShieldCheck, Languages, BookOpen } from "lucide-react";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  text: string;
  citations?: string[];
  metrics?: Record<string, string | number>;
}

const QUICK_PROMPTS = [
  "Compare Australia vs India",
  "Compare Arsenal vs Manchester City",
  "India sports coverage",
  "Tell me about Formula 1",
  "1983 World Cup",
];

export function PulseAiAssistant() {
  const [language, setLanguage] = useState<"en" | "hinglish">("en");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Welcome to Pulse AI. Every calculation and ranking I share comes directly from ScorePulse's deterministic Elo/Poisson engines and verified local archives—never fabricated scores. Ask me to compare teams, explain sport scoring rules, or explore India sports.",
      citations: ["ScorePulse Grounding Policy"],
    },
  ]);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, language }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.answer || "Unable to retrieve grounded answer.",
          citations: data.citations,
          metrics: data.deterministicMetrics,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: "assistant", text: "Network error reaching /api/ai." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 overflow-hidden">
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
            <Bot className="h-4 w-4" />
            Pulse AI · Tool-Grounded Sports Intelligence
          </div>
          <h2 className="font-display text-lg font-bold mt-0.5">
            Evidence-Grounded Assistant (Zero Hallucinated Scores)
          </h2>
        </div>

        <button
          onClick={() => setLanguage((l) => (l === "en" ? "hinglish" : "en"))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 px-3 py-1.5 text-xs font-mono font-semibold"
        >
          <Languages className="h-3.5 w-3.5 text-pulse-500" />
          Language: {language === "en" ? "English" : "Hinglish"}
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="px-5 py-2.5 bg-slate-50 dark:bg-obsidian-850/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            onClick={() => sendQuery(qp)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-obsidian-900 px-2.5 py-1 text-xs hover:border-pulse-500 transition"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div className="p-5 space-y-4 max-h-[420px] overflow-y-auto">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-pulse-500 text-white"
                  : "bg-slate-100 dark:bg-obsidian-850 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800"
              }`}
            >
              <p>{m.text}</p>
              {m.metrics && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {Object.entries(m.metrics).map(([k, v]) => (
                    <span
                      key={k}
                      className="rounded-md bg-pulse-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-pulse-700 dark:text-pulse-300"
                    >
                      {k}: {v}
                    </span>
                  ))}
                </div>
              )}
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-500">
                  <BookOpen className="h-3 w-3 text-pulse-500" />
                  {m.citations.map((c) => (
                    <span key={c} className="rounded bg-slate-200/80 dark:bg-obsidian-800 px-1.5 py-0.5">
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery(input);
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about rankings, rules, Elo matchups, or India sports..."
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pulse-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-pulse-500 px-4 py-2 text-xs font-bold text-white hover:bg-pulse-600 disabled:opacity-50 transition"
        >
          <Send className="h-3.5 w-3.5" /> Ask
        </button>
      </form>

      <div className="px-5 py-2 bg-slate-50 dark:bg-obsidian-850 text-[11px] font-mono text-slate-500 flex items-center gap-1.5 border-t border-slate-200 dark:border-slate-800">
        <ShieldCheck className="h-3.5 w-3.5 text-pulse-500" />
        Deterministic tool-first architecture · Optional Gemini API upgrade via server-side GEMINI_API_KEY
      </div>
    </div>
  );
}
