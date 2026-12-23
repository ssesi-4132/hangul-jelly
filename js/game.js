'use strict';
const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a+Math.random()*(b-a), pick = a => a[Math.floor(Math.random()*a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = innerWidth, H = innerHeight, T = 0, beat = 0;

/* ───────── 색: 과일 젤리와 우유 ───────── */
const J = [['#ff4668','#c8103f','#ffc2cd'],['#ff8a1c','#d24a00','#ffdf9e'],['#ffc51a','#e08300','#fff4ae'],['#6fd42a','#2c9417','#e2ffa6'],['#18cfa0','#008a72','#b8ffe8'],['#27b0ff','#005fd0','#bdf0ff'],['#5f70ff','#2b2ec4','#cdd4ff'],['#a552ff','#6413c2','#ecccff'],['#ff70b0','#d92a7c','#ffd6e9']].map(a => a.map(hex));
const theme = (a, b, h, hill, slab, dark, bar) => ({ a: hex(a), b: hex(b), h: new Float32Array(h.flatMap(hex)), hill, slab: hex(slab), dark: hex(dark), bar });
const TH = {
  home: theme('#fff0c4','#ffc7a1',['#ffa9c0','#ffd46b','#8fe3bd'],1,'#fff6ef','#eda189','#ffe9c0'),
  ga:   theme('#ffe3e9','#ffb3c5',['#ff9fb7','#ff8aa7','#ff7898'],.62,'#fff1f4','#ee8da6','#ffe3e9'),
  aya:  theme('#eafcdf','#a5ebbd',['#8fe2ab','#72d596','#58ca85'],.62,'#f4fff1','#79c79a','#eafcdf'),
  gn:   theme('#def5ff','#9ddaff',['#86ceff','#66befc','#4bb0f7'],.62,'#f1faff','#78b6e8','#def5ff'),
  word: theme('#fff7d2','#ffdf80',['#ffd25e','#ffc540','#ffb82e'],.62,'#fffcea','#e5b34f','#fff7d2'),
  yard: theme('#b9e6ff','#ecfaff',['#ffc3d3','#b5edc2','#86dd9d'],1.05,'#ffffff','#7cc593','#b9e6ff'),
  egg:  theme('#ffe9a8','#ffb45e',['#ff9d6e','#ff8a7d','#ff7793'],.5,'#fffaf0','#e8935a','#ffe9a8'),
  rest: theme('#5d6bb8','#9a8fd6',['#7f7ccb','#6a69b8','#5757a3'],.9,'#8f8fdc','#4a4a94','#5d6bb8'),
};
const WORLDS = [
  { id:'ga', name:'가나다', icon:'가', list:[...'가나다라마바사아자차카타파하'], th:'ga', col:0 },
  { id:'aya', name:'아야어여', icon:'아', list:[...'아야어여오요우유으이'], th:'aya', col:3 },
  { id:'gn', name:'ㄱㄴㄷ', icon:'ㄱ', list:[...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], th:'gn', col:5 },
  { id:'word', name:'낱말', art:'milk', list:[], th:'word', col:1 },
];
const colorOf = it => { let h = 0; const k = [...'가나다라마바사아자차카타파하'].indexOf(it); if (k >= 0) return J[(k*4)%9]; for (const c of it) h = h*7+c.charCodeAt(0); return J[(h*5)%9]; };

/* ───────── 저장 ───────── */
const KEY = 'mallang-hangul-v1';
const Save = { stars: {}, plays: {}, acc: [], wear: {}, egg: 0, name: '', words: [], voice: true, voiceId: '', rate: .86, pitch: 1.28, bgm: true, limit: 20 };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k in Save) if (k in o && typeof o[k] === typeof Save[k] && Array.isArray(o[k]) === Array.isArray(Save[k])) Save[k] = o[k]; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Save)); } catch (e) {} Cloud.push(); };
/* claude.ai에 올린 판에서는 별과 소품을 계정에도 저장한다. 아이 이름과 직접 넣은 낱말은 보내지 않는다. */
const Cloud = { ref: null, busy: false, again: false,
  known: k => WORLDS.slice(0,3).some(w => w.list.includes(k)) || Art.WORDS.some(w => w[0] === k),
  pack() { const f = o => Object.fromEntries(Object.entries(o).filter(([k]) => Cloud.known(k))); return { v: 1, stars: f(Save.stars), plays: f(Save.plays), wear: f(Save.wear), acc: Save.acc, egg: Save.egg }; },
  merge(d) { const num = (v, m) => Number.isFinite(v) ? Math.max(0, Math.min(m, Math.floor(v))) : 0; for (const [key, m] of [['stars', 3], ['plays', 99999]]) for (const [k, v] of Object.entries(d[key] || {})) if (Cloud.known(k)) Save[key][k] = Math.max(Save[key][k] || 0, num(v, m)); Save.acc = Art.ACC.filter(a => Save.acc.includes(a) || (Array.isArray(d.acc) && d.acc.includes(a))); for (const [k, v] of Object.entries(d.wear || {})) if (Cloud.known(k) && !Save.wear[k] && Art.ACC.includes(v) && !Object.values(Save.wear).includes(v)) Save.wear[k] = v; Save.egg = Math.max(Save.egg, num(d.egg, 3)); },
  async push() { if (!this.ref) return; if (this.busy) { this.again = true; return; } this.busy = true; try { await this.ref.set(this.pack()); } catch (e) {} this.busy = false; if (this.again) { this.again = false; this.push(); } },
  async init(tries = 3) { try { const c = window.claude; if (!c || !c.use) return; const [db, us] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !us) return; const id = await us.id(); if (!id) return; const ref = db.doc('data/users/'+id+'/progress'), s = await ref.get(); if (s.metadata && s.metadata.fromCache) { if (tries > 1) setTimeout(() => this.init(tries-1), 8000); return; } if (s.exists) this.merge(s.data()); this.ref = ref; save(); if (scene instanceof Home && !wipe.on && panel.hidden) setScene(new Home()); } catch (e) {} } };
const nameOk = () => [...Save.name].filter(Hangul.isHangul).join('');
const WORD_LEN = 5, WORD_MAX = 20, cleanWord = s => typeof s === 'string' ? [...s.normalize('NFC')].filter(Hangul.isHangul).join('') : '';
Save.words = [...new Set(Save.words.map(cleanWord))].filter(w => w && w.length <= WORD_LEN).slice(0, WORD_MAX);
function wordList() { const n = nameOk(); WORLDS[3].list = [...new Set([...(n ? [n] : []), ...Save.words, ...Art.WORDS.map(w => w[0])])]; }
const callName = () => { const n = nameOk(); if (!n) return ''; const g = n.length >= 3 ? n.slice(1) : n; return g+(Hangul.hasJong(g.at(-1)) ? '아' : '야')+', '; };

/* ───────── 알갱이 ───────── */
const parts = [];
const STAR = hex('#ffcf26'), WHITE = [1,1,1];
function spawn(x, y, o) { if (parts.length < 700) parts.push({ x, y, vx: 0, vy: 0, g: 900, life: 1, t: 0, s: 10, type: 0, col: WHITE, rot: rnd(0,6), vr: rnd(-5,5), drag: .6, a: 1, ...o }); }
function burst(x, y, n, col, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(.3, 1)*(o.v || 380); spawn(x, y, { vx: Math.cos(a)*v, vy: Math.sin(a)*v-(o.up ?? 160), s: rnd(.5,1)*(o.s || 13), type: o.type ?? 0, col: Array.isArray(col[0]) ? pick(col) : col, life: rnd(.6,1.1)*(o.life || .9), g: o.g ?? 900 }); } }
function twinkle(x, y, r, n = 6, col = [1,.95,.7]) { for (let i = 0; i < n; i++) spawn(x+rnd(-r,r), y+rnd(-r,r), { s: rnd(12,34), type: 4, col, g: 0, vr: rnd(-1,1), rot: 0, life: rnd(.35,.9), t: -rnd(0,.3) }); }
function ring(x, y, col, s = 60) { spawn(x, y, { type: 2, s, grow: 5, g: 0, col, life: .5, vr: 0 }); }
function confetti() {
  const cs = J.map(j => j[0]);
  for (const sx of [-.02, 1.02]) for (let i = 0; i < (calm ? 14 : 46); i++) spawn(W*sx, H*rnd(.55,.85), { vx: (sx < .5 ? 1 : -1)*rnd(180, W*.9), vy: -rnd(H*.5, H*1.45), s: rnd(8,17), type: pick([0,1,3,5,5]), col: pick(cs), life: rnd(1.6,2.8), g: H*1.15, drag: 1.1 });
}
function stepParts(dt) {
  for (let i = parts.length-1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; if (p.t < 0) continue; if (p.t >= p.life) { if (p.end) p.end(p); parts[i] = parts.at(-1); parts.pop(); continue; }
    if (p.to) { const k = p.t/p.life, e = k*k*(3-2*k); p.x = p.x0+(p.to[0]-p.x0)*e; p.y = p.y0+(p.to[1]-p.y0)*e-Math.sin(k*Math.PI)*p.arc; p.rot += p.vr*dt; if (Math.random() < .6) spawn(p.x, p.y, { type: 4, s: rnd(8,18), g: 0, col: [1,.9,.5], life: .4, rot: 0, vr: 0 }); continue; }
    p.vy += p.g*dt; const d = Math.exp(-p.drag*dt); p.vx *= d; p.vy *= d; p.x += p.vx*dt; p.y += p.vy*dt; p.rot += p.vr*dt; if (p.grow) p.s *= 1+p.grow*dt;
  }
}
function drawParts() { for (const p of parts) { if (p.t < 0) continue; const k = p.t/p.life, f = p.to ? 1 : p.type === 4 ? Math.sin(k*Math.PI) : p.type === 2 ? 1-k : k > .7 ? (1-k)/.3 : 1, z = p.type === 4 || p.to ? 1 : Math.min(1, p.t*14); R.sprite(p.x, p.y, p.s*z*(p.type === 4 ? .4+.6*f : p.type === 2 ? 1 : .35+.65*f), p.type, p.col, p.a*(p.type === 2 || p.type === 4 ? f : 1), p.rot, 0); } R.flush(); }
/* 날아가는 별 */
function flyStar(x, y, to, end, delay = 0, s = 26, type = 1) { parts.push({ x, y, x0: x, y0: y, to, arc: rnd(60,150), t: -delay, life: .75, s, type, col: STAR, rot: 0, vr: 7, a: 1, end }); }

