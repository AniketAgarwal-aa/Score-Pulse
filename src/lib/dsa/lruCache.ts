/**
 * ScorePulse DSA Core — O(1) Doubly-Linked List + HashMap LRU Cache
 *
 * Used for server-side provider response caching & interactive DSA Lab demonstrations.
 * Time Complexity: get = O(1), put = O(1), eviction = O(1)
 */

interface LruNode<K, V> {
  key: K;
  value: V;
  expiresAt: number;
  prev: LruNode<K, V> | null;
  next: LruNode<K, V> | null;
}

export class LruCache<K, V> {
  private capacity: number;
  private map = new Map<K, LruNode<K, V>>();
  private head: LruNode<K, V> | null = null;
  private tail: LruNode<K, V> | null = null;

  public hits = 0;
  public misses = 0;
  public evictions = 0;

  constructor(capacity = 32) {
    this.capacity = Math.max(1, capacity);
  }

  public get size(): number {
    return this.map.size;
  }

  public get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) {
      this.misses++;
      return undefined;
    }
    if (node.expiresAt > 0 && Date.now() > node.expiresAt) {
      this.removeNode(node);
      this.map.delete(key);
      this.misses++;
      return undefined;
    }
    this.hits++;
    this.moveToFront(node);
    return node.value;
  }

  public put(key: K, value: V, ttlMs = 30_000): void {
    const expiresAt = ttlMs > 0 ? Date.now() + ttlMs : 0;
    const existing = this.map.get(key);
    if (existing) {
      existing.value = value;
      existing.expiresAt = expiresAt;
      this.moveToFront(existing);
      return;
    }

    const node: LruNode<K, V> = { key, value, expiresAt, prev: null, next: null };
    this.map.set(key, node);
    this.insertFront(node);

    if (this.map.size > this.capacity && this.tail) {
      const lru = this.tail;
      this.removeNode(lru);
      this.map.delete(lru.key);
      this.evictions++;
    }
  }

  public keysMostRecentFirst(): K[] {
    const out: K[] = [];
    let curr = this.head;
    while (curr) {
      out.push(curr.key);
      curr = curr.next;
    }
    return out;
  }

  private insertFront(node: LruNode<K, V>): void {
    node.prev = null;
    node.next = this.head;
    if (this.head) this.head.prev = node;
    this.head = node;
    if (!this.tail) this.tail = node;
  }

  private removeNode(node: LruNode<K, V>): void {
    if (node.prev) node.prev.next = node.next;
    else this.head = node.next;

    if (node.next) node.next.prev = node.prev;
    else this.tail = node.prev;

    node.prev = null;
    node.next = null;
  }

  private moveToFront(node: LruNode<K, V>): void {
    if (this.head === node) return;
    this.removeNode(node);
    this.insertFront(node);
  }
}
