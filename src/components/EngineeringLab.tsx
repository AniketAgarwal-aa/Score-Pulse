"use client";

import React, { useMemo, useState } from "react";
import { Database, Cpu, Terminal, Layers, Play, CheckCircle2, ShieldCheck, Network } from "lucide-react";
import { SPORTS_CATALOG } from "@/data/sportsCatalog";
import { INITIAL_RANKINGS } from "@/data/rankingsData";
import { extractTopK } from "@/lib/dsa/heap";
import { SportsSegmentTree } from "@/lib/dsa/segmentTree";
import { computeSportsPageRank } from "@/lib/dsa/graph";
import { PROVIDER_REGISTRY } from "@/lib/providers/registry";
import type { MatchRecord } from "@/types/sports";
import type { SportsSearchTrie } from "@/lib/dsa/trie";

interface EngineeringLabProps {
  matches: MatchRecord[];
  trie: SportsSearchTrie;
}

const SCHEMA_TABLES = [
  { name: "sports", pk: "sport_id", fks: [], cols: ["slug (UNIQUE)", "name", "category (CHECK)", "governing_body", "scoring_model"] },
  { name: "leagues", pk: "league_id", fks: ["sport_id → sports"], cols: ["name", "short_name", "region", "tier (1..5)", "season_label"] },
  { name: "venues", pk: "venue_id", fks: [], cols: ["name", "city", "country", "capacity", "surface_type"] },
  { name: "competitors", pk: "competitor_id", fks: ["sport_id → sports"], cols: ["entity_type", "name", "short_code", "elo_rating", "glicko_rd"] },
  { name: "matches", pk: "match_id", fks: ["sport_id", "league_id", "venue_id", "home/away"], cols: ["status", "clock_display", "home_score", "away_score", "data_source"] },
  { name: "match_events", pk: "event_id", fks: ["match_id → matches", "competitor_id"], cols: ["clock_label", "event_type", "description", "impact_delta"] },
  { name: "rankings", pk: "ranking_id", fks: ["sport_id", "competitor_id"], cols: ["board_name", "rank_position", "previous_rank", "points", "elo_rating"] },
  { name: "ranking_history", pk: "history_id", fks: ["ranking_id → rankings"], cols: ["snapshot_date", "rank_position", "points", "elo_rating"] },
  { name: "head_to_head", pk: "h2h_id", fks: ["sport_id", "competitor_a/b"], cols: ["a_wins", "b_wins", "draws", "CHECK(a < b)"] },
  { name: "user_watchlists", pk: "watchlist_id", fks: [], cols: ["user_handle", "entity_type", "entity_id", "created_at"] },
];

const SQL_PRESETS = [
  {
    id: "q1",
    sql: `WITH RankedLeaders AS (
  SELECT sport_name, board_name, competitor_name, points, elo_rating,
         ROW_NUMBER() OVER (PARTITION BY sport_name ORDER BY elo_rating DESC) AS rn
  FROM v_global_rankings_leaderboard
)
SELECT sport_name, board_name, competitor_name, points, elo_rating
FROM RankedLeaders WHERE rn = 1 ORDER BY elo_rating DESC;`,
  },
  {
    id: "q2",
    sql: `SELECT sport_name, board_name, competitor_name, rank_position,
       (previous_rank - rank_position) AS rank_delta, elo_rating
FROM v_global_rankings_leaderboard
WHERE (previous_rank - rank_position) > 0
ORDER BY rank_delta DESC, elo_rating DESC LIMIT 10;`,
  },
  {
    id: "q3",
    sql: `SELECT sport_name, league_short, home_name || ' vs ' || away_name AS fixture,
       status, clock_display, ROUND((home_elo + away_elo)/2.0, 1) AS avg_elo
FROM v_live_scoreboard
ORDER BY CASE status WHEN 'LIVE' THEN 1 WHEN 'UPCOMING' THEN 2 ELSE 3 END,
         avg_elo DESC LIMIT 10;`,
  },
];

// Sample 20-over T20 innings runs-per-over telemetry for interactive Segment Tree Range Query
const T20_OVER_RUNS = [6, 9, 12, 4, 15, 11, 7, 6, 8, 10, 9, 14, 8, 11, 16, 12, 18, 9, 21, 14];