/* ───────── 버튼 / 글씨 / 손 ───────── */
const btn = {}; let onBtn = () => {};
for (const id of ['bBack','bParent','bSay','bYard','bAgain','bNext']) {
  const b = btn[id] = $('#'+id);
  b.addEventListener('pointerdown', () => { Sound.start(); b.classList.add('press'); if (id !== 'bParent') Sound.fx.squish(.8); });
  for (const ev of ['pointerup','pointercancel','pointerleave']) b.addEventListener(ev, () => b.classList.remove('press'));
  if (id !== 'bParent') b.addEventListener('click', () => { if (!wipe.on) { Sound.fx.pop(1); onBtn(id); } });
}
const show = (...ids) => { if (ids.includes('bYard')) btn.bYard.classList.toggle('aside', ids.includes('bNext')); for (const k in btn) btn[k].classList.toggle('on', ids.includes(k)); };
function label(html, x, y, size, cls = '') { const d = document.createElement('div'); d.className = 'lb '+cls; const s = document.createElement('span'); s.innerHTML = cls === 'word' ? `<i aria-hidden="true">${html}</i><b>${html}</b>` : html; d.append(s); d.style.fontSize = size+'px'; d.style.transform = `translate(${x}px,${y}px)`; $('#labels').append(d); return d; }
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), clearLabels = () => { $('#labels').textContent = ''; };
const hand = { el: $('#hand'), a: 0, on: false, x: 0, y: 0, p: 0, draw() { this.a += ((this.on ? 1 : 0)-this.a)*.16; this.el.style.opacity = this.a < .02 ? 0 : this.a; this.el.style.transform = `translate(${this.x-24}px,${this.y-6}px) scale(${1-.1*this.p})`; this.on = false; } };
let tipTimer; function tip(t, ms = 3800) { const e = $('#tipbar'); e.textContent = t; e.classList.add('on'); clearTimeout(tipTimer); tipTimer = setTimeout(() => e.classList.remove('on'), ms); }

/* ───────── 장면 바꾸기: 젤리가 화면을 덮었다 걷힌다 ───────── */
let scene = null;
const wipe = { on: false, t: 0, x: 0, y: 0, col: J[0], next: null };
function go(make, x = W/2, y = H/2, col = pick(J)) { if (wipe.on) return; wipe.on = true; wipe.t = 0; wipe.x = x; wipe.y = y; wipe.col = col; wipe.next = make; Sound.fx.whoosh(); show(); }
function setScene(s) { if (scene && scene.exit) scene.exit(); clearLabels(); parts.length = 0; hand.a = 0; scene = s; s.jobs = []; s.age = 0; s.enter(); const m = $('meta[name=theme-color]'); if (m) m.content = s.th.bar; document.body.style.background = s.th.bar; }
class Scene {
  after(t, f) { this.jobs.push({ t, f }); }
  tick(dt) { this.age += dt; for (let i = 0; i < this.jobs.length; i++) { const j = this.jobs[i]; j.t -= dt; if (j.t <= 0) { this.jobs.splice(i--, 1); j.f(); if (scene !== this) return; } } this.update(dt); }
  enter() {} update() {} draw() {} down() {} move() {} up() {} layout() {}
}
const blinkOf = s => { const k = (T*.9+s*7.3)%4.2; return k < .14 ? .08 : 1; };

/* 글자 젤리 하나를 통째로 그린다(그림자·몸·얼굴·소품) */
class Friend {
  constructor(ch, size, n = 8) {
    this.ch = ch; this.g = Hangul.glyph(ch); this.f = letterField(ch, size > 170 ? 256 : 128); this.b = new Body(size, n); this.col = colorOf(ch); this.mat = 0; this.mood = 0; this.look = [0,0]; this.faceOn = 1; this.lift = 1;
    const g = this.g; this.hat = [g.face[0], g.face[1]-g.fs*.42]; const c0 = Hangul.isHangul(ch) ? Hangul.decompose(ch)[0] : ch; if (c0 === 'ㅇ') { const ys = g.strokes[0].pts.map(p => p[1]); this.hat = [g.face[0], Math.min(...ys)-g.r*.55]; }
    this.acc = null; this.ab = null;
  }
  wear(id) { this.acc = id; if (id) { this.ab = new Body(10, 4); this.ab.kpos = 0; } }
  drawShadow(th, k = 1) { const b = this.b; R.shadow(b, { tex: this.f.tex, r: this.g.r, soft: .055, alpha: .42*k, d: th.dark, c: this.mat > 1 ? [1,.9,.8] : this.col[2], off: [b.size*.025*this.lift, b.size*b.scl*.075*this.lift] }); }
  draw(al = 1) {
    const b = this.b, g = this.g; R.jelly(b, { tex: this.f.tex, r: g.r, col: this.col, mat: this.mat, alpha: al });
    if (this.faceOn > .01) this.face(al);
    if (this.acc) { const a = Art.get(this.acc), z = b.size*b.scl, eye = this.acc === 'a_glasses', s = Math.max(g.fs*z*(eye ? 2.1 : 2.4), z*(eye ? .30 : .36)), [x, y] = b.world(eye ? g.face[0] : this.hat[0], eye ? g.face[1]-g.fs*.10 : this.hat[1]); if (a.ready) { const A = this.ab; A.size = s; const oy = eye ? 0 : -s*.40; A.x = x-Math.sin(b.rot)*oy; A.y = y+Math.cos(b.rot)*oy; A.rot = b.rot; A.sx = b.sx; A.sy = b.sy; R.jelly(A, { tex: a.tex, art: a.art, r: a.r, alpha: al }); } }
  }
  face(al = 1) { const b = this.b, g = this.g, [x, y] = b.world(...g.face), z = b.size*b.scl*g.fs*(.2+.8*this.faceOn); R.face(x, y, z, { rot: b.rot, scl: [b.sx, b.sy], open: this.mood === 1 && this.joy ? 2 : blinkOf(b.seed), mood: this.mood, look: this.look, alpha: al*clamp(this.faceOn*2, 0, 1), big: 1.12 }); }
  hit(x, y) { const [a, c] = this.b.local(x, y); return a > -.12 && c > -.12 && a < 1.12 && c < 1.12; }
}
function drawArt(b, id, o = {}) { const a = Art.get(id); if (!a.ready) return; if (o.shadow) R.shadow(b, { tex: a.tex, r: a.r, soft: .05, alpha: .36, d: o.shadow, off: [b.size*.02, b.size*b.scl*.06] }); R.jelly(b, { tex: a.tex, art: a.art, r: a.r, alpha: o.alpha ?? 1, flash: o.flash || 0 }); }
function drawBg(th) { R.bg(th); }

