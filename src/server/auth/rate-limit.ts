// Fixed-window limiter kept in memory.
// shortcut: per-process state, resets on restart and isn't shared between replicas; move to Postgres if the app scales out.
const hits = new Map<string, { n: number; until: number }>();

/** Counts one attempt for `key`; returns false once `max` attempts happened inside `windowMs`. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()) {
  const h = hits.get(key);
  if (!h || h.until <= now) {
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
    hits.set(key, { n: 1, until: now + windowMs });
    return true;
  }
  return ++h.n <= max;
}
