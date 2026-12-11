"use client";

import React, { useMemo, useState } from "react";
import { Globe2, MapPin, Navigation, History, Flag, Sparkles } from "lucide-react";
import {
  HISTORICAL_ARCHIVE,
  INDIA_SPORTS_SPOTLIGHT,
  VENUE_TRAVEL_GRAPH,
  WORLD_VENUES,
} from "@/data/worldAndHistory";
import { SPORT_BY_SLUG } from "@/data/sportsCatalog";
import { dijkstraShortestVenuePath } from "@/lib/dsa/graph";
import type { WorldVenuePin } from "@/types/sports";

export function WorldUniverse2D() {
  const [selectedVenue, setSelectedVenue] = useState<WorldVenuePin>(WORLD_VENUES[0]);
  const [indiaOnly, setIndiaOnly] = useState(false);
  const [originCity, setOriginCity] = useState("Chennai");
  const [destCity, setDestCity] = useState("London");
  const [decadeFilter, setDecadeFilter] = useState<string>("ALL");

  const cities = useMemo(() => Object.keys(VENUE_TRAVEL_GRAPH), []);

  const routeResult = useMemo(
    () => dijkstraShortestVenuePath(VENUE_TRAVEL_GRAPH, originCity, destCity),
    [originCity, destCity]
  );

  const visibleVenues = useMemo(
    () => (indiaOnly ? WORLD_VENUES.filter((v) => v.indiaHub) : WORLD_VENUES),
    [indiaOnly]
  );

  const routeCoords = useMemo(() => {
    return routeResult.path
      .map((city) => WORLD_VENUES.find((v) => v.city === city))
      .filter((v): v is WorldVenuePin => Boolean(v));
  }, [routeResult.path]);

  const filteredHistory = useMemo(
    () =>
      HISTORICAL_ARCHIVE.filter((h) => {
        if (indiaOnly && !h.indiaRelated) return false;
        if (decadeFilter !== "ALL" && h.decade !== decadeFilter) return false;
        return true;
      }),
    [indiaOnly, decadeFilter]
  );

  return (
    <div className="space-y-6">
      {/* 2D Flat Cartographic World Map & Dijkstra Travel Planner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-pulse-600 dark:text-pulse-400">
              <Globe2 className="h-4 w-4" />
              Pulse World · 2D Flat Cartographic Atlas &amp; Dijkstra Router
            </div>
            <h2 className="font-display text-xl font-bold mt-0.5">
              Global Sports Venues &amp; Optimal Tour Routing
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIndiaOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                indiaOnly
                  ? "border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              🇮🇳 India Hubs {indiaOnly ? "ON" : "Filter"}
            </button>

            <div className="flex items-center gap-1.5 text-xs font-mono">
              <select
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 px-2.5 py-1.5 text-xs"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    From: {c}
                  </option>
                ))}
              </select>
              <span className="text-slate-400">→</span>
              <select
                value={destCity}
                onChange={(e) => setDestCity(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-obsidian-850 px-2.5 py-1.5 text-xs"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    To: {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Pure 2D SVG Flat Equirectangular Map */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950">
            <svg
              viewBox="0 0 1000 480"
              className="w-full h-auto block"
              role="img"
              aria-label="2D Interactive Global Sports Venue Map"
            >
              {/* Latitude / Longitude 2D Grid */}
              {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
                <line key={x} x1={x} y1={0} x2={x} y2={480} stroke="#1e293b" strokeWidth="1" strokeDasharray="3 5" />
              ))}
              {[80, 160, 240, 320, 400].map((y) => (
                <line key={y} x1={0} y1={y} x2={1000} y2={y} stroke="#1e293b" strokeWidth="1" strokeDasharray="3 5" />
              ))}

              {/* Simplified Flat 2D Continental Landmasses */}
              <g fill="#0f172a" stroke="#334155" strokeWidth="1.2">
                {/* North America */}
                <path d="M90,70 L280,60 L330,115 L295,180 L215,215 L155,185 L125,130 Z" />
                {/* South America */}
                <path d="M245,235 L335,255 L355,335 L300,430 L265,410 L240,310 Z" />
                {/* Europe */}
                <path d="M460,68 L585,60 L605,125 L540,148 L475,142 L455,105 Z" />
                {/* Africa */}
                <path d="M465,165 L585,165 L625,250 L575,375 L515,375 L475,270 L450,215 Z" />
                {/* Asia + India Subcontinent */}
                <path d="M595,68 L875,70 L905,165 L830,225 L775,250 L725,230 L685,195 L625,188 L590,130 Z" />
                {/* Australia */}
                <path d="M815,305 L930,305 L945,380 L840,390 L805,345 Z" />
              </g>

              {/* Dijkstra Shortest Path Polyline */}
              {routeCoords.length >= 2 && (
                <polyline
                  points={routeCoords.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
              )}

              {/* 2D Venue Pins */}
              {visibleVenues.map((v) => {
                const isSelected = selectedVenue.id === v.id;
                const onRoute = routeResult.path.includes(v.city);
                return (
                  <g
                    key={v.id}
                    transform={`translate(${v.x}, ${v.y})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedVenue(v)}
                  >
                    {(isSelected || onRoute) && (
                      <circle r="13" fill={isSelected ? "#10b98133" : "#38bdf833"} />
                    )}
                    <circle
                      r={isSelected ? 6.5 : 5}
                      fill={v.indiaHub ? "#f59e0b" : onRoute ? "#10b981" : "#38bdf8"}
                      stroke="#020617"
                      strokeWidth="1.5"
                    />
                    <text
                      x="9"
                      y="3"
                      fill="#e2e8f0"
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight={isSelected ? "700" : "400"}
                    >
                      {v.city}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Dijkstra Result Ribbon */}
            <div className="border-t border-slate-800 bg-slate-900/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-pulse-400 font-semibold">
                <Navigation className="h-3.5 w-3.5" />
                Dijkstra Optimal Path: {routeResult.path.join(" → ")}
              </span>
              <span>
                {routeResult.totalDistanceKm.toLocaleString()} km · {routeResult.nodesExpanded} nodes expanded
              </span>
            </div>
          </div>

          {/* Selected Venue Inspector */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-4 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-2xl">{selectedVenue.flag}</span>
                <span className="rounded-full bg-pulse-500/15 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase text-pulse-600 dark:text-pulse-400">
                  {SPORT_BY_SLUG[selectedVenue.sport]?.name}
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold leading-snug">
                {selectedVenue.name}
              </h3>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-pulse-500" />
                {selectedVenue.city}, {selectedVenue.country}
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500">Capacity</span>
                  <span className="font-mono font-bold tabular-nums">
                    {selectedVenue.capacity.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-500">2D Map Coords</span>
                  <span className="font-mono">
                    ({selectedVenue.x}, {selectedVenue.y})
                  </span>
                </div>
                <div className="pt-1">
                  <div className="text-slate-500 mb-1">Landmark Event</div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {selectedVenue.notableEvent}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-slate-200/70 dark:bg-obsidian-900 p-3 text-[11px] text-slate-600 dark:text-slate-400">
              Flat 2D equirectangular vector map with zero 3D dependencies. Click any glowing city node to inspect its arena.
            </div>
          </div>
        </div>
      </div>

      {/* India Sports Intelligence Spotlight */}
      <div className="rounded-2xl border border-amber-500/30 bg-white dark:bg-obsidian-900 p-6">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400">
          <Sparkles className="h-4 w-4" />
          India-Focused Sports Intelligence (IST-Ready)
        </div>
        <h3 className="font-display text-lg font-bold mt-1">
          🇮🇳 Indian Sporting Ecosystem &amp; Domestic Leagues
        </h3>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INDIA_SPORTS_SPOTLIGHT.map((item) => (
            <div
              key={item.league}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-4"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-amber-600 dark:text-amber-400">{item.sport}</span>
                <span className="text-slate-500">{item.governing}</span>
              </div>
              <div className="mt-1 font-display font-bold text-sm">{item.league}</div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.highlight}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Historical Sports Time Machine */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-obsidian-900 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-sky-500">
              <History className="h-4 w-4" />
              Sports Time Machine · Verified Historical Archive
            </div>
            <h3 className="font-display text-lg font-bold mt-0.5">
              Iconic Milestones &amp; Verified Sporting Records
            </h3>
          </div>
          <div className="flex gap-1.5">
            {["ALL", "1980s", "2000s", "2010s", "2020s"].map((dec) => (
              <button
                key={dec}
                onClick={() => setDecadeFilter(dec)}
                className={`rounded-lg px-2.5 py-1 text-xs font-mono font-semibold transition ${
                  decadeFilter === dec
                    ? "bg-pulse-500 text-white"
                    : "bg-slate-100 dark:bg-obsidian-850 text-slate-600 dark:text-slate-400"
                }`}
              >
                {dec}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredHistory.map((item) => (
            <div
              key={`${item.year}-${item.title}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-obsidian-850 p-4 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div className="shrink-0 w-20 text-center rounded-lg bg-slate-200/80 dark:bg-obsidian-800 py-2">
                <div className="font-mono text-lg font-bold text-pulse-600 dark:text-pulse-400">
                  {item.year}
                </div>
                <div className="text-[10px] font-mono uppercase text-slate-500">{item.sport}</div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-display font-bold text-sm sm:text-base">{item.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{item.summary}</p>
                <div className="mt-2 inline-flex items-center gap-2 rounded-md bg-pulse-500/10 px-2.5 py-1 text-[11px] font-mono font-semibold text-pulse-700 dark:text-pulse-300">
                  Verified Record: {item.verifiedRecord} · {item.location}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