function friends(max) {
  const m = new Map(); for (const w of WORLDS.slice(0,3)) for (const c of w.list) if (Save.stars[c]) m.set(c, Save.stars[c]);
  for (const w of WORLDS[3].list) if (Save.stars[w]) for (const c of w) m.set(c, Math.max(m.get(c) || 0, Save.stars[w]));
  let a = [...m]; if (a.length > max) { a.sort((x, y) => (Save.wear[y[0]] ? 1 : 0)-(Save.wear[x[0]] ? 1 : 0) || Math.random()-.5); a = a.slice(0, max); } return a.map(([c, n]) => { const f = new Friend(c, 100, 7); f.f = letterField(c, 128); f.mat = n-1; f.wear(Save.wear[c]); return f; });
}
class Mochi { constructor(id) { this.id = id; this.b = new Body(90, 7); this.b.stiff = 170; } wear() {} draw() { drawArt(this.b, this.id); } drawShadow(th) { const a = Art.get(this.id), b = this.b; if (a.ready) R.shadow(b, { tex: a.tex, r: a.r, soft: .05, alpha: .36, d: th.dark, off: [2, b.size*.06] }); } hit(x, y) { return inSlab(this.b, x, y); } }
/* ───────── 홈 ───────── */
let greeted = false;
class Home extends Scene {
  constructor() { super(); this.th = TH.home; }
  enter() {
    wordList(); this.title = [...'말랑한글'].map((c, i) => { const f = new Friend(c, 100, 10); f.col = J[[0,1,4,5][i]]; f.b.scl = .01; f.b.tscl = 0; f.faceOn = i === 1 ? 1 : 0; f.faceOn = 0; this.after(.1+i*.09, () => { f.b.tscl = 1; f.b.vscl = 5; Sound.fx.pop(.8+i*.15); }); return f; });
    this.tiles = WORLDS.map((w, i) => { const s = new Body(100, 10); s.scl = .01; s.tscl = 0; this.after(.35+i*.08, () => { s.tscl = 1; s.vscl = 4; }); const o = { w, s, i }; if (w.icon) { o.f = new Friend(w.icon, 100, 10); o.f.col = J[w.col]; } else o.a = new Body(100, 10); return o; });
    const got = friends(7); this.any = got.length; this.pals = [...got]; for (let i = 1; this.pals.length < 4; i++) this.pals.push(new Mochi('mochi'+i)); for (const f of this.pals) f.hop = rnd(0,3);
    show('bParent', ...(got.length ? ['bYard'] : [])); this.layout(); this.after(.9, () => this.greet());
  }
  greet() { if (started && !greeted) { greeted = true; Sound.say(callName()+'말랑한글 놀자!'); } }                 // 앱을 켰을 때 한 번만
  layout() {
    const land = W > H*1.05, ts = Math.min(W*(land ? .17 : .215), H*(land ? .235 : .17)); this.ts = ts;
    this.title.forEach((f, i) => { f.b.size = ts; f.b.place(W/2+(i-1.5)*ts*1.04, H*(land ? .185 : .15)); });
    const cs = land ? Math.min((W-60)/4.35/1.3, H*.40/1.3) : Math.min((W-50)/2.3/1.3, H*.218/1.3); this.cs = cs; clearLabels();
    this.tiles.forEach((o, i) => { const x = land ? W/2+(i-1.5)*cs*1.44 : W/2+(i%2-.5)*cs*1.46, y = land ? H*.545 : H*(.355+.275*Math.floor(i/2)); o.s.size = cs; o.s.place(x, y); const nm = o.w.id === 'word' && nameOk() ? '낱말 · 내 이름' : o.w.name; label(esc(nm), x, y+cs*.80, Math.max(20, cs*.15)); });
    this.floor = H*(land ? .955 : .965); const n = this.pals.length, x1 = W-(land ? 250 : 215), ps = Math.min(126, (x1-20)/Math.max(n, 3)*.9, H*.15); this.pals.forEach((f, i) => { f.b.size = ps*(f.ch ? .86 : 1); f.b.place(34+ps*.6+i*Math.min(ps*1.12, (x1-ps)/Math.max(1,n)), this.floor-ps*.45); f.home = f.b.ty; });
  }
  update(dt) {
    this.title.forEach((f, i) => { f.b.ty = H*(W > H*1.05 ? .185 : .15)+Math.sin(T*2.1-i*.7)*5; f.b.update(dt); });
    this.tiles.forEach((o, i) => { const s = o.s, idle = (T+i*1.1)%6 < dt; if (idle && !o.p) { s.squash(1.6); s.ripple(.5,.5,.5); } s.update(dt); const b = o.f ? o.f.b : o.a; copyPose(b, s); });
    if (!this.any && this.age > 4 && !pts.size) { const s = this.tiles[0].s; hand.on = true; hand.p = Math.max(0, Math.sin(T*4)); hand.x = s.x+s.size*.14; hand.y = s.y+s.size*.2+(1-hand.p)*14; }
    for (const f of this.pals) { f.hop -= dt; const b = f.b; if (f.hop < 0 && !b.grabs.size) { f.hop = rnd(1.4,4); b.squash(2); f.jump = 0; } if (f.jump !== undefined) { f.jump += dt; b.ty = f.home-Math.max(0, Math.sin(f.jump*5))*b.size*.42; if (f.jump > .63) { f.jump = undefined; b.ty = f.home; b.squash(3); } } b.update(dt); f.mood = f.jump !== undefined ? 1 : 0; }
  }
  draw() {
    drawBg(this.th); for (const f of this.title) { f.drawShadow(this.th, .8); } for (const f of this.title) f.draw();
    for (const o of this.tiles) { const s = o.s, z = s.size*s.scl; R.soft(s.x+z*.02, s.y+z*.10, z*.82, z*.82, this.th.dark, .5); }
    for (const o of this.tiles) { const s = o.s, th = TH[o.w.th]; R.slab(s, { tex: o.f ? o.f.f.tex : null, r: o.f ? o.f.g.r : .08, s: th.slab, d: th.dark, j: J[o.w.col][0] });
      if (o.f) { R.jelly(o.f.b, { tex: o.f.f.tex, r: o.f.g.r, col: J[o.w.col] }); o.f.mood = o.p ? 1 : 0; o.f.face(); } else drawArt(o.a, o.w.art, { shadow: th.dark }); }
    for (const f of this.pals) f.drawShadow(this.th, .8); for (const f of this.pals) f.draw();
  }
  down(p) {
    for (const o of this.tiles) if (inSlab(o.s, p.x, p.y)) { o.p = p.id; o.s.poke(p.x, p.y, 1); o.s.tscl = .93; Sound.fx.squish(1); this.greet(); return; }
    for (const f of [...this.pals, ...this.title]) if (f.hit(p.x, p.y)) { f.b.poke(p.x, p.y, 1.4); f.b.grab(p.id, p.x, p.y); p.f = f; f.mood = 2; Sound.fx.squish(1); if (this.pals.includes(f)) { if (f.ch) Sound.say(Art.info(f.ch).sound); else f.b.squash(4); } else { this.greet(); Sound.fx.note(this.title.indexOf(f)); f.b.squash(3); } return; }
    Sound.fx.squish(.35);
  }
  move(p) { if (p.f) p.f.b.drag(p.id, p.x, p.y); }
  up(p) {
    if (p.f) { p.f.b.release(p.id); p.f.mood = 0; Sound.fx.boing(1.3); }
    for (const o of this.tiles) if (o.p === p.id) { o.p = 0; o.s.tscl = 1; o.s.vscl = 3; if (inSlab(o.s, p.x, p.y)) { Sound.fx.plop(); burst(p.x, p.y, 14, J[o.w.col][0]); Sound.say({ ga:'가나다라!', aya:'아야어여!', gn:'기역 니은 디귿!', word:'낱말 놀이!' }[o.w.id]); go(() => new WorldMap(o.w), p.x, p.y, J[o.w.col]); } }
  }
  button(id) { if (id === 'bYard') go(() => new Yard(), W-120, H-70, J[4]); }
}
const inSlab = (s, x, y) => { const [a, b] = s.local(x, y); return a > -.15 && b > -.15 && a < 1.15 && b < 1.15; };
function copyPose(b, s) { b.x = s.x; b.y = s.y; b.size = s.size; b.scl = s.scl; b.sx = s.sx; b.sy = s.sy; b.rot = s.rot; b.vx = b.vy = 0; if (b.n === s.n) { b.u.set(s.u); } }

/* ───────── 글자 고르기 ───────── */
class WorldMap extends Scene {
  constructor(w) { super(); this.w = w; this.th = TH[w.th]; }
  enter() {
    wordList(); const w = this.w; this.tiles = w.list.map((it, i) => { const s = new Body(100, 8), o = { it, i, s, st: Save.stars[it] || 0 }; s.scl = .01; s.tscl = 0; this.after(.25+i*.035, () => { s.tscl = 1; s.vscl = 5; });
      const wd = w.id === 'word' && Art.WORDS.find(k => k[0] === it); if (wd) { o.art = wd[1]; o.b = new Body(100, 8); } else { o.f = new Friend(it[0], 100, 8); o.f.f = letterField(it[0], 128); o.f.mat = Math.max(0, o.st-1); if (w.id === 'word') o.nm = 1; } return o; });
    this.next = Math.max(0, this.tiles.findIndex(o => !o.st)); if (this.tiles.every(o => o.st)) this.next = -1; show('bBack', 'bParent'); this.layout();
  }
  layout() {
    const n = this.tiles.length, top = 96, bot = 22, words = this.w.id === 'word'; let best = 0, C = 5; for (let c = 2; c <= n; c++) { const r = Math.ceil(n/c), z = Math.min((W-32)/c, (H-top-bot)/r/(words ? 1.17 : 1)); if (z > best+.5) { best = z; C = c; } }
    const cell = Math.min(best, 250), z = cell*.90/1.3, rows = Math.ceil(n/C), ch = cell*(words ? 1.17 : 1), y0 = top+(H-top-bot-rows*ch)/2; this.z = z; clearLabels();
    this.tiles.forEach((o, i) => { const r = Math.floor(i/C), k = r === rows-1 ? n-C*(rows-1) : C, x = W/2+(i%C-(k-1)/2)*cell, y = y0+(r+.5)*ch-(words ? cell*.07 : 0); o.s.size = z; o.s.place(x, y); if (words) label(esc(o.it), x, y+cell*.545, cell*.15); });
  }
  update(dt) {
    this.tiles.forEach((o, i) => { const s = o.s; if (i === this.next && this.age > 1 && (this.age%1.8) < dt) { s.squash(3.4); s.ripple(.5,.5,1); twinkle(s.x, s.y, s.size*.6, 5); } s.update(dt); copyPose(o.f ? o.f.b : o.b, s); });
    if (this.next >= 0 && this.age > 3.2) { const s = this.tiles[this.next].s; hand.on = true; hand.p = Math.max(0, Math.sin(T*4)); hand.x = s.x+s.size*.14; hand.y = s.y+s.size*.16+(1-hand.p)*14; }
  }
  draw() {
    const th = this.th; drawBg(th);
    for (const o of this.tiles) { const s = o.s, z = s.size*s.scl; R.soft(s.x+z*.02, s.y+z*.09, z*.80, z*.80, th.dark, .5); }
    for (const o of this.tiles) {
      const s = o.s, f = o.f; R.slab(s, { tex: f ? f.f.tex : null, r: f ? f.g.r : .08, s: th.slab, d: th.dark, j: f ? f.col[0] : J[1][0], active: 0 });
      if (f && o.st) { R.jelly(f.b, { tex: f.f.tex, r: f.g.r, col: f.col, mat: f.mat }); f.mood = o.p ? 1 : 0; f.face(); } else if (o.art) drawArt(o.b, o.art, { shadow: th.dark, alpha: o.st ? 1 : .82 });
    }
    for (const o of this.tiles) { const s = o.s; if (o.st) for (let k = 0; k < 3; k++) { const on = k < o.st, [x, y] = s.world(.5+(k-1)*.20, 1.115-(k === 1 ? 0 : .012)); R.sprite(x, y, s.size*s.scl*(on ? .115 : .075), on ? 1 : 0, on ? STAR : th.dark, on ? 1 : .38, on ? Math.sin(T*2+k)*.14 : 0); } } R.flush();
  }
  down(p) { for (const o of this.tiles) if (inSlab(o.s, p.x, p.y)) { o.p = p.id; o.s.poke(p.x, p.y, 1.1); o.s.tscl = .9; Sound.fx.squish(1); return; } Sound.fx.squish(.35); }
  up(p) { for (const o of this.tiles) if (o.p === p.id) { o.p = 0; o.s.tscl = 1; o.s.vscl = 3; if (inSlab(o.s, p.x, p.y)) { Sound.fx.plop(); burst(p.x, p.y, 12, colorOf(o.it)[0]); Sound.say(o.it.length > 1 ? o.it : Art.info(o.it).sound); go(() => new Play(this.w, o.i), p.x, p.y, colorOf(o.it)); } } }
  button(id) { if (id === 'bBack') go(() => new Home(), 60, 60, J[1]); }
}

