// Cloudflare Pages Functions middleware for every /api/* route.
//
// Best-effort rate limit: each client IP may make LIMIT requests per WINDOW_MS
// to the API tools. Counts are kept in the memory of the Worker instance that
// handles the request, so they are not shared between Cloudflare locations or
// instances and reset when an instance is recycled. It slows down a single
// client hammering the tools; it is not a guarantee. The Cloudflare WAF rate
// limiting rule (one is included on the Free plan) is the stronger control.

const LIMIT = 20;
const WINDOW_MS = 60_000;
const MAX_TRACKED = 5_000;

const hits = new Map(); // ip -> { count, resetAt }

function prune(now) {
  for (const [ip, entry] of hits) {
    if (entry.resetAt <= now) hits.delete(ip);
  }
  // Still too many distinct clients: drop the oldest entries (Map keeps insertion order).
  while (hits.size > MAX_TRACKED) hits.delete(hits.keys().next().value);
}

export async function onRequest(context) {
  const ip = context.request.headers.get('cf-connecting-ip');
  if (!ip) return context.next();

  const now = Date.now();
  if (hits.size > MAX_TRACKED) prune(now);

  let entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(ip, entry);
  }
  entry.count += 1;

  if (entry.count > LIMIT) {
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return new Response(
      JSON.stringify({ error: `Too many lookups from your connection. Please wait ${retryAfter} seconds and try again.` }),
      {
        status: 429,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'x-content-type-options': 'nosniff',
          'cache-control': 'no-store',
          'retry-after': String(retryAfter),
        },
      },
    );
  }

  return context.next();
}
