/**
 * ScorePulse DSA Core — Instrumented Prefix Trie with Fuzzy Fallback
 *
 * Time Complexity:
 *   - insert(key, payload): O(L) where L = key length
 *   - prefixSearch(prefix, limit): O(L + K) where K = matched subtree nodes visited
 *   - fuzzyFallback(query): O(N * L) bounded to top-K when exact prefix yields < limit
 * Space Complexity: O(ALPHABET * total characters indexed)
 */

export interface TrieSearchItem {
  id: string;
  label: string;
  subtitle: string;
  sport: string;
  kind: "SPORT" | "MATCH" | "RANKING" | "LEAGUE";
  keywords: string[];
}

interface TrieNode {
  children: Map<string, TrieNode>;
  items: TrieSearchItem[];
}

export interface TrieSearchResult {
  items: TrieSearchItem[];
  nodesVisited: number;
  latencyMs: number;
  usedFuzzyFallback: boolean;
}

export class SportsSearchTrie {
  private root: TrieNode;
  private allItems: Map<string, TrieSearchItem>;
  private nodeCount: number;

  constructor() {
    this.root = { children: new Map(), items: [] };
    this.allItems = new Map();
    this.nodeCount = 1;
  }

  public get totalNodes(): number {
    return this.nodeCount;
  }

  public get totalIndexedItems(): number {
    return this.allItems.size;
  }

  public insert(item: TrieSearchItem): void {
    this.allItems.set(item.id, item);
    const tokens = new Set<string>();
    const rawTokens = [item.label, item.subtitle, item.sport, ...item.keywords];
    for (const raw of rawTokens) {
      const cleaned = raw.toLowerCase().trim();
      if (!cleaned) continue;
      tokens.add(cleaned);
      for (const word of cleaned.split(/[\s\-_/]+/)) {
        if (word.length >= 2) tokens.add(word);
      }
    }

    for (const token of tokens) {
      let node = this.root;
      for (let i = 0; i < token.length; i++) {
        const ch = token[i];
        let next = node.children.get(ch);
        if (!next) {
          next = { children: new Map(), items: [] };
          node.children.set(ch, next);
          this.nodeCount++;
        }
        node = next;
      }
      if (!node.items.some((existing) => existing.id === item.id)) {
        node.items.push(item);
      }
    }
  }

  public search(query: string, limit = 12): TrieSearchResult {
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const cleaned = query.toLowerCase().trim();
    if (!cleaned) {
      const end = typeof performance !== "undefined" ? performance.now() : Date.now();
      return {
        items: Array.from(this.allItems.values()).slice(0, limit),
        nodesVisited: 1,
        latencyMs: Math.max(0.01, Number((end - start).toFixed(3))),
        usedFuzzyFallback: false,
      };
    }

    let nodesVisited = 1;
    let node: TrieNode | undefined = this.root;
    for (let i = 0; i < cleaned.length; i++) {
      node = node.children.get(cleaned[i]);
      nodesVisited++;
      if (!node) break;
    }

    const found = new Map<string, TrieSearchItem>();
    if (node) {
      const stack: TrieNode[] = [node];
      while (stack.length > 0 && found.size < limit * 2) {
        const curr = stack.pop()!;
        nodesVisited++;
        for (const item of curr.items) {
          if (!found.has(item.id)) {
            found.set(item.id, item);
          }
        }
        for (const child of curr.children.values()) {
          stack.push(child);
        }
      }
    }

    let usedFuzzyFallback = false;
    if (found.size < limit) {
      usedFuzzyFallback = true;
      for (const item of this.allItems.values()) {
        if (found.has(item.id)) continue;
        const hay = `${item.label} ${item.subtitle} ${item.sport} ${item.keywords.join(" ")}`.toLowerCase();
        if (hay.includes(cleaned) || this.editDistanceWithin(cleaned, item.label.toLowerCase(), 2)) {
          found.set(item.id, item);
          if (found.size >= limit) break;
        }
      }
    }

    const end = typeof performance !== "undefined" ? performance.now() : Date.now();
    return {
      items: Array.from(found.values()).slice(0, limit),
      nodesVisited,
      latencyMs: Math.max(0.01, Number((end - start).toFixed(3))),
      usedFuzzyFallback,
    };
  }

  private editDistanceWithin(a: string, b: string, maxDist: number): boolean {
    if (Math.abs(a.length - b.length) > maxDist) return false;
    const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    const curr = new Array<number>(b.length + 1);
    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      let minRow = curr[0];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        if (curr[j] < minRow) minRow = curr[j];
      }
      if (minRow > maxDist) return false;
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return prev[b.length] <= maxDist;
  }
}