/* ───────── 따라 쓰기 ───────── */
const TOL = .185, LOOK = .17;
const WRITE_GIVE = .78;                              // 쓰는 동안의 말랑함 (1이면 다른 젤리와 같다). 다 쓰고 튀어나오면 1로 돌아간다
class Play extends Scene {
  constructor(w, i) { super(); this.w = w; this.i = i; this.item = w.list[i]; this.seq = [...this.item]; this.si = 0; this.done = []; this.th = TH[w.th]; this.lvl = Math.min(2, Save.stars[this.item] || 0); this.mat = this.lvl; this.multi = this.seq.length > 1; this.eggB = new Body(64, 6); this.noteI = 0; }
  enter() { show('bBack', 'bSay'); Art.get('egg'); const inf = Art.info(this.item), wd = Art.WORDS.find(k => k[0] === this.item); this.info = this.multi ? { sound: this.item, word: this.item, art: wd ? wd[1] : '', say: this.item+'!' } : inf; if (this.info.art) Art.get(this.info.art); this.layout(); this.setup(this.seq[0]); this.after(.75, () => { Sound.say(this.multi ? this.item+'! '+this.seq[0] : this.info.sound); }); }
  layout() {
    const land = W > H, top = this.multi ? (land ? .16 : .15) : 0; this.size = (land ? Math.min(W*.60, H*(.86-top*.85)) : Math.min(W*.92, H*.60))/1.3; this.cx = W/2; this.cy = H*(land ? .5+top*.52 : .47+top*.3);
    if (this.slab) { this.slab.size = this.jelly.size = this.size; this.slab.tx = this.cx; this.slab.ty = this.cy; } const ez = W < 600 ? 60 : 88; this.eggB.size = ez; this.eggB.place(W-ez*.5-24, ez*.5+16); this.slotZ = Math.min(H*.115, W*.13); if (this.state === 'show') this.arrange();
  }
  slotPos(k) { return [W/2+(k-(this.seq.length-1)/2)*this.slotZ*1.25, Math.max(56, H*.075)]; }
  setup(ch) {
    this.ch = ch; const g = this.g = Hangul.glyph(ch); this.col = this.multi ? J[(J.indexOf(colorOf(this.item))+this.si*2)%9] : colorOf(this.item);
    this.glow = this.col[0].map((v, i) => v*.5+this.col[2][i]*.5); const src = letterField(ch, 256); this.mould = { n: 256, data: new Float32Array(src.data), gen: -1 }; if (this.fill) R.freeTex(this.fill.tex); this.fill = new Field(256);
    this.slab = new Body(this.size, 14); this.slab.kpos = 120; this.slab.cpos = 13; this.slab.place(this.cx, -this.size*.8); this.slab.ty = this.cy; this.slab.tx = this.cx; this.jelly = new Body(this.size, 14); this.jelly.stiff = 300; this.slab.give = this.jelly.give = WRITE_GIVE; copyPose(this.jelly, this.slab);
    this.free = false; this.lift = 0; this.flash = 0; this.faceOn = 0; this.k = -1; this.base = 0; this.clock = 0; this.head = [0,0]; this.headR = 0; this.headV = 0; this.hs = [0,0]; this.trace = null; this.idle = this.lvl ? 0 : 1.6; this.state = 'in'; this.active = 0; this.wob = 0; this.eat = 0; Sound.fx.whoosh();
    this.after(.42, () => { this.slab.squash(2.5); this.slab.ripple(.5,.5,1.3); Sound.fx.squish(1.2); }); this.after(.7, () => { this.state = 'trace'; this.startStroke(0); });
  }
  startStroke(k) {
    const st = this.st = this.g.strokes[k]; this.k = k; this.s = this.v = this.last = 0; this.clock = 0; this.idle = Math.min(this.idle, 1.6); this.far = false; this.head = Hangul.at(st, 0); this.headR = .01; this.headV = 1.4; Sound.fx.pop(1+k*.12); const [hx, hy] = this.jelly.world(this.head[0], this.head[1]); ring(hx, hy, this.col[2], 30);
    const D = this.mould.data, n = 256, N = n*n; for (let i = 0; i < N; i++) { D[i*4+1] = .25; D[i*4+2] = 0; }                       // 지금 쓸 획만 빛나게
    const sc = n/SPAN; for (let q = 0; q < st.pts.length-1; q += 2) { const a = st.pts[q], b = st.pts[Math.min(q+2, st.pts.length-1)], C = .11, dx = b[0]-a[0], dy = b[1]-a[1], L = dx*dx+dy*dy || 1e-9;
      const x0 = clamp(Math.floor((Math.min(a[0],b[0])-C+PAD)*sc),0,n-1), x1 = clamp(Math.ceil((Math.max(a[0],b[0])+C+PAD)*sc),0,n-1), y0 = clamp(Math.floor((Math.min(a[1],b[1])-C+PAD)*sc),0,n-1), y1 = clamp(Math.ceil((Math.max(a[1],b[1])+C+PAD)*sc),0,n-1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = (x+.5)/sc-PAD-a[0], py = (y+.5)/sc-PAD-a[1], u = clamp((px*dx+py*dy)/L,0,1), d = Math.hypot(px-u*dx, py-u*dy), i = (y*n+x)*4; if (d < D[i+1]) { D[i+1] = d; D[i+2] = (q+u*2)*st.step; } } }
    this.mould.dirty = [0,0,n-1,n-1];
    const gap = [.088,.125,.21][this.lvl]; this.candy = []; const m = Math.max(1, Math.round((st.len-.05)/gap)); for (let i = 1; i <= m; i++) { const s = i/m*st.len, p = Hangul.at(st, Math.min(s, st.len-.012)); this.candy.push({ s: i === m ? st.len-.03 : s, x: p[0], y: p[1], big: i === m, t: -i*.035, c: J[(k*3+i)%9] }); }
  }
  follow(px, py) {
    const st = this.st, s0 = this.s; for (let g = 0; g < 14; g++) {
      const d0 = this.dist(this.s, px, py); let bs = this.s, bd = d0; for (let ds = .012; ds <= LOOK; ds += .012) { const s = this.s+ds; if (s > st.len) break; const d = this.dist(s, px, py); if (d < bd-.0004) { bd = d; bs = s; } }
      this.far = bd > TOL; if (this.far || bs <= this.s+.001) break; this.s = bs; } if (st.len-this.s < .055) this.s = st.len; if (this.s > s0) this.idle = 0; return this.s > s0;
  }
  dist(s, x, y) { const p = Hangul.at(this.st, s); return Math.hypot(p[0]-x, p[1]-y); }
  update(dt) {
    const sl = this.slab, je = this.jelly; this.clock += dt; sl.update(dt); this.eggB.update(dt); this.flash = Math.max(0, this.flash-dt*2.6); this.wob = Math.max(0, this.wob-dt*2);
    if (!this.free) { je.x = sl.x; je.y = sl.y; je.size = sl.size; je.scl = sl.scl; je.sx = sl.sx; je.sy = sl.sy; je.rot = sl.rot; je.kpos = 0; je.vx = je.vy = 0; const ks = je.kpos; je.update(dt); je.x = sl.x; je.y = sl.y; je.scl = sl.scl; je.sx = sl.sx; je.sy = sl.sy; } else { je.update(dt); this.lift = Math.min(1, this.lift+dt*4); }
    this.active += ((this.state === 'trace' ? 1 : 0)-this.active)*Math.min(1, dt*7);
    if (this.state === 'trace') this.updTrace(dt);
    if (this.state === 'show') this.updShow(dt);
    for (const d of this.done) d.b.update(dt);
  }
  updTrace(dt) {
    const st = this.st; this.headV += ((.142*(this.g.r/.078)**.6-this.headR)*210-this.headV*11)*dt; this.headR = Math.max(.005, this.headR+this.headV*dt); this.eat = Math.max(0, this.eat-dt*3.2); this.idle += dt;
    const v0 = this.v; this.v += (this.s-this.v)*Math.min(1, dt*22); if (this.s-this.v < .002) this.v = this.s; let p = Hangul.at(st, this.v);
    if (this.v > this.last+.004 || (this.v >= st.len && this.last < st.len)) { while (this.last < this.v-1e-6) { const a = Hangul.at(st, this.last), n = Math.min(this.v, this.last+.022), b = Hangul.at(st, n); this.fill.stamp(a[0], a[1], b[0], b[1], this.clock, (this.base+n)/this.g.total); this.last = n; } }
    const spd = (this.v-v0)/Math.max(dt,.001); if (spd > .02) { const k = Math.min(spd, 3)*dt*3.2; this.jelly.push(p[0], p[1], Math.cos(p[2])*k*2.2, Math.sin(p[2])*k*2.2); if (Math.random() < spd*.35) { const [x, y] = this.jelly.world(p[0], p[1]); spawn(x+rnd(-20,20), y+rnd(-20,20), { type: pick([0,4,4]), s: rnd(5,16), col: this.mat > 1 ? pick(J)[0] : this.col[2], vx: rnd(-90,90), vy: rnd(-160,-20), g: 260, life: rnd(.4,.8) }); } }
    /* 손가락 쪽으로 쭈욱 늘어난다 */
    let tx = Math.cos(p[2])*Math.min(spd*.10,.22), ty = Math.sin(p[2])*Math.min(spd*.10,.22); if (this.trace && this.far) { const dx = this.trace.lx-p[0], dy = this.trace.ly-p[1], d = Math.hypot(dx,dy)||1, m = Math.min(d,.6)*1.5; tx = dx/d*m; ty = dy/d*m; } this.hs[0] += (tx-this.hs[0])*Math.min(1,dt*14); this.hs[1] += (ty-this.hs[1])*Math.min(1,dt*14);
    this.head = p;
    for (const c of this.candy) { c.t += dt; if (!c.eaten && this.v >= c.s-.045) { c.eaten = 1; this.eat = 1; this.headV += .9; Sound.fx.note(this.noteI++); const [x, y] = this.slab.world(c.x, c.y); burst(x, y, c.big ? 14 : 6, [c.c[0], c.c[2]], { v: c.big ? 420 : 260, s: c.big ? 14 : 9, life: .6 }); if (c.big) { ring(x, y, STAR, 40); twinkle(x, y, 60, 7); } } }
    if (this.v >= st.len-.004) return this.endStroke();
    if (this.idle > 2.6 && !this.trace) { const c = ((this.idle-2.6)%2.5)/2.5, s = this.s+(st.len-this.s)*clamp((c-.12)/.68,0,1), q = Hangul.at(st, s), [x, y] = this.slab.world(q[0], q[1]); hand.on = c < .88; hand.x = x; hand.y = y; hand.p = c > .08 && c < .85 ? 1 : 0; if (c > .12 && c < .8 && Math.random() < .5) spawn(x, y, { type: 4, s: rnd(8,18), g: 0, col: this.col[2], life: .5, rot: 0, vr: 0 }); }
    if (this.idle > 7.5 && !this.told) { this.told = 1; Sound.say('말랑이를 꾹 누르고, 쭈욱 끌어 봐!'); }
  }
  endStroke() {
    const p = Hangul.at(this.st, this.st.len), [x, y] = this.jelly.world(p[0], p[1]); this.fill.commit(); this.base += this.st.len; this.jelly.ripple(p[0], p[1], 2.4); this.slab.ripple(p[0], p[1], .9); this.slab.squash(1.6); this.flash = .28; Sound.fx.stroke(this.k); ring(x, y, WHITE, 70); burst(x, y, 16, [this.col[0], this.col[2]], { s: 15 }); this.headR = 0; const n = this.k+1;
    if (n < this.g.strokes.length) { const t = this.trace; this.startStroke(n); if (t) { this.trace = t; } } else { this.trace = null; this.win(); }
  }
  win() {
    this.state = 'pop'; const last = this.si === this.seq.length-1, je = this.jelly, sl = this.slab; Sound.fx.pull(); this.after(.05, () => { sl.tscl = .95; });
    for (let i = 0; i < 6; i++) this.after(.06+i*.07, () => { je.ripple(rnd(.2,.8), rnd(.2,.8), 1.5); sl.ripple(.5,.5,.7); });
    this.after(.52, () => {                                                                                      // 뽁! 틀에서 튀어나온다
      this.free = true; je.give = 1; je.kpos = 130; je.cpos = 12; je.damp = 3.2; je.stiff = 170; je.lag = .5; je.tx = this.cx; je.ty = this.cy-14; je.vscl = 3.4; je.tscl = 1.06; this.flash = 1; Sound.fx.plop(); je.ripple(.5,.5,4.4); ring(this.cx, this.cy, WHITE, this.size*.4); burst(this.cx, this.cy, 34, [this.col[0], this.col[0], this.col[2]], { v: 820, s: 22, up: 260, life: 1.1 }); sl.kpos = 60; sl.cpos = 7; sl.ty = H+this.size*1.1; sl.trot = rnd(-.25,.25); });
    this.after(.72, () => { this.faceOn = .01; if (last) { confetti(); Sound.fx.fanfare(); } else Sound.fx.sparkle(); });
    this.after(.98, () => { this.jump(je, 1); Sound.say(this.multi ? this.ch : this.info.sound); });
    if (!last) { this.after(1.75, () => { const f = new Friend(this.ch, this.size, 10); f.col = this.col; f.mat = this.mat; copyPose(f.b, je); f.b.x = je.x; f.b.y = je.y; f.b.kpos = 80; f.b.cpos = 12; const [x, y] = this.slotPos(this.si); f.b.tx = x; f.b.ty = y; f.b.tscl = this.slotZ/this.size; this.done.push({ b: f.b, f }); Sound.fx.whoosh(); this.si++; this.setup(this.seq[this.si]); }); return; }
    this.after(this.multi ? 1.9 : 2.05, () => this.present());
  }
  jump(b, k = 1) { b.squash(3.2*k); this.jumpY = { b, t: -.1, k, y: b.ty }; Sound.fx.boing(1.1); }
  present() {
    this.state = 'show'; this.sh = 0; const je = this.jelly;
    if (this.multi) { const f = new Friend(this.ch, this.size, 10); f.col = this.col; f.mat = this.mat; copyPose(f.b, je); f.b.x = je.x; f.b.y = je.y; f.b.kpos = 80; this.done.push({ b: f.b, f }); this.hideMain = true; }
    if (this.info.art) { const b = this.pic = new Body(100, 12); b.scl = .01; b.tscl = 1; b.vscl = 6; b.stiff = 170; b.damp = 3.4; b.lag = .5; Sound.fx.plop(); }
    this.arrange(true); this.after(.15, () => Sound.say(this.info.say)); this.after(1.5, () => this.award());
  }
  arrange(first) {
    const land = W > H, pic = !!this.pic, je = this.jelly; clearLabels(); const inf = this.info;
    if (this.multi) { const n = this.done.length, z = land ? Math.min(H*.38, W*(pic ? .56 : .80)/n/1.12) : Math.min(W*.84/n/1.05, H*.26), cx = land && pic ? W*.345 : W/2, cy = land ? H*.43 : H*.33; this.done.forEach((d, i) => { d.b.tx = cx+(i-(n-1)/2)*z*1.12; d.b.ty = d.y0 = cy; d.b.tscl = z/d.b.size; d.b.lag = .5; }); if (pic) { const P = this.pic; P.size = Math.min(H*.42, W*(land ? .30 : .56)); const x = land ? W*.755 : W/2, y = land ? H*.43 : H*.60; first ? P.place(x, y) : (P.tx = x, P.ty = y); this.py = y; } }
    else { const z = land ? Math.min(H*.54, W*.37) : Math.min(W*.62, H*.33), lx = land ? W*(pic ? .29 : .5) : W/2, ly = land ? H*.42 : H*.27; je.tx = lx; je.ty = this.jy = ly; je.tscl = z/je.size; if (pic) { const P = this.pic; P.size = z*.98; const x = land ? W*.70 : W/2, y = land ? H*.42 : H*.60; first ? P.place(x, y) : (P.tx = x, P.ty = y); this.py = y; } }
    if (inf.word && !this.multi) { const w = [...inf.word].map((c, i) => i === inf.hi ? `<em>${esc(c)}</em>` : esc(c)).join(''); label(w, W/2, land ? H*.82 : H*.80, Math.min(H*.115, W*.13), 'word'); }
  }
  updShow(dt) {
    this.sh += dt; const je = this.jelly, bt = Math.floor(this.sh/.6), hop = bt !== this.bt; this.bt = bt; const k = (this.sh%.6)/.6, yy = -Math.abs(Math.sin(k*Math.PI))*(calm ? 6 : 24);
    if (!this.multi) { if (!je.grabs.size) { je.ty = this.jy+(bt%2 ? 0 : yy); je.trot = Math.sin(this.sh*5.2)*.06; if (hop && bt%2) je.squash(1.7); } } else this.done.forEach((d, i) => { if (!d.b.grabs.size) { d.b.ty = d.y0+((bt+i)%2 ? 0 : yy); d.b.trot = Math.sin(this.sh*5.2+i)*.06; if (hop && (bt+i)%2) d.b.squash(1.7); } });
    if (this.pic) { const P = this.pic; if (!P.grabs.size) { P.ty = this.py+(bt%2 ? yy : 0); P.trot = -Math.sin(this.sh*5.2)*.05; if (hop && !(bt%2)) P.squash(1.6); } P.update(dt); }
  }
  award() {
    const it = this.item, was = Save.stars[it] || 0; Save.stars[it] = Math.min(3, was+1); Save.plays[it] = (Save.plays[it] || 0)+1; Save.egg++; save(); const [x0, y0] = this.multi ? [W*.35, H*.4] : [this.jelly.x, this.jelly.y];
    for (let i = 0; i < 3; i++) flyStar(x0+rnd(-60,60), y0+rnd(-60,60), [this.eggB.x, this.eggB.y], () => { Sound.fx.chime(i); this.eggB.squash(3.5); this.eggB.ripple(.5,.5,2); burst(this.eggB.x, this.eggB.y, 8, STAR, { s: 8, v: 220 }); if (i === 2) { this.eggN = Save.egg; } }, i*.16);
    this.after(1.5, () => { show('bBack', 'bSay', 'bAgain', 'bNext'); });
  }
  draw() {
    const th = this.th, sl = this.slab, je = this.jelly, g = this.g; drawBg(th); const z = sl.size*sl.scl; if (sl.y < H+sl.size) { R.soft(sl.x+z*.015, sl.y+z*.085, z*.80, z*.80, th.dark, .55, sl.rot);
      R.slab(sl, { tex: this.mould, r: g.r, s: th.slab, d: th.dark, j: this.glow, active: this.active, guide: this.lvl === 0 ? 1 : 0 }); }
    const now = this.clock, tr = this.state === 'trace';
    for (const d of this.done) { d.f.mood = this.state === 'show' ? 1 : 0; d.f.joy = this.state === 'show' && (this.sh%4 > 2.6); d.f.drawShadow(th, .8); d.f.draw(); }
    if (!this.hideMain) {
      if (this.free) R.shadow(je, { tex: this.fill.tex, r: g.r, soft: .055, alpha: .45*this.lift, d: th.dark, c: this.col[2], off: [je.size*.03*this.lift, je.size*je.scl*.085*this.lift] });
      if (tr) { this.drawCandy(); }
      R.jelly(je, { tex: this.fill.tex, r: g.r, col: this.col, mat: this.mat, now, wet: 1, flash: this.flash*.7, head: tr ? [this.head[0], this.head[1], this.headR, 1] : [0,0,0,0], hs: this.hs });
      if (tr && this.headR > .03) { const [x, y] = je.world(this.head[0]+this.hs[0]*.12, this.head[1]+this.hs[1]*.12), a = Hangul.at(this.st, Math.min(this.st.len, this.v+.1)), hz = this.headR*je.size*je.scl, near = this.candy.some(c => !c.eaten && c.s-this.v < .10 && c.s > this.v), look = this.trace && this.far ? [this.hs[0]*2, this.hs[1]*2] : [Math.cos(a[2])*.9, Math.sin(a[2])*.9]; R.face(x, y-hz*.05, hz*.80, { open: blinkOf(1), mood: this.trace && this.far ? 2 : near || this.eat > .3 ? 1 : 0, look, scl: [1+Math.sin(T*6)*.02+this.eat*.10, 1-this.eat*.08], big: 1.15 }); }
      if (this.free && this.faceOn > 0) { this.faceOn = Math.min(1, this.faceOn+.09); const [x, y] = je.world(...g.face), s = je.size*je.scl*g.fs*(.3+.7*this.faceOn); R.face(x, y, s, { rot: je.rot, scl: [je.sx, je.sy], mood: 1, open: this.state === 'show' && (this.sh%4 > 2.6) ? 2 : blinkOf(2), alpha: this.faceOn, big: 1.12 }); }
    }
    if (this.pic) drawArt(this.pic, this.info.art, { shadow: th.dark });
    if (this.jumpY) { const q = this.jumpY; q.t += 1/60; if (this.state !== 'show') { const k = clamp(q.t/.5, 0, 1); q.b.ty = q.y-Math.sin(k*Math.PI)*110*q.k; if (k >= 1) { q.b.squash(3); this.jumpY = null; } } else this.jumpY = null; }
    const e = this.eggB, n = Math.min(3, this.eggN ?? Save.egg); drawArt(e, 'egg', { shadow: th.dark }); for (let i = 0; i < 3; i++) R.sprite(e.x+(i-1)*e.size*.30, e.y+e.size*.68, e.size*(i < n ? .155 : .085), i < n ? 1 : 0, i < n ? STAR : th.dark, i < n ? 1 : .5); R.flush();
  }
  drawCandy() {
    for (const c of this.candy) { if (c.eaten || c.t < 0) continue; const [x, y] = this.slab.world(c.x, c.y), pop = clamp(c.t*5, 0, 1), z = this.size*this.g.r, bob = Math.sin(T*4-c.s*9); if (c.big) { R.sprite(x, y, z*(.62+.07*bob)*pop*2, 4, [1,.95,.7], .5, T*.5); R.sprite(x, y+bob*2, z*.58*pop, 1, STAR, 1, bob*.16); } else R.sprite(x, y+bob*1.5, z*.27*pop, 0, c.c[0], 1); } R.flush();
  }
  down(p) {
    if (this.state === 'show') { const L = [...(this.multi ? this.done.map(d => d.b) : [this.jelly]), ...(this.pic ? [this.pic] : [])]; for (const b of L) { const [a, c] = b.local(p.x, p.y); if (a > -.1 && c > -.1 && a < 1.1 && c < 1.1) { b.poke(p.x, p.y, 1.6); b.grab(p.id, p.x, p.y); p.b = b; Sound.fx.squish(1); burst(p.x, p.y, 6, this.col[2], { s: 9, v: 240 }); Sound.say(b === this.pic ? this.info.word : this.multi ? this.done.find(d => d.b === b).f.ch : this.info.sound); return; } } }
    if (this.state !== 'trace') { this.slab.poke(p.x, p.y, .8); Sound.fx.squish(.5); return; }
    if (this.trace) return; const [x, y] = this.jelly.local(p.x, p.y); if (this.dist(this.s, x, y) < Math.max(.25, 80/this.size)) { this.trace = { id: p.id, lx: x, ly: y }; this.headV += 1.1; Sound.fx.pop(1.1); this.idle = 0; this.follow(x, y); }
    else { this.slab.poke(p.x, p.y, 1); this.headV += 1.6; Sound.fx.squish(.9); this.idle = Math.max(this.idle, 1.9); const [hx, hy] = this.jelly.world(this.head[0], this.head[1]); ring(hx, hy, this.col[0], this.headR*this.size); }
  }
  move(p) {
    if (p.b) return p.b.drag(p.id, p.x, p.y); if (this.state !== 'trace') return; const [x, y] = this.jelly.local(p.x, p.y);
    if (!this.trace) { if (this.dist(this.s, x, y) < .13) this.trace = { id: p.id, lx: x, ly: y }; else return; } if (this.trace.id !== p.id) return;
    const t = this.trace, n = Math.min(24, Math.ceil(Math.hypot(x-t.lx, y-t.ly)/.04)), ox = t.lx, oy = t.ly, k0 = this.k; for (let i = 1; i <= n; i++) { this.follow(ox+(x-ox)*i/n, oy+(y-oy)*i/n); if (this.k !== k0) break; } t.lx = x; t.ly = y;
  }
  up(p) { if (p.b) { p.b.release(p.id); Sound.fx.boing(1); } if (this.trace && this.trace.id === p.id) { this.trace = null; this.idle = Math.max(0, Math.min(this.idle, 1)); this.far = false; } }
  button(id) {
    if (id === 'bBack') go(() => new WorldMap(this.w), 60, 60, this.col); if (id === 'bSay') { Sound.say(this.state === 'show' ? this.info.say : this.multi ? this.item : this.info.sound); this.jelly.squash(2); }
    if (id === 'bAgain') leave(() => new Play(this.w, this.i), 150, H-70, this.col); if (id === 'bNext') { const n = this.i+1; leave(() => n < this.w.list.length ? new Play(this.w, n) : new WorldMap(this.w), W-80, H-80, J[(J.indexOf(this.col)+4)%9]); }
  }
  exit() { R.freeTex(this.fill && this.fill.tex); R.freeTex(this.mould); }
}
/* 한 글자를 마치고 떠날 때: 알이 찼으면 깨러, 쉬는 시간이면 쉬러 */
let played = 0, resting = false;
function leave(next, x, y, col) { if (Save.limit && played > Save.limit*60) return go(() => new Rest(), x, y, J[6]); if (Save.egg >= 3) return go(() => new Egg(next), x, y, J[2]); go(next, x, y, col); }

