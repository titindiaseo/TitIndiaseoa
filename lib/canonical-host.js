/**
 * One address for search engines.
 *
 * Pages, canonical tags and sitemaps are built from the address a request
 * came in on, so the same site on www.titindia.com or *.vercel.app would
 * declare itself the original there and become a duplicate copy. In
 * production every request on another host is sent permanently (301) to the
 * same path on BASE_URL's host.
 *
 *  - Vercel preview deployments (VERCEL_ENV=preview) are not redirected, so
 *    they stay testable; they are marked noindex instead.
 *  - ALLOW_OTHER_HOSTS=1 does the same in production: use it while testing on
 *    the *.vercel.app link before titindia.com points to Vercel, then remove it.
 *  - Nothing changes when BASE_URL is missing or points to localhost.
 */
function canonicalHost({ baseUrl = process.env.BASE_URL, env = process.env } = {}) {
  let target = null;
  try { target = new URL(baseUrl); } catch (_) { target = null; }
  const prod = env.NODE_ENV === 'production';
  const local = !target || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(target.hostname);
  if (!prod || local) return (req, res, next) => next();

  const origin = `${target.protocol}//${target.host}`;
  const allowOthers = env.VERCEL_ENV === 'preview' || /^(1|true|yes)$/i.test(env.ALLOW_OTHER_HOSTS || '');

  return (req, res, next) => {
    const host = String(req.get('host') || '').toLowerCase();
    if (!host || host === target.host.toLowerCase()) return next();
    if (allowOthers) {
      res.set('X-Robots-Tag', 'noindex, nofollow');
      return next();
    }
    // GET/HEAD: permanent redirect. Other methods: 308 keeps the method and body.
    const code = req.method === 'GET' || req.method === 'HEAD' ? 301 : 308;
    return res.redirect(code, origin + req.originalUrl);
  };
}

module.exports = { canonicalHost };
