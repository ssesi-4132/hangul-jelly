'use strict';
/* 모든 소리는 코드로 합성한다(음원 파일 없음). 따라 쓸 때 나는 음은 배경음악의 지금 화음에서 골라서 늘 어울린다. */
const Sound = (() => {
  let ac = null, master, sfx, music, verb, noiseBuf, bgmOn = true, voiceOn = true, koVoice = null, nextBar = 0, bar = 0, timer = 0;
  const midi = m => 440*Math.pow(2, (m-69)/12);
  const CH = [[60,64,67,71],[57,60,64,67],[65,69,72,76],[67,71,74,77]];                       // Cmaj7 Am7 Fmaj7 G7
  const SCALE = [[60,62,64,67,69],[57,60,62,64,67],[65,67,69,72,74],[62,67,69,71,74]];
  let chord = 0;

  function start() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}  // 무음 모드에서도 소리 나게
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A({ latencyHint: 'interactive' }); ac.resume().catch(() => {});
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = .9; master.connect(comp);
    sfx = ac.createGain(); sfx.connect(master); music = ac.createGain(); music.gain.value = bgmOn ? .34 : 0; music.connect(master);
    const n = ac.sampleRate, ir = ac.createBuffer(2, n*1.3, n);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random()*2-1)*Math.pow(1-i/d.length, 3.2); }
    const cv = ac.createConvolver(); cv.buffer = ir; verb = ac.createGain(); verb.gain.value = .26; verb.connect(cv); cv.connect(master);
    noiseBuf = ac.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random()*2-1;
    nextBar = ac.currentTime+.15; clearInterval(timer); timer = setInterval(sched, 120);
  }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t+a); g.gain.exponentialRampToValueAtTime(.0001, t+a+d); };
  function tone(f, t, { v = .3, d = .5, a = .004, type = 'sine', to, bend = .05, out = sfx, rev = .5 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t+bend);
    env(g, t, a, v, d); o.connect(g); g.connect(out); if (rev) { const r = ac.createGain(); r.gain.value = rev; g.connect(r); r.connect(verb); } o.start(t); o.stop(t+a+d+.05);
  }
  function noise(t, { v = .2, d = .15, f = 800, to = 300, q = 2, out = sfx } = {}) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t+d);
    env(g, t, .006, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()*.5); s.stop(t+d+.05);
  }
  /* 젤리 마림바 */
  function pluck(m, t, v = .3, out = sfx, rev = .5) { const f = midi(m); tone(f*1.03, t, { v, d: .42, to: f, bend: .03, out, rev }); tone(f*4, t, { v: v*.16, d: .07, out, rev: 0 }); tone(f*2, t, { v: v*.12, d: .2, out, rev: 0 }); }
  const S = f => (...a) => { if (ac && ac.state === 'running') try { f(ac.currentTime+.002, ...a); } catch (e) {} };

  function sched() {
    if (!ac || ac.state !== 'running') return;
    if (nextBar < ac.currentTime-1) nextBar = ac.currentTime+.1;
    while (nextBar < ac.currentTime+.4) {
      const b = .30, t = nextBar, c = CH[bar%4]; chord = bar%4;
      tone(midi(c[0]-24), t, { v: .34, d: .8, out: music, rev: .1 }); tone(midi(c[0]-12), t+b*4, { v: .2, d: .5, out: music, rev: .1 });
      const pat = [[0,2],[2,1],[3,3],[5,2],[6,1]]; for (const [s, k] of pat) if (Math.random() < .86) pluck(c[k]+(bar%8 > 3 && k === 3 ? 12 : 0), t+s*b+(s%2 ? .03 : 0), .2, music, .5);
      if (bar%2) pluck(SCALE[chord][Math.floor(Math.random()*5)]+12, t+b*7, .12, music, .8);
      noise(t+b*2, { v: .035, d: .05, f: 5200, to: 4200, q: 1, out: music }); noise(t+b*6, { v: .035, d: .05, f: 5200, to: 4200, q: 1, out: music });
      nextBar += b*8; bar++;
    }
  }

  const fx = {
    /* 별사탕을 먹을 때마다 한 음씩 올라간다 */
    note: S((t, i) => { const s = SCALE[chord], m = s[i%5]+12*Math.min(2, Math.floor(i/5)); pluck(m, t, .34); tone(midi(m+24), t, { v: .05, d: .25, type: 'triangle' }); }),
    pop: S((t, p = 1) => { tone(330*p, t, { v: .4, d: .1, to: 900*p, bend: .06, rev: .3 }); noise(t, { v: .08, d: .04, f: 2400, to: 900 }); }),
    squish: S((t, k = 1) => { noise(t, { v: .22*k, d: .16, f: 420, to: 950, q: 5 }); tone(170, t, { v: .22*k, d: .2, to: 95, bend: .15, rev: .1 }); tone(240, t+.05, { v: .10*k, d: .12, to: 340, bend: .1, rev: .1 }); }),
    boing: S((t, p = 1) => { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.frequency.setValueAtTime(190*p, t); o.frequency.exponentialRampToValueAtTime(420*p, t+.35); l.frequency.setValueAtTime(17, t); l.frequency.linearRampToValueAtTime(8, t+.5); lg.gain.setValueAtTime(70, t); lg.gain.linearRampToValueAtTime(5, t+.5); l.connect(lg); lg.connect(o.frequency); env(g, t, .008, .28, .5); o.connect(g); g.connect(sfx); g.connect(verb); o.start(t); l.start(t); o.stop(t+.6); l.stop(t+.6); }),
    stroke: S((t, i = 0) => { const c = CH[chord]; [0,1,2,3].forEach(k => pluck(c[k]+12, t+k*.045, .22)); noise(t, { v: .16, d: .2, f: 500, to: 1500, q: 4 }); }),
    sparkle: S(t => { for (let i = 0; i < 9; i++) tone(midi(84+[0,2,4,7,9,12,14,16,19][i]), t+i*.045+Math.random()*.02, { v: .09, d: .4, type: 'triangle', rev: 1 }); }),
    pull: S(t => { tone(140, t, { v: .3, d: .5, to: 420, bend: .45, rev: .2 }); noise(t, { v: .14, d: .45, f: 300, to: 1400, q: 7 }); }),
    plop: S(t => { tone(520, t, { v: .55, d: .16, to: 180, bend: .05 }); tone(220, t+.03, { v: .35, d: .22, to: 640, bend: .12 }); noise(t, { v: .28, d: .08, f: 1600, to: 500 }); }),
    fanfare: S(t => { [[0,72],[.11,76],[.22,79],[.36,84],[.36,76],[.36,79],[.62,83],[.74,84],[.74,88]].forEach(([d, m]) => pluck(m, t+d, .32)); [60,64,67,72].forEach(m => tone(midi(m), t+.74, { v: .10, d: 1.3, a: .03, type: 'triangle', rev: 1 })); }),
    whoosh: S(t => noise(t, { v: .16, d: .4, f: 300, to: 1900, q: 1.2 })),
    lose: S(t => { tone(300, t, { v: .12, d: .16, to: 240, bend: .12 }); }),
    crack: S((t, i) => { noise(t, { v: .35, d: .07, f: 2600-i*300, to: 900 }); tone(260+i*90, t, { v: .3, d: .16, to: 520+i*120, bend: .08 }); }),
    chime: S((t, i) => pluck(72+[0,4,7,12][i%4], t, .34)),
    sleepy: S(t => [72,67,64,60].forEach((m, i) => pluck(m, t+i*.32, .2, sfx, 1))),
  };

  /* 목소리 */
  let voiceId = '', baseRate = .86, basePitch = 1.28;
  const koList = () => { try { return speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)); } catch (e) { return []; } };
  const pickVoice = () => { try { const a = koList(); koVoice = (voiceId && a.find(v => v.voiceURI === voiceId)) || a.find(v => /yuna|유나|premium|enhanced|sora|sun-?hi|heami/i.test(v.name)) || a[0] || null; } catch (e) {} };
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
  let sayTok = 0, hold = null, unlocked = false;
  /* iPad Safari는 손을 뗄 때(touchend/click)만 소리와 목소리를 허락한다 */
  function unlock() { start(); if (unlocked || !window.speechSynthesis) return; unlocked = true; try { if (!speechSynthesis.speaking && !speechSynthesis.pending) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'ko-KR'; speechSynthesis.speak(u); } } catch (e) {} }
  function say(text, { rate = 1, pitch = 1, cut = true } = {}) {
    if (!voiceOn || !window.speechSynthesis || !text) return Promise.resolve();
    return new Promise(res => {
      try {
        const tok = ++sayTok, busy = speechSynthesis.speaking || speechSynthesis.pending; if (cut && busy) speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; if (koVoice) u.voice = koVoice; u.rate = baseRate*rate; u.pitch = Math.min(2, basePitch*pitch); u.volume = 1;
        const done = () => { if (tok === sayTok && music) music.gain.setTargetAtTime(bgmOn ? .34 : 0, ac.currentTime, .2); res(); };
        u.onend = u.onerror = done; setTimeout(done, 1200+text.length*275/(baseRate*rate));
        if (music) music.gain.setTargetAtTime(bgmOn ? .13 : 0, ac.currentTime, .05);
        hold = u; if (cut && busy) setTimeout(() => { if (tok === sayTok && voiceOn) speechSynthesis.speak(u); }, 70); else speechSynthesis.speak(u);   // 취소 직후 바로 말하면 Safari가 삼킨다
      } catch (e) { res(); }
    });
  }
  return { start, unlock, fx, say, hush() { try { speechSynthesis.cancel(); } catch (e) {} },
    suspend() { if (ac) ac.suspend().catch(() => {}); try { speechSynthesis.cancel(); } catch (e) {} }, resume() { if (ac) ac.resume().catch(() => {}); },
    get voices() { return koList(); }, tune(id, rate, pitch) { voiceId = id; baseRate = rate; basePitch = pitch; pickVoice(); },
    get hasKorean() { pickVoice(); return !!koVoice; },
    set bgm(v) { bgmOn = v; if (music) music.gain.setTargetAtTime(v ? .34 : 0, ac.currentTime, .1); }, set voice(v) { voiceOn = v; if (!v) this.hush(); } };
})();