/* ───────── 깜짝 알 ───────── */
const ANAME = { a_crown:'왕관', a_ribbon:'리본', a_party:'고깔모자', a_flower:'꽃', a_sprout:'새싹', a_glasses:'선글라스', a_cat:'고양이 귀', a_bunny:'토끼 귀', a_beanie:'털모자', a_chef:'요리사 모자', a_star:'별 머리띠', a_phones:'헤드폰' };
const objJ = w => Hangul.hasJong(w.at(-1)) ? '이다' : '다';
class Egg extends Scene {
  constructor(next) { super(); this.next = next; this.th = TH.egg; this.n = 0; }
  enter() { const left = ACCLEFT(); this.prize = left.length ? pick(left) : null; if (this.prize) Art.get(this.prize); Art.get('egg'); this.b = new Body(100, 14); this.b.stiff = 170; this.b.lag = .6; this.layout(); this.b.y = -H*.3; this.after(.5, () => { this.b.squash(5); this.b.ripple(.5,.8,3); Sound.fx.boing(.8); }); this.after(.8, () => Sound.say('어? 알이다! 톡톡톡!')); show(); }
  layout() { this.b.size = Math.min(W, H)*.52; this.b.tx = W/2; this.b.ty = H*.5; }
  update(dt) { const b = this.b; if (!this.open) { if ((this.age%1.3) < dt) { b.vrot += (Math.random() < .5 ? -1 : 1)*(1.6+this.n); b.squash(1+this.n*.6); } if (this.age > 3 && this.n < 3) { hand.on = true; hand.p = Math.max(0, Math.sin(T*6)); hand.x = b.x+20; hand.y = b.y+20+(1-hand.p)*16; } } else { b.trot = Math.sin(T*2.4)*.12; b.ty = H*.46+Math.sin(T*2.2)*10; if (Math.random() < .3) twinkle(b.x, b.y, b.size*.6, 1); } b.update(dt); }
  draw() { drawBg(this.th); const b = this.b; if (this.open) { for (let i = 0; i < 12; i++) { const a = T*.35+i*.5236; R.sprite(b.x+Math.cos(a)*b.size*.62, b.y+Math.sin(a)*b.size*.62, b.size*(i%2 ? .20 : .30), 4, [1,.97,.75], .5, a); } R.flush(); } drawArt(b, this.open ? this.prize || 'a_star' : 'egg', { shadow: this.th.dark, flash: this.fl || 0 }); this.fl = Math.max(0, (this.fl || 0)-.05); }
  down(p) {
    const b = this.b; b.poke(p.x, p.y, 1.8); if (this.open) { b.grab(p.id, p.x, p.y); p.b = b; Sound.fx.squish(1); return; } if (!inSlab(b, p.x, p.y) || this.age < .7) return; this.n++; Sound.fx.crack(this.n); b.squash(3+this.n); b.vrot += rnd(-4,4); burst(p.x, p.y, 10+this.n*6, J.map(j => j[0]), { v: 420 }); this.fl = .5;
    if (this.n >= 3) { this.n = 9; this.after(.28, () => { this.open = true; this.fl = 1; b.scl = .2; b.vscl = 9; b.ripple(.5,.5,5); Sound.fx.plop(); Sound.fx.fanfare(); confetti(); burst(b.x, b.y, 50, J.map(j => j[0]), { v: 1000, s: 22, life: 1.3 }); Save.egg = 0; if (this.prize) { Save.acc.push(this.prize); const w = ANAME[this.prize]; this.after(.7, () => Sound.say(`우와! ${w}${objJ(w)}!`)); label(esc(w), W/2, H*.84, Math.min(H*.10, W*.12), 'word'); } else for (let i = 0; i < 60; i++) spawn(rnd(0,W), -rnd(0,H), { type: pick([1,3]), col: pick(J)[0], s: rnd(14,30), g: 300, life: 4 }); save(); this.after(1.7, () => show('bNext', ...(this.prize ? ['bYard'] : []))); }); }
  }
  move(p) { if (p.b) p.b.drag(p.id, p.x, p.y); } up(p) { if (p.b) { p.b.release(p.id); Sound.fx.boing(1); } }
  button(id) { if (id === 'bNext') go(this.next, W-80, H-80); if (id === 'bYard') go(() => new Yard(), W-120, H-70, J[4]); }
}
const ACCLEFT = () => Art.ACC.filter(a => !Save.acc.includes(a));

