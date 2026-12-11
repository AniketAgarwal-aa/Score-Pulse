"use client";

import React, { useMemo, useState } from "react";
import { Gamepad2, Trophy, RotateCcw, ArrowUp, ArrowDown, CheckCircle2, Swords } from "lucide-react";
import { applyCricketDelivery, computeCricketRates, type CricketInningsState } from "@/lib/engines/scoring";
import { INITIAL_RANKINGS } from "@/data/rankingsData";
import { predictMatchupElo } from "@/lib/dsa/elo";
import { SPORTS_CATALOG } from "@/data/sportsCatalog";
import type { SportSlug } from "@/types/sports";

type ArenaMode = "penalty" | "cricket" | "rankorder" | "tournament";

const PENALTY_ZONES = [
  { id: 0, label: "Top Left", x: 95, y: 55 },
  { id: 1, label: "Top Center", x: 200, y: 50 },
  { id: 2, label: "Top Right", x: 305, y: 55 },
  { id: 3, label: "Bottom Left", x: 95, y: 125 },
  { id: 4, label: "Bottom Right", x: 305, y: 125 },
];

export function PulseArena() {
  const [mode, setMode] = useState<ArenaMode>("penalty");
  const [xp, setXp] = useState(120);

  // ==================== GAME 1: 2D PENALTY SHOOTOUT ====================
  const [kickNum, setKickNum] = useState(1);
  const [goals, setGoals] = useState(0);
  const [ballPos, setBallPos] = useState<{ x: number; y: number }>({ x: 200, y: 205 });
  const [keeperZone, setKeeperZone] = useState<number>(1);
  const [lastShotNote, setLastShotNote] = useState("Pick a corner on the 2D goal to shoot!");

  const shootPenalty = (zoneId: number) => {
    if (kickNum > 5) return;
    const zone = PENALTY_ZONES[zoneId];
    const aiDive = Math.floor(Math.random() * PENALTY_ZONES.length);
    setBallPos({ x: zone.x, y: zone.y });
    setKeeperZone(aiDive);

    if (aiDive === zoneId) {
      setLastShotNote(`Kick ${kickNum}/5: SAVED! Keeper guessed ${zone.label}.`);
    } else {
      setGoals((g) => g + 1);
      setXp((x) => x + 25);
      setLastShotNote(`Kick ${kickNum}/5: GOAL! Top-class finish into ${zone.label}! (+25 XP)`);
    }
    setKickNum((k) => k + 1);
  };

  const resetPenalty = () => {
    setKickNum(1);
    setGoals(0);
    setBallPos({ x: 200, y: 205 });
    setKeeperZone(1);
    setLastShotNote("Pick a corner on the 2D goal to shoot!");
  };

  // ==================== GAME 2: CRICKET SUPER-OVER CHASE ====================
  const initialChase: CricketInningsState = {
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    maxOvers: 1,
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
    target: 16,
    status: "IN_PROGRESS",
  };
  const [chase, setChase] = useState<CricketInningsState>(initialChase);
  const [chaseLog, setChaseLog] = useState<string[]>([
    "Super Over Chase: Need 16 runs from 6 balls (2 wickets max).",
  ]);

  const playCricketShot = (style: "DEFENSIVE" | "BALANCED" | "LOFTED") => {
    if (chase.status !== "IN_PROGRESS" || chase.wickets >= 2) return;
    const r = Math.random();
    let runsOffBat = 0;
    let isWicket = false;
    let desc = "";

    if (style === "DEFENSIVE") {
      runsOffBat = r < 0.25 ? 1 : r < 0.85 ? 2 : 0;
      desc = runsOffBat === 0 ? "Dot ball — tight yorker." : `Worked into the gap for ${runsOffBat}.`;
    } else if (style === "BALANCED") {
      if (r < 0.14) {
        isWicket = true;
        desc = "OUT! Caught at deep cover!";
      } else {
        runsOffBat = r < 0.5 ? 2 : r < 0.88 ? 4 : 1;
        desc = runsOffBat === 4 ? "CRACKED FOUR through extra cover!" : `Crisp placement for ${runsOffBat}.`;
      }
    } else {
      if (r < 0.28) {
        isWicket = true;
        desc = "OUT! Skied to long-on!";
      } else {
        runsOffBat = r < 0.52 ? 4 : 6;
        desc = runsOffBat === 6 ? "MASSIVE SIX over deep mid-wicket!" : "Smashed FOUR down the ground!";
      }
    }

    const next = applyCricketDelivery(chase, { runsOffBat, isWicket });
    if (next.wickets >= 2 && next.status === "IN_PROGRESS") {
      next.status = "ALL_OUT";
    }
    if (next.status === "TARGET_REACHED") setXp((x) => x + 60);
    setChase(next);
    setChaseLog((prev) => [`Ball 0.${next.legalBalls}: ${desc}`, ...prev]);
  };

  const chaseRates = computeCricketRates(chase);

  // ==================== GAME 3: RANK ORDER CHALLENGE ====================
  const challengeSeed = useMemo(
    () => [
      INITIAL_RANKINGS.find((r) => r.name === "Carlos Alcaraz")!,
      INITIAL_RANKINGS.find((r) => r.name === "Jannik Sinner")!,
      INITIAL_RANKINGS.find((r) => r.name === "Max Verstappen")!,
      INITIAL_RANKINGS.find((r) => r.name === "Scottie Scheffler")!,
    ].filter(Boolean),
    []
  );
  const [orderList, setOrderList] = useState(challengeSeed);
  const [orderChecked, setOrderChecked] = useState<boolean | null>(null);

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderList.length) return;
    const copy = [...orderList];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrderList(copy);
    setOrderChecked(null);
  };

  const verifyOrder = () => {
    let ok = true;
    for (let i = 0; i < orderList.length - 1; i++) {
      if (orderList[i].elo < orderList[i + 1].elo) ok = false;
    }
    setOrderChecked(ok);
    if (ok) setXp((x) => x + 50);
  };

  // ==================== GAME 4: TOURNAMENT ARCHITECT ====================
  const [tourSport, setTourSport] = useState<SportSlug>("cricket");
  const [bracketResult, setBracketResult] = useState<{
    sf1: string;
    sf2: string;
    final: string;
    champion: string;
  } | null>(null);

  const runKnockoutSim = () => {
    const pool = Array.from(
      new Map(INITIAL_RANKINGS.filter((r) => r.sport === tourSport).map((r) => [r.name, r])).values()
    ).slice(0, 4);
    if (pool.length < 2) return;
    const t1 = pool[0];
    const t2 = pool[1];
    const t3 = pool[2] ?? pool[0];
    const t4 = pool[3] ?? pool[1];

    const play = (a: typeof t1, b: typeof t1) => {
      const p = predictMatchupElo({ sport: tourSport, homeElo: a.elo, awayElo: b.elo, homeAdvantage: 0 });
      const winA = Math.random() < p.homeWinProb / (p.homeWinProb + p.awayWinProb || 1);
      return winA ? a : b;
    };

    const w1 = play(t1, t4);
    const w2 = play(t2, t3);
    const champ = play(w1, w2);
    setBracketResult({
      sf1: `${t1.flag} ${t1.shortCode} vs ${t4.flag} ${t4.shortCode} → ${w1.name}`,
      sf2: `${t2.flag} ${t2.shortCode} vs ${t3.flag} ${t3.shortCode} → ${w2.name}`,
      final: `${w1.flag} ${w1.name} vs ${w2.flag} ${w2.name}`,
      champion: `${champ.flag} ${champ.name}`,
    });
    setXp((x) => x + 30);
  };

  return (
    <div className="space-y-6">
      {/* Arena Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
            <Gamepad2 className="h-4 w-4" />
            Pulse Arena · 100% 2D Interactive Games &amp; Simulation Sandbox
          </div>
          <h2 className="font-display text-xl font-bold mt-0.5">
            Play, Strategize &amp; Simulate Tournaments
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fictional game results &amp; simulated brackets are strictly isolated from verified live sports data.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 px-4 py-2 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
          <Trophy className="h-4 w-4" />
          Arena XP: {xp}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "penalty" as ArenaMode, label: "⚽ 2D Penalty Shootout" },
          { id: "cricket" as ArenaMode, label: "🏏 Cricket Super-Over Chase" },
          { id: "rankorder" as ArenaMode, label: "📊 Elo Rank Order Challenge" },
          { id: "tournament" as ArenaMode, label: "🏆 Tournament Architect" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setMode(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border transition ${
              mode === tab.id
                ? "border-pulse-500 bg-pulse-500 text-white"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* GAME 1: 2D PENALTY SHOOTOUT */}
      {mode === "penalty" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-mono text-sm font-bold">
              Score: <span className="text-pulse-500">{goals}</span> / {Math.min(5, kickNum - 1)} kicks
            </div>
            <button
              onClick={resetPenalty}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 px-3 py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Shootout
            </button>
          </div>

          <div className="max-w-lg mx-auto">
            <svg viewBox="0 0 400 240" className="w-full rounded-xl bg-emerald-950 border border-emerald-800">
              {/* Pitch grass stripes */}
              <rect x="0" y="160" width="400" height="80" fill="#065f46" />
              <line x1="0" y1="160" x2="400" y2="160" stroke="#e2e8f0" strokeWidth="2" />
              {/* Goal frame */}
              <rect x="60" y="28" width="280" height="132" fill="#02061766" stroke="#f8fafc" strokeWidth="5" />
              {/* Clickable Target Zones */}
              {PENALTY_ZONES.map((z) => (
                <g
                  key={z.id}
                  onClick={() => shootPenalty(z.id)}
                  className="cursor-pointer hover:opacity-100 opacity-85"
                >
                  <circle cx={z.x} cy={z.y} r="19" fill="#10b98133" stroke="#34d399" strokeDasharray="3 3" />
                  <text x={z.x} y={z.y + 3} textAnchor="middle" fill="#a7f3d0" fontSize="9" fontFamily="monospace">
                    AIM
                  </text>
                </g>
              ))}
              {/* 2D Goalkeeper */}
              <g transform={`translate(${PENALTY_ZONES[keeperZone].x}, ${PENALTY_ZONES[keeperZone].y})`}>
                <rect x="-14" y="-12" width="28" height="24" rx="6" fill="#f59e0b" stroke="#020617" strokeWidth="2" />
                <text x="0" y="4" textAnchor="middle" fill="#020617" fontSize="9" fontWeight="700">
                  GK
                </text>
              </g>
              {/* 2D Ball */}
              <circle cx={ballPos.x} cy={ballPos.y} r="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            </svg>
          </div>

          <div className="text-center text-sm font-semibold text-pulse-600 dark:text-pulse-400">
            {lastShotNote}
          </div>
        </div>
      )}

      {/* GAME 2: CRICKET SUPER-OVER CHASE */}
      {mode === "cricket" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-lg font-bold tabular-nums">
              {chase.runs}/{chase.wickets}{" "}
              <span className="text-sm text-slate-500">
                (Ov {chaseRates.oversText} · Target {chase.target})
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span>Need: {chaseRates.runsNeeded} off {chaseRates.ballsRemaining}</span>
              <button
                onClick={() => {
                  setChase(initialChase);
                  setChaseLog(["Super Over Chase reset: Need 16 runs from 6 balls."]);
                }}
                className="rounded-lg bg-slate-100 dark:bg-obsidian-800 px-3 py-1.5 font-semibold"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              disabled={chase.status !== "IN_PROGRESS"}
              onClick={() => playCricketShot("DEFENSIVE")}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 p-3.5 text-left hover:border-pulse-500 disabled:opacity-40 transition"
            >
              <div className="font-bold text-sm">🛡️ Rotate Strike</div>
              <div className="text-xs text-slate-500 mt-0.5">Low risk · 1–2 runs · 0% wicket risk</div>
            </button>
            <button
              disabled={chase.status !== "IN_PROGRESS"}
              onClick={() => playCricketShot("BALANCED")}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 p-3.5 text-left hover:border-pulse-500 disabled:opacity-40 transition"
            >
              <div className="font-bold text-sm">⚡ Gap Drive</div>
              <div className="text-xs text-slate-500 mt-0.5">Balanced · 2–4 runs · 14% wicket risk</div>
            </button>
            <button
              disabled={chase.status !== "IN_PROGRESS"}
              onClick={() => playCricketShot("LOFTED")}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 p-3.5 text-left hover:border-pulse-500 disabled:opacity-40 transition"
            >
              <div className="font-bold text-sm">🔥 Lofted Slog</div>
              <div className="text-xs text-slate-500 mt-0.5">High reward · 4–6 runs · 28% wicket risk</div>
            </button>
          </div>

          {chase.status !== "IN_PROGRESS" && (
            <div className="rounded-xl bg-pulse-500/15 border border-pulse-500/40 p-3 text-sm font-bold text-pulse-600 dark:text-pulse-400">
              {chase.status === "TARGET_REACHED"
                ? "🏆 VICTORY! Super Over chased down! (+60 XP)"
                : `Innings Ended (${chase.status}). Final: ${chase.runs}/${chase.wickets}`}
            </div>
          )}

          <div className="space-y-1.5 text-xs font-mono text-slate-600 dark:text-slate-300">
            {chaseLog.map((line, i) => (
              <div key={i} className="rounded-lg bg-slate-50 dark:bg-obsidian-850 px-3 py-1.5">
                {line}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GAME 3: ELO RANK ORDER CHALLENGE */}
      {mode === "rankorder" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-base">
                Order Highest → Lowest Cross-Sport ScorePulse Elo
              </h3>
              <p className="text-xs text-slate-500">
                Use the arrows to arrange these 4 world #1/#2 icons by Elo rating.
              </p>
            </div>
            <button
              onClick={verifyOrder}
              className="inline-flex items-center gap-1.5 rounded-xl bg-pulse-500 px-4 py-2 text-xs font-bold text-white hover:bg-pulse-600 transition"
            >
              <CheckCircle2 className="h-4 w-4" /> Verify Order
            </button>
          </div>

          <div className="space-y-2">
            {orderList.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-slate-400">#{idx + 1}</span>
                  <span className="text-xl">{item.flag}</span>
                  <div>
                    <div className="font-display font-bold text-sm">{item.name}</div>
                    <div className="text-[11px] text-slate-500">{item.board}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {orderChecked !== null && (
                    <span className="font-mono text-xs font-bold text-pulse-500 mr-2">
                      Elo {item.elo}
                    </span>
                  )}
                  <button
                    onClick={() => moveItem(idx, -1)}
                    className="rounded-lg bg-slate-200 dark:bg-obsidian-800 p-1.5"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => moveItem(idx, 1)}
                    className="rounded-lg bg-slate-200 dark:bg-obsidian-800 p-1.5"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {orderChecked !== null && (
            <div
              className={`rounded-xl p-3 text-xs font-semibold ${
                orderChecked
                  ? "bg-pulse-500/15 text-pulse-600 dark:text-pulse-400"
                  : "bg-rose-500/15 text-rose-500"
              }`}
            >
              {orderChecked
                ? "Perfect! Exact Elo ordering verified (+50 XP)."
                : "Not quite — inspect the revealed Elo ratings above and try reordering!"}
            </div>
          )}
        </div>
      )}

      {/* GAME 4: TOURNAMENT ARCHITECT */}
      {mode === "tournament" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <Swords className="h-4 w-4 text-pulse-500" />
                2D Knockout Tournament Architect
              </h3>
              <p className="text-xs text-slate-500">
                Seeds top-4 contenders in your selected sport and simulates a Single-Elimination bracket via Elo.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={tourSport}
                onChange={(e) => {
                  setTourSport(e.target.value as SportSlug);
                  setBracketResult(null);
                }}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 px-3 py-1.5 text-xs font-semibold"
              >
                {SPORTS_CATALOG.slice(0, 16).map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.emoji} {s.name}
                  </option>
                ))}
              </select>
              <button
                onClick={runKnockoutSim}
                className="rounded-xl bg-pulse-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-pulse-600 transition"
              >
                Simulate Bracket
              </button>
            </div>
          </div>

          {bracketResult ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="space-y-3">
                <div className="text-[11px] font-mono uppercase text-slate-500">Semifinals</div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3 text-xs font-semibold">
                  {bracketResult.sf1}
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3 text-xs font-semibold">
                  {bracketResult.sf2}
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <div className="text-[11px] font-mono uppercase text-slate-500 mb-2">Final</div>
                <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-xs font-bold">
                  {bracketResult.final}
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <div className="text-[11px] font-mono uppercase text-amber-500 mb-2">
                  Simulated Champion
                </div>
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/15 p-4 text-base font-display font-bold text-amber-600 dark:text-amber-300">
                  🏆 {bracketResult.champion}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 text-center text-xs text-slate-500">
              Select a sport and click &ldquo;Simulate Bracket&rdquo; to generate an Elo-weighted knockout tournament.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
