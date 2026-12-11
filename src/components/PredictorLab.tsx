"use client";

import React, { useMemo, useState } from "react";
import { Swords, Sparkles, Sliders, Dices, TrendingUp } from "lucide-react";
import { SPORTS_CATALOG } from "@/data/sportsCatalog";
import { INITIAL_H2H, INITIAL_RANKINGS } from "@/data/rankingsData";
import { predictMatchupElo } from "@/lib/dsa/elo";
import type { SportSlug } from "@/types/sports";

export function PredictorLab() {
  const [selectedSport, setSelectedSport] = useState<SportSlug>("cricket");
  const sportContenders = useMemo(() => {
    const seen = new Set<string>();
    return INITIAL_RANKINGS.filter((r) => {
      if (r.sport !== selectedSport || seen.has(r.name)) return false;
      seen.add(r.name);
      return true;
    });
  }, [selectedSport]);

  const [homeIdx, setHomeIdx] = useState(0);
  const [awayIdx, setAwayIdx] = useState(1);
  const [homeAdv, setHomeAdv] = useState(35);
  const [formDelta, setFormDelta] = useState(0);
  const [kFactor, setKFactor] = useState(32);

  const safeHome = sportContenders[homeIdx] ?? sportContenders[0];
  const safeAway =
    sportContenders[awayIdx === homeIdx ? (homeIdx + 1) % sportContenders.length : awayIdx] ??
    sportContenders[1] ??
    sportContenders[0];

  const prediction = useMemo(() => {
    if (!safeHome || !safeAway) return null;
    return predictMatchupElo({
      sport: selectedSport,
      homeElo: safeHome.elo,
      awayElo: safeAway.elo,
      homeRd: safeHome.glickoRd,
      awayRd: safeAway.glickoRd,
      homeAdvantage: homeAdv,
      formDelta,
      kFactor,
      trials: 1000,
    });
  }, [selectedSport, safeHome, safeAway, homeAdv, formDelta, kFactor]);

  const h2h = useMemo(() => {
    if (!safeHome || !safeAway) return null;
    return INITIAL_H2H.find(
      (h) =>
        h.sport === selectedSport &&
        ((h.competitorA === safeHome.name && h.competitorB === safeAway.name) ||
          (h.competitorB === safeHome.name && h.competitorA === safeAway.name))
    );
  }, [selectedSport, safeHome, safeAway]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
              <Swords className="h-4 w-4" />
              Elo + Glicko-2 &amp; Monte Carlo Simulator
            </div>
            <h2 className="mt-1 font-display text-xl font-bold">
              Head-to-Head Matchup Predictor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare any two ranked teams or athletes across all 16 sports with 1,000-trial probabilistic simulation.
            </p>
          </div>

          <select
            value={selectedSport}
            onChange={(e) => {
              setSelectedSport(e.target.value as SportSlug);
              setHomeIdx(0);
              setAwayIdx(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 px-3.5 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pulse-500"
          >
            {SPORTS_CATALOG.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.emoji} {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Contender Pickers */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="rounded-xl border border-pulse-500/30 bg-pulse-500/5 p-4">
            <label className="text-[11px] font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
              Home / Side A
            </label>
            <select
              value={homeIdx}
              onChange={(e) => setHomeIdx(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-obsidian-900 px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-pulse-500"
            >
              {sportContenders.map((c, idx) => (
                <option key={c.id} value={idx}>
                  {c.flag} {c.name} (Elo {c.elo})
                </option>
              ))}
            </select>
            {safeHome && (
              <div className="mt-3 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>Rank #{safeHome.rank}</span>
                <span>Win Rate {safeHome.winRatePct}%</span>
                <span>RD ±{safeHome.glickoRd}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-obsidian-800 font-display font-bold text-xs text-slate-500">
              VS
            </div>
          </div>

          <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
            <label className="text-[11px] font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Away / Side B
            </label>
            <select
              value={awayIdx}
              onChange={(e) => setAwayIdx(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-obsidian-900 px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {sportContenders.map((c, idx) => (
                <option key={c.id} value={idx}>
                  {c.flag} {c.name} (Elo {c.elo})
                </option>
              ))}
            </select>
            {safeAway && (
              <div className="mt-3 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>Rank #{safeAway.rank}</span>
                <span>Win Rate {safeAway.winRatePct}%</span>
                <span>RD ±{safeAway.glickoRd}</span>
              </div>
            )}
          </div>
        </div>

        {/* Sliders */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl bg-slate-50 dark:bg-obsidian-850 p-4 border border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Sliders className="h-3.5 w-3.5 text-pulse-500" /> Home Advantage
              </span>
              <span className="font-mono text-pulse-600 dark:text-pulse-400">+{homeAdv} Elo</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={homeAdv}
              onChange={(e) => setHomeAdv(Number(e.target.value))}
              className="w-full accent-pulse-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <TrendingUp className="h-3.5 w-3.5 text-pulse-500" /> Momentum / Form Shift
              </span>
              <span className="font-mono text-pulse-600 dark:text-pulse-400">
                {formDelta >= 0 ? `+${formDelta}` : formDelta} Elo
              </span>
            </div>
            <input
              type="range"
              min={-60}
              max={60}
              value={formDelta}
              onChange={(e) => setFormDelta(Number(e.target.value))}
              className="w-full accent-pulse-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium mb-1.5">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-pulse-500" /> Tournament K-Factor
              </span>
              <span className="font-mono text-pulse-600 dark:text-pulse-400">K = {kFactor}</span>
            </div>
            <input
              type="range"
              min={16}
              max={60}
              step={4}
              value={kFactor}
              onChange={(e) => setKFactor(Number(e.target.value))}
              className="w-full accent-pulse-500"
            />
          </div>
        </div>

        {/* Prediction Output */}
        {prediction && safeHome && safeAway && (
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex justify-between text-sm font-mono font-bold mb-2 tabular-nums">
                <span className="text-pulse-600 dark:text-pulse-400">
                  {safeHome.shortCode} {(prediction.homeWinProb * 100).toFixed(1)}%
                </span>
                {prediction.drawProb > 0 && (
                  <span className="text-slate-500">
                    Draw {(prediction.drawProb * 100).toFixed(1)}%
                  </span>
                )}
                <span className="text-sky-600 dark:text-sky-400">
                  {(prediction.awayWinProb * 100).toFixed(1)}% {safeAway.shortCode}
                </span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-obsidian-800 flex">
                <div
                  style={{ width: `${prediction.homeWinProb * 100}%` }}
                  className="bg-gradient-to-r from-pulse-600 to-pulse-400 transition-all duration-300"
                />
                {prediction.drawProb > 0 && (
                  <div
                    style={{ width: `${prediction.drawProb * 100}%` }}
                    className="bg-slate-400 dark:bg-slate-600 transition-all duration-300"
                  />
                )}
                <div
                  style={{ width: `${prediction.awayWinProb * 100}%` }}
                  className="bg-gradient-to-r from-sky-400 to-sky-600 transition-all duration-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3.5">
                <div className="text-[11px] font-mono uppercase text-slate-500">
                  Monte Carlo (1,000)
                </div>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums flex items-center gap-1.5">
                  <Dices className="h-4 w-4 text-pulse-500" />
                  {prediction.simulatedHomeWins} - {prediction.simulatedAwayWins}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {prediction.simulatedDraws > 0
                    ? `${prediction.simulatedDraws} simulated draws`
                    : "Decisive format (no draws)"}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3.5">
                <div className="text-[11px] font-mono uppercase text-slate-500">
                  {safeHome.shortCode} Win Stakes
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-pulse-500 tabular-nums">
                  +{prediction.homeWinDelta} Elo
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Rating gained on win
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3.5">
                <div className="text-[11px] font-mono uppercase text-slate-500">
                  {safeAway.shortCode} Win Stakes
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-sky-500 tabular-nums">
                  +{prediction.awayWinDelta} Elo
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Rating gained on upset/win
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-3.5">
                <div className="text-[11px] font-mono uppercase text-slate-500">
                  Model Confidence
                </div>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums">
                  {prediction.confidencePct}%
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Glicko-2 RD attenuated
                </div>
              </div>
            </div>

            {h2h && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  Historical H2H: {h2h.competitorA} {h2h.aWins} – {h2h.bWins} {h2h.competitorB}
                  {h2h.draws > 0 ? ` (${h2h.draws} draws)` : ""}
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  Last ({h2h.lastMeeting}): {h2h.lastSummary}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
