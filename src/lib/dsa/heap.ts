/**
 * ScorePulse DSA Core — Generic Binary Heap (Priority Queue)
 *
 * Used for:
 *   1. O(N log K) Top-K Global Leaderboard extraction without full O(N log N) sort
 *   2. Live Match Priority Scheduling (LIVE > UPCOMING > FINISHED, tie-broken by Elo excitement)
 */

export class BinaryHeap<T> {
  private heap: T[] = [];
  private compare: (a: T, b: T) => number;
  public comparisons = 0;

  /**
   * @param compare Returns negative if `a` has higher priority than `b` (min-heap semantics)
   */
  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  public get size(): number {
    return this.heap.length;
  }

  public peek(): T | undefined {
    return this.heap[0];
  }

  public push(value: T): void {
    this.heap.push(value);
    this.bubbleUp(this.heap.length - 1);
  }

  public pop(): T | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private bubbleUp(idx: number): void {
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      this.comparisons++;
      if (this.compare(this.heap[idx], this.heap[parent]) < 0) {
        [this.heap[idx], this.heap[parent]] = [this.heap[parent], this.heap[idx]];
        idx = parent;
      } else {
        break;
      }
    }
  }

  private sinkDown(idx: number): void {
    const n = this.heap.length;
    while (true) {
      const left = (idx << 1) + 1;
      const right = left + 1;
      let best = idx;

      if (left < n) {
        this.comparisons++;
        if (this.compare(this.heap[left], this.heap[best]) < 0) best = left;
      }
      if (right < n) {
        this.comparisons++;
        if (this.compare(this.heap[right], this.heap[best]) < 0) best = right;
      }
      if (best === idx) break;
      [this.heap[idx], this.heap[best]] = [this.heap[best], this.heap[idx]];
      idx = best;
    }
  }
}

/**
 * Extracts Top-K highest-scoring elements in O(N log K) time and O(K) auxiliary space.
 */
export function extractTopK<T>(
  items: T[],
  k: number,
  scoreFn: (item: T) => number
): { topK: T[]; comparisons: number; latencyMs: number } {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  const minHeap = new BinaryHeap<T>((a, b) => scoreFn(a) - scoreFn(b));

  for (const item of items) {
    if (minHeap.size < k) {
      minHeap.push(item);
    } else if (minHeap.peek() && scoreFn(item) > scoreFn(minHeap.peek()!)) {
      minHeap.pop();
      minHeap.push(item);
    }
  }

  const result: T[] = [];
  while (minHeap.size > 0) {
    result.push(minHeap.pop()!);
  }
  result.reverse();

  const end = typeof performance !== "undefined" ? performance.now() : Date.now();
  return {
    topK: result,
    comparisons: minHeap.comparisons,
    latencyMs: Math.max(0.01, Number((end - start).toFixed(3))),
  };
}
