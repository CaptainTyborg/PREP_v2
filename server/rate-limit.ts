/** Small in-memory limiter. Enough for one server instance. */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  const current = (key: string) => {
    const entry = hits.get(key);
    return entry && entry.resetAt > Date.now() ? entry : undefined;
  };

  setInterval(() => {
    hits.forEach((_, key) => { if (!current(key)) hits.delete(key); });
  }, windowMs).unref();

  return {
    isBlocked: (key: string) => (current(key)?.count ?? 0) >= max,
    hit: (key: string) => {
      const entry = current(key);
      if (entry) entry.count += 1;
      else hits.set(key, { count: 1, resetAt: Date.now() + windowMs });
    },
    reset: (key: string) => { hits.delete(key); },
  };
}
