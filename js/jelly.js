'use strict';
/* 거리장(Field): 획을 "찍으면" 젤리 모양이 된다. 새로 찍은 자리만 다시 계산하므로 손가락을 따라 실시간으로 차오른다.
   채널: R=획까지 거리(부드럽게 합침)  G=부은 시각  B=색 흐름 위치 */
class Field {
  constructor(n = 256) {
    this.n = n; const N = n*n;
    this.acc = new Float32Array(N); this.accT = new Float32Array(N); this.accH = new Float32Array(N);
    this.cur = new Float32Array(N).fill(9); this.curT = new Float32Array(N); this.curH = new Float32Array(N);
    this.data = new Float32Array(N*4); for (let i = 0; i < N; i++) { this.data[i*4] = .25; this.data[i*4+1] = -10; this.data[i*4+3] = 1; }
    this.tex = { n, data: this.data, gen: -1 };
  }
  stamp(x0, y0, x1, y1, t, h) {
    const n = this.n, K = .012, CUT = .2, sc = n/SPAN, w = c => Math.max(0, Math.min(n-1, c));
    const ix0 = w(Math.floor((Math.min(x0,x1)-CUT+PAD)*sc)), ix1 = w(Math.ceil((Math.max(x0,x1)+CUT+PAD)*sc)), iy0 = w(Math.floor((Math.min(y0,y1)-CUT+PAD)*sc)), iy1 = w(Math.ceil((Math.max(y0,y1)+CUT+PAD)*sc));
    const dx = x1-x0, dy = y1-y0, L = dx*dx+dy*dy || 1e-9, { cur, curT, curH, acc, accT, accH, data } = this;
    for (let j = iy0; j <= iy1; j++) {
      const py = (j+.5)/sc-PAD-y0; let i = j*n+ix0;
      for (let k = ix0; k <= ix1; k++, i++) {
        const px = (k+.5)/sc-PAD-x0; let u = (px*dx+py*dy)/L; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const ex = px-u*dx, ey = py-u*dy, d = Math.sqrt(ex*ex+ey*ey);
        if (d < cur[i] && d < CUT) {
          cur[i] = d; curT[i] = t; curH[i] = h;
          const e = Math.exp(-d/K), S = acc[i]+e, q = i*4;
          data[q] = Math.min(.25, -K*Math.log(S)); data[q+1] = (accT[i]+e*t)/S; data[q+2] = (accH[i]+e*h)/S;
        }
      }
    }
    const D = this.tex.dirty;
    this.tex.dirty = D ? [Math.min(D[0],ix0), Math.min(D[1],iy0), Math.max(D[2],ix1), Math.max(D[3],iy1)] : [ix0, iy0, ix1, iy1];
  }
  /* 한 획이 끝나면 굳힌다 */
  commit() {
    const K = .012, { cur, curH, acc, accT, accH, data } = this;
    for (let i = 0; i < cur.length; i++) if (cur[i] < 9) { const e = Math.exp(-cur[i]/K); acc[i] += e; accT[i] += e*-10; accH[i] += e*curH[i]; cur[i] = 9; data[i*4+1] = -10; }
    this.tex.dirty = [0, 0, this.n-1, this.n-1];
  }
  static letter(g, n = 256) {
    const f = new Field(n); let base = 0;
    for (const s of g.strokes) {
      const k = 3; for (let i = 0; i < s.pts.length-1; i += k) { const a = s.pts[i], b = s.pts[Math.min(i+k, s.pts.length-1)]; f.stamp(a[0], a[1], b[0], b[1], -10, (base+i*s.step)/g.total); }
      base += s.len; f.commit();
    }
    f.slim(); return f;
  }
  slim() { this.acc = this.accT = this.accH = this.cur = this.curT = this.curH = null; return this; }
}
const letterCache = new Map();
function letterField(ch, n = 128) {
  const k = ch+n; let f = letterCache.get(k);
  if (!f) { f = Field.letter(Hangul.glyph(ch), n); letterCache.set(k, f); }
  return f;
}