export function EngineeringLab({ matches, trie }: EngineeringLabProps) {
  const [selectedSql, setSelectedSql] = useState("q1");
  const [topKCount, setTopKCount] = useState(8);
  const [segStart, setSegStart] = useState(0);
  const [segEnd, setSegEnd] = useState(5);

  const heapResult = useMemo(
    () => extractTopK(INITIAL_RANKINGS, topKCount, (r) => r.elo),
    [topKCount]
  );

  const segTree = useMemo(() => new SportsSegmentTree(T20_OVER_RUNS), []);
  const segMetrics = useMemo(
    () => segTree.queryRange(Math.min(segStart, segEnd), Math.max(segStart, segEnd)),
    [segTree, segStart, segEnd]
  );

  const pageRankResult = useMemo(
    () =>
      computeSportsPageRank(
        ["India", "Australia", "South Africa", "England", "New Zealand"],
        [
          { winner: "India", loser: "Australia", weight: 2 },
          { winner: "Australia", loser: "England", weight: 3 },
          { winner: "India", loser: "England", weight: 4 },
          { winner: "South Africa", loser: "New Zealand", weight: 2 },
          { winner: "Australia", loser: "South Africa", weight: 2 },
          { winner: "New Zealand", loser: "India", weight: 2 },
        ]
      ),
    []
  );

  const sqlRows = useMemo(() => {
    if (selectedSql === "q1") {
      const bestBySport = new Map<string, (typeof INITIAL_RANKINGS)[number]>();
      for (const r of INITIAL_RANKINGS) {
        const prev = bestBySport.get(r.sport);
        if (!prev || r.elo > prev.elo) bestBySport.set(r.sport, r);
      }
      return Array.from(bestBySport.values())
        .sort((a, b) => b.elo - a.elo)
        .map((r) => ({
          c1: r.sport.toUpperCase(),
          c2: r.board,
          c3: `${r.flag} ${r.name}`,
          c4: String(r.points),
          c5: String(r.elo),
        }));
    }
    if (selectedSql === "q2") {
      return INITIAL_RANKINGS.filter((r) => r.previousRank > r.rank)
        .sort((a, b) => b.previousRank - b.rank - (a.previousRank - a.rank) || b.elo - a.elo)
        .slice(0, 10)
        .map((r) => ({
          c1: r.sport.toUpperCase(),
          c2: r.board,
          c3: `${r.flag} ${r.name}`,
          c4: `#${r.rank} (▲ +${r.previousRank - r.rank})`,
          c5: String(r.elo),
        }));
    }
    return [...matches]
      .sort((a, b) => {
        const order: Record<string, number> = { LIVE: 1, UPCOMING: 2, FINISHED: 3 };
        const diff = (order[a.status] ?? 4) - (order[b.status] ?? 4);
        if (diff !== 0) return diff;
        return b.home.elo + b.away.elo - (a.home.elo + a.away.elo);
      })
      .slice(0, 10)
      .map((m) => ({
        c1: m.sport.toUpperCase(),
        c2: m.leagueShort,
        c3: `${m.home.shortCode} vs ${m.away.shortCode}`,
        c4: `${m.status} · ${m.clockDisplay}`,
        c5: String(Math.round((m.home.elo + m.away.elo) / 2)),
      }));
  }, [selectedSql, matches]);

  const activePreset = SQL_PRESETS.find((p) => p.id === selectedSql) ?? SQL_PRESETS[0];

  return (
    <div className="space-y-6">
      {/* Architecture KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-4">
          <div className="flex items-center gap-2 text-xs font-mono text-pulse-600 dark:text-pulse-400">
            <Database className="h-4 w-4" /> DBMS Schema
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold">10 Tables · 3NF</div>
          <div className="text-xs text-slate-500 mt-0.5">3 Views · 2 Triggers · 6 B-Tree Indexes</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-4">
          <div className="flex items-center gap-2 text-xs font-mono text-sky-500">
            <Cpu className="h-4 w-4" /> Prefix Trie Engine
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {trie.totalNodes.toLocaleString()} Nodes
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {trie.totalIndexedItems} indexed entities · O(L+K)
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-4">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-500">
            <Layers className="h-4 w-4" /> Min-Heap Top-K
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {heapResult.comparisons} Ops
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            O(N log K) extraction in {heapResult.latencyMs}ms
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-4">
          <div className="flex items-center gap-2 text-xs font-mono text-violet-500">
            <CheckCircle2 className="h-4 w-4" /> Sports Taxonomy
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold">
            {SPORTS_CATALOG.length} Sports
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {SPORTS_CATALOG.filter((s) => s.capabilities.liveApi).length} Live API · {PROVIDER_REGISTRY.length} Providers
          </div>
        </div>
      </div>

      {/* Segment Tree O(log N) & Graph PageRank Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6 space-y-4">
          <div>
            <div className="text-xs font-mono uppercase text-pulse-500">
              Segment Tree · O(log N) Range Telemetry
            </div>
            <h3 className="font-display text-lg font-bold mt-0.5">
              T20 Innings Over-Range Analyzer (Overs {Math.min(segStart, segEnd) + 1}–{Math.max(segStart, segEnd) + 1})
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <label>
              Start Over ({segStart + 1})
              <input type="range" min={0} max={19} value={segStart} onChange={(e) => setSegStart(Number(e.target.value))} className="w-full accent-pulse-500 mt-1" />
            </label>
            <label>
              End Over ({segEnd + 1})
              <input type="range" min={0} max={19} value={segEnd} onChange={(e) => setSegEnd(Number(e.target.value))} className="w-full accent-pulse-500 mt-1" />
            </label>
          </div>
          <div className="flex items-end gap-1 h-24 pt-2">
            {T20_OVER_RUNS.map((runs, idx) => {
              const inRange = idx >= Math.min(segStart, segEnd) && idx <= Math.max(segStart, segEnd);
              return (
                <div
                  key={idx}
                  style={{ height: `${(runs / 22) * 100}%` }}
                  className={`flex-1 rounded-t transition-all ${
                    inRange ? "bg-pulse-500" : "bg-slate-200 dark:bg-obsidian-800"
                  }`}
                  title={`Over ${idx + 1}: ${runs} runs`}
                />
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
            <div className="rounded-lg bg-slate-50 dark:bg-obsidian-850 p-2">
              <div className="text-slate-500 text-[10px]">SUM</div>
              <div className="font-bold text-pulse-500">{segMetrics.sum}</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-obsidian-850 p-2">
              <div className="text-slate-500 text-[10px]">MAX</div>
              <div className="font-bold">{segMetrics.max}</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-obsidian-850 p-2">
              <div className="text-slate-500 text-[10px]">MIN</div>
              <div className="font-bold">{segMetrics.min}</div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-obsidian-850 p-2">
              <div className="text-slate-500 text-[10px]">NODES</div>
              <div className="font-bold text-sky-500">{segMetrics.nodesVisited}</div>
            </div>
          </div>
        </div>

        {/* PageRank Sports Graph */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6 space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-sky-500">
              <Network className="h-3.5 w-3.5" />
              Graph PageRank · Damping d=0.85 (40 Iterations)
            </div>
            <h3 className="font-display text-lg font-bold mt-0.5">
              Transitive Matchup Prestige Rating
            </h3>
            <p className="text-xs text-slate-500">
              Computes stationary eigenvector prestige from directed win-loss edges.
            </p>
          </div>
          <div className="space-y-2.5">
            {pageRankResult.map((pr, idx) => (
              <div key={pr.node} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="font-semibold">
                    #{idx + 1} {pr.node}
                  </span>
                  <span className="text-pulse-500 font-bold">{pr.score.toFixed(2)}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-obsidian-850 overflow-hidden">
                  <div style={{ width: `${Math.min(100, pr.score * 2.5)}%` }} className="h-full bg-pulse-500 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Analytical SQL Workbench */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
              <Terminal className="h-3.5 w-3.5" /> Safe Read-Only SQL Workbench
            </div>
            <h3 className="font-display text-lg font-bold mt-0.5">
              Analytical SQL Views, CTEs &amp; Window Functions
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {SQL_PRESETS.map((q) => (
              <button
                key={q.id}
                onClick={() => setSelectedSql(q.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  selectedSql === q.id
                    ? "bg-pulse-500 text-white"
                    : "bg-slate-100 dark:bg-obsidian-850 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Play className="h-3 w-3" /> {q.id.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <pre className="overflow-x-auto rounded-xl bg-slate-950 text-emerald-300 p-4 text-xs font-mono leading-relaxed border border-slate-800">
          {activePreset.sql}
        </pre>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 dark:bg-obsidian-850 text-slate-500 font-mono uppercase">
              <tr>
                <th className="py-2.5 px-3 text-left">Sport</th>
                <th className="py-2.5 px-3 text-left">Board / League</th>
                <th className="py-2.5 px-3 text-left">Entity / Fixture</th>
                <th className="py-2.5 px-3 text-left">Metric / Status</th>
                <th className="py-2.5 px-3 text-right">Elo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {sqlRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 px-3 font-mono font-semibold text-pulse-600 dark:text-pulse-400">{row.c1}</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{row.c2}</td>
                  <td className="py-2.5 px-3 font-semibold">{row.c3}</td>
                  <td className="py-2.5 px-3 font-mono">{row.c4}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{row.c5}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Binary Min-Heap Top-K */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-lg font-bold">
              Binary Min-Heap Top-K Global Elo Extractor
            </h3>
            <p className="text-xs text-slate-500">O(N log K) extraction without full O(N log N) sorting.</p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span>K = {topKCount}</span>
            <input type="range" min={3} max={15} value={topKCount} onChange={(e) => setTopKCount(Number(e.target.value))} className="w-28 accent-pulse-500" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {heapResult.topK.map((entry, i) => (
            <div key={entry.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3.5 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-slate-500">#{i + 1} · {entry.sport.toUpperCase()}</div>
                <div className="font-semibold text-sm truncate mt-0.5">{entry.flag} {entry.name}</div>
              </div>
              <div className="font-mono text-base font-bold text-pulse-500 tabular-nums shrink-0 ml-2">{entry.elo}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Public Coverage Directory & Data Provenance Matrix */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-pulse-500 mb-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          Honest Public Coverage Directory (32 Sports)
        </div>
        <h3 className="font-display text-lg font-bold mb-1">
          Verified Live API vs Scoring Engine vs Archive Capability Matrix
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          ScorePulse transparently distinguishes sports with verified public live feeds from catalog/archive disciplines.
        </p>
        <div className="overflow-x-auto max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-100 dark:bg-obsidian-850 font-mono uppercase text-slate-500">
              <tr>
                <th className="py-2 px-3 text-left">Sport</th>
                <th className="py-2 px-3 text-left">Category</th>
                <th className="py-2 px-3 text-center">Live API</th>
                <th className="py-2 px-3 text-center">Scoring Engine</th>
                <th className="py-2 px-3 text-center">Archive</th>
                <th className="py-2 px-3 text-left">Providers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {SPORTS_CATALOG.map((s) => (
                <tr key={s.slug}>
                  <td className="py-2 px-3 font-semibold">{s.emoji} {s.name}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-slate-500">{s.category}</td>
                  <td className="py-2 px-3 text-center font-mono">{s.capabilities.liveApi ? "✅" : "—"}</td>
                  <td className="py-2 px-3 text-center font-mono">{s.capabilities.scoringEngine ? "✅" : "—"}</td>
                  <td className="py-2 px-3 text-center font-mono">{s.capabilities.historicalArchive ? "✅" : "—"}</td>
                  <td className="py-2 px-3 text-slate-500">{s.capabilities.providerNames.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3NF ER Schema Visual Explorer */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6">
        <h3 className="font-display text-lg font-bold mb-1">
          3NF Relational Entity-Relationship Schema (db/schema.sql)
        </h3>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {SCHEMA_TABLES.map((t) => (
            <div key={t.name} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 overflow-hidden">
              <div className="bg-slate-200/70 dark:bg-obsidian-800 px-3 py-2 font-mono text-xs font-bold flex items-center justify-between">
                <span className="text-pulse-700 dark:text-pulse-400">{t.name}</span>
                <span className="text-[10px] text-slate-500">PK: {t.pk}</span>
              </div>
              <div className="p-3 space-y-1 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                {t.fks.map((fk) => (
                  <div key={fk} className="text-sky-600 dark:text-sky-400 truncate">FK {fk}</div>
                ))}
                {t.cols.map((col) => (
                  <div key={col} className="truncate">· {col}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
