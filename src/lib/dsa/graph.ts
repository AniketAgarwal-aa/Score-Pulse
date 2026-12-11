import { BinaryHeap } from "./heap.ts";

/**
 * ScorePulse DSA/DAA Core — Sports Graph Algorithms
 *
 * 1. Dijkstra's Shortest Path (O((V+E) log V)) using BinaryHeap for optimal venue travel routes
 * 2. Iterative PageRank Rating Engine for directed win-loss matchup graphs
 * 3. Disjoint-Set Union (Union-Find with Path Compression + Rank) for rivalry & conference clustering
 */

export interface WeightedEdge {
  to: string;
  weightKm: number;
}

export interface DijkstraResult {
  path: string[];
  totalDistanceKm: number;
  nodesExpanded: number;
  reachable: boolean;
}

export function dijkstraShortestVenuePath(
  adjacency: Record<string, WeightedEdge[]>,
  start: string,
  target: string
): DijkstraResult {
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();

  dist.set(start, 0);
  prev.set(start, null);

  const pq = new BinaryHeap<{ node: string; d: number }>((a, b) => a.d - b.d);
  pq.push({ node: start, d: 0 });
  let nodesExpanded = 0;

  while (pq.size > 0) {
    const curr = pq.pop()!;
    if (visited.has(curr.node)) continue;
    visited.add(curr.node);
    nodesExpanded++;

    if (curr.node === target) break;

    for (const edge of adjacency[curr.node] ?? []) {
      const alt = curr.d + edge.weightKm;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, curr.node);
        pq.push({ node: edge.to, d: alt });
      }
    }
  }

  const finalDist = dist.get(target);
  if (finalDist === undefined) {
    return { path: [], totalDistanceKm: Infinity, nodesExpanded, reachable: false };
  }

  const path: string[] = [];
  let walk: string | null = target;
  while (walk !== null) {
    path.push(walk);
    walk = prev.get(walk) ?? null;
  }
  path.reverse();

  return {
    path,
    totalDistanceKm: Math.round(finalDist),
    nodesExpanded,
    reachable: true,
  };
}

/**
 * PageRank-inspired Sports Rating on a directed graph where edge (loser -> winner)
 * transfers prestige proportional to opponent strength.
 */
export function computeSportsPageRank(
  nodes: string[],
  matches: { winner: string; loser: string; weight?: number }[],
  damping = 0.85,
  iterations = 40
): { node: string; score: number }[] {
  const n = nodes.length;
  if (n === 0) return [];

  const outgoing = new Map<string, { to: string; w: number }[]>();
  const outWeightSum = new Map<string, number>();
  for (const node of nodes) {
    outgoing.set(node, []);
    outWeightSum.set(node, 0);
  }

  for (const m of matches) {
    const w = m.weight ?? 1;
    if (!outgoing.has(m.loser)) outgoing.set(m.loser, []);
    outgoing.get(m.loser)!.push({ to: m.winner, w });
    outWeightSum.set(m.loser, (outWeightSum.get(m.loser) ?? 0) + w);
  }

  let ranks = new Map<string, number>();
  for (const node of nodes) ranks.set(node, 1 / n);

  for (let it = 0; it < iterations; it++) {
    const next = new Map<string, number>();
    let danglingMass = 0;
    for (const node of nodes) {
      if ((outWeightSum.get(node) ?? 0) === 0) {
        danglingMass += ranks.get(node) ?? 0;
      }
      next.set(node, (1 - damping) / n);
    }

    for (const node of nodes) {
      const r = ranks.get(node) ?? 0;
      const totalW = outWeightSum.get(node) ?? 0;
      if (totalW > 0) {
        for (const edge of outgoing.get(node) ?? []) {
          next.set(edge.to, (next.get(edge.to) ?? 0) + damping * r * (edge.w / totalW));
        }
      }
    }

    const danglingShare = (damping * danglingMass) / n;
    for (const node of nodes) {
      next.set(node, (next.get(node) ?? 0) + danglingShare);
    }
    ranks = next;
  }

  return Array.from(ranks.entries())
    .map(([node, score]) => ({ node, score: Number((score * 100).toFixed(2)) }))
    .sort((a, b) => b.score - a.score);
}

/**
 * Disjoint-Set Union (Union-Find) with Path Compression & Union by Rank — O(alpha(N)) amortized
 */
export class DisjointSetUnion {
  private parent = new Map<string, string>();
  private rank = new Map<string, number>();

  public makeSet(x: string): void {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      this.rank.set(x, 0);
    }
  }

  public find(x: string): string {
    this.makeSet(x);
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (this.parent.get(curr) !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  public union(a: string, b: string): boolean {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    const rankA = this.rank.get(ra) ?? 0;
    const rankB = this.rank.get(rb) ?? 0;
    if (rankA < rankB) {
      this.parent.set(ra, rb);
    } else if (rankA > rankB) {
      this.parent.set(rb, ra);
    } else {
      this.parent.set(rb, ra);
      this.rank.set(ra, rankA + 1);
    }
    return true;
  }

  public connected(a: string, b: string): boolean {
    return this.find(a) === this.find(b);
  }
}
