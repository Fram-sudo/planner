/* Le décor animé. peintre.js prépare les images dans un worker, la carte graphique les anime ici, à la vitesse de l'écran.
   Sans WebGL, le décor reste affiché, seuls les pétales bougent. */
function Decor(cv, mk) {
  const cl = x => Math.max(0, Math.min(1, x)), rv = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
  const CAL = ['ciel', 'nuages', 'terre', 'reflet', 'rive', 'feu', 'arbre'];
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', FS = `precision highp float;
uniform sampler2D uC,uN,uT,uR,uB,uF,uA,uZ;uniform vec2 R,uO,uX,uL,uNu;uniform float px,wy,t,r,ga,vi,gu,Sz,feu,br,ec,nf,BW,pl;uniform vec4 uW;uniform vec3 D,Ha;
float bru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uZ,(i+f+.5)/64.).r;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*px-gl_FragCoord.y)/px,u=p/R;vec3 c;float RH=R.y-wy;
if(p.y<wy){c=texture2D(uC,u).rgb;float d=length(p-uX)/(r*5.);c+=Ha*ga*(.09+.04*sin(t*.6))*max(0.,1.-d)*max(0.,1.-d)*2.;
vec4 n=texture2D(uN,vec2(p.x/BW-uNu.x,clamp(p.y/wy,.01,.99)*.5));c=c*(1.-n.a)+n.rgb;n=texture2D(uN,vec2(p.x/BW-uNu.y,.5+clamp(p.y/wy,.01,.99)*.5));c=c*(1.-n.a)+n.rgb;c+=vec3(1.,.91,.93)*ec;
n=texture2D(uT,u);c=c*(1.-n.a)+n.rgb;
float m=bru(vec2(p.x*.006-uW.x,p.y*.02))*.65+bru(vec2(p.x*.017-uW.y,p.y*.045+7.))*.35;c=mix(c,D,smoothstep(.3,.95,m)*exp(-pow((wy-p.y)/(R.y*.075),2.))*(.55+br*.4-nf*.12));}
else{float d=p.y-wy,k=d/RH;vec2 g=vec2((p.x-R.x*.5)*.021/(k+.12),7./(k+.12));
float n=bru(g+uW.xy)*.6+bru(g*2.1+vec2(-uW.y,uW.x))*.4-.5;vec2 o=vec2(n*(1.5+k*20.),n*(.8+k*11.))*(1.+vi);
c=texture2D(uR,vec2((p.x+20.+o.x)/(R.x+40.),clamp((d+o.y)/RH,.002,.998))).rgb;c+=D*smoothstep(.12,.42,n)*(.05+.13*k);
float z=(p.x-uX.x)/(r*(.45+1.9*k));c+=Ha*exp(-z*z)*smoothstep(-.02,.3,n+.07*sin(t*1.3+d))*ga*(.62-.3*k);
c=mix(c,D,exp(-k*16.)*.22*(1.-nf*.4));}
vec4 b=texture2D(uB,u);c=c*(1.-b.a)+b.rgb;
vec2 q=(p-uO)/Sz;if(q.x>-.02&&q.x<1.06&&q.y>-.02&&q.y<1.){float h=clamp((.83-q.y)/.72,0.,1.),b2=h*h*(1.4-.4*h),e=abs(q.x-.52);vec2 w;
w.x=b2*(sin(t*.75+h*1.3)*.0068*(.7+vi*1.6)+sin(t*1.9+h*4.)*.0019*(.6+vi*2.)+gu*.02);
w.x+=h*(sin(t*1.7+q.x*9.+q.y*7.)*.0017+sin(t*4.3+q.x*43.+q.y*37.)*.0006)*(.7+vi+gu*2.);w.y=e*h*(sin(t*1.1+q.x*6.)*.006+sin(t*2.3+q.x*21.)*.0016)*(.6+vi+gu*2.);
vec2 s=(q-w)/vec2(1.04,1.);if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){vec4 a=texture2D(uA,s);c=c*(1.-a.a)+a.rgb;}}
vec4 f=texture2D(uF,u);c+=f.rgb*feu;float l=length(p-uL)/Sz;c+=vec3(1.,.5,.2)*feu*(.2*exp(-l*l*150.)+.085*exp(-l*l*14.));
c=mix(c,D*.75,br*.2);c+=(bru(gl_FragCoord.xy*.73)-.5)/200.;gl_FragColor=vec4(c,1.);}`;
  const VP = 'attribute vec2 a;attribute vec2 b;attribute vec4 c;attribute float d;uniform vec2 R;varying vec2 u;varying vec4 k;varying float y;void main(){u=b;k=c;y=d;gl_Position=vec4(a.x/R.x*2.-1.,1.-a.y/R.y*2.,0.,1.);}';
  const FP = `precision mediump float;uniform sampler2D uP;varying vec2 u;varying vec4 k;varying float y;
