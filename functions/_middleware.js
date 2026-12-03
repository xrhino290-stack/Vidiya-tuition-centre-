// Vidya Tuition Centre - server-side security (Cloudflare Pages Functions)
// Bindings needed: D1 = DB, R2 = FILES. Secrets: SITE_PASSWORD, ADMIN_PASSWORD, SESSION_SECRET.
const enc = new TextEncoder();
const COOKIE = 'vtc_s';
const USER_TTL = 7 * 864e5, ADMIN_TTL = 8 * 36e5;
const MAX_UPLOAD = 100 * 1024 * 1024;
const KEY_RE = /^(free|paid)\/[a-z0-9][a-z0-9\/_.-]{0,150}$/i;
const TYPES = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', txt: 'text/plain; charset=utf-8' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-src https://www.youtube-nocookie.com; connect-src 'self' https://api.emailjs.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hkey = (secret) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function sign(payload, secret) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  return body + '.' + b64u(await crypto.subtle.sign('HMAC', await hkey(secret), enc.encode(body)));
}
async function verify(tok, secret) {
  if (!tok) return null;
  const [body, sig] = tok.split('.');
  if (!body || !sig) return null;
  try {
    if (!(await crypto.subtle.verify('HMAC', await hkey(secret), unb64u(sig), enc.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64u(body)));
    return p.e > Date.now() ? p : null;
  } catch { return null; }
}
async function safeEq(a, b, secret) { // constant-time compare via HMAC digests
  const k = await hkey(secret);
  const [x, y] = await Promise.all([crypto.subtle.sign('HMAC', k, enc.encode(String(a))), crypto.subtle.sign('HMAC', k, enc.encode(String(b)))]);
  const A = new Uint8Array(x), B = new Uint8Array(y); let d = 0;
  for (let i = 0; i < A.length; i++) d |= A[i] ^ B[i];
  return d === 0;
}
const getCookie = (req, n) => ((req.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + n + '=([^;]*)')) || [])[1];
const cookieHdr = (v, maxAgeSec) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSec}`;

function secure(res) {
  const r = new Response(res.body, res);
  r.headers.set('Content-Security-Policy', CSP);
  r.headers.set('X-Content-Type-Options', 'nosniff');
  r.headers.set('X-Frame-Options', 'DENY');
  r.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  r.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  r.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  r.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  return r;
}
const json = (o, status = 200, extra = {}) => secure(new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } }));

function loginPage() {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Vidya Tuition Centre - Login</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif;background:linear-gradient(160deg,#12294A,#1B3A63);color:#EEF2F6}
.c{width:100%;max-width:380px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:20px;padding:28px 22px;text-align:center}
h1{font-size:21px;margin:0 0 6px}p{margin:0 0 18px;font-size:13.5px;opacity:.8}
input[type=password]{width:100%;padding:14px;border-radius:12px;border:1.5px solid rgba(255,255,255,.28);background:rgba(10,20,36,.45);color:#fff;font-size:16px;outline:none}
input[type=password]:focus{border-color:#E7A23C}label{display:block;margin:12px 0;font-size:13px;text-align:left}
button{width:100%;padding:14px;border:0;border-radius:12px;background:#E7A23C;color:#1b1b1b;font-weight:700;font-size:15px;cursor:pointer}button:disabled{opacity:.6}
#m{min-height:20px;margin-top:12px;font-size:13px;color:#FFB4A8}</style></head><body><div class="c"><h1>Vidya Tuition Centre</h1><p>This website is private. Enter the password to continue.</p>
<input type="password" id="p" placeholder="Enter password" autocomplete="current-password" autocapitalize="none" autofocus>
<label><input type="checkbox" id="a"> I am the admin</label><button id="b">Unlock website</button><div id="m" role="alert"></div></div>
<script>const $=i=>document.getElementById(i);async function go(){const b=$('b');b.disabled=true;try{const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:$('p').value,admin:$('a').checked})});const d=await r.json().catch(()=>({}));if(r.ok){location.reload();return}$('m').textContent=d.error||'Login failed'}catch(e){$('m').textContent='Network error'}b.disabled=false}
$('b').onclick=go;$('p').onkeydown=e=>{if(e.key==='Enter')go()}</script></body></html>`;
}