/* 말랑이 몸: 위치/회전/크기 용수철 + 격자 용수철(찌르기, 잡아당기기, 출렁임) */
class Body {
  constructor(size = 100, n = 10) {
    this.n = n; this.size = size; const m = (n+1)*(n+1);
    this.u = new Float32Array(m*2); this.v = new Float32Array(m*2); this.buf = new Float32Array(m*5);
    this.x = this.y = this.tx = this.ty = 0; this.vx = this.vy = 0; this.sx = this.sy = 1; this.vsx = this.vsy = 0; this.rot = this.vrot = this.trot = 0;
    this.scl = 1; this.tscl = 1; this.vscl = 0; this.kpos = 90; this.cpos = 11; this.stiff = 230; this.damp = 4.6; this.seed = Math.random()*20;
    this.grabs = new Map(); this.e = 1; this.lag = .3; this.give = 1;                 // give: 말랑한 정도. 1보다 작으면 덜 출렁이고 빨리 멎는다
  }
  place(x, y) { this.x = this.tx = x; this.y = this.ty = y; this.vx = this.vy = 0; return this; }
  local(wx, wy) { const c = Math.cos(-this.rot), s = Math.sin(-this.rot), dx = wx-this.x, dy = wy-this.y, z = this.size*this.scl; return [(dx*c-dy*s)/(z*this.sx)+.5, (dx*s+dy*c)/(z*this.sy)+.5]; }
  disp(px, py) {
    const n = this.n, fx = Math.max(0, Math.min(n-.001, (px+EXT)/1.5*n)), fy = Math.max(0, Math.min(n-.001, (py+EXT)/1.5*n)), ix = fx|0, iy = fy|0, a = fx-ix, b = fy-iy, i = (iy*(n+1)+ix)*2, u = this.u, r = (n+1)*2;
    return [(u[i]*(1-a)+u[i+2]*a)*(1-b)+(u[i+r]*(1-a)+u[i+r+2]*a)*b, (u[i+1]*(1-a)+u[i+3]*a)*(1-b)+(u[i+r+1]*(1-a)+u[i+r+3]*a)*b];
  }
  world(px, py) { const [ux, uy] = this.disp(px, py), z = this.size*this.scl, X = (px-.5+ux)*z*this.sx, Y = (py-.5+uy)*z*this.sy, c = Math.cos(this.rot), s = Math.sin(this.rot); return [this.x+X*c-Y*s, this.y+X*s+Y*c]; }
  each(f) { const n = this.n; let i = 0; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++, i += 2) f(x/n*1.5-EXT, y/n*1.5-EXT, i); }
  /* 콕! 찌르면 둘레로 밀려난다 */
  poke(wx, wy, k = 1, rad = .22) {
    const [a, b] = this.local(wx, wy); this.e = 1; k *= this.give;
    this.each((x, y, i) => { const dx = x-a, dy = y-b, d2 = dx*dx+dy*dy, g = Math.exp(-d2/(rad*rad)), d = Math.sqrt(d2)+.03; this.v[i] += dx/d*g*k*3.2; this.v[i+1] += dy/d*g*k*3.2; });
  }
  push(px, py, vx, vy, rad = .16) { this.e = 1; vx *= this.give; vy *= this.give; this.each((x, y, i) => { const dx = x-px, dy = y-py, g = Math.exp(-(dx*dx+dy*dy)/(rad*rad)); this.v[i] += vx*g; this.v[i+1] += vy*g; }); }
  ripple(px, py, k = 1) { this.e = 1; k *= this.give; this.each((x, y, i) => { const dx = x-px, dy = y-py, d = Math.hypot(dx, dy)+.05; this.v[i] += dx/d*k*(1-d*.5); this.v[i+1] += dy/d*k*(1-d*.5); }); }
  grab(id, wx, wy) { const [a, b] = this.local(wx, wy); this.grabs.set(id, { a, b, x: a, y: b }); this.e = 1; }
  drag(id, wx, wy) { const g = this.grabs.get(id); if (g) { const [x, y] = this.local(wx, wy); g.x = x; g.y = y; } }
  release(id) { this.grabs.delete(id); }
  squash(k) { k *= this.give; this.vsy -= k; this.vsx += k*.8; }
  update(dt) {
    const steps = Math.max(1, Math.min(4, Math.round(dt*120))), h = dt/steps, n = this.n, w = n+1, u = this.u, v = this.v, lag = this.lag*this.give, damp = this.damp/this.give, sd = 8/this.give;
    for (let st = 0; st < steps; st++) {
      const ox = this.x, oy = this.y;
      if (this.kpos) { this.vx += ((this.tx-this.x)*this.kpos-this.vx*this.cpos)*h; this.vy += ((this.ty-this.y)*this.kpos-this.vy*this.cpos)*h; }
      this.x += this.vx*h; this.y += this.vy*h;
      this.vsx += ((1-this.sx)*260-this.vsx*sd)*h; this.sx = Math.max(.4, this.sx+this.vsx*h); this.vsy += ((1-this.sy)*260-this.vsy*sd)*h; this.sy = Math.max(.4, this.sy+this.vsy*h);
      this.vrot += ((this.trot-this.rot)*150-this.vrot*7)*h; this.rot += this.vrot*h;
      this.vscl += ((this.tscl-this.scl)*170-this.vscl*13)*h; this.scl = Math.max(.001, this.scl+this.vscl*h);
      const z = Math.max(20, this.size*this.scl), mx = (this.x-ox)/z*lag, my = (this.y-oy)/z*lag;
      if (this.e < 1e-5 && Math.abs(mx)+Math.abs(my) < 1e-4 && !this.grabs.size) continue;
      let en = 0;
      for (let y = 0, i = 0; y <= n; y++) for (let x = 0; x <= n; x++, i += 2) {
        const l = x ? i-2 : i, r = x < n ? i+2 : i, t = y ? i-w*2 : i, b = y < n ? i+w*2 : i;
        const rx = x/n-.5, ry = y/n-.5, wt = (rx*rx+ry*ry)*2.2;
        v[i] += ((u[l]+u[r]+u[t]+u[b]-4*u[i])*1500-u[i]*this.stiff-v[i]*damp)*h; v[i+1] += ((u[l+1]+u[r+1]+u[t+1]+u[b+1]-4*u[i+1])*1500-u[i+1]*this.stiff-v[i+1]*damp)*h;
        u[i] -= mx*wt; u[i+1] -= my*wt;
      }
      for (const g of this.grabs.values()) {
        const dx = Math.max(-.45, Math.min(.45, g.x-g.a)), dy = Math.max(-.45, Math.min(.45, g.y-g.b));
        for (let y = 0, i = 0; y <= n; y++) for (let x = 0; x <= n; x++, i += 2) { const X = x/n*1.5-EXT-g.a, Y = y/n*1.5-EXT-g.b, k = Math.exp(-(X*X+Y*Y)/.05); v[i] += (dx-u[i])*k*2600*h; v[i+1] += (dy-u[i+1])*k*2600*h; }
      }
      for (let i = 0; i < u.length; i++) { u[i] += v[i]*h; if (u[i] > .5) u[i] = .5; else if (u[i] < -.5) u[i] = -.5; en += v[i]*v[i]+u[i]*u[i]*40; }
      this.e = en;
    }
    return this;
  }
  verts() {
    const n = this.n, w = n+1, b = this.buf, u = this.u, z = this.size*this.scl, c = Math.cos(this.rot), s = Math.sin(this.rot), g = n/1.5; let k = 0;
    for (let y = 0, i = 0; y <= n; y++) for (let x = 0; x <= n; x++, i += 2) {
      const px = x/n*1.5-EXT, py = y/n*1.5-EXT, X = (px-.5+u[i])*z*this.sx, Y = (py-.5+u[i+1])*z*this.sy;
      const div = (x && x < n ? (u[i+2]-u[i-2])*g/2 : 0)+(y && y < n ? (u[i+w*2+1]-u[i-w*2+1])*g/2 : 0);
      b[k++] = this.x+X*c-Y*s; b[k++] = this.y+X*s+Y*c; b[k++] = px; b[k++] = py; b[k++] = Math.max(-.5, Math.min(.5, -div));
    }
    return b;
  }
}
