import { describe, expect, it } from "vitest";
import { SportsSearchTrie } from "@/lib/dsa/trie";
import { BinaryHeap, extractTopK } from "@/lib/dsa/heap";
import { SportsSegmentTree } from "@/lib/dsa/segmentTree";
import {
  computeSportsPageRank,
  dijkstraShortestVenuePath,
  DisjointSetUnion,
} from "@/lib/dsa/graph";
import { LruCache } from "@/lib/dsa/lruCache";
import { VENUE_TRAVEL_GRAPH } from "@/data/worldAndHistory";

describe("DSA Core — Prefix Trie", () => {
  it("supports exact prefix lookup and fuzzy Levenshtein typo fallback", () => {
    const trie = new SportsSearchTrie();
    trie.insert({ id: "1", label: "Jannik Sinner", subtitle: "ATP #1", sport: "tennis", kind: "RANKING", keywords: ["SIN", "IT"] });
    trie.insert({ id: "2", label: "Australia", subtitle: "ICC #1", sport: "cricket", kind: "RANKING", keywords: ["AUS"] });

    const exact = trie.search("sin");
    expect(exact.items.some((i) => i.label === "Jannik Sinner")).toBe(true);
    expect(exact.nodesVisited).toBeGreaterThan(1);

    const typo = trie.search("Austraila");
    expect(typo.usedFuzzyFallback).toBe(true);
    expect(typo.items.some((i) => i.label === "Australia")).toBe(true);
  });
});

describe("DSA Core — Binary Heap & Top-K", () => {
  it("extracts Top-K elements in descending order with O(N log K) comparisons", () => {
    const data = [1500, 2185, 1912, 2140, 1742, 2095, 1834];
    const res = extractTopK(data, 3, (x) => x);
    expect(res.topK).toEqual([2185, 2140, 2095]);
    expect(res.comparisons).toBeGreaterThan(0);

    const minHeap = new BinaryHeap<number>((a, b) => a - b);
    [9, 3, 7, 1, 5].forEach((n) => minHeap.push(n));
    expect(minHeap.pop()).toBe(1);
    expect(minHeap.pop()).toBe(3);
  });
});

describe("DSA Core — Segment Tree", () => {
  it("computes accurate range sum, max, min and handles point updates", () => {
    const runs = [6, 9, 12, 4, 15, 11];
    const seg = new SportsSegmentTree(runs);
    const q1 = seg.queryRange(1, 4);
    expect(q1.sum).toBe(9 + 12 + 4 + 15);
    expect(q1.max).toBe(15);
    expect(q1.min).toBe(4);

    seg.update(3, 24);
    const q2 = seg.queryRange(1, 4);
    expect(q2.sum).toBe(9 + 12 + 24 + 15);
    expect(q2.max).toBe(24);
  });
});

describe("DSA Core — Graph Algorithms (Dijkstra, PageRank, DSU)", () => {
  it("finds shortest venue travel path between Chennai and London", () => {
    const res = dijkstraShortestVenuePath(VENUE_TRAVEL_GRAPH, "Chennai", "London");
    expect(res.reachable).toBe(true);
    expect(res.path[0]).toBe("Chennai");
    expect(res.path[res.path.length - 1]).toBe("London");
    // Direct Chennai -> Mumbai -> London = 8223km; Chennai -> Abu Dhabi -> London = 8450km
    expect(res.totalDistanceKm).toBe(8223);
  });

  it("computes normalized PageRank prestige scores summing to ~100%", () => {
    const pr = computeSportsPageRank(
      ["A", "B", "C"],
      [
        { winner: "A", loser: "B" },
        { winner: "A", loser: "C" },
        { winner: "B", loser: "C" },
      ]
    );
    expect(pr[0].node).toBe("A");
    const total = pr.reduce((acc, x) => acc + x.score, 0);
    expect(total).toBeGreaterThan(99.5);
    expect(total).toBeLessThan(100.5);
  });

  it("clusters rivals via Disjoint-Set Union with path compression", () => {
    const dsu = new DisjointSetUnion();
    dsu.union("India", "Australia");
    dsu.union("Australia", "England");
    expect(dsu.connected("India", "England")).toBe(true);
    expect(dsu.connected("India", "Brazil")).toBe(false);
  });
});

describe("DSA Core — O(1) LRU Cache", () => {
  it("evicts least recently used entry when capacity is exceeded", () => {
    const cache = new LruCache<string, number>(2);
    cache.put("a", 1, 60_000);
    cache.put("b", 2, 60_000);
    expect(cache.get("a")).toBe(1); // 'a' becomes MRU, 'b' becomes LRU
    cache.put("c", 3, 60_000); // evicts 'b'
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBe(1);
    expect(cache.get("c")).toBe(3);
    expect(cache.evictions).toBe(1);
  });
});