/* ───────── 놀이터: 내가 쓴 글자들이 사는 곳 ───────── */
class Yard extends Scene {
  constructor() { super(); this.th = TH.yard; }
  enter() {
    wordList(); this.fs = friends(30).map(f => { const b = f.b; b.kpos = 0; b.stiff = 170; b.damp = 3.6; b.lag = .45; f.hop = rnd(1,5); return f; });
    this.layout(true); this.tray(); show('bBack'); this.after(.6, () => Sound.say(this.items.length ? '친구들을 꾸며 줘!' : '말랑이 친구들이야!')); this.bump = 0;
  }
  layout(first) { const n = this.fs.length || 1; this.floor = H*.93; this.z = clamp(Math.sqrt(W*H*.44/n)*.82, 74, Math.min(W, H)*.30); this.fs.forEach((f, i) => { f.b.size = this.z*rnd(.94,1.06); f.rad = f.b.size*.52; if (first) { f.b.x = rnd(.1,.9)*W; f.b.y = -rnd(.1,1)*H*.9-i*this.z*.25; f.b.vx = rnd(-100,100); } }); if (this.items) this.tray(); }
  tray() { const on = new Set(Object.values(Save.wear)), L = Save.acc.filter(a => !on.has(a)), z = Math.min(84, (W-150)/Math.max(L.length, 4)*.9), old = this.items || []; this.items = L.map((id, i) => { const o = old.find(k => k.id === id) || { id, b: new Body(z, 6) }; const b = o.b; b.size = z; o.hx = 130+z*.5+i*z*1.12; o.hy = 62; if (!old.includes(o)) b.place(o.hx, o.hy); b.tx = o.hx; b.ty = o.hy; return o; }); }
  update(dt) {
    const fs = this.fs; this.bump -= dt; const g = 2100;
    for (const f of fs) {
      const b = f.b; f.hop -= dt; const ground = b.y > this.floor-f.rad-4;
      if (f.held) { b.kpos = 420; b.cpos = 24; b.tx = f.held.x+f.ox; b.ty = f.held.y+f.oy; f.mood = 2; } else { b.kpos = 0; b.vy += g*dt; b.vx *= Math.exp(-(ground ? 5 : .4)*dt); f.mood = f.joyT > 0 ? 1 : 0; f.joyT = (f.joyT || 0)-dt; if (f.hop < 0 && ground) { f.hop = rnd(1.6,6); b.vy = -rnd(480,900); b.vx += rnd(-170,170); b.squash(2.5); f.joyT = .8; } }
      const vy0 = b.vy; b.update(dt); b.trot = clamp(b.vx*.0005, -.5, .5);
      if (b.y > this.floor-f.rad && !f.held) { b.y = this.floor-f.rad; if (vy0 > 260) { b.squash(Math.min(vy0*.0055, 7)); b.ripple(.5, 1, Math.min(vy0*.0016, 2.4)); if (vy0 > 520 && this.bump < 0) { this.bump = .07; Sound.fx.squish(Math.min(vy0/1600, .8)); } } b.vy = -vy0*(vy0 > 200 ? .42 : 0); }
      if (b.x < f.rad) { b.x = f.rad; b.vx = Math.abs(b.vx)*.6; b.ripple(0,.5,1); } if (b.x > W-f.rad) { b.x = W-f.rad; b.vx = -Math.abs(b.vx)*.6; b.ripple(1,.5,1); } if (b.y < -H*1.5) b.vy = Math.max(b.vy, 0);
    }
    for (let i = 0; i < fs.length; i++) for (let j = i+1; j < fs.length; j++) { const a = fs[i], c = fs[j], A = a.b, B = c.b, dx = B.x-A.x, dy = B.y-A.y, d = Math.hypot(dx, dy) || 1, m = a.rad+c.rad; if (d < m) { const nx = dx/d, ny = dy/d, o = (m-d)*.5, wa = a.held ? 0 : 1, wb = c.held ? 0 : 1; A.x -= nx*o*wa; A.y -= ny*o*wa; B.x += nx*o*wb; B.y += ny*o*wb; const rv = (B.vx-A.vx)*nx+(B.vy-A.vy)*ny; if (rv < 0) { const k = -rv*.72; A.vx -= nx*k*wa; A.vy -= ny*k*wa; B.vx += nx*k*wb; B.vy += ny*k*wb; if (rv < -140) { const q = Math.min(-rv*.0018, 2); A.push(.5+nx*.4, .5+ny*.4, -nx*q, -ny*q, .3); B.push(.5-nx*.4, .5-ny*.4, nx*q, ny*q, .3); } } } }
    for (const o of this.items) { if (o.held) { o.b.tx = o.held.x; o.b.ty = o.held.y-20; o.b.kpos = 420; o.b.cpos = 26; } else { o.b.tx = o.hx; o.b.ty = o.hy+Math.sin(T*2+o.hx)*3; o.b.kpos = 90; o.b.cpos = 11; } o.b.update(dt); }
  }
  draw() { const th = this.th; drawBg(th); for (const f of this.fs) { const b = f.b, h = clamp(1-(this.floor-f.rad-b.y)/(H*.7), .15, 1); R.soft(b.x, this.floor-2, f.rad*(.7+.5*h), f.rad*.24, th.dark, .55*h, 0, .5); } for (const f of this.fs) f.draw(); for (const o of this.items) if (!o.held) drawArt(o.b, o.id, { shadow: th.dark }); for (const o of this.items) if (o.held) drawArt(o.b, o.id, { shadow: th.dark }); }
  down(p) {
    for (const o of this.items) if (Math.hypot(p.x-o.b.x, p.y-o.b.y) < o.b.size*.62) { o.held = p; p.o = o; o.b.squash(3); Sound.fx.pop(1.3); Sound.say(ANAME[o.id]); return; }
    for (let i = this.fs.length-1; i >= 0; i--) { const f = this.fs[i]; if (!f.held && Math.hypot(p.x-f.b.x, p.y-f.b.y) < f.rad*1.12) { f.held = p; f.ox = f.b.x-p.x; f.oy = f.b.y-p.y; p.f = f; p.t0 = T; p.x0 = p.x; p.y0 = p.y; f.b.poke(p.x, p.y, 1.6); Sound.fx.squish(1); Sound.say(Art.info(f.ch).sound); this.fs.push(...this.fs.splice(i, 1)); return; } } Sound.fx.squish(.4); burst(p.x, p.y, 5, J.map(j => j[2]), { s: 10, v: 200 });
  }
  up(p) {
    if (p.f) { const f = p.f; f.held = null; const tap = T-p.t0 < .3 && Math.hypot(p.x-p.x0, p.y-p.y0) < 16; if (tap) { f.b.vy = -1050; f.b.vx += rnd(-120,120); f.b.squash(4); burst(f.b.x, f.b.y+f.rad*.6, 8, f.col[0], { s: 11 }); } else { const k = Math.min(1, 1700/(Math.hypot(f.b.vx, f.b.vy)||1)); f.b.vx *= k; f.b.vy *= k; } f.joyT = 1.2; Sound.fx.boing(rnd(.9,1.4)); }
    if (p.o) { const o = p.o; o.held = null; let best = null, bd = this.z*.75; for (const f of this.fs) { const d = Math.hypot(f.b.x-p.x, f.b.y-p.y); if (d < bd) { bd = d; best = f; } } if (best) { best.wear(o.id); Save.wear[best.ch] = o.id; save(); this.tray(); best.joyT = 2; best.b.vy = -800; best.b.squash(4); Sound.fx.sparkle(); Sound.fx.plop(); twinkle(best.b.x, best.b.y, best.rad, 12); burst(best.b.x, best.b.y, 16, J.map(j => j[0])); } else Sound.fx.lose(); }
  }
  button(id) { if (id === 'bBack') go(() => new Home(), 60, 60, J[1]); }
}