async function login(request, env) {
  let body; try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown', now = Date.now();
  if (env.DB) {
    const row = await env.DB.prepare('SELECT n, until FROM attempts WHERE ip = ?').bind(ip).first();
    if (row && row.until > now) return json({ error: 'Too many attempts. Try again in ' + Math.ceil((row.until - now) / 60000) + ' min.' }, 429);
  }
  const admin = body.admin === true;
  const given = String(body.password || '').trim();
  const ok = given !== '' && (admin
    ? await safeEq(given, String(env.ADMIN_PASSWORD).trim(), env.SESSION_SECRET)
    : await safeEq(given.toLowerCase(), String(env.SITE_PASSWORD).trim().toLowerCase(), env.SESSION_SECRET));
  if (!ok) {
    if (env.DB) {
      const row = await env.DB.prepare('SELECT n FROM attempts WHERE ip = ?').bind(ip).first();
      const n = (row ? row.n : 0) + 1, until = n >= 5 ? now + 15 * 60000 : 0;
      await env.DB.prepare('INSERT INTO attempts (ip, n, until) VALUES (?1, ?2, ?3) ON CONFLICT(ip) DO UPDATE SET n = ?2, until = ?3').bind(ip, until ? 0 : n, until).run();
    }
    await new Promise((r) => setTimeout(r, 400));
    return json({ error: 'Wrong password' }, 401);
  }
  if (env.DB) await env.DB.prepare('DELETE FROM attempts WHERE ip = ?').bind(ip).run();
  const ttl = admin ? ADMIN_TTL : USER_TTL;
  const tok = await sign({ r: admin ? 'admin' : 'user', p: admin ? 1 : 0, e: now + ttl }, env.SESSION_SECRET);
  return json({ ok: true }, 200, { 'Set-Cookie': cookieHdr(tok, Math.floor(ttl / 1000)) });
}

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url), p = url.pathname, m = request.method;
  if (!env.SESSION_SECRET || !env.SITE_PASSWORD || !env.ADMIN_PASSWORD) return secure(new Response('Server is not configured', { status: 500 }));
  if (m !== 'GET' && m !== 'HEAD') {
    const o = request.headers.get('Origin');
    if (!o || o !== url.origin) return json({ error: 'Bad origin' }, 403);
  }
  if (p === '/api/login' && m === 'POST') return login(request, env);

  const sess = await verify(getCookie(request, COOKIE), env.SESSION_SECRET);
  if (!sess) {
    if (p.startsWith('/api/')) return json({ error: 'Login required' }, 401);
    return secure(new Response(loginPage(), { status: 401, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } }));
  }
  const isAdmin = sess.r === 'admin';

  if (p === '/api/logout' && m === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': cookieHdr('', 0) });
  if (p === '/api/me') return json({ role: sess.r, paid: !!sess.p });

  if (p === '/api/redeem' && m === 'POST') {
    let b; try { b = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
    const code = String(b.code || '').trim().toUpperCase();
    if (!env.DB || !/^[A-Z0-9]{6,16}$/.test(code)) return json({ error: 'Invalid code' }, 400);
    const row = await env.DB.prepare('SELECT days FROM codes WHERE code = ? AND used = 0').bind(code).first();
    if (!row) return json({ error: 'Invalid or already used code' }, 400);
    await env.DB.prepare('UPDATE codes SET used = 1 WHERE code = ?').bind(code).run();
    const ttl = row.days * 864e5;
    const tok = await sign({ r: sess.r, p: 1, e: Date.now() + ttl }, env.SESSION_SECRET);
    return json({ ok: true, days: row.days }, 200, { 'Set-Cookie': cookieHdr(tok, Math.floor(ttl / 1000)) });
  }

  if (p === '/api/file' && m === 'GET') {
    const key = url.searchParams.get('key') || '';
    if (!KEY_RE.test(key) || key.includes('..')) return json({ error: 'Bad key' }, 400);
    if (key.toLowerCase().startsWith('paid/') && !sess.p && !isAdmin) return json({ error: 'Payment required' }, 402);
    const obj = await env.FILES.get(key);
    if (!obj) return json({ error: 'Not found' }, 404);
    const ext = key.split('.').pop().toLowerCase();
    return secure(new Response(obj.body, { headers: { 'content-type': TYPES[ext] || 'application/octet-stream', 'content-disposition': 'inline', 'cache-control': 'private, no-store' } }));
  }

  if (p.startsWith('/api/admin/') || p === '/admin' || p === '/admin.html') {
    if (!isAdmin) return p.startsWith('/api/') ? json({ error: 'Admin only' }, 403) : secure(Response.redirect(url.origin + '/', 302));
    if (p === '/api/admin/list' && m === 'GET') {
      const l = await env.FILES.list({ limit: 500 });
      return json({ files: l.objects.map((o) => ({ key: o.key, size: o.size })) });
    }
    if (p === '/api/admin/upload' && m === 'PUT') {
      const key = url.searchParams.get('key') || '', ext = key.split('.').pop().toLowerCase();
      if (!KEY_RE.test(key) || key.includes('..') || !TYPES[ext]) return json({ error: 'Bad key or file type (use free/ or paid/ folder; pdf, png, jpg, webp, mp4, txt)' }, 400);
      const len = Number(request.headers.get('content-length') || 0);
      if (!len || len > MAX_UPLOAD) return json({ error: 'File missing or larger than 100 MB' }, 413);
      await env.FILES.put(key, request.body, { httpMetadata: { contentType: TYPES[ext] } });
      return json({ ok: true, key });
    }
    if (p === '/api/admin/file' && m === 'DELETE') {
      const key = url.searchParams.get('key') || '';
      if (!KEY_RE.test(key) || key.includes('..')) return json({ error: 'Bad key' }, 400);
      await env.FILES.delete(key);
      return json({ ok: true });
    }
    if (p === '/api/admin/code' && m === 'POST') {
      let b = {}; try { b = await request.json(); } catch {}
      const days = Math.min(Math.max(parseInt(b.days, 10) || 365, 1), 800);
      const a = crypto.getRandomValues(new Uint8Array(8)), cs = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const code = Array.from(a, (x) => cs[x % cs.length]).join('');
      await env.DB.prepare('INSERT INTO codes (code, days, used) VALUES (?, ?, 0)').bind(code, days).run();
      return json({ code, days });
    }
    if (p === '/admin') return secure(Response.redirect(url.origin + '/admin.html', 302));
  }
  return secure(await next());
}
  
