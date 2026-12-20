/* ============================================================
   FOXY — 사운드 (Web Audio API 100% 코드 합성 · 자체 작곡)
   · 일렉트로 하우스 / 신스웨이브 / 디스코 3트랙 (저작권 걱정 없음)
   · 박수 · 샴페인 · 레이저 · 샤라웃 · VIP 팡파레 · 포토 셔터 효과음
   · beatInfo(): 비트 위상/펄스 — 댄스 플로어·조명·아바타 싱크용
   ============================================================ */
import { TRACKS } from './data.js';

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

export const Sfx = (() => {
  let ctx = null, master = null, comp = null, analyser = null, bgmBus = null, fxBus = null;
  let noiseBuf = null;
  let enabled = true;
  let volume = 0.6;
  let unlocked = false;
  let timer = null;
  let stepIdx = 0;
  let nextTime = 0;
  let stepsPlayed = 0;
  let lastFx = '';
  let lastFxAt = 0;
  let trackIndex = 0;
  let perfStart = performance.now() / 1000; /* 비트 위상 기준 (오디오 잠금 전에도 시각 연출 유지) */
  let bgmStartedAt = 0;

  /* ── 트랙별 작곡 데이터 (16스텝 = 1마디, 4마디 루프) ── */
  const SONGS = {
    neon: {
      bpm: 124,
      bars: [
        { root: 87.31,  chord: [174.61, 207.65, 261.63] }, /* Fm  */
        { root: 69.30,  chord: [138.59, 174.61, 207.65] }, /* Db  */
        { root: 103.83, chord: [155.56, 207.65, 261.63] }, /* Ab  */
        { root: 77.78,  chord: [155.56, 196.00, 233.08] }  /* Eb  */
      ],
      lead: [
        [[0, 72], [3, 75], [6, 77], [8, 75], [11, 72], [14, 70]],
        [[0, 72], [4, 75], [8, 77], [12, 80]],
        [[0, 75], [3, 77], [6, 80], [8, 77], [11, 75], [14, 72]],
        [[0, 70], [4, 72], [8, 75], [12, 77]]
      ],
      step(s, bar, when, sd) {
        const ch = this.bars[bar];
        if (s % 4 === 0) kick(when, 1.0);
        if (s === 4 || s === 12) clap(when, 0.9);
        if (s === 2 || s === 6 || s === 10 || s === 14) hat(when, true, 0.85);
        else if (s % 2 === 1) hat(when, false, 0.38);
        /* 오프비트 하우스 베이스 + 옥타브 플릭 */
        if (s === 2 || s === 6 || s === 10 || s === 14) bass(when, ch.root, sd * 1.75, 0.95);
        if (s === 3 || s === 7 || s === 11 || s === 15) bass(when, ch.root * 2, sd * 0.75, 0.6);
        if (s === 0) pad(when, ch.chord, sd * 16, 0.5);
        /* 16분 플럭 아르페지오 */
        const arp = [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 2, 1, 2, 1];
        const notes = [ch.chord[0], ch.chord[1], ch.chord[2], ch.chord[2] * 2];
        pluck(when, notes[arp[s]], sd * 1.6, (s % 4 === 0 ? 0.62 : 0.42) * 0.9);
        /* 리드 멜로디 */
        for (const [ls, lm] of this.lead[bar]) {
          if (ls === s) lead(when, midi(lm), sd * 2.6, 0.5);
        }
      }
    },
    sunset: {
      bpm: 108,
      bars: [
        { root: 110.00, chord: [220.00, 261.63, 329.63] }, /* Am */
        { root: 87.31,  chord: [174.61, 220.00, 261.63] }, /* F  */
        { root: 130.81, chord: [261.63, 329.63, 392.00] }, /* C  */
        { root: 98.00,  chord: [196.00, 246.94, 293.66] }  /* G  */
      ],
      lead: [
        [[0, 76, 6], [6, 74, 2], [8, 72, 8]],
        [[0, 72, 4], [4, 69, 4], [8, 71, 4], [12, 74, 4]],
        [[0, 76, 6], [6, 79, 2], [8, 76, 4], [12, 74, 4]],
        [[0, 74, 4], [4, 71, 4], [8, 74, 8]]
      ],
      step(s, bar, when, sd) {
        const ch = this.bars[bar];
        if (s === 0 || s === 8) kick(when, 1.0);
        if (s === 4 || s === 12) snare(when, 0.9);
        if (s % 2 === 0) hat(when, s === 14, s === 14 ? 0.6 : 0.42);
        /* 8분 베이스 아르페지오 (루트 ↔ 옥타브) */
        if (s % 2 === 0) {
          const oct = (s === 6 || s === 14) ? 2 : 1;
          bass(when, ch.root * oct, sd * 1.8, 0.85);
        }
        if (s === 0) pad(when, ch.chord, sd * 16, 0.85);
        const arp = [0, 1, 2, 1, 2, 3, 2, 1, 0, 1, 2, 1, 2, 3, 2, 1];
        const notes = [ch.chord[0], ch.chord[1], ch.chord[2], ch.chord[2] * 2];
        pluck(when, notes[arp[s]], sd * 1.4, 0.34, 'square');
        for (const [ls, lm, ld] of this.lead[bar]) {
          if (ls === s) lead(when, midi(lm), sd * ld * 0.92, 0.58, true);
        }
      }
    },
    disco: {
      bpm: 128,
      bars: [
        { root: 82.41,  chord: [164.81, 196.00, 246.94] }, /* Em */
        { root: 65.41,  chord: [130.81, 164.81, 196.00] }, /* C  */
        { root: 98.00,  chord: [196.00, 246.94, 293.66] }, /* G  */
        { root: 73.42,  chord: [146.83, 185.00, 220.00] }  /* D  */
      ],
      lead: [
        [[0, 76, 3], [3, 78, 3], [6, 79, 6], [12, 78, 2], [14, 76, 2]],
        [[0, 74, 4], [4, 76, 4], [8, 79, 8]],
        [[0, 83, 3], [3, 81, 3], [6, 79, 6], [12, 81, 2], [14, 83, 2]],
        [[0, 86, 4], [4, 83, 4], [8, 79, 8]]
      ],
      step(s, bar, when, sd) {
        const ch = this.bars[bar];
        if (s % 4 === 0) kick(when, 1.0);
        if (s === 4 || s === 12) clap(when, 0.85);
        if (s === 2 || s === 6 || s === 10 || s === 14) hat(when, true, 0.9);
        else if (s % 2 === 1) hat(when, false, 0.34);
        /* 디스코 옥타브 베이스 */
        if (s % 2 === 0) bass(when, (s === 2 || s === 6 || s === 10 || s === 14) ? ch.root * 2 : ch.root, sd * 1.6, 0.9);
        if (s === 3 || s === 7 || s === 11 || s === 15) bass(when, ch.root * 1.5, sd * 0.7, 0.55);
        /* 스트링 스탭 + 패드 */
        if (s === 0 || s === 6 || s === 10) stab(when, ch.chord, sd * 3.0, 0.55);
        if (s === 3 || s === 13) stab(when, ch.chord.map((f) => f * 2), sd * 1.5, 0.32);
        if (s === 0) pad(when, ch.chord, sd * 16, 0.45);
        /* 펑키 뮤트 플럭 */
        const arp = [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2];
        const notes = [ch.chord[0] * 2, ch.chord[1] * 2, ch.chord[2] * 2];
        if (s % 2 === 0 || s === 5 || s === 9 || s === 13) pluck(when, notes[arp[s]], sd * 0.9, 0.3, 'square');
        for (const [ls, lm, ld] of this.lead[bar]) {
          if (ls === s) { lead(when, midi(lm), sd * ld * 0.95, 0.52); pluck(when, midi(lm), sd * ld * 0.6, 0.4); }
        }
      }
    }
  };

  /* ── 초기화 ── */
  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    master = ctx.createGain();
    master.gain.value = 0;
    try {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      master.connect(analyser); analyser.connect(comp); comp.connect(ctx.destination);
    } catch (e) { master.connect(ctx.destination); }
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.72; bgmBus.connect(master);
    fxBus = ctx.createGain(); fxBus.gain.value = 0.95; fxBus.connect(master);
    /* 2초 화이트 노이즈 버퍼 (드럼·효과음 공용) */
    try {
      const len = Math.floor(ctx.sampleRate * 2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { noiseBuf = null; }
    return ctx;
  }

  function unlock() {
    init();
    if (!ctx) return;
    unlocked = true;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
    if (enabled && !timer) startBgm();
    setMasterGain();
  }

  function setMasterGain() {
    if (!ctx || !master) return;
    const target = enabled ? 0.9 * volume : 0.0001;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target, now, 0.12);
  }

  /* ── 악기 ── */
  function noiseHit(when, dur, gain, type, freq, dest, q = 1) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(f); f.connect(g); g.connect(dest || bgmBus);
    try { src.start(when, Math.random() * 1.2, dur + 0.02); } catch (e) {}
  }

  function kick(when, vel = 1) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(160, when);
    o.frequency.exponentialRampToValueAtTime(46, when + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.9 * vel, when + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.3);
    o.connect(g); g.connect(bgmBus);
    o.start(when); o.stop(when + 0.32);
    noiseHit(when, 0.016, 0.16 * vel, 'highpass', 2200, bgmBus);
  }

  function clap(when, vel = 1) {
    for (let i = 0; i < 3; i++) noiseHit(when + i * 0.012, 0.028, 0.3 * vel, 'bandpass', 1350, bgmBus, 1.1);
    noiseHit(when + 0.03, 0.15, 0.24 * vel, 'bandpass', 1700, bgmBus, 0.9);
  }

  function snare(when, vel = 1) {
    noiseHit(when, 0.17, 0.3 * vel, 'highpass', 1100, bgmBus, 0.8);
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(195, when); o.frequency.exponentialRampToValueAtTime(140, when + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.22 * vel, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    o.connect(g); g.connect(bgmBus); o.start(when); o.stop(when + 0.1);
  }

  function hat(when, open, vel = 1) {
    noiseHit(when, open ? 0.16 : 0.035, (open ? 0.16 : 0.09) * vel, 'highpass', 7600, bgmBus, 0.7);
  }

  function bass(when, freq, dur, vel = 1) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq;
    const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = freq;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4;
    f.frequency.setValueAtTime(1400, when);
    f.frequency.exponentialRampToValueAtTime(240, when + Math.min(0.26, dur));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.3 * vel, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const sg = ctx.createGain(); sg.gain.value = 0.75;
    o.connect(f); f.connect(g); sub.connect(sg); sg.connect(g); g.connect(bgmBus);
    o.start(when); sub.start(when); o.stop(when + dur + 0.03); sub.stop(when + dur + 0.03);
  }

  function pluck(when, freq, dur, vel = 0.5, type = 'sawtooth') {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.16 * vel, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = 1.4;
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = det;
      o.connect(f); o.start(when); o.stop(when + dur + 0.03);
    }
    f.connect(g); g.connect(bgmBus);
  }

  function stab(when, freqs, dur, vel = 0.5) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.13 * vel, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(3200, when); f.frequency.exponentialRampToValueAtTime(900, when + Math.min(0.3, dur));
    for (const fr of freqs) for (const det of [-8, 8]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det;
      o.connect(f); o.start(when); o.stop(when + dur + 0.03);
    }
    f.connect(g); g.connect(bgmBus);
  }

  function pad(when, freqs, dur, vel = 0.5) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.075 * vel, when + Math.min(0.5, dur * 0.25));
    g.gain.setValueAtTime(0.075 * vel, when + dur * 0.72);
    g.gain.linearRampToValueAtTime(0.0001, when + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 820; f.Q.value = 0.6;
    for (const fr of freqs) for (const det of [-9, 9]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det;
      o.connect(f); o.start(when); o.stop(when + dur + 0.05);
    }
    f.connect(g); g.connect(bgmBus);
  }

  function lead(when, freq, dur, vel = 0.55, vibrato = false) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.15 * vel, when + 0.012);
    g.gain.setValueAtTime(0.15 * vel, when + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2900; f.Q.value = 1.6;
    for (const det of [-5, 5]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det;
      if (vibrato) {
        const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5;
        const lg = ctx.createGain(); lg.gain.value = 7;
        lfo.connect(lg); lg.connect(o.detune); lfo.start(when); lfo.stop(when + dur + 0.03);
      }
      o.connect(f); o.start(when); o.stop(when + dur + 0.03);
    }
    f.connect(g); g.connect(bgmBus);
  }

  /* ── 스케줄러 ── */
  function curSong() { return SONGS[TRACKS[trackIndex].id] || SONGS.neon; }

  function scheduleStep(idx) {
    const song = curSong();
    const sd = 60 / song.bpm / 4; /* 16분음표 길이 */
    const bar = Math.floor(idx / 16) % song.bars.length;
    const s = idx % 16;
    try { song.step.call(song, s, bar, nextTime, sd); } catch (e) {}
    stepsPlayed++;
  }

  function scheduler() {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextTime < now) { nextTime = now + 0.08; perfStart = performance.now() / 1000 + 0.08; }
    let guard = 0;
    while (nextTime < now + 0.24 && guard++ < 12) {
      scheduleStep(stepIdx);
      stepIdx++;
      nextTime += 60 / curSong().bpm / 4;
    }
  }

  function startBgm() {
    init();
    if (!ctx) return;
    if (timer) clearInterval(timer);
    stepIdx = 0;
    nextTime = ctx.currentTime + 0.12;
    perfStart = performance.now() / 1000 + 0.12;
    bgmStartedAt = nextTime;
    setMasterGain();
    scheduler();
    timer = setInterval(scheduler, 60);
  }

  function stopBgm() {
    if (timer) { clearInterval(timer); timer = null; }
    setMasterGain();
  }

  function setEnabled(on) {
    enabled = !!on;
    if (enabled) {
      /* 사용자 제스처(unlock) 전에는 AudioContext 를 만들지 않는다 (자동재생 경고 방지) */
      if (unlocked) {
        init();
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
        if (!timer) startBgm();
      }
      setMasterGain();
    } else {
      setMasterGain();
    }
    return enabled;
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    setMasterGain();
  }

  function setTrack(i) {
    const n = TRACKS.length;
    trackIndex = ((i % n) + n) % n;
    if (ctx && timer) {
      stepIdx = 0;
      nextTime = ctx.currentTime + 0.06;
      perfStart = performance.now() / 1000 + 0.06;
      bgmStartedAt = nextTime;
    } else {
      perfStart = performance.now() / 1000;
    }
    return trackIndex;
  }
  function nextTrack() { return setTrack(trackIndex + 1); }

  /* ── 비트 정보 (시각 연출 싱크) ── */
  function beatInfo() {
    const track = TRACKS[trackIndex];
    const bpm = (SONGS[track.id] && SONGS[track.id].bpm) || track.bpm || 120;
    const elapsed = Math.max(0, performance.now() / 1000 - perfStart);
    const beat = elapsed * bpm / 60;
    const phase = beat - Math.floor(beat);
    const pulse = Math.pow(1 - phase, 2.4);
    const bar = Math.floor(beat / 4);
    return {
      bpm, beat, phase, pulse, bar,
      beatIdx: Math.floor(beat) % 4,
      trackIndex,
      trackId: track.id,
      energy: 0.55 + 0.45 * pulse
    };
  }

  /* ── 효과음 ── */
  function tone(freq, when, dur, type = 'sine', gain = 0.2, dest = null, freqEnd = null) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(dest || fxBus);
    o.start(when); o.stop(when + dur + 0.05);
  }

  function sweepNoise(when, dur, f0, f1, gain, type = 'bandpass', q = 1.2) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, when);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), when + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(f); f.connect(g); g.connect(fxBus);
    src.start(when); src.stop(when + dur + 0.05);
  }

  function play(name) {
    init();
    lastFx = name; lastFxAt = Date.now();
    if (!ctx || !enabled) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime + 0.01;
    if (name === 'click') {
      tone(920, now, 0.05, 'sine', 0.07);
    } else if (name === 'coin') {
      tone(987.77, now, 0.16, 'triangle', 0.16);
      tone(1318.5, now + 0.09, 0.3, 'triangle', 0.16);
      tone(1568, now + 0.18, 0.4, 'sine', 0.1);
    } else if (name === 'clap') {
      clap(now, 1.4); clap(now + 0.16, 1.0);
    } else if (name === 'toast') {
      /* 잔 부딪히는 맑은 소리 */
      tone(2093, now, 0.5, 'sine', 0.16);
      tone(2637, now + 0.01, 0.6, 'sine', 0.11);
      tone(3136, now + 0.02, 0.4, 'sine', 0.06);
      tone(1568, now, 0.25, 'triangle', 0.08);
    } else if (name === 'champagne') {
      /* 코르크 팝 + 거품 + 환호 + 스파클 */
      tone(520, now, 0.09, 'sine', 0.3, fxBus, 1900);
      noiseHit(now + 0.02, 0.22, 0.34, 'highpass', 2500, fxBus, 0.8);
      sweepNoise(now + 0.06, 1.1, 5200, 3600, 0.14, 'highpass', 0.7);
      sweepNoise(now + 0.1, 1.5, 700, 1800, 0.2, 'bandpass', 0.8);
      [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => tone(f, now + 0.12 + i * 0.07, 0.5, 'triangle', 0.12));
      for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 1800, now + 0.3 + i * 0.09, 0.18, 'sine', 0.05);
    } else if (name === 'shoutout') {
      /* DJ 스크래치 + 에어혼 + 차임 */
      sweepNoise(now, 0.2, 500, 4200, 0.3, 'bandpass', 1.6);
      sweepNoise(now + 0.2, 0.16, 4200, 700, 0.26, 'bandpass', 1.6);
      [440, 554.37, 659.25].forEach((f, i) => {
        tone(f, now + 0.38, 0.5, 'sawtooth', 0.1);
        tone(f * 2, now + 0.38, 0.42, 'square', 0.035);
      });
      [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, now + 0.66 + i * 0.06, 0.4, 'triangle', 0.1));
    } else if (name === 'vip') {
      /* 골든 팡파레 */
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => {
        tone(f, now + i * 0.085, 0.7, 'triangle', 0.16);
        tone(f * 0.5, now + i * 0.085, 0.5, 'sawtooth', 0.045);
      });
      noiseHit(now + 0.5, 0.9, 0.1, 'highpass', 6200, fxBus, 0.8);
    } else if (name === 'laser') {
      tone(2200, now, 0.32, 'sawtooth', 0.14, fxBus, 160);
      tone(3300, now + 0.04, 0.26, 'square', 0.06, fxBus, 240);
    } else if (name === 'shutter') {
      noiseHit(now, 0.03, 0.34, 'highpass', 2600, fxBus, 0.8);
      noiseHit(now + 0.07, 0.05, 0.24, 'bandpass', 3600, fxBus, 0.9);
      tone(2400, now + 0.1, 0.12, 'sine', 0.08);
    } else if (name === 'whoosh') {
      sweepNoise(now, 0.32, 380, 3400, 0.2, 'bandpass', 1.1);
    } else if (name === 'track') {
      sweepNoise(now, 0.45, 300, 5200, 0.24, 'bandpass', 1.2);
      tone(659.25, now + 0.32, 0.3, 'triangle', 0.12);
      tone(987.77, now + 0.40, 0.36, 'triangle', 0.12);
    } else if (name === 'cue') {
      /* 당구 큐: 큐볼 타격 "탁" + 펠트 짧은 마찰 */
      tone(430, now, 0.07, 'triangle', 0.22, fxBus, 260);
      noiseHit(now, 0.045, 0.22, 'bandpass', 1700, fxBus, 0.9);
      tone(2600, now + 0.01, 0.05, 'sine', 0.06);
    } else if (name === 'dart') {
      /* 다트: 휙 + 과녁에 꼽히는 짧은 타격 */
      sweepNoise(now, 0.09, 1800, 4200, 0.12, 'bandpass', 1.2);
      noiseHit(now + 0.1, 0.035, 0.24, 'highpass', 3200, fxBus, 0.9);
      tone(180, now + 0.1, 0.07, 'triangle', 0.18);
    } else if (name === 'step') {
      tone(150 + Math.random() * 40, now, 0.05, 'triangle', 0.03);
    }
  }

  function debug() {
    let level = 0;
    if (analyser) {
      try {
        const arr = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(arr);
        let sum = 0;
        for (let i = 0; i < arr.length; i++) { const v = (arr[i] - 128) / 128; sum += v * v; }
        level = Math.sqrt(sum / arr.length);
      } catch (e) {}
    }
    const bi = beatInfo();
    return {
      hasCtx: !!ctx, state: ctx ? ctx.state : 'none', enabled, unlocked, volume,
      bgmRunning: !!timer, stepsPlayed, level: Math.round(level * 1000) / 1000,
      lastFx, lastFxAt, trackIndex, trackId: TRACKS[trackIndex].id,
      bpm: bi.bpm, beat: Math.round(bi.beat * 100) / 100, pulse: Math.round(bi.pulse * 100) / 100
    };
  }

  return {
    init, unlock, setEnabled, setVolume, play, startBgm, stopBgm, setTrack, nextTrack, beatInfo, debug,
    getTrackIndex: () => trackIndex,
    isEnabled: () => enabled, isUnlocked: () => unlocked, getVolume: () => volume
  };
})();
