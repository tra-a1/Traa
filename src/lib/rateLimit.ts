// Small in-memory sliding-window limiter. Per serverless instance only —
// good enough to stop naive brute force; not a replacement for a distributed store.
export interface LimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

export function createLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  const maxKeys = 5000;

  return function check(key: string): LimitResult {
    const now = Date.now();
    const cutoff = now - windowMs;
    let stamps = hits.get(key);
    if (!stamps) {
      if (hits.size >= maxKeys) hits.clear();
      stamps = [];
      hits.set(key, stamps);
    }
    while (stamps.length > 0 && stamps[0] <= cutoff) stamps.shift();
    if (stamps.length >= limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((stamps[0] + windowMs - now) / 1000)
      );
      return { ok: false, retryAfterSeconds };
    }
    stamps.push(now);
    return { ok: true, retryAfterSeconds: 0 };
  };
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
