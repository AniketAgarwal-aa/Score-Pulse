/**
 * ScorePulse DSA Core — Instrumented Segment Tree
 *
 * Time Complexity:
 *   - Build: O(N)
 *   - Range Sum / Range Max Query: O(log N)
 *   - Point Update: O(log N)
 * Space Complexity: O(4N)
 *
 * Application: Fast range aggregations over historical season points, match runs-per-over,
 * and time-series ranking telemetry without scanning O(N) records per filter change.
 */

export interface RangeQueryMetrics {
  sum: number;
  max: number;
  min: number;
  nodesVisited: number;
  latencyMs: number;
}

export class SportsSegmentTree {
  private n: number;
  private sumTree: number[];
  private maxTree: number[];
  private minTree: number[];

  constructor(values: number[]) {
    this.n = values.length;
    const size = Math.max(4, this.n * 4);
    this.sumTree = new Array<number>(size).fill(0);
    this.maxTree = new Array<number>(size).fill(-Infinity);
    this.minTree = new Array<number>(size).fill(Infinity);
    if (this.n > 0) {
      this.build(values, 1, 0, this.n - 1);
    }
  }

  private build(arr: number[], node: number, l: number, r: number): void {
    if (l === r) {
      this.sumTree[node] = arr[l];
      this.maxTree[node] = arr[l];
      this.minTree[node] = arr[l];
      return;
    }
    const mid = (l + r) >> 1;
    this.build(arr, node * 2, l, mid);
    this.build(arr, node * 2 + 1, mid + 1, r);
    this.sumTree[node] = this.sumTree[node * 2] + this.sumTree[node * 2 + 1];
    this.maxTree[node] = Math.max(this.maxTree[node * 2], this.maxTree[node * 2 + 1]);
    this.minTree[node] = Math.min(this.minTree[node * 2], this.minTree[node * 2 + 1]);
  }

  public update(index: number, value: number): void {
    if (index < 0 || index >= this.n) return;
    this.updateRec(1, 0, this.n - 1, index, value);
  }

  private updateRec(node: number, l: number, r: number, idx: number, val: number): void {
    if (l === r) {
      this.sumTree[node] = val;
      this.maxTree[node] = val;
      this.minTree[node] = val;
      return;
    }
    const mid = (l + r) >> 1;
    if (idx <= mid) this.updateRec(node * 2, l, mid, idx, val);
    else this.updateRec(node * 2 + 1, mid + 1, r, idx, val);
    this.sumTree[node] = this.sumTree[node * 2] + this.sumTree[node * 2 + 1];
    this.maxTree[node] = Math.max(this.maxTree[node * 2], this.maxTree[node * 2 + 1]);
    this.minTree[node] = Math.min(this.minTree[node * 2], this.minTree[node * 2 + 1]);
  }

  public queryRange(ql: number, qr: number): RangeQueryMetrics {
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (this.n === 0 || ql > qr) {
      return { sum: 0, max: 0, min: 0, nodesVisited: 0, latencyMs: 0.01 };
    }
    const left = Math.max(0, ql);
    const right = Math.min(this.n - 1, qr);
    let nodesVisited = 0;

    const queryRec = (node: number, l: number, r: number): [number, number, number] => {
      nodesVisited++;
      if (right < l || r < left) return [0, -Infinity, Infinity];
      if (left <= l && r <= right) {
        return [this.sumTree[node], this.maxTree[node], this.minTree[node]];
      }
      const mid = (l + r) >> 1;
      const [s1, mx1, mn1] = queryRec(node * 2, l, mid);
      const [s2, mx2, mn2] = queryRec(node * 2 + 1, mid + 1, r);
      return [s1 + s2, Math.max(mx1, mx2), Math.min(mn1, mn2)];
    };

    const [sum, max, min] = queryRec(1, 0, this.n - 1);
    const end = typeof performance !== "undefined" ? performance.now() : Date.now();
    return {
      sum: Number(sum.toFixed(2)),
      max,
      min,
      nodesVisited,
      latencyMs: Math.max(0.01, Number((end - start).toFixed(3))),
    };
  }
}