/* ───────── 쉬는 시간 ───────── */
class Rest extends Scene {
  constructor() { super(); this.th = TH.rest; }
  enter() { resting = true; this.fs = [...'말랑이'].map((c, i) => { const f = new Friend(c, 100, 10); f.col = J[[8,6,4][i]]; f.mood = 3; return f; }); this.layout(); Sound.bgm = false; Sound.fx.sleepy(); this.after(1.2, () => Sound.say(callName()+'말랑이가 졸리대. 우리 눈도 쉬고, 조금 있다 또 놀자!', { rate: .93, pitch: .86 })); show('bParent'); }
  layout() { const z = Math.min(W*.24, H*.34); this.fs.forEach((f, i) => { f.b.size = z; f.b.place(W/2+(i-1)*z*1.12, H*.45); }); clearLabels(); const d = label('코~ 말랑이가 자요', W/2, H*.75, Math.min(48, W*.07)); d.style.color = '#fff'; const e = label('부모님: 오른쪽 위 단추를 꾹 누르면 더 놀 수 있어요', W/2, H*.83, Math.min(21, W*.034)); e.style.color = '#e6e2ff'; }
  update(dt) { this.fs.forEach((f, i) => { f.b.ty = H*.45+Math.sin(T*1.1-i*.6)*7; f.b.update(dt); f.b.sy = 1+Math.sin(T*1.1-i*.6)*.035; }); if (Math.random() < dt*1.4) spawn(W*.5+rnd(-W*.3,W*.3), H*.35, { type: 6, s: rnd(10,26), g: -60, col: [.8,.85,1], life: 3, vr: 0, rot: 0 }); }
  draw() { drawBg(this.th); for (const f of this.fs) f.drawShadow(this.th); for (const f of this.fs) f.draw(); }
  down(p) { for (const f of this.fs) if (f.hit(p.x, p.y)) { f.b.poke(p.x, p.y, .8); Sound.fx.squish(.5); } }
  exit() { resting = false; played = 0; Sound.bgm = Save.bgm; }
}

/* ───────── 부모님 설정 ───────── */
{ const b = btn.bParent, r = b.querySelector('.ring'); let t0 = 0, raf = 0; const HOLD = 1100;
  const stop = () => { cancelAnimationFrame(raf); if (t0 && performance.now()-t0 < HOLD) tip('부모님 설정은 꾹 길게 눌러 주세요'); t0 = 0; r.style.setProperty('--p', '0%'); };
  const step = () => { const k = (performance.now()-t0)/HOLD; r.style.setProperty('--p', k*100+'%'); if (k >= 1) { t0 = 0; r.style.setProperty('--p', '0%'); openPanel(); } else raf = requestAnimationFrame(step); };
  b.addEventListener('pointerdown', () => { t0 = performance.now(); step(); }); for (const e of ['pointerup','pointerleave','pointercancel']) b.addEventListener(e, () => { if (t0) stop(); });
  b.addEventListener('keydown', e => { if (e.key === 'Enter') openPanel(); }); }