void main(){if(y<7.5){vec4 c=texture2D(uP,vec2((y+clamp(u.x,.01,.99))/8.,u.y));gl_FragColor=vec4(c.rgb*k.rgb,c.a)*k.a;return;}
vec2 p=u*2.-1.;float d=length(p),a;if(y<8.5){a=max(0.,1.-d);a=a*a*k.a;gl_FragColor=vec4(k.rgb*a,0.);return;}
if(y<9.5)a=smoothstep(1.,.55,d);else if(y<10.5)a=(1.-abs(p.x))*u.y*.9;else a=smoothstep(.72,.86,d)*smoothstep(1.,.88,d);a*=k.a;gl_FragColor=vec4(k.rgb*a,a);}`;
  // ---- ce qui vole : un seul lot envoyé d'un coup à la carte graphique
  const MAXI = 1100, V = new Float32Array(MAXI * 36); let nq = 0;
  function quad(x, y, ax, ay, bx, by, type, r, g, b, a, pen = 0) { if (nq >= MAXI || a <= .003) return; let i = nq++ * 36; for (let j = 0; j < 4; j++) { const s = j === 1 || j === 2 ? 1 : -1, z = j > 1 ? 1 : -1; V[i++] = x + ax * s + bx * z + (z < 0 ? pen : 0); V[i++] = y + ay * s + by * z; V[i++] = (s + 1) / 2; V[i++] = (z + 1) / 2; V[i++] = r; V[i++] = g; V[i++] = b; V[i++] = a; V[i++] = type; } }
  const halo = (x, y, r, c, a) => quad(x, y, r, 0, 0, r, 8, c[0], c[1], c[2], a);
  let gl = null, P1, P2, B1, B2, IX, TX = {}, NZ, ctx2 = null, morts = false;
  function prog(vs, fs, at) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
  function texture(img, o = {}) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 8); gl.bindTexture(gl.TEXTURE_2D, t); if (o.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, o.data); else { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.data ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t; }
  function monte() {
    P1 = prog(VS, FS, ['a']); P2 = prog(VP, FP, ['a', 'b', 'c', 'd']); B1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); B2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B2); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW);
    const I = new Uint16Array(MAXI * 6); for (let i = 0; i < MAXI; i++) I.set([0, 1, 2, 0, 2, 3].map(x => x + i * 4), i * 6); IX = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, IX); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    const z = new Uint8Array(4096); for (let i = 0; i < 4096; i++) z[i] = rnd() * 255; NZ = texture(null, { data: z, rep: 1 }); gl.disable(gl.DEPTH_TEST);
  }
  try { gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'default' }); if (gl) monte(); } catch (e) { console.warn('décor', e); if (gl) { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; } gl = null; }
  if (gl) { cv.addEventListener('webglcontextlost', e => { e.preventDefault(); morts = true; S = null; TX = {}; }); cv.addEventListener('webglcontextrestored', () => { morts = false; monte(); if (E) demande(E, true); }); } else ctx2 = cv.getContext('2d');
  // ---- le peintre, à côté si possible
  let S = null, E = null, W = 0, H = 0, K = 1, Kr = 0, Eb = null, born = -99, T = 0, lot = {}, file = [], occupe = false, suite = null, w = null, ici = null, numero = 0, pretOk; const pret = new Promise(r => pretOk = r), api = {};
  const recu = (nom, b) => { if (morts) return; if (gl) file.push(() => { if (morts) return; if (lot[nom]) gl.deleteTexture(lot[nom]); lot[nom] = texture(b, { rep: nom === 'nuages', mip: nom === 'petits' }); if (b.close) b.close(); }); else lot[nom] = b; };
  const fini = s => { const e = Eb; file.push(() => { if (morts) return; for (const k in lot) { if (gl && TX[k]) gl.deleteTexture(TX[k]); TX[k] = lot[k]; } lot = {}; const n0 = E && S ? E.n : -1; E = e; S = s; W = s.W; H = s.H; K = s.K; if (n0 >= 0 && e.n === n0 + 1) born = T; occupe = false; if (suite) { const [x, y] = suite; suite = null; demande(x, y); } pretOk(); if (api.apres) api.apres(); }); vide(); };
  const script = f => new Promise((ok, non) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = non; document.head.append(s); });
  async function surPlace() { if (!ici) { if (!self.ART) await script('art.js'); if (!self.Peintre) await script('peintre.js'); ici = Peintre(mk, async (nom, c, garde) => { let b = c; if (garde && gl) { b = mk.canvas(c.width, c.height); b.getContext('2d').drawImage(c, 0, 0); } recu(nom, b); await new Promise(r => setTimeout(r, 0)); }); } return ici; }
  function repli() { w = null; surPlace().then(p => p(Eb, true)).then(fini).catch(e => console.error('décor', e)); }
  function demande(e, tout) { if (occupe) { suite = [e, tout || (suite && suite[1])]; return; } occupe = true; Eb = e; const id = ++numero; if (w) w.postMessage({ id, e, tout }); else surPlace().then(p => p(e, tout)).then(fini).catch(x => { occupe = false; console.error('décor', x); }); }
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined') try { w = new Worker('peintre.js'); let parle = false; w.onmessage = m => { parle = true; const d = m.data; if (d.id !== numero) return; if (d.erreur) { console.warn('décor', d.erreur); w.terminate(); file = []; lot = {}; repli(); } else if (d.S) fini(d.S); else recu(d.nom, d.b); }; w.onerror = e => { if (e.preventDefault) e.preventDefault(); if (w && !parle) { w = null; if (occupe) repli(); } }; } catch { w = null; }
  // un envoi par image, pour ne pas faire sauter l'animation ; si rien ne tourne, tout d'un coup
  let bat = 0; function vide() { setTimeout(() => { if (performance.now() - bat > 250) while (file.length) file.shift()(); }, 300); if (!S) while (file.length) file.shift()(); }
  let cle = ''; function set(e) { const k = JSON.stringify(e); if (k === cle) return; cle = k; demande(e); }
  // ---- l'air
  const fall = Array.from({ length: 90 }, () => ({ a: rnd(), b: rnd(), v: R(.7, 1.3), ph: R(0, 6.3), sp: R(1.2, 2.8), s: R(.55, 1.15), c: Math.floor(R(0, 3)) })), drops = Array.from({ length: 420 }, () => [rnd(), rnd(), R(.5, 1), R(0, 6.3)]);
  const petale = (X, Y, rot, sx, s, c, a, om) => { const h = 6.6 * s, l = 6.6 * s * sx, co = Math.cos(rot), si = Math.sin(rot), q = om * (.8 + .2 * Math.abs(sx)); quad(X, Y, co * l, si * l, -si * h, co * h, c, q, q, q, a); };
  const gust = t => Math.pow(Math.max(0, Math.sin(t * .31) * .6 + Math.sin(t * .13 + 1) * .5), 2);
  let wd = 0, lt = 0, dn1 = 0, dn2 = .4, ox = 0, oy = 0; const bl = [1, 1, 1], F1 = [1, .77, .42], F2 = [1, .62, .71];
  function air(t, vi, gu) {
    nq = 0; const { nf, wy, RH, Sz, X0, Y0 } = S, m = E.m, om = 1 - nf * .3; let i;
    if (S.st > .05) for (const s of S.etoiles) { const a = Math.max(0, Math.sin(t * (.8 + s[3]) + s[4])), dx = (s[0] - S.tx) / (Sz * .5), dy = (s[1] - (Y0 + Sz * .36)) / (Sz * .36); if (dx * dx + dy * dy > 1.1 && s[1] < wy * .4) halo(s[0], s[1], 2 + s[2] * 2.4, bl, S.st * a * a * 1.1 * cl(1.2 - s[1] / wy * 1.2)); }
    const q = (t % 17) / .8; if (S.st > .05 && q < 1 && m.c < .6) { const k = Math.floor(t / 17), x = W * (.2 + (k * .37) % .4) + q * W * .2, y = H * (.05 + (k * .23) % .12) + q * H * .1; quad(x - 40, y - 16, 40, 16, .5, -1.2, 10, 1, .95, .93, Math.sin(q * 3.14) * S.st); halo(x, y, 7, bl, Math.sin(q * 3.14) * S.st); }
    if (m.pl) for (i = 0; i < 14 + 34 * m.pl; i++) { const p = t * .9 + drops[i][3], n = Math.floor(p), f = p - n, u = (i * .618 + n * .37) % 1; quad((drops[i][0] * W + n * 91) % W, wy + 5 + u * RH * .8, f * (4 + u * 12), 0, 0, f * (1.4 + u * 3.6), 11, 1, .93, .93, (1 - f) * .5); }
    // herbe qui plie
    for (const [x, y, z, v, ph] of S.touffes) quad(x, y - z * .5, z * .5, 0, 0, z * .5, 4 + v, 1, 1, 1, 1, z * (.05 * Math.sin(t * 1.4 + ph + x * .02) * (.6 + vi * 2) + .3 * gu));
    // la dernière fleur s'ouvre
    if (S.fleur && t - born < 3.2) { const f = cl((t - born) / 1.3), e = 1 - Math.pow(1 - f, 3), LX = X0 + S.fleur[0] * Sz / 1000, LY = Y0 + S.fleur[1] * Sz / 1000, z = Sz * .042 * e * (1 + .35 * Math.sin(f * 3.14)), a = (1 - e) * -2.2, c = Math.cos(a) * z, s = Math.sin(a) * z; halo(LX, LY, Sz * .16, F2, .9 * (1 - cl((t - born - 1) / 2.2))); quad(LX, LY, c, s, -s, c, 3, 1, 1, 1, cl((3.2 - t + born) * 2)); for (i = 0; i < 12; i++) { const a = i * .5236, d = f * Sz * .1; petale(LX + Math.cos(a) * d, LY + Math.sin(a) * d + f * f * 14, a + f * 4, Math.cos(f * 7 + i), .8, i % 3, 1 - f, 1); } }
    // pétales : plus l'arbre est fleuri, plus il en tombe. Ils se posent sur l'herbe ou sur l'eau.
    const np = Math.round(7 + 60 * cl(E.n / 200) + vi * 12); for (i = 0; i < np; i++) { const p = fall[i], L = 9 / p.v, z = t / L + p.b, c = z % 1, o = Math.floor(z), sx = X0 + Sz * (.08 + .84 * ((p.a + o * .618) % 1)), sy = Y0 + Sz * (.18 + .3 * ((p.a * 7 + o * .37) % 1)), sol = S.gy + Sz * (.05 * ((p.a * 13 + o * .71) % 1) - .01), v = Math.min(1, c / .82), po = cl((c - .82) / .05), ba = Math.sin(t * p.sp * .55 + p.ph), dr = v * v * (70 + vi * 260) + gu * 46 * v * (1 - po) + ba * 15 * (1 - po * .9) * Math.min(1, v * 4), f = t * p.sp + p.ph; petale(sx + dr, sy + (sol - sy) * (v * .86 + v * v * .14) - Math.abs(ba) * 5 * (1 - po), f * .5 * (1 - po) + p.ph * po, Math.cos(f) * (1 - po) + .35 * po, p.s * Math.max(.66, H / 480) * 1.05, p.c, Math.min(1, c * 7, (1 - c) * 9), om); }
    if (nf > .3 && !m.pl && !m.ne) for (i = 0; i < 16; i++) { const d = drops[i], a = Math.max(0, Math.sin(t * (.5 + d[2] * .5) + d[3] * 3)), x = (d[0] + .03 * Math.sin(t * .21 + d[3])) * W, y = H * (.68 + d[1] * .2) + Math.sin(t * .4 + d[3]) * H * .03; halo(x, y, 9 + H * .014, F1, .75 * a * nf); halo(x, y, 2.6, bl, a * nf); }
    if (E.n) for (i = 0; i < 4; i++) { const p = fall[80 + i], z = t / (13 / p.v) + p.b, c = z % 1, o = Math.floor(z), x = W * (((p.a + o * .618) % 1) * 1.1 - .1) + c * W * .25, y = -30 + c * (H + 60); halo(x, y, H * .05 * p.s, F2, .34 * (1 - nf * .3) * Math.min(1, c * 8, (1 - c) * 6)); }
    if (m.pl) { const sl = .08 + vi * .4, n = 60 + 300 * m.pl * Math.min(1, W / 800); for (i = 0; i < n; i++) { const d = drops[i % 420], y = (d[1] * H + t * 720 * d[2]) % (H + 30) - 15, x = ((d[0] * (W + 200) - y * sl) % (W + 200) + W + 200) % (W + 200) - 30, l = 10 * d[2]; quad(x, y, .75, 0, -l * sl, l, 10, 1, .9, .91, .34 + .2 * m.pl); } }
    if (m.ne) { const n = 260 * Math.min(1, W / 700 + .3); for (i = 0; i < n; i++) { const d = drops[i % 420], z = 1 + d[2] * 1.9; quad((d[0] * W + Math.sin(t * .8 + d[3]) * 18 + wd * 30 * d[2]) % (W + 20) - 10, (d[1] * H + t * 42 * d[2]) % (H + 10) - 5, z, 0, 0, z, 9, 1, 1, 1, .45 + d[2] * .45); } }
  }
  // ---- la qualité s'adapte : si l'écran ne suit plus, on dessine un peu moins fin plutôt que de saccader
  const mes = []; let essai = 0, av = 0; function suis(d) { if (d <= 0 || d > .2) { mes.length = 0; return; } mes.push(d); if (mes.length < 90) return; const s = mes.slice().sort((a, b) => a - b), md = s[45], x = s[72]; mes.length = 0; if (essai === 1) { essai = md < av * .88 ? 0 : 2; if (essai === 2) Kr = Math.min(K, Kr / .8); return; } if (!essai && x > .0195 && Kr > .8) { av = md; Kr = Math.max(.75, Kr * .8); essai = 1; } }
  function frame(t, lent) {
    bat = performance.now(); if (file.length) file.shift()(); if (!S || morts) return; const dt = Math.min(.1, Math.max(0, t - lt)); if (lent) mes.length = 0; else suis(t - lt); lt = t; T = t; const m = E.m, vi = m.v, gu = gust(t) * (.5 + vi * 1.3), v = .25 + vi * 1.2 + gu * 1.6; wd += dt * v; air(t, vi, gu);
    if (!gl) return simple();
    if (!Kr || Kr > K) Kr = K; const cw = Math.round(W * Kr), ch = Math.round(H * Kr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    dn1 = (dn1 + dt * (3 + vi * 16) / S.BW) % 1; dn2 = (dn2 + dt * (6 + vi * 26) / S.BW) % 1; ox = (ox + dt * (.16 + vi * .3)) % 64; oy = (oy + dt * (.27 + vi * .5)) % 64;
    gl.viewport(0, 0, cw, ch); gl.disable(gl.BLEND); gl.useProgram(P1.p); const u = P1.u, f = (n, x) => gl.uniform1f(u[n], x), v2 = (n, x, y) => gl.uniform2f(u[n], x, y);
    CAL.forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, TX[k]); }); gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D, NZ); ['uC', 'uN', 'uT', 'uR', 'uB', 'uF', 'uA', 'uZ'].forEach((n, i) => gl.uniform1i(u[n], i));
    v2('R', W, H); v2('uO', S.X0 - .02 * S.Sz, S.Y0); v2('uX', S.X, S.Y); v2('uL', S.lx, S.ly - 105 * S.ls); v2('uNu', dn1, dn2); gl.uniform4f(u.uW, ox, oy, 0, 0); f('px', cw / W); f('wy', S.wy); f('t', t % 125.66370614); f('r', S.r); f('ga', S.ga); f('vi', vi); f('gu', gu); f('Sz', S.Sz); f('BW', S.BW); f('br', m.br); f('nf', S.nf); f('feu', S.nf > .05 ? S.nf * (.86 + .08 * Math.sin(t * 7.3) + .06 * Math.sin(t * 13.1 + 1)) : 0);
    let e = 0; if (m.or) { e = Math.max(0, Math.sin(t * .83) - .965) * 28 * (Math.sin(t * 51) > 0 ? 1 : .3); e = e > .02 ? Math.min(.6, e) : 0; } f('ec', e); gl.uniform3fv(u.D, rv(S.D)); gl.uniform3fv(u.Ha, S.day ? [1, .84, .64] : [1, .8, .72]);
    gl.bindBuffer(gl.ARRAY_BUFFER, B1); gl.enableVertexAttribArray(0); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!nq) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P2.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.petits); gl.uniform1i(P2.u.uP, 0); gl.uniform2f(P2.u.R, W, H); gl.bindBuffer(gl.ARRAY_BUFFER, B2); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V.subarray(0, nq * 36)); let o = 0; [2, 2, 4, 1].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o * 4); o += n; }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, IX); gl.drawElements(gl.TRIANGLES, nq * 6, gl.UNSIGNED_SHORT, 0);
  }
  // sans carte graphique : les calques, et ce qui vole par-dessus
  let fond = null, fk = null; function simple() { const g = ctx2; if (cv.width !== Math.round(W * K) || cv.height !== Math.round(H * K)) { cv.width = Math.round(W * K); cv.height = Math.round(H * K); } if (fk !== TX.arbre) { fk = TX.arbre; fond = mk.canvas(cv.width, cv.height); const x = fond.getContext('2d'); x.scale(K, K); x.drawImage(TX.ciel, 0, 0, W, H); x.drawImage(TX.terre, 0, 0, W, H); x.drawImage(TX.reflet, -20, S.wy, W + 40, S.RH); x.drawImage(TX.rive, 0, 0, W, H); x.drawImage(TX.arbre, S.X0 - .02 * S.Sz, S.Y0, 1.04 * S.Sz, S.Sz); x.globalCompositeOperation = 'lighter'; x.drawImage(TX.feu, 0, 0, W, H); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fond, 0, 0); for (let q = 0; q < nq; q++) { const i = q * 36, y = V[i + 8]; if (y > 7) continue; const ax = V[i + 9] - V[i], ay = V[i + 10] - V[i + 1], bx = V[i + 27] - V[i], by = V[i + 28] - V[i + 1]; g.setTransform(ax * K / 128, ay * K / 128, bx * K / 128, by * K / 128, V[i] * K, V[i + 1] * K); g.globalAlpha = V[i + 7]; g.drawImage(TX.petits, y * 128, 0, 128, 128, 0, 0, 128, 128); } g.globalAlpha = 1; }
  return Object.assign(api, { set, frame, ready: pret, teintes: () => S && S.A ? [S.B, S.C, S.D] : null, etat: () => ({ gl: !!gl, worker: !!w, echelle: Kr, nq }) });
}
