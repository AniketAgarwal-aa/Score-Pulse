"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Cpu,
  Flame,
  Minus,
  Moon,
  Radio,
  RefreshCw,
  Search,
  Star,
  Sun,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import { SPORTS_CATALOG, SPORT_BY_SLUG } from "@/data/sportsCatalog";
import { INITIAL_MATCHES } from "@/data/matchesData";
import { INITIAL_RANKINGS } from "@/data/rankingsData";
import { SportsSearchTrie, type TrieSearchItem } from "@/lib/dsa/trie";
import { BinaryHeap } from "@/lib/dsa/heap";
import type { MatchRecord, MatchStatus, SportSlug } from "@/types/sports";
import { MatchDetailModal } from "./MatchDetailModal";
import { CommandPalette } from "./CommandPalette";
import { PredictorLab } from "./PredictorLab";
import { EngineeringLab } from "./EngineeringLab";
import { Sparkline } from "./Sparkline";

type PrimaryTab = "scores" | "rankings" | "predictor" | "engineering";
type StatusFilter = "ALL" | MatchStatus | "WATCHLIST";

export function ScorePulseApp() {
  const [activeTab, setActiveTab] = useState<PrimaryTab>("scores");
  const [selectedSport, setSelectedSport] = useState<SportSlug | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [matches, setMatches] = useState<MatchRecord[]>(INITIAL_MATCHES);
  const [selectedMatch, setSelectedMatch] = useState<MatchRecord | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [isDark, setIsDark] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Live API sync state
  const [isSyncing, setIsSyncing] = useState(false);
  const [liveFeedsOnline, setLiveFeedsOnline] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("Ready");
  const [pulseAutoTick, setPulseAutoTick] = useState(true);

  // Rankings explorer state
  const [rankingSport, setRankingSport] = useState<SportSlug>("cricket");
  const [rankingBoard, setRankingBoard] = useState<string>("ICC Test Teams");
  const [rankingSearch, setRankingSearch] = useState("");
  const [rankingSort, setRankingSort] = useState<"rank" | "elo" | "winRate">("rank");

  // Load persisted watchlist & theme
  useEffect(() => {
    try {
      const saved = localStorage.getItem("scorepulse_watchlist");
      if (saved) setWatchlist(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  // Theme class sync
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDark]);

  // Global Cmd+K / Ctrl+K shortcut for Trie Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Fetch live public ESPN API feeds via our Next.js serverless proxy
  const syncLiveFeeds = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.matches) && data.matches.length > 0) {
          setMatches(data.matches);
          setLiveFeedsOnline(data.liveFeedsOnline ?? 0);
          setLastSyncedAt(
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          );
        }
      }
    } catch {
      // Keep resilient curated feed
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    syncLiveFeeds();
  }, [syncLiveFeeds]);

  // Subtle live clock pulse for active simulated matches
  useEffect(() => {
    if (!pulseAutoTick) return;
    const timer = setInterval(() => {
      setMatches((prev) =>
        prev.map((m) => {
          if (m.status !== "LIVE" || m.dataSource !== "CURATED_SIM") return m;
          if (m.sport === "football" && m.clockDisplay.endsWith("'")) {
            const min = parseInt(m.clockDisplay, 10);
            if (!Number.isNaN(min) && min < 90) {
              return { ...m, clockDisplay: `${min + 1}'` };
            }
          }
          if (m.sport === "basketball" && m.id === "nba-bos-okc-01") {
            const h = parseInt(m.home.score, 10);
            const a = parseInt(m.away.score, 10);
            if (!Number.isNaN(h) && !Number.isNaN(a) && h < 126) {
              const bumpHome = Math.random() > 0.48;
              return {
                ...m,
                home: { ...m.home, score: String(bumpHome ? h + 2 : h) },
                away: { ...m.away, score: String(!bumpHome ? a + 2 : a) },
              };
            }
          }
          return m;
        })
      );
    }, 6500);
    return () => clearInterval(timer);
  }, [pulseAutoTick]);

  // Build instrumented Prefix Trie across all 16 sports, matches, and rankings
  const searchTrie = useMemo(() => {
    const trie = new SportsSearchTrie();
    for (const s of SPORTS_CATALOG) {
      trie.insert({
        id: `sport-${s.slug}`,
        label: s.name,
        subtitle: `${s.governingBody} · ${s.leagues.slice(0, 2).join(", ")}`,
        sport: s.slug,
        kind: "SPORT",
        keywords: [s.slug, s.shortName, ...s.leagues, ...s.rankingBoards],
      });
    }
    for (const m of matches) {
      trie.insert({
        id: `match-${m.id}`,
        label: `${m.home.name} vs ${m.away.name}`,
        subtitle: `${m.league} · ${m.status} (${m.clockDisplay})`,
        sport: m.sport,
        kind: "MATCH",
        keywords: [m.home.shortCode, m.away.shortCode, m.leagueShort, m.city],
      });
    }
    for (const r of INITIAL_RANKINGS) {
      trie.insert({
        id: `rank-${r.id}`,
        label: `${r.flag} ${r.name}`,
        subtitle: `#${r.rank} · ${r.board} (Elo ${r.elo})`,
        sport: r.sport,
        kind: "RANKING",
        keywords: [r.shortCode, r.countryCode, r.board],
      });
    }
    return trie;
  }, [matches]);

  const toggleWatchlist = (matchId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWatchlist((prev) => {
      const next = prev.includes(matchId)
        ? prev.filter((id) => id !== matchId)
        : [...prev, matchId];
      try {
        localStorage.setItem("scorepulse_watchlist", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Priority-Queue sorted matches (LIVE > UPCOMING > FINISHED, then highest combined Elo)
  const prioritizedMatches = useMemo(() => {
    const statusWeight: Record<MatchStatus, number> = { LIVE: 0, UPCOMING: 1, FINISHED: 2 };
    const pq = new BinaryHeap<MatchRecord>((a, b) => {
      const diff = statusWeight[a.status] - statusWeight[b.status];
      if (diff !== 0) return diff;
      return b.home.elo + b.away.elo - (a.home.elo + a.away.elo);
    });

    for (const m of matches) {
      if (selectedSport !== "all" && m.sport !== selectedSport) continue;
      if (statusFilter === "WATCHLIST" && !watchlist.includes(m.id)) continue;
      if (statusFilter !== "ALL" && statusFilter !== "WATCHLIST" && m.status !== statusFilter)
        continue;
      pq.push(m);
    }

    const ordered: MatchRecord[] = [];
    while (pq.size > 0) ordered.push(pq.pop()!);
    return ordered;
  }, [matches, selectedSport, statusFilter, watchlist]);

  const liveCountsBySport = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of matches) {
      if (m.status === "LIVE") counts[m.sport] = (counts[m.sport] || 0) + 1;
    }
    return counts;
  }, [matches]);

  const totalLiveCount = useMemo(
    () => matches.filter((m) => m.status === "LIVE").length,
    [matches]
  );

  const liveTickerItems = useMemo(
    () => matches.filter((m) => m.status === "LIVE").slice(0, 12),
    [matches]
  );

  // Ranking boards available for the selected ranking sport
  const availableBoards = useMemo(() => {
    const boards = Array.from(
      new Set(INITIAL_RANKINGS.filter((r) => r.sport === rankingSport).map((r) => r.board))
    );
    return boards;
  }, [rankingSport]);

  useEffect(() => {
    if (availableBoards.length > 0 && !availableBoards.includes(rankingBoard)) {
      setRankingBoard(availableBoards[0]);
    }
  }, [availableBoards, rankingBoard]);

  const filteredRankings = useMemo(() => {
    const list = INITIAL_RANKINGS.filter(
      (r) =>
        r.sport === rankingSport &&
        r.board === rankingBoard &&
        (rankingSearch.trim() === "" ||
          r.name.toLowerCase().includes(rankingSearch.toLowerCase()) ||
          r.countryCode.toLowerCase().includes(rankingSearch.toLowerCase()))
    );
    return [...list].sort((a, b) => {
      if (rankingSort === "elo") return b.elo - a.elo;
      if (rankingSort === "winRate") return b.winRatePct - a.winRatePct;
      return a.rank - b.rank;
    });
  }, [rankingSport, rankingBoard, rankingSearch, rankingSort]);

  const handlePaletteSelect = (item: TrieSearchItem) => {
    if (item.kind === "SPORT") {
      setSelectedSport(item.sport as SportSlug);
      setActiveTab("scores");
    } else if (item.kind === "MATCH") {
      const matchId = item.id.replace("match-", "");
      const found = matches.find((m) => m.id === matchId);
      if (found) {
        setSelectedMatch(found);
        setActiveTab("scores");
      }
    } else if (item.kind === "RANKING") {
      setRankingSport(item.sport as SportSlug);
      setActiveTab("rankings");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-telemetry-grid">
      {/* Live Scrolling Broadcast Ticker */}
      <div className="bg-slate-950 text-slate-100 border-b border-slate-800 overflow-hidden">
        <div className="flex items-center">
          <div className="shrink-0 z-10 flex items-center gap-1.5 bg-rose-600 px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-dot" />
            LIVE ({totalLiveCount})
          </div>
          <div className="relative flex-1 overflow-hidden py-1.5">
            <div className="flex w-max animate-ticker gap-6 px-4">
              {[...liveTickerItems, ...liveTickerItems].map((m, idx) => (
                <button
                  key={`${m.id}-${idx}`}
                  onClick={() => setSelectedMatch(m)}
                  className="inline-flex items-center gap-2 text-xs font-mono hover:text-pulse-400 transition whitespace-nowrap"
                >
                  <span className="text-slate-400">{SPORT_BY_SLUG[m.sport]?.emoji}</span>
                  <span className="font-semibold text-slate-300">{m.home.shortCode}</span>
                  <span className="text-pulse-400 font-bold">{m.home.score}</span>
                  <span className="text-slate-500">-</span>
                  <span className="text-pulse-400 font-bold">{m.away.score}</span>
                  <span className="font-semibold text-slate-300">{m.away.shortCode}</span>
                  <span className="text-[10px] text-rose-400">({m.clockDisplay})</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Sticky Broadcast Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-obsidian-950/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pulse-500 to-emerald-700 text-white shadow-lg shadow-pulse-500/20">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight leading-none flex items-center gap-1.5">
                ScorePulse
                <span className="rounded bg-pulse-500/15 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-pulse-600 dark:text-pulse-400">
                  16 SPORTS
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Global Live Scores · World Rankings · Elo Analytics
              </div>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-obsidian-900 p-1 border border-slate-200/80 dark:border-slate-800">
            {[
              { id: "scores" as PrimaryTab, label: "Live Scores", icon: Flame },
              { id: "rankings" as PrimaryTab, label: "World Rankings", icon: Trophy },
              { id: "predictor" as PrimaryTab, label: "H2H Predictor", icon: Swords },
              { id: "engineering" as PrimaryTab, label: "DBMS & DSA Lab", icon: Cpu },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white dark:bg-obsidian-800 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-pulse-500" : ""}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-900 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:border-pulse-500/50 transition"
              title="Instant Trie Search (⌘K)"
            >
              <Search className="h-3.5 w-3.5 text-pulse-500" />
              <span className="hidden lg:inline">Search sports, teams...</span>
              <kbd className="rounded bg-slate-200 dark:bg-obsidian-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                ⌘K
              </kbd>
            </button>

            <button
              onClick={syncLiveFeeds}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-900 px-2.5 py-1.5 text-xs font-mono text-slate-600 dark:text-slate-300 hover:border-pulse-500/50 transition"
              title="Sync live public ESPN API feeds"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-pulse-500 ${isSyncing ? "animate-spin" : ""}`} />
              <span className="hidden xl:inline">{liveFeedsOnline > 0 ? `${liveFeedsOnline} Live APIs` : "Sync"}</span>
            </button>

            <button
              onClick={() => setIsDark((d) => !d)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-900 p-2 text-slate-600 dark:text-slate-300 hover:border-pulse-500/50 transition"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: "scores" as PrimaryTab, label: "Live Scores" },
            { id: "rankings" as PrimaryTab, label: "Rankings" },
            { id: "predictor" as PrimaryTab, label: "H2H Predictor" },
            { id: "engineering" as PrimaryTab, label: "DBMS & DSA" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                activeTab === tab.id
                  ? "bg-pulse-500 text-white"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* ==================== TAB 1: LIVE SCOREBOARD ==================== */}
        {activeTab === "scores" && (
          <>
            {/* 16-Sport Filter Rail */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => setSelectedSport("all")}
                className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
                  selectedSport === "all"
                    ? "border-pulse-500 bg-pulse-500/15 text-pulse-700 dark:text-pulse-300"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                🌐 All 16 Sports
                <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-mono text-rose-500">
                  {totalLiveCount}
                </span>
              </button>

              {SPORTS_CATALOG.map((sport) => {
                const liveCount = liveCountsBySport[sport.slug] || 0;
                const active = selectedSport === sport.slug;
                return (
                  <button
                    key={sport.slug}
                    onClick={() => setSelectedSport(sport.slug)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                      active
                        ? "border-pulse-500 bg-pulse-500/15 text-pulse-700 dark:text-pulse-300"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <span>{sport.emoji}</span>
                    <span>{sport.shortName}</span>
                    {liveCount > 0 && (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500/20 px-1 text-[10px] font-mono font-bold text-rose-500">
                        {liveCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Status Filters & Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: "All Fixtures" },
                    { id: "LIVE", label: "Live Now" },
                    { id: "UPCOMING", label: "Upcoming" },
                    { id: "FINISHED", label: "Finished" },
                    { id: "WATCHLIST", label: `Watchlist (${watchlist.length})` },
                  ] as { id: StatusFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setStatusFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === f.id
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950"
                        : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                <button
                  onClick={() => setPulseAutoTick((p) => !p)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 border text-[11px] transition ${
                    pulseAutoTick
                      ? "border-pulse-500/40 bg-pulse-500/10 text-pulse-600 dark:text-pulse-400"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  Live Pulse: {pulseAutoTick ? "ON" : "PAUSED"}
                </button>
                <span className="hidden sm:inline">Synced {lastSyncedAt}</span>
              </div>
            </div>

            {/* Scoreboard Cards Grid */}
            {prioritizedMatches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-obsidian-900/60 py-14 text-center">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  No matches in this filter yet.
                </p>
                <button
                  onClick={() => {
                    setSelectedSport("all");
                    setStatusFilter("ALL");
                  }}
                  className="mt-3 rounded-lg bg-pulse-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-pulse-600 transition"
                >
                  Show All 16 Sports
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {prioritizedMatches.map((match) => {
                  const sportDef = SPORT_BY_SLUG[match.sport];
                  const isPinned = watchlist.includes(match.id);
                  return (
                    <div
                      key={match.id}
                      onClick={() => setSelectedMatch(match)}
                      className="group cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-obsidian-900 p-4 hover:border-pulse-500/60 hover:shadow-lg hover:shadow-pulse-500/5 transition flex flex-col justify-between"
                    >
                      {/* Top Meta */}
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{sportDef?.emoji}</span>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                            {match.leagueShort} · {match.city}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {match.status === "LIVE" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-mono font-bold text-rose-500">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse-dot" />
                              {match.clockDisplay}
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 dark:bg-obsidian-800 px-2 py-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              {match.clockDisplay}
                            </span>
                          )}
                          <button
                            onClick={(e) => toggleWatchlist(match.id, e)}
                            className={`p-1 rounded-md transition ${
                              isPinned
                                ? "text-amber-400"
                                : "text-slate-400 hover:text-amber-400"
                            }`}
                            aria-label="Pin to watchlist"
                          >
                            <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-amber-400" : ""}`} />
                          </button>
                        </div>
                      </div>

                      {/* Teams & Scores */}
                      <div className="py-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xl shrink-0">{match.home.flag}</span>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm truncate group-hover:text-pulse-600 dark:group-hover:text-pulse-400 transition">
                                {match.home.name}
                              </div>
                              {match.home.subScore && (
                                <div className="text-[11px] font-mono text-slate-500">
                                  {match.home.subScore}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="font-mono text-base font-bold tabular-nums shrink-0 text-right">
                            {match.home.score}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xl shrink-0">{match.away.flag}</span>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm truncate">
                                {match.away.name}
                              </div>
                              {match.away.subScore && (
                                <div className="text-[11px] font-mono text-slate-500">
                                  {match.away.subScore}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="font-mono text-base font-bold tabular-nums shrink-0 text-right">
                            {match.away.score}
                          </div>
                        </div>
                      </div>

                      {/* Footer Summary */}
                      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400 truncate">
                          {match.summaryNote || match.venue}
                        </span>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 font-mono text-[10px] uppercase ${
                            match.dataSource === "LIVE_API"
                              ? "text-sky-500"
                              : "text-pulse-600 dark:text-pulse-400"
                          }`}
                        >
                          {match.dataSource === "LIVE_API" ? (
                            <>
                              <Radio className="h-2.5 w-2.5" /> API
                            </>
                          ) : (
                            "PULSE"
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ==================== TAB 2: GLOBAL WORLD RANKINGS ==================== */}
        {activeTab === "rankings" && (
          <div className="space-y-5">
            {/* Sport Picker for Rankings */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {SPORTS_CATALOG.map((sport) => {
                const active = rankingSport === sport.slug;
                return (
                  <button
                    key={sport.slug}
                    onClick={() => setRankingSport(sport.slug)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                      active
                        ? "border-pulse-500 bg-pulse-500/15 text-pulse-700 dark:text-pulse-300"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <span>{sport.emoji}</span>
                    <span>{sport.shortName}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 overflow-hidden">
              {/* Board Header */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
                    {SPORT_BY_SLUG[rankingSport]?.governingBody}
                  </div>
                  <h2 className="font-display text-xl font-bold mt-0.5 flex items-center gap-2">
                    <span>{SPORT_BY_SLUG[rankingSport]?.emoji}</span>
                    {SPORT_BY_SLUG[rankingSport]?.name} World Rankings
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {availableBoards.map((board) => (
                    <button
                      key={board}
                      onClick={() => setRankingBoard(board)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        rankingBoard === board
                          ? "bg-pulse-500 text-white"
                          : "bg-slate-100 dark:bg-obsidian-850 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-obsidian-800"
                      }`}
                    >
                      {board}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search & Sort Controls */}
              <div className="px-5 py-3 bg-slate-50 dark:bg-obsidian-850/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rankingSearch}
                    onChange={(e) => setRankingSearch(e.target.value)}
                    placeholder="Filter team, athlete, or country..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-obsidian-900 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-pulse-500"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500 mr-1">Sort:</span>
                  {(
                    [
                      { id: "rank", label: "Official Rank" },
                      { id: "elo", label: "Elo Rating" },
                      { id: "winRate", label: "Win %" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setRankingSort(opt.id)}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        rankingSort === opt.id
                          ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-obsidian-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rankings Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-obsidian-850 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-3 px-4 text-left w-16">Rank</th>
                      <th className="py-3 px-4 text-left w-16">Move</th>
                      <th className="py-3 px-4 text-left">Team / Athlete</th>
                      <th className="py-3 px-4 text-right">Points</th>
                      <th className="py-3 px-4 text-right">Elo</th>
                      <th className="py-3 px-4 text-right hidden sm:table-cell">Win %</th>
                      <th className="py-3 px-4 text-center hidden md:table-cell">Form (L5)</th>
                      <th className="py-3 px-4 text-right hidden lg:table-cell">6-Period Trend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredRankings.map((entry) => {
                      const delta = entry.previousRank - entry.rank;
                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-slate-50 dark:hover:bg-obsidian-850/60 transition"
                        >
                          <td className="py-3.5 px-4 font-mono font-bold tabular-nums">
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs ${
                                entry.rank === 1
                                  ? "bg-amber-400/20 text-amber-500 border border-amber-400/40"
                                  : entry.rank === 2
                                  ? "bg-slate-300/20 text-slate-400 border border-slate-400/30"
                                  : entry.rank === 3
                                  ? "bg-orange-400/20 text-orange-400 border border-orange-400/30"
                                  : "text-slate-500 dark:text-slate-400"
                              }`}
                            >
                              {entry.rank}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                            {delta > 0 ? (
                              <span className="inline-flex items-center text-pulse-500 font-semibold">
                                <ArrowUpRight className="h-3.5 w-3.5" />+{delta}
                              </span>
                            ) : delta < 0 ? (
                              <span className="inline-flex items-center text-rose-500 font-semibold">
                                <ArrowDownRight className="h-3.5 w-3.5" />
                                {delta}
                              </span>
                            ) : (
                              <span className="inline-flex items-center text-slate-400">
                                <Minus className="h-3 w-3" />
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xl">{entry.flag}</span>
                              <div>
                                <div className="font-display font-bold text-slate-900 dark:text-slate-100">
                                  {entry.name}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {entry.subtitle || entry.countryCode}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums">
                            {entry.points.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-pulse-600 dark:text-pulse-400 tabular-nums">
                            {entry.elo}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums hidden sm:table-cell">
                            {entry.winRatePct.toFixed(1)}%
                          </td>
                          <td className="py-3.5 px-4 hidden md:table-cell">
                            <div className="flex items-center justify-center gap-1">
                              {entry.form.map((f, i) => (
                                <span
                                  key={i}
                                  className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-mono font-bold ${
                                    f === "W"
                                      ? "bg-pulse-500/20 text-pulse-600 dark:text-pulse-400"
                                      : f === "L"
                                      ? "bg-rose-500/20 text-rose-500"
                                      : "bg-slate-200 dark:bg-obsidian-800 text-slate-500"
                                  }`}
                                >
                                  {f}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 hidden lg:table-cell">
                            <div className="flex justify-end">
                              <Sparkline data={entry.trend} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: HEAD-TO-HEAD PREDICTOR ==================== */}
        {activeTab === "predictor" && <PredictorLab />}

        {/* ==================== TAB 4: DBMS & DSA LAB ==================== */}
        {activeTab === "engineering" && <EngineeringLab matches={matches} trie={searchTrie} />}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-obsidian-950/60 py-5 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-slate-700 dark:text-slate-200">
              ScorePulse
            </span>
            <span>·</span>
            <span>16 Global Sports · Hybrid Live API + 3NF DBMS + Elo/Trie/Heap DSA Engine</span>
          </div>
          <div className="font-mono text-[11px]">
            Built by Aniket Agarwal · Next.js 15 + TypeScript + SQLite/SQL
          </div>
        </div>
      </footer>

      {/* Modals */}
      <MatchDetailModal match={selectedMatch} onClose={() => setSelectedMatch(null)} />
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        trie={searchTrie}
        onSelect={handlePaletteSelect}
      />
    </div>
  );
}
