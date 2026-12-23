'use strict';
/* 한글 획순 엔진
   글자 하나를 [0,1]x[0,1] 칸 안의 "획" 목록으로 바꿔 준다.
   폰트를 쓰지 않으므로 어떤 음절이든(아이 이름 포함) 올바른 순서로 따라 쓸 수 있다. */
const Hangul = (() => {
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
  const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
  const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const PAIR = { ㄲ:'ㄱㄱ', ㄸ:'ㄷㄷ', ㅃ:'ㅂㅂ', ㅆ:'ㅅㅅ', ㅉ:'ㅈㅈ', ㄳ:'ㄱㅅ', ㄵ:'ㄴㅈ', ㄶ:'ㄴㅎ', ㄺ:'ㄹㄱ',
    ㄻ:'ㄹㅁ', ㄼ:'ㄹㅂ', ㄽ:'ㄹㅅ', ㄾ:'ㄹㅌ', ㄿ:'ㄹㅍ', ㅀ:'ㄹㅎ', ㅄ:'ㅂㅅ' };

  /* 모서리를 둥글린 꺾은선. a = [x0,y0,x1,y1,...] */
  const P = (r, ...a) => {
    const n = a.length / 2, ops = [['M', a[0], a[1]]];
    for (let i = 1; i < n - 1; i++) {
      const x = a[2*i], y = a[2*i+1], px = a[2*i-2], py = a[2*i-1], nx = a[2*i+2], ny = a[2*i+3];
      const l1 = Math.hypot(px-x, py-y), l2 = Math.hypot(nx-x, ny-y), k = Math.min(r, l1*.45, l2*.45);
      ops.push(['L', x+(px-x)/l1*k, y+(py-y)/l1*k], ['Q', x, y, x+(nx-x)/l2*k, y+(ny-y)/l2*k]);
    }
    ops.push(['L', a[2*n-2], a[2*n-1]]);
    return ops;
  };
  const O = (cx, cy, r) => [['O', cx, cy, r]];           // 위에서 시작해 왼쪽으로 도는 동그라미

  /* 자음: 표준 획순. slant = 세로 모음 옆에서 비스듬히 내려오는 꼴 */
  const CONS = {
    ㄱ: s => s ? [[['M',.04,.08],['L',.74,.08],['Q',.93,.08,.89,.26],['Q',.78,.74,.08,.98]]]
              : [P(.12, .08,.12, .9,.12, .88,.94)],
    ㄴ: () => [P(.12, .1,.06, .1,.9, .94,.9)],
    ㄷ: () => [P(.1, .1,.1, .92,.1), P(.12, .1,.1, .1,.9, .95,.9)],
    ㄹ: () => [P(.1, .1,.06, .9,.06, .9,.5), P(.1, .1,.5, .9,.5), P(.1, .1,.5, .1,.94, .95,.94)],
    ㅁ: () => [P(.1, .1,.1, .1,.92), P(.1, .1,.1, .9,.1, .9,.92), P(.1, .1,.92, .9,.92)],
    ㅂ: () => [P(.1, .1,.05, .1,.94), P(.1, .9,.05, .9,.94), P(.1, .2,.48, .8,.48), P(.1, .1,.94, .9,.94)],
    ㅅ: () => [[['M',.52,.05],['Q',.48,.62,.04,.95]], [['M',.42,.46],['Q',.6,.8,.97,.95]]],
    ㅈ: () => [[['M',.08,.1],['L',.74,.1],['Q',.92,.1,.84,.25],['Q',.62,.7,.04,.95]], [['M',.57,.57],['Q',.74,.83,.98,.95]]],
    ㅊ: () => [P(.1, .32,.0, .68,.0), [['M',.08,.27],['L',.74,.27],['Q',.92,.27,.84,.4],['Q',.62,.77,.04,.98]], [['M',.57,.66],['Q',.74,.88,.98,.98]]],
    ㅋ: s => s ? [[['M',.04,.08],['L',.74,.08],['Q',.93,.08,.89,.26],['Q',.78,.74,.08,.98]], P(.1, .04,.5, .70,.47)]
              : [P(.12, .08,.1, .9,.1, .88,.95), P(.1, .08,.5, .78,.5)],
    ㅌ: () => [P(.1, .1,.06, .92,.06), P(.1, .2,.49, .88,.49), P(.12, .1,.06, .1,.93, .95,.93)],
    ㅍ: () => [P(.1, .06,.1, .94,.1), P(.1, .3,.18, .3,.82), P(.1, .7,.18, .7,.82), P(.1, .02,.9, .98,.9)],
    ㅎ: () => [P(.1, .3,-.02, .7,-.02), P(.1, .04,.24, .96,.24), O(.5,.75,.335)],
    ㅇ: () => [O(.5,.5,.47)],
  };
  const FACE = { ㄱ:[.45,.1], ㄴ:[.5,.9], ㄷ:[.5,.9], ㄹ:[.5,.5], ㅁ:[.5,.1], ㅂ:[.5,.48], ㅅ:[.46,.42], ㅇ:[.5,.5], ㅈ:[.46,.1],
    ㅊ:[.46,.27], ㅋ:[.45,.09], ㅌ:[.5,.93], ㅍ:[.5,.1], ㅎ:[.5,.75] };

  const mapOps = (ops, f) => ops.map(o => {
    if (o[0] === 'O') { const [x, y] = f(o[1], o[2]); return ['O', x, y, f.r(o[3])]; }
    const q = [o[0]]; for (let i = 1; i < o.length; i += 2) q.push(...f(o[i], o[i+1])); return q;
  });
  const boxMap = (x, y, w, h) => { const f = (a, b) => [x + a*w, y + b*h]; f.r = r => r * Math.min(w, h * 1.02); return f; };

  function consonant(j, box, slant) {
    const [x, y, w, h] = box;
    if (PAIR[j]) {
      const [a, b] = PAIR[j], g = w * .1, hw = (w - g) / 2;
      return [...consonant(a, [x, y, hw, h], slant), ...consonant(b, [x + hw + g, y, hw, h], slant)];
    }
    let bx = box;
    if (j === 'ㅎ' || j === 'ㅊ') bx = [x, y - h * .1, w, h * 1.18];
    if (j === 'ㅎ') return [CONS.ㅎ()[0], CONS.ㅎ()[1]].map(s => mapOps(s, boxMap(...bx))).concat([O(x + w/2, bx[1] + bx[3]*.755, Math.min(w*.36, bx[3]*.265))]);
    return CONS[j](slant).map(s => mapOps(s, boxMap(...bx)));
  }

  /* 모음: 칸 전체 좌표. 획순: 왼→오, 위→아래 */
  const v = (x, a, b) => [['M', x, a], ['L', x, b]], hz = (y, a, b) => [['M', a, y], ['L', b, y]];
  const VOW = {
    ㅏ: { c:[.05,.17,.48,.66], s:[v(.73,.05,.95), hz(.49,.775,.97)] },
    ㅑ: { c:[.05,.17,.48,.66], s:[v(.73,.05,.95), hz(.36,.775,.97), hz(.64,.775,.97)] },
    ㅓ: { c:[.04,.19,.42,.62], s:[hz(.49,.575,.795), v(.84,.05,.95)] },
    ㅕ: { c:[.04,.19,.42,.62], s:[hz(.36,.575,.795), hz(.64,.575,.795), v(.84,.05,.95)] },
    ㅣ: { c:[.07,.17,.52,.66], s:[v(.83,.05,.95)] },
    ㅐ: { c:[.03,.18,.42,.64], s:[v(.62,.07,.93), hz(.49,.655,.865), v(.9,.05,.95)] },
    ㅒ: { c:[.03,.18,.42,.64], s:[v(.62,.07,.93), hz(.36,.655,.865), hz(.64,.655,.865), v(.9,.05,.95)] },
    ㅔ: { c:[.02,.2,.36,.6], s:[hz(.49,.48,.645), v(.68,.07,.93), v(.92,.05,.95)] },
    ㅖ: { c:[.02,.2,.36,.6], s:[hz(.36,.48,.645), hz(.64,.48,.645), v(.68,.07,.93), v(.92,.05,.95)] },
    ㅗ: { c:[.24,.04,.52,.44], s:[v(.5,.66,.815), hz(.86,.05,.95)], h:1 },
    ㅛ: { c:[.24,.04,.52,.44], s:[v(.35,.66,.815), v(.65,.66,.815), hz(.86,.05,.95)], h:1 },
    ㅜ: { c:[.24,.04,.52,.42], s:[hz(.62,.05,.95), v(.5,.665,.95)], h:1 },
    ㅠ: { c:[.24,.04,.52,.42], s:[hz(.62,.05,.95), v(.34,.665,.95), v(.66,.665,.95)], h:1 },
    ㅡ: { c:[.22,.08,.56,.5], s:[hz(.8,.05,.95)], h:1 },
    ㅘ: { c:[.1,.07,.42,.38], s:[v(.31,.55,.74), hz(.78,.04,.6), v(.77,.05,.95), hz(.46,.81,.97)] },
    ㅙ: { c:[.08,.07,.38,.38], s:[v(.27,.55,.76), hz(.78,.03,.52), v(.66,.07,.93), hz(.46,.66,.9), v(.92,.05,.95)] },
    ㅚ: { c:[.1,.07,.46,.4], s:[v(.33,.57,.76), hz(.78,.04,.64), v(.86,.05,.95)] },
    ㅝ: { c:[.1,.05,.4,.36], s:[hz(.55,.03,.6), v(.3,.55,.9), hz(.74,.5,.8), v(.84,.05,.95)] },
    ㅞ: { c:[.08,.05,.36,.36], s:[hz(.55,.02,.5), v(.25,.55,.9), hz(.74,.42,.64), v(.68,.07,.93), v(.92,.05,.95)] },
    ㅟ: { c:[.1,.06,.46,.4], s:[hz(.6,.04,.64), v(.33,.6,.93), v(.86,.05,.95)] },
    ㅢ: { c:[.1,.12,.46,.44], s:[hz(.76,.04,.64), v(.86,.05,.95)] },
  };
  /* 모음만 따로 쓸 때(ㅏ, ㅑ ...) */
  const VSOLO = { ㅏ:[v(.42,.06,.94), hz(.5,.42,.8)], ㅓ:[hz(.5,.2,.56), v(.6,.06,.94)] };

  /* 획(ops) → 고르게 나눈 점들 */
  function sample(ops, step = .012) {
    const raw = []; let x = 0, y = 0;
    for (const o of ops) {
      if (o[0] === 'M') { x = o[1]; y = o[2]; raw.push([x, y]); }
      else if (o[0] === 'L') { x = o[1]; y = o[2]; raw.push([x, y]); }
      else if (o[0] === 'Q') { for (let i = 1; i <= 24; i++) { const t = i/24, u = 1-t; raw.push([u*u*x+2*u*t*o[1]+t*t*o[3], u*u*y+2*u*t*o[2]+t*t*o[4]]); } x = o[3]; y = o[4]; }
      else if (o[0] === 'O') { for (let i = 0; i <= 90; i++) { const a = -Math.PI/2 - i/90*Math.PI*2; raw.push([o[1]+Math.cos(a)*o[3], o[2]+Math.sin(a)*o[3]]); } }
    }
    let len = 0; const cum = [0];
    for (let i = 1; i < raw.length; i++) { len += Math.hypot(raw[i][0]-raw[i-1][0], raw[i][1]-raw[i-1][1]); cum.push(len); }
    const n = Math.max(2, Math.ceil(len/step)), pts = []; let k = 1;
    for (let i = 0; i <= n; i++) {
      const s = len*i/n; while (k < cum.length-1 && cum[k] < s) k++;
      const t = (s-cum[k-1])/((cum[k]-cum[k-1])||1);
      pts.push([raw[k-1][0]+(raw[k][0]-raw[k-1][0])*t, raw[k-1][1]+(raw[k][1]-raw[k-1][1])*t]);
    }
    return { pts, len, step: len/n };
  }

  const decompose = ch => {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return null;
    return [CHO[Math.floor(c/588)], JUNG[Math.floor(c%588/28)], JONG[c%28]];
  };

  const cache = {};
  function glyph(ch) {
    if (cache[ch]) return cache[ch];
    let ops, r = .078, face = [.5,.5], fs = .16;
    const d = decompose(ch);
    if (d) {
      const [cho, jung, jong] = d, V = VOW[jung], ky = jong ? .63 : 1;
      const tl = V.h && (cho === 'ㅎ' || cho === 'ㅊ') ? .92 : 1, box = [V.c[0], V.c[1]*ky, V.c[2], V.c[3]*ky*tl];
      const up = V.s.map(s => mapOps(s, boxMap(0, 0, 1, ky)));
      const slant = !V.h && !jong && (cho === 'ㄱ' || cho === 'ㅋ' || cho === 'ㄲ');
      ops = [...consonant(cho, box, slant), ...up];
      if (jong) { const ti = /[ㄹㅌㅎㅊㄺㄻㄼㄽㄾㄿㅀㄵㄶ]/.test(jong); ops.push(...consonant(jong, ti ? [.2, .695, .6, .29] : [.2, .71, .6, .25], false)); r = ti || (tl < 1) ? .044 : .05; fs = .11; }
      else if (V.h) r = .066;
      else if (PAIR[cho] || jung.match(/[ㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ]/)) r = .06;
      const k = PAIR[cho] ? PAIR[cho][0] : cho, f = FACE[k];
      const w = PAIR[cho] ? box[2]*.45 : box[2], tall = k === 'ㅎ' || k === 'ㅊ';
      face = [box[0] + f[0]*w, (tall ? box[1]-box[3]*.1 : box[1]) + f[1]*box[3]*(tall ? 1.18 : 1)];
      if (k === 'ㅇ') fs = jong ? .15 : V.h ? .19 : .21; else fs = Math.min(fs, r*2.1);
    } else if (CONS[ch]) {
      ops = consonant(ch, [.14,.14,.72,.72], false); r = .092;
      const f = FACE[ch], tall = ch === 'ㅎ' || ch === 'ㅊ', by = tall ? .14-.072 : .14, bh = tall ? .72*1.18 : .72;
      face = [.14+f[0]*.72, by+f[1]*bh]; fs = ch === 'ㅇ' ? .3 : .19;
    } else if (VOW[ch]) { ops = VSOLO[ch] || VOW[ch].s; r = .09; }
    else return null;
    const strokes = ops.map(o => sample(o));
    /* 글자를 칸 가운데로 */
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const s of strokes) for (const [x, y] of s.pts) { x0 = Math.min(x0,x); x1 = Math.max(x1,x); y0 = Math.min(y0,y); y1 = Math.max(y1,y); }
    const dx = .5-(x0+x1)/2, dy = .5-(y0+y1)/2;
    for (const s of strokes) for (const p of s.pts) { p[0] += dx; p[1] += dy; }
    const total = strokes.reduce((a, s) => a + s.len, 0);
    return cache[ch] = { ch, strokes, r, total, face: [face[0]+dx, face[1]+dy], fs };
  }
  const at = (st, s) => {
    const f = Math.max(0, Math.min(st.pts.length-1, s/st.step)), i = Math.min(st.pts.length-2, Math.floor(f)), t = f-i, a = st.pts[i], b = st.pts[i+1];
    return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, Math.atan2(b[1]-a[1], b[0]-a[0])];
  };
  const hasJong = ch => { const d = decompose(ch); return !!(d && d[2]); };
  return { glyph, at, hasJong, decompose, isHangul: ch => !!decompose(ch) };
})();
