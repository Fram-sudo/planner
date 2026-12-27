// Un faux MEGA, en mémoire, pour tester la synchro sans compte ni internet. Il parle le même protocole que le vrai.
//   compte : essai@planner.test / motdepasse    code2 : 123456 si CODE2=1
import { createServer } from 'node:http';
import { createCipheriv, generateKeyPairSync, pbkdf2Sync, randomBytes } from 'node:crypto';
const e64 = b => Buffer.from(b).toString('base64url'), port = +process.env.PORT || 8041, hote = 'https://gfs1.userstorage.mega.co.nz';
const aes = (k, d) => { const c = createCipheriv('aes-128-ecb', k, null); c.setAutoPadding(false); return Buffer.concat([c.update(d), c.final()]); };
const G = b => BigInt('0x' + Buffer.from(b).toString('hex')), oct = n => { let h = n.toString(16); if (h.length % 2) h = '0' + h; return Buffer.from(h, 'hex'); }, mpi = n => { const b = oct(n), t = Buffer.alloc(2); t.writeUInt16BE(n.toString(2).length); return Buffer.concat([t, b]); };
const puis = (b, e, m) => { let r = 1n; b %= m; while (e) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }, inv = (a, m) => { let [x, y, u, v] = [a % m, m, 1n, 0n]; while (x > 1n) { const q = x / y;[x, y] = [y, x % y];[u, v] = [v, u - q * v]; } return (u % m + m) % m; };
const j = generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ format: 'jwk' }), I = x => G(Buffer.from(j[x], 'base64url')), p = I('p'), q = I('q'), n = I('n');
const sel = randomBytes(16), maitre = randomBytes(16), mdp = pbkdf2Sync('motdepasse', sel, 100000, 32, 'sha512');
let priv = Buffer.concat([mpi(p), mpi(q), mpi(I('d')), mpi(inv(p, q))]); priv = Buffer.concat([priv, Buffer.alloc((16 - priv.length % 16) % 16)]);
const sessions = new Set(), noeuds = new Map(), envois = new Map(), corps = new Map(); let num = 0, defi = process.env.DEFI === '1';
let perdus = new Set(); // /perdu : ces fichiers sont dans la liste mais MEGA ne les trouve plus
const stat = { lectures: 0, ecritures: 0, demandes: 0 };
for (const [h, t] of [['RACINE00', 2], ['BOITE000', 3], ['CORBEILL', 4]]) noeuds.set(h, { h, t, a: '', k: '', u: 'UTILISATEUR', ts: 1, p: '' });
// comme le vrai MEGA : la liste des fichiers est une photo ancienne, avec un repère (sn). Ce qui a changé depuis se demande à part, sur /sc
let photo = null; const suite = [], fige = () => { photo = { f: JSON.stringify([...noeuds.values()]), sn: suite.length }; };
const cmd = {
  us0: () => ({ v: 2, s: e64(sel) }),
  us(c) { if (c.user !== 'essai@planner.test' || c.uh !== e64(mdp.subarray(16))) return -9; if (process.env.CODE2 === '1') { if (!c.mfa) return -26; if (c.mfa !== '123456') return -5; }
    const s = randomBytes(43); s[0] = 1 + s[0] % 100; sessions.add(e64(s)); return { k: e64(aes(mdp.subarray(0, 16), maitre)), privk: e64(aes(maitre, priv)), csid: e64(mpi(puis(G(Buffer.concat([s, Buffer.alloc(84, 7)])), I('e'), n))), u: 'UTILISATEUR' }; },
  ug: () => ({ u: 'UTILISATEUR', name: 'Essai' }), f: () => { if (!photo) fige(); return { f: JSON.parse(photo.f), ok: [], sn: 'S' + photo.sn }; },
  p(c) { const l = c.n.map(x => { const h = 'N' + String(++num).padStart(7, '0'), m = envois.get(x.h); if (x.t === 0 && !m) return null; const o = { h, t: x.t, a: x.a, k: 'UTILISATEUR:' + x.k, p: c.t, ts: Math.floor(Date.now() / 1000), u: 'UTILISATEUR', ...(m ? { s: m.length } : {}) }; if (m) { corps.set(h, m); stat.ecritures++; } noeuds.set(h, o); suite.push({ a: 't', t: { f: [o] } }); return o; }); return l.includes(null) ? -9 : { f: l }; },
  u: c => ({ p: hote + '/ul/' + c.s + '/' + ++num }), g: c => corps.has(c.n) && !perdus.has(c.n) ? { g: hote + '/dl/' + c.n, s: corps.get(c.n).length, at: noeuds.get(c.n).a } : -9,
  a(c) { const o = noeuds.get(c.n); noeuds.set(c.n, { ...o, a: c.at }); suite.push({ a: 'u', n: c.n, at: c.at, ts: o.ts }); return 0; },
  d(c) { if (!noeuds.has(c.n)) return -9; suite.push({ a: 'd', n: c.n }); noeuds.delete(c.n); corps.delete(c.n); return 0; }, sml: (c, s) => { sessions.delete(s); return 0; },
};
const partiel = new Map();
createServer(async (r, s) => {
  const C = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': '*' }, u = new URL(r.url, 'http://x'); if (r.method === 'OPTIONS') return s.writeHead(200, C).end();
  const m = []; for await (const x of r) m.push(x); const b = Buffer.concat(m);
  if (u.pathname === '/cs') { stat.demandes++; if (defi && !r.headers['x-hashcash']) return s.writeHead(402, { ...C, 'x-hashcash': '1:255:0:' + e64(randomBytes(48)) }).end(); defi = false;
    const c = JSON.parse(b)[0], sid = u.searchParams.get('sid'); return s.writeHead(200, { ...C, 'content-type': 'application/json' }).end(JSON.stringify([/^us0?$/.test(c.a) ? cmd[c.a](c) : !sessions.has(sid) ? -15 : cmd[c.a] ? cmd[c.a](c, sid) : -2])); }
  if (u.pathname === '/sc') { const k = +u.searchParams.get('sn').slice(1), a = suite.slice(k, k + 8); return s.writeHead(200, { ...C, 'content-type': 'application/json' }).end(JSON.stringify(!sessions.has(u.searchParams.get('sid')) ? -15 : a.length ? { a, ir: k + 8 < suite.length ? 1 : 0, sn: 'S' + (k + a.length) } : { w: hote + '/attente' })); }
  let x; if (x = /^\/ul\/(\d+)\/(\d+)\/(\d+)/.exec(u.pathname)) { const l = partiel.get(x[2]) || Buffer.alloc(+x[1]); b.copy(l, +x[3]); partiel.set(x[2], l); const fini = +x[3] + b.length >= +x[1]; let t = ''; if (fini) { t = randomBytes(27); envois.set(e64(t), l); } return s.writeHead(200, C).end(t); }
  if (x = /^\/dl\/(\w+)\/(\d+)-(\d+)/.exec(u.pathname)) { stat.lectures++; const f = corps.get(x[1]); return f ? s.writeHead(200, C).end(f.subarray(+x[2], +x[3] + 1)) : s.writeHead(404, C).end(); }
  if (u.pathname === '/expire') sessions.clear(); if (u.pathname === '/photo') fige(); if (u.pathname === '/perdu') perdus = new Set(corps.keys()); s.writeHead(200, C).end(JSON.stringify({ ...stat, noeuds: [...noeuds.values()].filter(o => o.t < 2).length }));
}).listen(port, '127.0.0.1', () => console.log('faux MEGA', port));
