"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, Cpu, ArrowRight } from "lucide-react";
import type { SportsSearchTrie, TrieSearchItem } from "@/lib/dsa/trie";
import { SPORT_BY_SLUG } from "@/data/sportsCatalog";
import type { SportSlug } from "@/types/sports";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  trie: SportsSearchTrie;
  onSelect: (item: TrieSearchItem) => void;
}

export function CommandPalette({ isOpen, onClose, trie, onSelect }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const result = useMemo(() => trie.search(query, 10), [trie, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-sm pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-pulse-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 16 sports, teams, athletes, leagues (e.g., Sinner, India, F1, NBA)..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-obsidian-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Trie Telemetry Bar */}
        <div className="flex items-center justify-between bg-slate-50 dark:bg-obsidian-850 px-4 py-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800/80">
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="h-3 w-3 text-pulse-500" />
            Trie O(L+K) · {result.nodesVisited} nodes visited · {result.latencyMs}ms
          </span>
          <span>
            {result.usedFuzzyFallback ? "Prefix + Fuzzy Fallback" : "Exact Prefix Match"}
          </span>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
          {result.items.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No matching sports, teams, or athletes found.
            </div>
          ) : (
            result.items.map((item) => {
              const sportEmoji = SPORT_BY_SLUG[item.sport as SportSlug]?.emoji ?? "🏆";
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-obsidian-850 transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-lg shrink-0">{sportEmoji}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-md bg-slate-100 dark:bg-obsidian-800 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase text-slate-600 dark:text-slate-300">
                      {item.kind}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-pulse-500 transition" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
