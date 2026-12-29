// Woodshed on Cloudflare: serves the app, and keeps one person's practice progress in D1.
// The first device to turn on sync claims the store with a random code. Only a hash of the code is kept.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const num = (x, max) => (typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(max, x)) : 0);
const entries = (o, re, cap) => (isObj(o) ? Object.entries(o).filter(([k]) => re.test(k)).slice(0, cap) : []);
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const DAY = /^20\d\d-\d\d-\d\d$/, LES = /^L\d-\d$/, KEY = /^[^\u0000-\u001f]{1,120}$/;

// Every rule here gives the same answer whatever order devices sync in.
export function merge(a, b, now) {
  const o = { done: {}, best: {}, devs: {}, songs: {}, top: 0, maxS: 0, scales: 0, rec: 0 };
  for (const d of [a, b]) {
    if (!isObj(d)) continue;
    for (const [k, v] of entries(d.done, LES, 60)) { const c = o.done[k] || { s: 0, p: 0 }; o.done[k] = { s: Math.max(c.s, num(v?.s, 3)), p: Math.max(c.p, num(v?.p, 100)) }; }
    for (const [k, v] of entries(d.best, KEY, 300)) if (k !== '__proto__') o.best[k] = Math.max(o.best[k] || 0, num(v, 100));
    for (const [dev, days] of entries(d.devs, /^[a-z0-9]{6,20}$/, 20)) { const t = (o.devs[dev] ??= {}); for (const [k, v] of entries(days, DAY, 1500)) t[k] = Math.max(t[k] || 0, num(v, 86400)); }
    for (const [k, v] of entries(d.songs, KEY, 200)) {
      if (k === '__proto__' || !isObj(v)) continue;
      const u = num(v.u, now + 60000), cur = o.songs[k], s = v.del ? { u, del: 1 } : isObj(v.song) ? { u, song: v.song } : null;
      if (s && (!cur || u > cur.u || (u === cur.u && JSON.stringify(s) > JSON.stringify(cur)))) o.songs[k] = s;
    }
    for (const k of ['top', 'maxS', 'scales', 'rec']) o[k] = Math.max(o[k], num(d[k], k === 'top' ? 100 : 100000));
  }
  return o;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const row = () => env.DB.prepare('SELECT code, doc, v FROM store WHERE id=1').first();
    try {
      if (url.pathname === '/api/ping') return json({ ok: 1, claimed: !!(await row()) });
      if (req.method !== 'POST') return json({ error: 'method' }, 405);
      const origin = req.headers.get('origin');
      if (origin && origin !== url.origin) return json({ error: 'origin' }, 403);
      if (url.pathname === '/api/claim') {
        if (await row()) return json({ error: 'claimed' }, 409);
        const A = 'ABCDEFGHJKMNPQRSTVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(64));
        const code = [...r].filter(x => x < 240).slice(0, 20).map(x => A[x % 30]).join('');
        if (code.length < 20) return json({ error: 'retry' }, 503);
        const w = await env.DB.prepare('INSERT INTO store (id, code, doc, v) VALUES (1, ?, ?, 1) ON CONFLICT(id) DO NOTHING').bind(await hash(code), '{}').run();
        return w.meta.changes ? json({ code }) : json({ error: 'claimed' }, 409);
      }
      if (url.pathname === '/api/sync') {
        const text = await req.text();
        if (text.length > 900000) return json({ error: 'size' }, 413);
        const body = JSON.parse(text), h = await hash(String(body.code || ''));
        for (let i = 0; i < 5; i++) {
          const r = await row();
          if (!r || r.code !== h) return json({ error: 'code' }, 401);
          const doc = merge(JSON.parse(r.doc), body.doc, Date.now()), out = JSON.stringify(doc);
          if (out.length > 1500000) return json({ error: 'size' }, 413);
          if (out === r.doc) return json({ doc });
          const w = await env.DB.prepare('UPDATE store SET doc=?, v=v+1, updated=CURRENT_TIMESTAMP WHERE id=1 AND v=?').bind(out, r.v).run();
          if (w.meta.changes) return json({ doc });
        }
        return json({ error: 'busy' }, 503);
      }
      return json({ error: 'not found' }, 404);
    } catch (e) { return json({ error: e instanceof SyntaxError ? 'bad request' : 'server' }, e instanceof SyntaxError ? 400 : 500); }
  }
};
