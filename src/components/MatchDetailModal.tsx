"use client";

import React from "react";
import { X, MapPin, Radio, Activity, ShieldCheck, Clock } from "lucide-react";
import type { MatchRecord } from "@/types/sports";
import { SPORT_BY_SLUG } from "@/data/sportsCatalog";
import { predictMatchupElo } from "@/lib/dsa/elo";

interface MatchDetailModalProps {
  match: MatchRecord | null;
  onClose: () => void;
}

export function MatchDetailModal({ match, onClose }: MatchDetailModalProps) {
  if (!match) return null;

  const sportDef = SPORT_BY_SLUG[match.sport];
  const eloPred = predictMatchupElo({
    sport: match.sport,
    homeElo: match.home.elo,
    awayElo: match.away.elo,
  });

  const homeWinPct = Math.round(eloPred.homeWinProb * 100);
  const drawPct = Math.round(eloPred.drawProb * 100);
  const awayWinPct = Math.max(0, 100 - homeWinPct - drawPct);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Broadcast Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-obsidian-900/95 backdrop-blur px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-lg">{sportDef?.emoji}</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {match.league}
                </span>
                {match.status === "LIVE" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse-dot" />
                    LIVE
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <MapPin className="h-3 w-3" />
                {match.venue}, {match.city}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-obsidian-800 hover:text-slate-900 dark:hover:text-white transition"
            aria-label="Close match center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Hero Scoreboard */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-obsidian-850 p-5">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{match.home.flag}</span>
                  <div>
                    <div className="font-display font-bold text-base sm:text-lg leading-tight">
                      {match.home.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {match.home.rank ? `#${match.home.rank} · ` : ""}Elo {match.home.elo}
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center px-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 dark:bg-obsidian-800 px-3 py-1 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                  <Clock className="h-3 w-3 text-pulse-500" />
                  {match.clockDisplay}
                </div>
                <div className="mt-2 font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums">
                  <span>{match.home.score}</span>
                  <span className="mx-2 text-slate-400 text-base">vs</span>
                  <span>{match.away.score}</span>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <div>
                    <div className="font-display font-bold text-base sm:text-lg leading-tight">
                      {match.away.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {match.away.rank ? `#${match.away.rank} · ` : ""}Elo {match.away.elo}
                    </div>
                  </div>
                  <span className="text-2xl">{match.away.flag}</span>
                </div>
              </div>
            </div>

            {match.summaryNote && (
              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>{match.summaryNote}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
                  {match.dataSource === "LIVE_API" ? (
                    <>
                      <Radio className="h-3 w-3" /> Live API Feed
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3 w-3" /> Pulse Telemetry
                    </>
                  )}
                </span>
              </div>
            )}
          </div>

          {/* Period / Set / Innings Breakdown */}
          {match.periods && match.periods.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                {match.periodLabel || "Period"} Breakdown
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs font-mono tabular-nums">
                  <thead className="bg-slate-100 dark:bg-obsidian-850 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 px-3 text-left font-sans font-semibold">Side</th>
                      {match.periods.map((p) => (
                        <th key={p.label} className="py-2 px-3 text-center">
                          {p.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-semibold">{match.home.shortCode}</td>
                      {match.periods.map((p) => (
                        <td key={p.label} className="py-2.5 px-3 text-center font-semibold">
                          {p.home}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-semibold">{match.away.shortCode}</td>
                      {match.periods.map((p) => (
                        <td key={p.label} className="py-2.5 px-3 text-center font-semibold">
                          {p.away}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Elo Win Probability Bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-pulse-500" />
                Live Elo Win Probability
              </h3>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Confidence {eloPred.confidencePct}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-obsidian-800 flex">
              <div
                style={{ width: `${homeWinPct}%` }}
                className="bg-pulse-500 transition-all duration-500"
              />
              {drawPct > 0 && (
                <div
                  style={{ width: `${drawPct}%` }}
                  className="bg-slate-400 dark:bg-slate-600 transition-all duration-500"
                />
              )}
              <div
                style={{ width: `${awayWinPct}%` }}
                className="bg-sky-500 transition-all duration-500"
              />
            </div>
            <div className="mt-1.5 flex justify-between text-xs font-mono tabular-nums">
              <span className="text-pulse-600 dark:text-pulse-400 font-semibold">
                {match.home.shortCode} {homeWinPct}%
              </span>
              {drawPct > 0 && <span className="text-slate-500">Draw {drawPct}%</span>}
              <span className="text-sky-600 dark:text-sky-400 font-semibold">
                {awayWinPct}% {match.away.shortCode}
              </span>
            </div>
          </div>

          {/* Comparative Match Statistics */}
          {match.stats.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Match Telemetry & Stats
              </h3>
              <div className="space-y-3">
                {match.stats.map((st) => (
                  <div key={st.label}>
                    <div className="flex justify-between text-xs mb-1 font-mono tabular-nums">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {st.homeValue}
                      </span>
                      <span className="font-sans text-slate-500 dark:text-slate-400">
                        {st.label}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {st.awayValue}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-obsidian-800 overflow-hidden flex">
                      <div
                        style={{ width: `${st.homePct}%` }}
                        className="bg-pulse-500 rounded-l-full"
                      />
                      <div
                        style={{ width: `${100 - st.homePct}%` }}
                        className="bg-sky-500/80 rounded-r-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Play-by-Play Key Events */}
          {match.events.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Key Momentum Events
              </h3>
              <div className="space-y-2.5">
                {match.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-obsidian-850 p-3"
                  >
                    <span className="shrink-0 rounded-md bg-slate-200 dark:bg-obsidian-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {ev.clock}
                    </span>
                    <div className="flex-1 text-xs">
                      <span className="font-bold uppercase tracking-wider text-pulse-600 dark:text-pulse-400 mr-2">
                        {ev.type}
                      </span>
                      <span className="text-slate-700 dark:text-slate-200">{ev.description}</span>
                    </div>
                    {typeof ev.impactDelta === "number" && (
                      <span
                        className={`shrink-0 font-mono text-[11px] font-semibold ${
                          ev.impactDelta >= 0 ? "text-pulse-500" : "text-sky-400"
                        }`}
                      >
                        {ev.impactDelta >= 0 ? `+${ev.impactDelta}%` : `${ev.impactDelta}%`}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