const panel = $('#panel'), seg = $('#pLimit');
for (const [v, t] of [[10,'10분'],[20,'20분'],[30,'30분'],[0,'없음']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = v; b.setAttribute('role', 'radio'); b.onclick = () => { Save.limit = v; save(); segPaint(); }; seg.append(b); }
/* 목소리 고르기: 바꾸면 바로 들려준다 */
const RATES = [[.68,'느리게'],[.86,'조금 느리게'],[1,'보통'],[1.15,'빠르게']], PITCHES = [[.85,'낮게'],[1,'보통'],[1.28,'높게'],[1.6,'아주 높게']];
const near = (L, v) => L.reduce((a, b) => Math.abs(b[0]-v) < Math.abs(a[0]-v) ? b : a)[0];
Save.rate = near(RATES, Save.rate); Save.pitch = near(PITCHES, Save.pitch);
const tune = () => Sound.tune(Save.voiceId, Save.rate, Save.pitch), tryVoice = () => Sound.say('가, 나, 다! 참 잘했어요!');
const voiceName = v => v.name.replace(/^Microsoft\s+/, '').replace(/\s*-\s*Korean.*$/i, '').replace(/\s*\((Korean|한국어)[^)]*\)+/i, '').replace(/^Yuna\b/, '유나').replace(/\(?Premium\)?/i, '(프리미엄)').replace(/\(?Enhanced\)?/i, '(고품질)').trim() || v.name;
function voicePaint() {
  const L = Sound.voices, s = $('#pWho'); s.textContent = ''; s.add(new Option('자동으로 고르기', '')); for (const v of L) s.add(new Option(voiceName(v), v.voiceURI)); s.value = L.some(v => v.voiceURI === Save.voiceId) ? Save.voiceId : '';
  $('#pVoiceBox').hidden = !$('#pVoice').checked || !L.length; $('#pWhoTip').textContent = L.length > 1 ? '고르면 바로 들려줘요.' : '이 기기에는 한국어 음성이 하나예요. 높이와 빠르기로 느낌을 바꿔 보세요.';
  $('#pVoiceTip').textContent = L.length ? '글자와 낱말을 소리 내어 읽어요.' : '한국어 목소리가 아직 없어요. iPad 설정 → 손쉬운 사용 → 말하기에서 한국어 음성을 받아 주세요.';
  for (const [id, k] of [['#pRate','rate'],['#pPitch','pitch']]) for (const b of $(id).children) b.setAttribute('aria-checked', +b.dataset.v === Save[k]);
}
for (const [id, k, L] of [['#pRate','rate',RATES],['#pPitch','pitch',PITCHES]]) for (const [v, t] of L) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = v; b.setAttribute('role', 'radio'); b.onclick = () => { Save[k] = v; save(); tune(); voicePaint(); tryVoice(); }; $(id).append(b); }
$('#pWho').onchange = e => { Save.voiceId = e.target.value; save(); tune(); tryVoice(); }; $('#pTry').onclick = tryVoice;
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', () => { if (!panel.hidden && document.activeElement !== $('#pWho')) voicePaint(); });
const segPaint = () => { for (const b of seg.children) b.setAttribute('aria-checked', +b.dataset.v === Save.limit); };
function openPanel() {
  $('#pName').value = name0 = Save.name; $('#pVoice').checked = Save.voice; $('#pBgm').checked = Save.bgm; segPaint(); voicePaint(); words0 = Save.words.join(); $('#pWord').value = ''; wordsPaint(); resetArm = false; $('#pReset').textContent = '기록 모두 지우기';
  const box = $('#pProg'); box.textContent = ''; for (const w of WORLDS.slice(0,3)) { const d = document.createElement('div'); for (const c of w.list) { const i = document.createElement('i'), n = Save.stars[c] || 0; i.textContent = c; i.dataset.s = '★'.repeat(n); if (n) i.className = 'd'; i.title = `${Save.plays[c] || 0}번 썼어요`; d.append(i); } box.append(d); } panel.hidden = false;
}
let resetArm = false, name0 = '', words0 = '';
/* 낱말 직접 넣기 */
function wordsPaint(msg) {
  const box = $('#pWords'); box.textContent = ''; for (const w of Save.words) { const b = document.createElement('button'); b.type = 'button'; b.textContent = w; b.setAttribute('aria-label', w+' 빼기'); b.onclick = () => { Save.words = Save.words.filter(x => x !== w); save(); wordsPaint(`'${w}' 낱말을 뺐어요.`); }; box.append(b); }
  $('#pWordTip').textContent = msg || (Save.words.length ? '낱말을 누르면 빠져요.' : `한글 ${WORD_LEN}글자까지, ${WORD_MAX}개까지 넣을 수 있어요. 낱말 놀이 맨 앞에 나와요.`);
}
function addWord() {
  const el = $('#pWord'), raw = el.value.replace(/\s+/g, ''), w = cleanWord(raw); if (!raw) return;
  if (!w || w !== raw.normalize('NFC')) return wordsPaint('완성된 한글만 넣을 수 있어요.'); if (w.length > WORD_LEN) return wordsPaint(`${WORD_LEN}글자까지만 넣을 수 있어요.`);
  if (Save.words.includes(w) || w === nameOk() || Art.WORDS.some(k => k[0] === w)) return wordsPaint(`'${w}' 낱말은 이미 있어요.`); if (Save.words.length >= WORD_MAX) return wordsPaint(`${WORD_MAX}개까지만 넣을 수 있어요. 하나를 빼고 넣어 주세요.`);
  Save.words.push(w); save(); el.value = ''; wordsPaint(`'${w}' 낱말을 넣었어요.`);
}
$('#pWordAdd').onclick = addWord; for (const id of ['#pWord','#pName']) $(id).addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; e.preventDefault(); id === '#pWord' ? addWord() : e.target.blur(); });
const readName = () => { Save.name = [...$('#pName').value.trim()].filter(Hangul.isHangul).join(''); }; $('#pName').addEventListener('input', () => { readName(); save(); });
function closePanel() { readName(); addWord(); const ch = name0 !== Save.name || words0 !== Save.words.join(); Save.voice = Sound.voice = $('#pVoice').checked; Save.bgm = $('#pBgm').checked; if (!resting) Sound.bgm = Save.bgm; save(); $('#pName').blur(); $('#pWord').blur(); panel.hidden = true; scrollTo(0, 0); if (resting) return go(() => new Home()); if (scene instanceof Home || (scene instanceof WorldMap && (ch || resetArm === 2))) setScene(scene instanceof Home ? new Home() : new WorldMap(scene.w)); }
$('#pVoice').onchange = e => { Save.voice = Sound.voice = e.target.checked; save(); voicePaint(); }; $('#pBgm').onchange = e => { Sound.bgm = e.target.checked; };
$('#pDone').onclick = $('#pClose').onclick = closePanel; panel.querySelector('form').onsubmit = e => { e.preventDefault(); $('#pName').blur(); };
$('#pReset').onclick = e => { if (!resetArm) { resetArm = true; e.target.textContent = '한 번 더 누르면 지워져요'; return; } Object.assign(Save, { stars: {}, plays: {}, acc: [], wear: {}, egg: 0 }); save(); openPanel(); resetArm = 2; e.target.textContent = '지웠어요'; };

/* ───────── 손가락과 펜슬 ───────── */
const cv = $('#gl'), pts = new Map(); let started = false, penT = -9;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (!started) { started = true; if (scene.greet) setTimeout(() => scene.greet && scene.greet(), 250); } Sound.start(); if (e.pointerType === 'pen') penT = T; else if (e.pointerType === 'touch' && T-penT < 1.5) return;   // 펜슬을 쓸 때 손바닥은 무시
  if (pts.has(e.pointerId)) end(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} const p = { id: e.pointerId, x: e.clientX, y: e.clientY }; pts.set(p.id, p); p.dim = { x: p.x, y: p.y, s: 0, v: 5, r: Math.min(W, H)*.075, on: true }; R.touches.unshift(p.dim); if (R.touches.length > 6) R.touches.length = 6; if (!wipe.on) scene.down(p);
});
cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; e.preventDefault(); if (e.pointerType === 'pen') penT = T; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of L.length ? L : [e]) { p.x = q.clientX; p.y = q.clientY; if (!wipe.on) scene.move(p); } p.dim.x = p.x; p.dim.y = p.y; });
function end(e) { const p = pts.get(e.pointerId); if (!p) return; pts.delete(p.id); p.dim.on = false; if (scene) scene.up(p); } for (const n of ['pointerup','pointercancel']) cv.addEventListener(n, end); for (const n of ['touchend','pointerup','click']) document.addEventListener(n, () => Sound.unlock(), true);
for (const n of ['touchmove','gesturestart','gesturechange','dblclick','contextmenu']) document.addEventListener(n, e => { if (!e.target.closest || !e.target.closest('#panel')) e.preventDefault(); }, { passive: false });
onBtn = id => scene.button && scene.button(id);

/* ───────── 돌리기 ───────── */
function fit() { W = innerWidth; H = innerHeight; R.resize(W, H); if (scene && scene.jobs) scene.layout(); }
let prev = 0, slow = 0, frames = 0;
function step(dt) {
  T += dt; for (const t of R.touches) { t.v += (((t.on ? 1 : 0)-t.s)*(t.on ? 420 : 300)-t.v*(t.on ? 26 : 9))*dt; t.s += t.v*dt; } for (let i = R.touches.length-1; i >= 0; i--) { const t = R.touches[i]; if (!t.on && Math.abs(t.s) < .01 && Math.abs(t.v) < .1) R.touches.splice(i, 1); }
  scene.tick(dt); stepParts(dt); if (!resting && panel.hidden && !document.hidden) played += dt;
  if (wipe.on) { wipe.t += dt; if (wipe.t > .5 && wipe.next) { const f = wipe.next; wipe.next = null; setScene(f()); wipe.x = W/2; wipe.y = H/2; } if (wipe.t > 1.02) wipe.on = false; }
}
function draw() {
  R.begin(T); scene.draw(); drawParts(); if (wipe.on) { const m = Math.hypot(W, H)*(wipe.next ? 1.12 : .62), k = wipe.next ? wipe.t/.5 : 1-(wipe.t-.5)/.52, e = clamp(k, 0, 1), z = wipe.next ? e*e*(3-2*e) : e*e; R.wipe(wipe.x, wipe.y, m*z+1, wipe.col); } hand.draw();
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t-prev)/1000; prev = t; const dt = clamp(raw, .001, .05); step(dt); draw();
  if (raw < .2) { frames++; slow += raw; if (frames >= 90) { const avg = slow/frames; if (avg > .026 && R.scale > .55) R.setScale(R.scale*.82); frames = 0; slow = 0; } }         // 느린 기기에서는 해상도를 낮춰 부드럽게
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { for (const p of [...pts.values()]) end({ pointerId: p.id }); Sound.suspend(); } else if (started) Sound.resume(); });
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
Sound.voice = Save.voice; Sound.bgm = Save.bgm; tune();
if (!R.init(cv)) { const d = document.createElement('p'); d.textContent = '이 기기에서는 젤리를 그릴 수 없어요. iPadOS 15 이상 Safari에서 열어 주세요.'; d.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;padding:24px;text-align:center'; document.body.append(d); }
else { fit(); setScene(new Home()); requestAnimationFrame(t => { prev = t; loop(t); }); Cloud.init(); }
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && self === top && $('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => {});
