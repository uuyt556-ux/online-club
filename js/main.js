/* ============================================================
   FOXY (3D Online Club) v1.0.1 — 메인 게임 로직
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { buildWorld, LAYOUT } from './world.js';
import { buildAvatar, handWorldPos } from './avatar.js';
import { Sfx } from './audio.js';
import { t, applyI18n, detectLocale, setLocale, toggleLocale, onLocaleChange, getLocale } from './strings.js';
import {
  TRACKS, NPCS, DECO, VIP_TYPES, VIP_PRESETS, CHAMPAGNE_PRICE, SHOUTOUT_PRICE,
  VIP_MIN, VIP_MAX, VIP_PLAY_MAX, NAME_SUGGESTIONS, STORAGE_KEYS
} from './data.js';
import { createChat } from './live.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const errors = [];
window.addEventListener('error', (e) => { errors.push(String(e.message || e.error || 'error')); });
window.addEventListener('unhandledrejection', (e) => { errors.push('rejection: ' + String(e.reason)); });

/* DJ 멘트 (말풍선 순환) */
const DJ_LINES = [
  { ko: '오늘 밤의 무대, 뜨겁게 달려 볼까요?! 🎧', en: 'Let’s heat up the stage tonight! 🎧' },
  { ko: '신청곡은 무대 앞 DJ 샤라웃으로 보내 주세요 📢', en: 'Send song requests via DJ Shoutout at the stage 📢' },
  { ko: 'VIP 라운지는 서쪽 — 소파에 앉아 최고의 밤을! 👑', en: 'VIP lounge is on the west — enjoy the night on a sofa! 👑' },
  { ko: '무대 LED에 이름 띄워 보실 분~? 📢', en: 'Who wants their name on the big stage LED? 📢' },
  { ko: '샴페인 쏘실 분~? 🥂 오늘 밤 주인공은 바로 여러분!', en: 'Who’s popping champagne? 🥂 Tonight’s stars are you!' },
  { ko: '칵테일 바에서 한 잔 하실 분은 동쪽으로 🍸', en: 'Cocktail bar is on the east side 🍸' },
  { ko: '미러볼 아래에서 다 같이 손을 들어요! 🙌', en: 'Hands up under the mirror ball! 🙌' }
];

/* ─────────── 저장 상태 ─────────── */
function defaultLook() {
  return { hair: 'short', hairColor: 0x2b2118, outfit: 0xff2e8a, jacket: 'none', accessory: 'shades' };
}
function defaultSave() {
  return {
    name: '', vibe: 0, danceDay: '', danceCount: 0,
    champagnes: [], shoutouts: [], vips: [],
    look: defaultLook(),
    sound: true, volume: 0.6, track: 0
  };
}
let save = defaultSave();
try {
  const raw = localStorage.getItem(STORAGE_KEYS.save);
  if (raw) {
    const o = JSON.parse(raw);
    save = { ...defaultSave(), ...o, look: { ...defaultLook(), ...(o.look || {}) } };
    if (!Array.isArray(save.champagnes)) save.champagnes = [];
    if (!Array.isArray(save.shoutouts)) save.shoutouts = [];
    if (!Array.isArray(save.vips)) save.vips = [];
  }
} catch (e) {}
function persist() { try { localStorage.setItem(STORAGE_KEYS.save, JSON.stringify(save)); } catch (e) {} }
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function money(n) {
  if (getLocale() === 'en') return '₩' + Number(n).toLocaleString('en-US');
  return Number(n).toLocaleString('ko-KR') + '원';
}
if (save.danceDay !== todayKey()) { save.danceDay = todayKey(); save.danceCount = 0; persist(); }
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

/* Play 앱(TWA) 인앱결제 지원 감지 — 웹 브라우저에서는 테스트 결제 모달 */
const PLAY = (() => { try { const q = new URLSearchParams(location.search); return q.get('source') === 'twa' || q.get('channel') === 'play'; } catch (e) { return false; } })();
const PlayBilling = {
  _svc: null, _svcErr: '',
  supported() { return !!(PLAY && window.getDigitalGoodsService && window.PaymentRequest); },
  service() {
    if (this._svc) return Promise.resolve(this._svc);
    if (!this.supported()) return Promise.reject(new Error('unsupported'));
    return window.getDigitalGoodsService('https://play.google.com/billing').then((svc) => { this._svc = svc; return svc; }, (e) => { this._svcErr = String(e && e.message || e); throw e; });
  },
  purchase(sku) {
    return this.service().then((svc) => svc.getDetails([sku])).then((details) => {
      if (!details || !details.length) throw new Error('no details ' + sku);
      const req = new PaymentRequest([{ supportedMethods: 'https://play.google.com/billing', data: { sku } }], { total: { label: sku, amount: { currency: 'KRW', value: String(details[0].price ? details[0].price.value : '0') } } });
      return req.show().then((resp) => resp.complete('success').then(() => this.service()).then((svc) => svc.consume(resp.details.token).catch(() => {})).then(() => true));
    });
  }
};

/* ─────────── 3D 초기화 ─────────── */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 900);
camera.position.set(0, 6, 54);

/* WebGL 컨텍스트 소실 보호 */
let ctxLost = false;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctxLost = true; }, false);
canvas.addEventListener('webglcontextrestored', () => {
  ctxLost = false;
  try {
    const last = Number(sessionStorage.getItem('club.ctxReloadAt') || 0);
    if (Date.now() - last > 12000) { sessionStorage.setItem('club.ctxReloadAt', String(Date.now())); location.reload(); }
  } catch (e) { location.reload(); }
}, false);

const world = buildWorld(scene);

/* 플레이어 */
const avatar = buildAvatar(save.look);
scene.add(avatar.root);
/* 블롭 그림자 */
const blobMat = new THREE.MeshBasicMaterial({ map: world.T.shadow, transparent: true, depthWrite: false, opacity: 0.85 });
const playerShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), blobMat);
playerShadow.rotation.x = -Math.PI / 2;
scene.add(playerShadow);

const pos = new THREE.Vector3(LAYOUT.spawn.x, 0, LAYOUT.spawn.z);
let playerY = 0, rotY = Math.PI, targetRotY = Math.PI;
let camYaw = 0, camPitch = 0.27, camDist = 10.5;
const smoothTarget = new THREE.Vector3(pos.x, 1.55, pos.z);
const camPos = new THREE.Vector3(pos.x, 5.6, pos.z + 9.6);

/* ─────────── NPC ─────────── */
const npcs = [];
const npcLabelsEl = $('labels');
function addNPC(def) {
  const a = buildAvatar({
    hair: def.hairStyle || 'short', hairColor: def.hair || 0x2b2118, outfit: def.outfit || 0xff2e8a,
    jacket: def.jacket || 'none', accessory: def.accessory || 'none'
  }, { lowDetail: true, scale: def.sc || 1 });
  a.root.position.set(def.x, def.y || 0, def.z);
  a.root.rotation.y = def.ry || 0;
  scene.add(a.root);
  if (def.state) a.setState(def.state, true);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), blobMat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.set(def.x, (def.y || 0) + 0.07, def.z);
  scene.add(sh);
  let labelEl = null;
  if (def.label !== false) {
    labelEl = document.createElement('div');
    labelEl.className = 'npc-label';
    labelEl.textContent = def.nameKo || def.ko || '';
    npcLabelsEl.appendChild(labelEl);
  }
  const npc = { def, a, labelEl, seatDrop: def.state === 'sit' ? -0.30 : undefined };
  npcs.push(npc);
  return npc;
}
/* DJ · 바텐더 */
addNPC({ ko: NPCS.dj.ko, en: NPCS.dj.en, x: NPCS.dj.x, y: NPCS.dj.y, z: NPCS.dj.z, ry: NPCS.dj.ry, outfit: NPCS.dj.outfit, hair: NPCS.dj.hair, hairStyle: NPCS.dj.hairStyle, jacket: NPCS.dj.jacket, accessory: NPCS.dj.accessory, state: 'dj', label: false });
addNPC({ ko: NPCS.bartender.ko, en: NPCS.bartender.en, x: NPCS.bartender.x, z: NPCS.bartender.z, ry: NPCS.bartender.ry, outfit: NPCS.bartender.outfit, hair: NPCS.bartender.hair, hairStyle: NPCS.bartender.hairStyle, jacket: NPCS.bartender.jacket, accessory: NPCS.bartender.accessory, state: 'bartender' });
/* 댄스 플로어 클러버 12 */
NPCS.floor.forEach((d) => addNPC({ ...d, state: 'dance' + d.dance }));
/* 바 클러버 2 */
NPCS.bar.forEach((d) => addNPC({ ...d, state: 'idle' }));
/* VIP 소파 클러버 2 */
NPCS.vip.forEach((d) => addNPC({ ...d, y: LAYOUT.vipZone.h, state: 'sit' }));
/* 포토존 클러버 1 */
NPCS.photo.forEach((d) => addNPC({ ...d, state: 'pose' }));

/* ─────────── 이펙트 ─────────── */
const fxList = [];
const noteTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.font = '900 48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#ff4fa3'; g.shadowBlur = 10;
  g.fillStyle = '#fff0fa'; g.fillText('♪', 32, 34);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
})();
const starTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.font = '900 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#49e6ff'; g.shadowBlur = 10;
  g.fillStyle = '#e8fbff'; g.fillText('✦', 32, 34);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
})();
function spawnSparkle(p, color = 0xffe07a, count = 20, spread = 1.2) {
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  const vel = [];
  for (let i = 0; i < count; i++) {
    arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2;
    vel.push([Math.cos(a) * Math.cos(b) * spread * (0.5 + Math.random()), (0.8 + Math.random() * 1.2) * spread, Math.sin(a) * Math.cos(b) * spread * (0.5 + Math.random())]);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({ color, size: 0.24, map: world.T.dot, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  fxList.push({
    t: 0, dur: 1.1,
    update(dt) {
      this.t += dt;
      const a = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        vel[i][1] -= 2.2 * dt;
        a[i * 3] += vel[i][0] * dt; a[i * 3 + 1] += vel[i][1] * dt; a[i * 3 + 2] += vel[i][2] * dt;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.max(0, 1 - this.t / this.dur);
    },
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); }
  });
}
function spawnRing(p, color = 0xff5fc8, r0 = 0.5, r1 = 3.4, dur = 1.0) {
  const geo = new THREE.RingGeometry(r0, r0 + 0.18, 40);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(p.x, (p.y || 0) + 0.14, p.z);
  scene.add(m);
  fxList.push({
    t: 0, dur,
    update(dt) {
      this.t += dt;
      const u = Math.min(1, this.t / this.dur);
      const s = 1 + (r1 / r0) * (1 - Math.pow(1 - u, 2));
      m.scale.set(s, s, s);
      mat.opacity = Math.max(0, 0.95 * (1 - u));
    },
    dispose() { scene.remove(m); geo.dispose(); mat.dispose(); }
  });
}
function spawnSymbols(p, n = 3, kind = '♪') {
  const tex = kind === '✦' ? starTex : noteTex;
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 1, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    const ox = (Math.random() - 0.5) * 1.8, oz = (Math.random() - 0.5) * 1.4;
    sp.position.set(p.x + ox, p.y + 2.3 + Math.random() * 0.5, p.z + oz);
    sp.scale.set(0.52, 0.52, 1);
    scene.add(sp);
    const vy = 1.0 + Math.random() * 0.7, ph = Math.random() * 6, sx = (Math.random() - 0.5) * 0.9;
    fxList.push({
      t: 0, dur: 1.9,
      update(dt) {
        this.t += dt;
        sp.position.y += vy * dt;
        sp.position.x += Math.sin(this.t * 3 + ph) * 0.5 * dt + sx * dt;
        sp.material.opacity = Math.max(0, 1 - Math.pow(this.t / this.dur, 2));
        const s = 0.42 + Math.sin(this.t * 4 + ph) * 0.06;
        sp.scale.set(s, s, 1);
      },
      dispose() { scene.remove(sp); mat.dispose(); }
    });
  }
}
function updateFx(dt) {
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i];
    f.update(dt);
    if (f.t >= f.dur) { f.dispose(); fxList.splice(i, 1); }
  }
}
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
function playerChest() { return _v.set(pos.x, playerY, pos.z); }

/* ─────────── 상태 · 토스트 · 플로터 ─────────── */
let toastTimer = null;
let toastUntil = 0;
function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('is-show');
  toastUntil = elapsed + ms / 1000; /* v1.0.1: 게임 시간(dt) 기준 — 저프레임·일시정지에도 안정적 */
}
function floater(text) {
  const el = document.createElement('span');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = (46 + Math.random() * 28) + '%';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1600);
}
function renderHUD() {
  $('vibeTotal').textContent = save.vibe;
  $('danceToday').textContent = save.danceCount;
}
function addVibe(n, toastKey, vars = {}) {
  save.vibe += n;
  persist();
  renderHUD();
  floater(`+${n} ${t('hud.vibe')}`);
  if (toastKey) toast(t(toastKey, { n, ...vars }));
}

/* 모션 상태 */
let motionUntil = 0;
let currentSit = null;
let promptType = null;
let bubbleUntil = 0;
let lastNoteAt = 0;

const DANCES = { dance1: 'toast.dance1', dance2: 'toast.dance2', dance3: 'toast.dance3' };
const DANCE_STATES = new Set(['dance1', 'dance2', 'dance3']);

function showPlayerBubble(text, ms = 2000) {
  $('playerBubbleText').textContent = text;
  $('playerBubble').hidden = false;
  bubbleUntil = performance.now() + ms;
}
function hidePlayerBubble() { $('playerBubble').hidden = true; }

function standIfSitting() {
  if (currentSit) {
    pos.x = currentSit.standX; pos.z = currentSit.standZ;
    playerY = world.heightAt(pos.x, pos.z);
    targetRotY = rotY;
    currentSit = null;
    avatar.setState('idle', true);
  }
}
function cancelMotion(silent = false) {
  if (currentSit) { standIfSitting(); if (!silent) toast(t('toast.stand')); return; }
  const st = avatar.getState();
  if (st !== 'idle' && st !== 'walk') {
    avatar.setState('idle', true);
    motionUntil = 0;
    hidePlayerBubble();
  }
}

/* ─────────── 입력: 키보드 · 조이스틱 · 카메라 드래그 ─────────── */
const keys = new Set();
window.addEventListener('keydown', (e) => {
  Sfx.unlock();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'escape') { closeTopModal(); }
});
window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); });
window.addEventListener('blur', () => { keys.clear(); });

/* 조이스틱 */
const joy = { x: 0, y: 0, active: false, id: null };
{
  const el = $('joystick'), knob = $('joyKnob');
  function setFrom(e) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width * 0.32;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / max; joy.y = dy / max;
  }
  el.addEventListener('pointerdown', (e) => {
    Sfx.unlock();
    e.preventDefault(); e.stopPropagation();
    joy.active = true; joy.id = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    setFrom(e);
  });
  el.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) { e.preventDefault(); setFrom(e); } });
  const end = (e) => { if (e.pointerId === joy.id) { joy.active = false; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0px,0px)'; } };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/* 카메라 드래그 · 핀치 · 휠 */
let camUserDraggedAt = -1e9;
{
  const pointers = new Map();
  let pinchD = 0;
  canvas.addEventListener('pointerdown', (e) => {
    Sfx.unlock();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (pointers.size === 2) { const p = [...pointers.values()]; pinchD = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const p = [...pointers.values()];
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (pinchD > 0) camDist = clamp(camDist * (pinchD / Math.max(1, d)), 5.5, 17);
      pinchD = d;
      return;
    }
    camYaw -= dx * 0.0052;
    camPitch = clamp(camPitch + dy * 0.0042, 0.05, 1.05);
    camUserDraggedAt = performance.now();
  });
  const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchD = 0; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); camDist = clamp(camDist + Math.sign(e.deltaY) * 0.8, 5.5, 17); }, { passive: false });
}

/* ─────────── 카메라 ─────────── */
function inHall(x, z) { return z < 14.6 && z > -30.4 && Math.abs(x) < 19.4; }
function inHallCam(x, z) { return z < 3.5 && z > -30.4 && Math.abs(x) < 19.4; }
function inPlaza(x, z) { return z > 16.6 && z < 53 && Math.abs(x) < 19.5; }
function clampCam(cx, cz, cy, x, z) {
  if (inHallCam(x, z)) {
    cx = clamp(cx, -17.7, 17.7); cz = clamp(cz, -29.8, 14.1); cy = clamp(cy, 0.9, 11.3);
  } else if (inPlaza(x, z)) {
    cx = clamp(cx, -17.6, 17.6); cz = clamp(cz, 17.2, 51.5); cy = clamp(cy, 0.85, 26);
  } else {
    /* 입구 통로·문간: 카메라가 문 밖까지 자유롭게 물러설 수 있게 */
    cx = clamp(cx, -17.6, 17.6); cz = clamp(cz, -29.8, 51.5); cy = clamp(cy, 0.85, 26);
  }
  return [cx, cy, cz];
}
function updateCamera(dt) {
  const sitting = !!currentSit;
  const tx = pos.x, ty = playerY + (sitting ? 1.25 : 1.6), tz = pos.z;
  smoothTarget.x += (tx - smoothTarget.x) * (1 - Math.exp(-dt * 12));
  smoothTarget.y += (ty - smoothTarget.y) * (1 - Math.exp(-dt * 8));
  smoothTarget.z += (tz - smoothTarget.z) * (1 - Math.exp(-dt * 12));
  const cp = Math.cos(camPitch);
  let cx = smoothTarget.x + Math.sin(camYaw) * cp * camDist;
  let cz = smoothTarget.z + Math.cos(camYaw) * cp * camDist;
  let cy = smoothTarget.y + Math.sin(camPitch) * camDist + 0.6;
  [cx, cy, cz] = clampCam(cx, cz, cy, pos.x, pos.z);
  camPos.x += (cx - camPos.x) * (1 - Math.exp(-dt * 14));
  camPos.y += (cy - camPos.y) * (1 - Math.exp(-dt * 10));
  camPos.z += (cz - camPos.z) * (1 - Math.exp(-dt * 14));
  camera.position.copy(camPos);
  camera.lookAt(smoothTarget.x, smoothTarget.y + (inHall(pos.x, pos.z) ? 0.8 : 0.45), smoothTarget.z);
}

/* ─────────── 상호작용 대상 탐색 ─────────── */
function findPrompt() {
  if (currentSit) return { type: 'stand', key: 'prompt.stand', d: 0 };
  const x = pos.x, z = pos.z;
  const dist = (px, pz) => Math.hypot(x - px, z - pz);
  const cands = [];
  const bp = LAYOUT.barPoint, dp = LAYOUT.djPoint, vp = LAYOUT.vipPoint, pp = LAYOUT.photoPoint;
  if (dist(bp.x, bp.z) < bp.r) cands.push({ type: 'bar', key: 'prompt.bar', d: dist(bp.x, bp.z) });
  if (dist(dp.x, dp.z) < dp.r) cands.push({ type: 'dj', key: 'prompt.dj', d: dist(dp.x, dp.z) });
  if (dist(vp.x, vp.z) < vp.r) cands.push({ type: 'vip', key: 'prompt.vip', d: dist(vp.x, vp.z) });
  if (dist(pp.x, pp.z) < pp.r) cands.push({ type: 'photo', key: 'prompt.photo', d: dist(pp.x, pp.z) });
  /* v1.0.1 — 당구다이 3대(🎱) · 네온 전자 다트 2대(🎯) */
  for (const b of LAYOUT.billiards) {
    const d = dist(b.x, b.z);
    if (d < b.r) cands.push({ type: 'billiards', key: 'prompt.billiards', d: d + 0.05, idx: b.idx });
  }
  for (const ds of LAYOUT.dart) {
    const d = dist(ds.x, ds.z);
    if (d < ds.r) cands.push({ type: 'dart', key: 'prompt.dart', d, machine: ds.machine });
  }
  let bestSeat = null, bd = 1.75;
  for (const s of world.seatSpots) {
    const d = Math.hypot(x - s.standX, z - s.standZ);
    if (d < bd) { bd = d; bestSeat = s; }
  }
  if (bestSeat) cands.push({ type: 'sit', key: 'prompt.sit', d: bd + 0.15, spot: bestSeat });
  if (!cands.length) return null;
  cands.sort((a, c2) => a.d - c2.d);
  return cands[0];
}
function refreshPromptUI() {
  const el = $('prompt');
  if (!promptType) { el.hidden = true; return; }
  const map = { stand: 'prompt.stand', sit: 'prompt.sit', bar: 'prompt.bar', dj: 'prompt.dj', vip: 'prompt.vip', photo: 'prompt.photo', billiards: 'prompt.billiards', dart: 'prompt.dart' };
  el.textContent = t(map[promptType]);
  el.dataset.type = promptType;
  el.hidden = false;
}

/* ─────────── 상호작용 실행 ─────────── */
function sitOn(spot) {
  standIfSitting();
  cancelMotion(true);
  currentSit = { standX: spot.standX, standZ: spot.standZ, seatX: spot.seatX, seatZ: spot.seatZ, ry: spot.ry };
  pos.x = currentSit.seatX; pos.z = currentSit.seatZ;
  playerY = world.heightAt(pos.x, pos.z);
  rotY = targetRotY = spot.ry;
  avatar.setState('sit', true);
  if (performance.now() - camUserDraggedAt > 6000) camYaw = spot.ry;
  Sfx.play('click');
  toast(t('toast.sit'));
}
function execPrompt(type) {
  if (type === 'stand') { standIfSitting(); toast(t('toast.stand')); Sfx.play('click'); return; }
  if (type === 'sit') { const p = findPrompt(); if (p && p.spot) sitOn(p.spot); return; }
  if (type === 'bar') { openChampagneModal(); return; }
  if (type === 'dj') { openShoutoutModal(); return; }
  if (type === 'vip') { openVipModal(); return; }
  if (type === 'photo') { actPhoto(); return; }
  if (type === 'billiards') { const p = findPrompt(); actBilliards(p); return; }
  if (type === 'dart') { const p = findPrompt(); actDart(p); return; }
}

/* ─────────── 우측 하단 액션 ─────────── */
function actDance(n) {
  const stName = 'dance' + n;
  const st = avatar.getState();
  if (st === stName) { cancelMotion(); return; }
  standIfSitting(); cancelMotion(true);
  avatar.setState(stName, true);
  motionUntil = 0;
  if (save.danceDay !== todayKey()) { save.danceDay = todayKey(); save.danceCount = 0; }
  save.danceCount += 1;
  persist();
  const bonus = n === 2 ? 6 : 5;
  addVibe(bonus, DANCES[stName]);
  Sfx.play('clap');
  const cc = playerChest();
  spawnRing(cc, n === 2 ? 0x49e6ff : 0xff5fc8, 0.6, 3.0, 1.2);
  spawnSparkle({ x: cc.x, y: playerY + 1.6, z: cc.z }, n === 2 ? 0x8defff : 0xff9ad8, 14, 1.0);
  spawnSymbols({ x: pos.x, y: playerY + 0.3, z: pos.z }, 3, '♪');
  lastNoteAt = 0;
}
function actToast() {
  standIfSitting(); cancelMotion(true);
  const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
  avatar.setState('toast', true);
  motionUntil = now + 2.2;
  showPlayerBubble('🥂 ' + (getLocale() === 'ko' ? '건배!' : 'Cheers!'), 2100);
  Sfx.play('toast');
  const cc = playerChest();
  spawnRing(cc, 0xffd23f, 0.4, 2.8, 1.1);
  spawnSparkle({ x: cc.x, y: playerY + 2.0, z: cc.z }, 0xffe08a, 16, 1.1);
  addVibe(3, 'toast.toast');
}
function actPhoto() {
  standIfSitting(); cancelMotion(true);
  const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
  avatar.setState('pose', true);
  motionUntil = now + 2.3;
  Sfx.play('shutter');
  /* 화면 플래시 */
  const fl = $('flash');
  fl.classList.remove('is-on'); void fl.offsetWidth; fl.classList.add('is-on');
  const cc = playerChest();
  spawnRing(cc, 0x49e6ff, 0.5, 3.4, 1.2);
  spawnSparkle({ x: cc.x, y: playerY + 1.9, z: cc.z }, 0xffffff, 22, 1.4);
  spawnSymbols({ x: pos.x, y: playerY + 0.2, z: pos.z }, 2, '✦');
  addVibe(4, 'toast.photo');
}
/* ─────────── 🎱 당구 치기 · 🎯 다트 던지기 (v1.0.1) ─────────── */
const DART_SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
let dartSeq = null;
let billiardSoundAt = 0;

/* 아바타 손에 드는 당구 큐대 (로컬 +Z = 팁 방향) */
const cueStick = (() => {
  const g = new THREE.Group();
  const part = (geo, mat, z) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.position.z = z; g.add(m); return m; };
  part(new THREE.CylinderGeometry(0.024, 0.03, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x141220, roughness: 0.6 }), -0.54);
  part(new THREE.CylinderGeometry(0.03, 0.028, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.8, roughness: 0.3 }), -0.35);
  part(new THREE.CylinderGeometry(0.012, 0.024, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0xc99a5a, roughness: 0.5, metalness: 0.1, emissive: 0x2a1a08, emissiveIntensity: 0.5 }), 0.17);
  part(new THREE.CylinderGeometry(0.014, 0.012, 0.06, 8), new THREE.MeshBasicMaterial({ color: 0x4ce8ff, toneMapped: false }), 0.70);
  g.visible = false;
  return g;
})();
avatar.root.add(cueStick);

function cuePull(s) {
  if (s >= 0.30 && s < 0.92) { const p = (s - 0.30) / 0.62; return Math.abs(Math.sin(p * Math.PI * 2)) * (0.5 + 0.5 * p); }
  if (s >= 0.92 && s < 1.10) { const q = (s - 0.92) / 0.18; return -0.5 * Math.sin(q * Math.PI / 2); }
  if (s >= 1.10) return -0.5 * Math.exp(-(s - 1.10) * 2.2);
  return 0;
}

function actBilliards(spot) {
  const idx = spot && spot.idx !== undefined ? spot.idx : 0;
  standIfSitting(); cancelMotion(true);
  const tb = LAYOUT.billiards.find((b) => b.idx === idx) || LAYOUT.billiards[0];
  const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
  avatar.setState('billiards', true);
  motionUntil = now + 3.9;
  targetRotY = Math.atan2(tb.x - pos.x, tb.z - pos.z);
  rotY = targetRotY;
  dartSeq = null;
  world.billiardsBreak(idx);
  billiardSoundAt = now + 1.0; /* 공을 치는 순간(aim 1초 뒤) 큐 소리 */
  Sfx.play('click');
  addVibe(4, 'toast.billiards', { n: 4 });
}

function makeDartMesh(color) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8d8e8, metalness: 0.8, roughness: 0.3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.85, roughness: 0.25, emissive: 0x4a3206, emissiveIntensity: 0.5 });
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.12, 6), steel);
  tip.rotation.x = Math.PI / 2; tip.position.z = 0.03; g.add(tip);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.011, 0.075, 8), gold);
  barrel.rotation.x = Math.PI / 2; barrel.position.z = -0.07; g.add(barrel);
  const fm = new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.08, 0.1), fm); f1.position.z = -0.16; g.add(f1);
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.002, 0.1), fm); f2.position.z = -0.16; g.add(f2);
  g.scale.setScalar(1.5); /* 작은 다트를 보기 좋게 1.5배 */
  return g;
}
function spawnFlash(p, color = 0xffffff, size = 1.5) {
  const mat = new THREE.SpriteMaterial({ map: world.T.glow, color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const sp = new THREE.Sprite(mat); sp.position.set(p.x, p.y, p.z); sp.scale.set(size, size, 1); scene.add(sp);
  fxList.push({
    t: 0, dur: 0.34,
    update(dt) { this.t += dt; const u = Math.min(1, this.t / this.dur); sp.scale.set(size * (0.35 + 0.9 * u), size * (0.35 + 0.9 * u), 1); mat.opacity = 0.95 * (1 - u); },
    dispose() { scene.remove(sp); mat.dispose(); }
  });
}
function spawnDartThrow(from, to, color, onHit) {
  const dart = makeDartMesh(color);
  dart.position.copy(from);
  scene.add(dart);
  dart.lookAt(to.x, to.y, to.z);
  const dur = 0.24;
  let hit = false;
  fxList.push({
    t: 0, dur: dur + 3.0,
    update(dt) {
      this.t += dt;
      if (!hit) {
        const u = Math.min(1, this.t / dur);
        dart.position.lerpVectors(from, to, u);
        dart.position.y += Math.sin(u * Math.PI) * 0.07;
        if (u >= 1) {
          hit = true;
          dart.position.set(to.x, to.y, to.z);
          dart.lookAt(to.x - 0.12, to.y, to.z); /* 팁이 과녁으로 박히도록 */
          if (onHit) onHit();
        }
      }
    },
    dispose() { scene.remove(dart); }
  });
}
function rollDartOutcome() {
  const r = Math.random();
  const k = Math.floor(Math.random() * 20);
  const sector = DART_SECTORS[k];
  const base = k * (Math.PI * 2 / 20);
  const jit = (Math.random() - 0.5) * 0.11;
  if (r < 0.045) return { kind: 'bull', sector, score: 50, rfrac: Math.random() * 0.02, ang: Math.random() * Math.PI * 2 };
  if (r < 0.11) return { kind: 'outerbull', sector, score: 25, rfrac: 0.06 + Math.random() * 0.03, ang: Math.random() * Math.PI * 2 };
  if (r < 0.27) return { kind: 'triple', sector, score: sector * 3, rfrac: 0.57 + Math.random() * 0.04, ang: base + jit };
  if (r < 0.53) return { kind: 'double', sector, score: sector * 2, rfrac: 0.94 + Math.random() * 0.045, ang: base + jit };
  if (r < 0.955) return { kind: 'single', sector, score: sector, rfrac: Math.random() < 0.5 ? 0.2 + Math.random() * 0.3 : 0.68 + Math.random() * 0.22, ang: base + jit };
  return { kind: 'miss', sector, score: 0, rfrac: 1.13 + Math.random() * 0.1, ang: Math.random() * Math.PI * 2 };
}
function dartLabel(o) {
  if (o.kind === 'bull') return { long: t('dart.bull'), short: 'BULL 50' };
  if (o.kind === 'outerbull') return { long: t('dart.outerbull'), short: 'BULL 25' };
  if (o.kind === 'triple') return { long: t('dart.triple', { s: o.sector }), short: 'T' + o.sector + ' ' + o.score };
  if (o.kind === 'double') return { long: t('dart.double', { s: o.sector }), short: 'D' + o.sector + ' ' + o.score };
  if (o.kind === 'single') return { long: t('dart.single', { s: o.sector }), short: 'S' + o.sector + ' ' + o.score };
  return { long: t('dart.miss'), short: 'MISS' };
}
function dartTargetPoint(machineIdx, o) {
  const db = world.dartBoard;
  const bz = db.z[machineIdx] !== undefined ? db.z[machineIdx] : db.z[0];
  const rad = o.rfrac * db.r;
  return { x: db.x + 0.05, y: db.y + Math.cos(o.ang) * rad, z: bz - Math.sin(o.ang) * rad };
}
function actDart(spot) {
  const m = spot && spot.machine !== undefined ? spot.machine : 0;
  standIfSitting(); cancelMotion(true);
  const bz = world.dartBoard.z[m] !== undefined ? world.dartBoard.z[m] : world.dartBoard.z[0];
  const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
  avatar.setState('dart', true);
  motionUntil = now + 4.55;
  targetRotY = Math.atan2(world.dartBoard.x - pos.x, bz - pos.z);
  rotY = targetRotY;
  billiardSoundAt = 0;
  const throws = [0, 1, 2].map((i) => {
    const at = 0.25 + i * 1.2 + 0.50;
    return { at, outcome: rollDartOutcome(), launched: false, landed: false };
  });
  dartSeq = { t: 0, machine: m, throws, total: 0, done: 0, finished: false, lastHitT: 0 };
  Sfx.play('click');
}
function launchDart(seq, th) {
  const from = handWorldPos(avatar, 1);
  from.x += 0.04; from.y += 0.06;
  const to = dartTargetPoint(seq.machine, th.outcome);
  const cols = [0xff5fc8, 0x49e6ff, 0xffd23f];
  const i = seq.throws.indexOf(th);
  spawnDartThrow(from, to, cols[i % cols.length], () => {
    if (dartSeq !== seq || th.landed) { spawnSparkle({ x: to.x + 0.06, y: to.y, z: to.z }, 0xffe07a, 8, 0.6); return; }
    th.landed = true; seq.done++; seq.lastHitT = seq.t;
    const o = th.outcome;
    const score = o.kind === 'miss' ? 0 : o.score;
    const lb = dartLabel(o);
    seq.total += score;
    world.dartHit(seq.machine, score, seq.total, lb.short);
    Sfx.play('dart');
    const bull = o.kind === 'bull' || o.kind === 'outerbull';
    spawnSparkle({ x: to.x + 0.06, y: to.y, z: to.z }, bull ? 0xffd23f : 0xff8fd0, o.kind === 'miss' ? 8 : 16, 0.9);
    spawnFlash({ x: to.x + 0.08, y: to.y, z: to.z }, bull ? 0xffe07a : 0x8defff, o.kind === 'miss' ? 0.9 : 1.5);
    if (score > 0) addVibe(5, 'toast.dartHit', { label: lb.long, score });
    else toast(t('toast.dartMiss'));
  });
}

function actTrack() {
  const idx = Sfx.nextTrack();
  save.track = idx; persist();
  const name = trackName(idx);
  world.trackChanged(name, TRACKS[idx].bpm);
  Sfx.play('track');
  toast(t('toast.track', { name }), 2200);
}
function trackName(i) {
  const tr = TRACKS[((i === undefined ? Sfx.getTrackIndex() : i) % TRACKS.length + TRACKS.length) % TRACKS.length];
  return getLocale() === 'en' ? tr.en : tr.ko;
}

/* ============================================================
   모달 시스템
   ============================================================ */
const modalStack = [];
function openModal(id) {
  const el = $(id);
  if (!el) return;
  el.hidden = false;
  el.classList.add('is-open');
  if (!modalStack.includes(id)) modalStack.push(id);
}
function closeModal(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('is-open');
  el.hidden = true;
  const i = modalStack.indexOf(id);
  if (i >= 0) modalStack.splice(i, 1);
}
function closeTopModal() {
  if (!modalStack.length) return;
  const id = modalStack[modalStack.length - 1];
  if (id === 'payModal') pendingPay = null;
  closeModal(id);
}
document.querySelectorAll('[data-close]').forEach((el) => {
  el.addEventListener('click', () => {
    const id = el.getAttribute('data-close');
    if (id === 'payModal') pendingPay = null;
    closeModal(id);
  });
});

/* ─────────── 결제 모달 (웹 테스트 / Google Play 인앱결제 호환) ─────────── */
let pendingPay = null;
function openPay({ itemName, price, sku, onConfirm }) {
  pendingPay = { sku, onConfirm };
  $('payItemName').textContent = itemName;
  $('payPriceVal').textContent = money(price);
  const playOk = PlayBilling.supported();
  $('payNote').textContent = playOk ? t('pay.playNote') : t('pay.testNote');
  $('btnPayConfirm').textContent = t('pay.pay', { price: money(price) });
  openModal('payModal');
}
$('btnPayConfirm').addEventListener('click', () => {
  if (!pendingPay) return;
  const p = pendingPay;
  const finish = () => {
    closeModal('payModal');
    pendingPay = null;
    toast(t('toast.payDone'));
    try { p.onConfirm && p.onConfirm(); } catch (e) { errors.push(String(e)); }
  };
  if (PlayBilling.supported() && p.sku) {
    $('btnPayConfirm').disabled = true;
    $('btnPayConfirm').textContent = t('pay.processing');
    PlayBilling.purchase(p.sku).then(() => { $('btnPayConfirm').disabled = false; finish(); })
      .catch((err) => {
        $('btnPayConfirm').disabled = false;
        console.warn('[play billing]', err && err.message || err);
        toast(t('toast.payCancelled'));
        closeModal('payModal'); pendingPay = null;
      });
  } else {
    Sfx.play('coin');
    finish();
  }
});
$('btnPayCancel').addEventListener('click', () => { pendingPay = null; closeModal('payModal'); Sfx.play('click'); });

/* ─────────── 아바타 꾸미기 ─────────── */
let decoTab = 'hair';
function renderDeco() {
  const tabs = $('decoTabs'), grid = $('decoGrid');
  tabs.innerHTML = '';
  DECO.tabs.forEach((tb) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'deco-tab' + (decoTab === tb.id ? ' is-on' : '');
    b.innerHTML = `<span>${tb.icon}</span><b>${t(tb.key)}</b>`;
    b.addEventListener('click', () => { decoTab = tb.id; Sfx.play('click'); renderDeco(); });
    tabs.appendChild(b);
  });
  grid.innerHTML = '';
  const opts = DECO[decoTab];
  opts.forEach((op) => {
    const curVal = save.look[decoTab];
    const on = curVal === op.id;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'deco-opt' + (on ? ' is-on' : '');
    if (decoTab === 'hairColor' || decoTab === 'outfit') {
      const hex = '#' + op.id.toString(16).padStart(6, '0');
      b.innerHTML = `<span class="swatch" style="background:${hex}"></span><b>${t(op.key)}</b>`;
    } else {
      b.innerHTML = `<span class="dc-ico">${op.ico || '✨'}</span><b>${t(op.key)}</b>`;
    }
    b.addEventListener('click', () => {
      save.look[decoTab] = op.id;
      avatar.setLook({ [decoTab]: op.id });
      persist();
      Sfx.play('click');
      renderDeco();
      spawnSparkle({ x: pos.x, y: playerY + 1.9, z: pos.z }, 0xffe6f4, 10, 0.8);
    });
    grid.appendChild(b);
  });
}

/* ─────────── 🥂 샴페인 / 칵테일 쏘기 ─────────── */
function cheerListEl(el, items, renderOne, emptyKey) {
  if (!items.length) { el.innerHTML = `<p class="empty-line">${t(emptyKey)}</p>`; return; }
  el.innerHTML = '';
  items.slice(0, 12).forEach((it) => {
    const d = document.createElement('div');
    d.className = 'offering-item';
    d.innerHTML = renderOne(it);
    el.appendChild(d);
  });
}
function renderChampagneList() {
  $('champagneTotal').textContent = save.champagnes.length;
  cheerListEl($('champagneList'), save.champagnes, (c) => {
    const dt = new Date(c.ts);
    return `<span class="oi-ico">🥂</span><div class="oi-body"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.msg || '')}</small></div><span class="oi-meta">${dt.getMonth() + 1}/${dt.getDate()}</span>`;
  }, 'champagne.empty');
}
function updateChampagnePreview() {
  const name = $('champagneName').value.trim();
  $('champagnePreviewName').textContent = name || t('champagne.namePh');
  $('champagneWishCount').textContent = $('champagneMsg').value.length;
}
function openChampagneModal() {
  $('champagneName').value = save.name || '';
  $('champagneMsg').value = '';
  $('btnPayChampagne').textContent = PlayBilling.supported() ? t('champagne.btnPlay') : t('champagne.btn');
  updateChampagnePreview();
  renderChampagneList();
  openModal('champagneModal');
  Sfx.play('click');
}
function submitChampagne() {
  const name = $('champagneName').value.trim().slice(0, 14);
  const msg = $('champagneMsg').value.trim().slice(0, 40);
  if (!name) { toast(t('toast.champagneNeedName')); $('champagneName').focus(); return; }
  openPay({
    itemName: t('champagne.title').replace('🥂 ', ''),
    price: CHAMPAGNE_PRICE,
    sku: 'club_champagne_3000',
    onConfirm: () => {
      closeModal('champagneModal');
      const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
      standIfSitting(); cancelMotion(true);
      avatar.setState('toast', true);
      motionUntil = now + 2.8;
      const c = { name, msg, ts: Date.now() };
      save.champagnes.unshift(c);
      save.champagnes = save.champagnes.slice(0, 30);
      persist();
      world.champagneBurst({ name, msg });
      world.pushCheer({ type: 'champagne', name, msg });
      Sfx.play('champagne');
      const cc = playerChest();
      spawnRing(cc, 0xff5fc8, 0.6, 5.0, 1.4);
      spawnSparkle({ x: cc.x, y: playerY + 2.0, z: cc.z }, 0xff8fd0, 26, 1.8);
      spawnSparkle({ x: cc.x, y: playerY + 2.0, z: cc.z }, 0x8defff, 20, 1.6);
      addVibe(25, 'toast.champagne', { name });
      chat.pushBot(randBot(), t('chat.botChampagne', { name }));
      renderChampagneList();
    }
  });
  Sfx.play('click');
}

/* ─────────── 📢 DJ 샤라웃 / 신청곡 전광판 ─────────── */
function renderShoutoutList() {
  cheerListEl($('shoutoutList'), save.shoutouts, (s) => {
    const dt = new Date(s.ts);
    return `<span class="oi-ico">📢</span><div class="oi-body"><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.msg)}</small></div><span class="oi-meta">${dt.getMonth() + 1}/${dt.getDate()}</span>`;
  }, 'shoutout.empty');
}
function openShoutoutModal() {
  $('shoutoutName').value = save.name || '';
  $('shoutoutMsg').value = '';
  $('shoutoutMsgCount').textContent = '0';
  $('btnPayShoutout').textContent = PlayBilling.supported() ? t('shoutout.btnPlay') : t('shoutout.btn');
  renderShoutoutList();
  openModal('shoutoutModal');
  Sfx.play('click');
}
function submitShoutout() {
  const name = $('shoutoutName').value.trim().slice(0, 14);
  const msg = $('shoutoutMsg').value.trim().slice(0, 30);
  if (!name) { toast(t('toast.shoutoutNeedName')); $('shoutoutName').focus(); return; }
  if (!msg) { toast(t('toast.shoutoutNeedMsg')); $('shoutoutMsg').focus(); return; }
  openPay({
    itemName: t('shoutout.title').replace('📢 ', ''),
    price: SHOUTOUT_PRICE,
    sku: 'club_shoutout_3000',
    onConfirm: () => {
      closeModal('shoutoutModal');
      const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
      standIfSitting(); cancelMotion(true);
      avatar.setState('dance2', true);
      motionUntil = now + 2.6;
      const s = { name, msg, ts: Date.now() };
      save.shoutouts.unshift(s);
      save.shoutouts = save.shoutouts.slice(0, 30);
      persist();
      world.showShoutout({ name, msg });
      world.pushCheer({ type: 'shoutout', name, msg });
      Sfx.play('shoutout');
      const cc = playerChest();
      spawnRing(cc, 0x49e6ff, 0.5, 4.4, 1.3);
      spawnSparkle({ x: cc.x, y: playerY + 2.0, z: cc.z }, 0x8defff, 22, 1.6);
      addVibe(20, 'toast.shoutout', { name });
      chat.pushBot(randBot(), t('chat.botShoutout', { name }));
      renderShoutoutList();
    }
  });
  Sfx.play('click');
}

/* ─────────── 👑 VIP 테이블 / 후원 박스 ─────────── */
const vipState = { type: 'vip', amount: 1000, custom: false };
function renderVipTypes() {
  const el = $('vipTypes'); el.innerHTML = '';
  VIP_TYPES.forEach((tp) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'type-btn' + (vipState.type === tp.id ? ' is-on' : '');
    b.dataset.type = tp.id;
    b.innerHTML = `<span>${tp.ico}</span><b>${t(tp.key)}</b>`;
    b.addEventListener('click', () => { vipState.type = tp.id; Sfx.play('click'); renderVipTypes(); updateVipTotal(); });
    el.appendChild(b);
  });
}
function renderVipAmounts() {
  const grid = $('vipAmountGrid'); grid.innerHTML = '';
  const playOnly = PlayBilling.supported();
  const presets = playOnly ? VIP_PRESETS.filter((n) => n <= VIP_PLAY_MAX) : VIP_PRESETS;
  presets.forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'amount-btn' + (!vipState.custom && vipState.amount === n ? ' is-on' : '');
    b.dataset.amount = n;
    b.textContent = money(n);
    b.addEventListener('click', () => { vipState.custom = false; vipState.amount = n; $('vipCustom').value = ''; Sfx.play('click'); renderVipAmounts(); updateVipTotal(); });
    grid.appendChild(b);
  });
  $('vipPlayHint').hidden = !playOnly;
  $('vipCustom').classList.toggle('is-hidden', playOnly);
  $('vipCustom').disabled = playOnly;
}
function currentVipAmount() {
  if (vipState.custom) {
    const v = parseInt($('vipCustom').value.replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(v) ? v : 0;
  }
  return vipState.amount;
}
function updateVipTotal() {
  const amt = currentVipAmount();
  $('vipTotal').textContent = money(amt);
  const tp = VIP_TYPES.find((x) => x.id === vipState.type) || VIP_TYPES[0];
  $('btnPayVip').textContent = t('vip.btn', { type: t(tp.key), amount: money(amt) });
}
function renderVipList() {
  cheerListEl($('vipList'), save.vips, (o) => {
    const tp = VIP_TYPES.find((x) => x.id === o.type) || VIP_TYPES[0];
    const dt = new Date(o.ts);
    return `<span class="oi-ico">${tp.ico}</span><div class="oi-body"><b>${t(tp.key)} · ${money(o.amount)}</b><small>${escapeHtml(o.name)}${o.wish ? ' — ' + escapeHtml(o.wish) : ''}</small></div><span class="oi-meta">${dt.getMonth() + 1}/${dt.getDate()}</span>`;
  }, 'vip.empty');
}
function openVipModal() {
  $('vipName').value = save.name || '';
  $('vipWish').value = '';
  $('vipCustom').value = '';
  vipState.custom = false; vipState.amount = 1000; vipState.type = 'vip';
  renderVipTypes(); renderVipAmounts(); updateVipTotal(); renderVipList();
  openModal('vipModal');
  Sfx.play('click');
}
function submitVip() {
  const amt = currentVipAmount();
  const playOnly = PlayBilling.supported();
  const max = playOnly ? VIP_PLAY_MAX : VIP_MAX;
  if (!Number.isInteger(amt) || amt < VIP_MIN || amt > max) { toast(t('toast.vipBadAmount')); return; }
  const name = $('vipName').value.trim().slice(0, 14);
  const wish = $('vipWish').value.trim().slice(0, 40);
  if (!name) { toast(t('toast.vipNeedName')); $('vipName').focus(); return; }
  const tp = VIP_TYPES.find((x) => x.id === vipState.type) || VIP_TYPES[0];
  const typeName = t(tp.key);
  openPay({
    itemName: typeName,
    price: amt,
    sku: `club_vip_${amt}`,
    onConfirm: () => {
      closeModal('vipModal');
      const now = elapsed; /* v1.0.1: 게임 시간(dt 누적) — 일시정지·프레임 지연과 무관 */
      standIfSitting(); cancelMotion(true);
      avatar.setState('toast', true);
      motionUntil = now + 2.6;
      const o = { type: vipState.type, amount: amt, name, wish, ts: Date.now() };
      save.vips.unshift(o);
      save.vips = save.vips.slice(0, 40);
      persist();
      world.vipGlory({ name, msg: wish, amount: amt, type: vipState.type });
      world.pushCheer({ type: 'vip', name, msg: wish, amount: amt });
      Sfx.play('vip');
      const cc = playerChest();
      spawnRing(cc, 0xffd23f, 0.6, 5.2, 1.5);
      spawnSparkle({ x: cc.x, y: playerY + 2.0, z: cc.z }, 0xffe08a, 30, 1.9);
      addVibe(30, 'toast.vip', { name, type: typeName, amount: money(amt) });
      chat.pushBot(randBot(), t('chat.botVip', { name }));
      renderVipList();
      if (vipState.type === 'vip') setTimeout(() => { toast(t('toast.vipWelcome'), 3000); }, 2800);
    }
  });
  Sfx.play('click');
}
function randBot() {
  const names = ['네온별', '킥드럼', '미러볼', '베이스라인', '샴페인걸', '주말엔클럽'];
  return names[Math.floor(Math.random() * names.length)];
}

/* ─────────── 채팅 ─────────── */
let chat = null;
let chatUnread = 0;
function renderChatList() {
  if (!chat) return;
  const el = $('chatList');
  const msgs = chat.messages;
  if (!msgs.length) { el.innerHTML = `<p class="empty-line">${t('chat.empty')}</p>`; return; }
  el.innerHTML = '';
  msgs.forEach((m) => {
    const d = document.createElement('div');
    if (m.system) { d.className = 'chat-msg chat-msg--sys'; d.textContent = t('chat.systemWelcome'); }
    else {
      d.className = 'chat-msg' + (m.me ? ' is-me' : '');
      const time = new Date(m.ts); const hh = String(time.getHours()).padStart(2, '0'), mm = String(time.getMinutes()).padStart(2, '0');
      d.innerHTML = `<div class="chat-head"><b>${escapeHtml(m.name || '')}</b><span>${hh}:${mm}</span></div><p>${escapeHtml(m.text)}</p>`;
    }
    el.appendChild(d);
  });
  el.scrollTop = el.scrollHeight;
}
function openChat() {
  chatUnread = 0; $('chatBadge').hidden = true;
  renderChatList();
  openModal('chatModal');
  setTimeout(() => { const el = $('chatList'); el.scrollTop = el.scrollHeight; }, 30);
  Sfx.play('click');
}
function sendChat() {
  const inp = $('chatInput');
  const txt = inp.value.trim();
  if (!txt || !chat) return;
  const nm = save.name || (getLocale() === 'ko' ? '클럽의밤' : 'ClubNight');
  if (chat.send(txt, nm)) { inp.value = ''; Sfx.play('click'); }
}

/* ─────────── 설정 ─────────── */
function renderSettings() {
  $('settingsName').value = save.name || '';
  $('settingsVolume').value = Math.round(save.volume * 100);
  $('settingsStats').textContent = t('settings.stats', {
    b: save.vibe, d: save.danceCount, c: save.champagnes.length, s: save.shoutouts.length, v: save.vips.length
  });
}
function saveSettings() {
  save.name = $('settingsName').value.trim().slice(0, 14);
  save.volume = clamp(parseInt($('settingsVolume').value, 10) / 100, 0, 1);
  Sfx.setVolume(save.volume);
  persist();
  closeModal('settingsModal');
  toast(t('toast.saved'));
  renderHUD();
}

/* ─────────── HUD · 언어 · 사운드 ─────────── */
function refreshLocaleUI() {
  applyI18n();
  document.title = getLocale() === 'ko' ? 'FOXY — 3D 온라인 클럽' : 'FOXY — 3D Online Club';
  $('soundIcon').textContent = Sfx.isEnabled() ? '🔊' : '🔇';
  $('btnSound').setAttribute('aria-pressed', String(Sfx.isEnabled()));
  $('btnSound').setAttribute('title', t(Sfx.isEnabled() ? 'hud.soundOn' : 'hud.soundOff'));
  $('btnSound').setAttribute('aria-label', t(Sfx.isEnabled() ? 'hud.soundOn' : 'hud.soundOff'));
  refreshPromptUI();
  renderHUD();
  refreshNpcLabels();
  world.setLocale(getLocale());
  world.setTrackName(trackName());
  if (!$('decoModal').hidden) renderDeco();
  if (!$('champagneModal').hidden) { renderChampagneList(); updateChampagnePreview(); }
  if (!$('shoutoutModal').hidden) renderShoutoutList();
  if (!$('vipModal').hidden) { renderVipTypes(); renderVipAmounts(); updateVipTotal(); renderVipList(); }
  if (!$('chatModal').hidden) renderChatList();
  if (!$('settingsModal').hidden) renderSettings();
}
function refreshNpcLabels() {
  const en = getLocale() === 'en';
  npcs.forEach((n) => { if (n.labelEl) n.labelEl.textContent = en ? (n.def.en || n.def.ko) : (n.def.ko || ''); });
  $('djBubbleName').textContent = t('npc.dj');
}
$('btnSound').addEventListener('click', () => {
  Sfx.unlock();
  const on = Sfx.setEnabled(!Sfx.isEnabled());
  save.sound = on; persist();
  $('soundIcon').textContent = on ? '🔊' : '🔇';
  $('btnSound').setAttribute('aria-pressed', String(on));
  $('btnSound').setAttribute('title', t(on ? 'hud.soundOn' : 'hud.soundOff'));
  toast(t(on ? 'toast.soundOn' : 'toast.soundOff'), 1500);
});
$('btnTrack').addEventListener('click', () => { Sfx.unlock(); actTrack(); });
$('btnLang').addEventListener('click', () => {
  Sfx.unlock();
  toggleLocale();
  Sfx.play('click');
});
$('btnDeco').addEventListener('click', () => { Sfx.unlock(); renderDeco(); openModal('decoModal'); Sfx.play('click'); });
$('btnChat').addEventListener('click', () => { Sfx.unlock(); openChat(); });
$('btnProfile').addEventListener('click', () => { Sfx.unlock(); renderSettings(); openModal('settingsModal'); Sfx.play('click'); });
$('btnDecoDone').addEventListener('click', () => { closeModal('decoModal'); Sfx.play('click'); });

/* 버튼 바인딩 */
$('btnDance1').addEventListener('click', () => { Sfx.unlock(); actDance(1); });
$('btnDance2').addEventListener('click', () => { Sfx.unlock(); actDance(2); });
$('btnDance3').addEventListener('click', () => { Sfx.unlock(); actDance(3); });
$('btnToast').addEventListener('click', () => { Sfx.unlock(); actToast(); });
$('btnChampagne').addEventListener('click', () => { Sfx.unlock(); openChampagneModal(); });
$('btnShoutout').addEventListener('click', () => { Sfx.unlock(); openShoutoutModal(); });
$('btnVip').addEventListener('click', () => { Sfx.unlock(); openVipModal(); });
$('prompt').addEventListener('click', () => { Sfx.unlock(); if (promptType) execPrompt(promptType); });

$('btnPayChampagne').addEventListener('click', submitChampagne);
$('champagneName').addEventListener('input', updateChampagnePreview);
$('champagneMsg').addEventListener('input', updateChampagnePreview);
$('btnPayShoutout').addEventListener('click', submitShoutout);
$('shoutoutMsg').addEventListener('input', (e) => { $('shoutoutMsgCount').textContent = e.target.value.length; });
$('btnPayVip').addEventListener('click', submitVip);
$('vipCustom').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 7);
  vipState.custom = true;
  document.querySelectorAll('#vipAmountGrid .amount-btn').forEach((b) => b.classList.remove('is-on'));
  updateVipTotal();
});
$('btnChatSend').addEventListener('click', sendChat);
$('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendChat(); } });
$('btnSettingsSave').addEventListener('click', saveSettings);
$('btnNameDice').addEventListener('click', () => {
  const cur = $('settingsName').value;
  let pick = NAME_SUGGESTIONS[Math.floor(Math.random() * NAME_SUGGESTIONS.length)];
  if (pick === cur) pick = NAME_SUGGESTIONS[(NAME_SUGGESTIONS.indexOf(pick) + 1) % NAME_SUGGESTIONS.length];
  $('settingsName').value = pick;
  Sfx.play('click');
});
$('btnSettingsDeco').addEventListener('click', () => { closeModal('settingsModal'); renderDeco(); openModal('decoModal'); });
$('settingsVolume').addEventListener('input', (e) => { save.volume = clamp(parseInt(e.target.value, 10) / 100, 0, 1); Sfx.setVolume(save.volume); });
$('btnSettingsReset').addEventListener('click', () => {
  if (!window.confirm(t('settings.resetConfirm'))) return;
  try { localStorage.removeItem(STORAGE_KEYS.save); try { localStorage.removeItem(STORAGE_KEYS.chat); } catch (e2) {} } catch (e) {}
  location.reload();
});

/* ─────────── 채팅 초기화 ─────────── */
chat = createChat({
  t,
  onMessages: () => {
    if ($('chatModal').hidden && chat && chat.messages.length) {
      const last = chat.messages[chat.messages.length - 1];
      if (last && !last.me && !last.system) {
        chatUnread++;
        $('chatBadge').hidden = false;
        $('chatBadge').textContent = chatUnread > 9 ? '9+' : String(chatUnread);
        $('btnChat').classList.remove('is-ping');
        void $('btnChat').offsetWidth;
        $('btnChat').classList.add('is-ping');
      }
    }
    if (!$('chatModal').hidden) renderChatList();
  }
});
chat.startAmbient();

/* ─────────── 응원 전광판 복원 ─────────── */
function restoreCheerBoard() {
  const items = [];
  save.champagnes.forEach((c) => items.push({ type: 'champagne', name: c.name, msg: c.msg || '', ts: c.ts }));
  save.shoutouts.forEach((s) => items.push({ type: 'shoutout', name: s.name, msg: s.msg || '', ts: s.ts }));
  save.vips.forEach((v) => items.push({ type: 'vip', name: v.name, msg: v.wish || '', amount: v.amount, ts: v.ts }));
  items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  world.setCheerEntries(items.slice(0, 10));
}

/* ─────────── 메인 루프 ─────────── */
let lastT = performance.now();
let elapsed = 0;
let paused = false;
let promptScanT = 0;
let fpsAvg = 60;
let started = false;
let lastDjIdx = -1;
let tuned = false;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < 600 ? 62 : 56;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function loop(nowMs) {
  requestAnimationFrame(loop);
  if (ctxLost || paused) { lastT = nowMs; return; }
  const rawDt = (nowMs - lastT) / 1000;
  const dt = Math.min(0.05, rawDt) || 0.016;
  lastT = nowMs;
  elapsed += dt;
  const tSec = elapsed;
  if (rawDt > 0) fpsAvg += (1 / rawDt - fpsAvg) * 0.05;
  const beat = Sfx.beatInfo();

  /* ── 입력 → 이동 ── */
  let ix = 0, iz = 0;
  if (keys.has('arrowup') || keys.has('w')) iz += 1;
  if (keys.has('arrowdown') || keys.has('s')) iz -= 1;
  if (keys.has('arrowleft') || keys.has('a')) ix -= 1;
  if (keys.has('arrowright') || keys.has('d')) ix += 1;
  if (joy.active) { ix += joy.x; iz += -joy.y; }
  const ilen = Math.hypot(ix, iz);
  const moving = ilen > 0.12 && !modalStack.length;

  if (moving) {
    const mag = Math.min(1, ilen);
    const nxI = ix / (ilen || 1), nyI = iz / (ilen || 1);
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const mx = nxI * rx + nyI * fx, mz = nxI * rz + nyI * fz;
    /* 이동 시작 → 진행 중인 모션·앉기 즉시 해제 */
    if (currentSit) standIfSitting();
    const stNow = avatar.getState();
    if (stNow !== 'walk' && stNow !== 'idle') { avatar.setState('idle', true); motionUntil = 0; hidePlayerBubble(); }
    const speed = 5.4 * mag;
    const nx = pos.x + mx * speed * dt, nz = pos.z + mz * speed * dt;
    const res = world.resolveMove(pos.x, pos.z, nx, nz);
    pos.x = res.x; pos.z = res.z;
    targetRotY = Math.atan2(mx, mz);
    avatar.setState('walk');
    avatar.update(dt, tSec, speed, { beat });
  } else {
    if (motionUntil && elapsed > motionUntil) {
      motionUntil = 0;
      if (!currentSit) avatar.setState('idle', false);
    }
    if (toastUntil && elapsed > toastUntil) { toastUntil = 0; $('toast').classList.remove('is-show'); }
    if (!currentSit && avatar.getState() === 'walk') avatar.setState('idle', false);
    if (currentSit) avatar.update(dt, tSec, 0, { seatDrop: -0.30, beat });
    else avatar.update(dt, tSec, 0, { beat });
  }

  /* 높이 */
  const gh = world.heightAt(pos.x, pos.z);
  if (currentSit) playerY = gh;
  else playerY += (gh - playerY) * Math.min(1, dt * 14);

  /* 회전 보간 */
  let dr = targetRotY - rotY;
  while (dr > Math.PI) dr -= Math.PI * 2;
  while (dr < -Math.PI) dr += Math.PI * 2;
  rotY += dr * Math.min(1, dt * 12);
  avatar.root.position.set(pos.x, playerY, pos.z);
  avatar.root.rotation.y = rotY;
  playerShadow.position.set(pos.x, playerY + 0.035, pos.z);
  playerShadow.visible = !inHall(pos.x, pos.z) || true;

  /* 🎱 당구 큐대 · 🎯 다트 3발 시퀀스 (v1.0.1) — 이동 시 즉시 복귀 */
  {
    const stNow2 = avatar.getState();
    const onCue = stNow2 === 'billiards';
    cueStick.visible = onCue;
    if (onCue) {
      const pull = cuePull(avatar.getStateT());
      cueStick.position.set(0.16, 0.80 + pull * 0.05, 0.18 - pull * 0.34);
      cueStick.rotation.x = 0.13;
      cueStick.rotation.y = -0.05;
    }
    if (!onCue) world.cancelBilliardsAim();
    if (billiardSoundAt && elapsed >= billiardSoundAt) { billiardSoundAt = 0; Sfx.play('cue'); }
    if (dartSeq) {
      if (stNow2 !== 'dart') { dartSeq = null; }
      else {
        const seq = dartSeq;
        seq.t += dt;
        for (const th of seq.throws) {
          if (!th.launched && seq.t >= th.at) { th.launched = true; launchDart(seq, th); }
        }
        if (!seq.finished && seq.done >= 3 && seq.t >= seq.lastHitT + 0.55) {
          seq.finished = true;
          addVibe(10, 'toast.dartDone', { total: seq.total });
        }
      }
    }
  }

  /* 춤추는 동안 음표·별 파티클 */
  const pst = avatar.getState();
  if (DANCE_STATES.has(pst) && tSec - lastNoteAt > 0.58) {
    lastNoteAt = tSec;
    spawnSymbols({ x: pos.x, y: playerY + 0.2, z: pos.z }, 2, pst === 'dance3' ? '✦' : '♪');
  }

  /* 상호작용 프롬프트 스캔 */
  promptScanT -= dt;
  if (promptScanT <= 0) {
    promptScanT = 0.12;
    const p = findPrompt();
    const newType = p ? p.type : null;
    if (newType !== promptType) { promptType = newType; refreshPromptUI(); }
  }

  /* NPC 업데이트 */
  for (const n of npcs) {
    if (n.def.state === 'sit') n.a.update(dt, tSec, 0, { seatDrop: -0.30, beat });
    else n.a.update(dt, tSec, 0, { beat });
  }
  /* DJ 말풍선 (멘트 순환) */
  {
    const idx = Math.floor(tSec / 8) % DJ_LINES.length;
    if (idx !== lastDjIdx) {
      lastDjIdx = idx;
      const line = DJ_LINES[idx];
      $('djBubbleText').textContent = getLocale() === 'en' ? line.en : line.ko;
    }
    const pb = $('djBubble');
    const near = pos.z < -12.5 && pos.z > -30 && Math.abs(pos.x) < 19;
    pb.hidden = !near;
    if (near) {
      _v2.set(0, 0.9 + 2.95 + Math.sin(tSec * 1.4) * 0.03, -28.55);
      projectBubble(pb, _v2, 30);
    }
  }
  /* 내 말풍선 */
  {
    const pb = $('playerBubble');
    if (performance.now() > bubbleUntil) pb.hidden = true; else pb.hidden = false;
    if (!pb.hidden) {
      _v2.set(pos.x, playerY + 2.62, pos.z);
      projectBubble(pb, _v2, 40);
    }
  }
  /* NPC 이름표 */
  for (const n of npcs) {
    if (!n.labelEl) continue;
    const nx = n.a.root.position.x, ny = n.a.root.position.y + (n.def.state === 'sit' ? 2.0 : 2.45) * (n.def.sc || 1), nz = n.a.root.position.z;
    const d2 = (nx - pos.x) ** 2 + (nz - pos.z) ** 2;
    if (d2 > 26 * 26) { n.labelEl.classList.add('is-hidden'); continue; }
    _v2.set(nx, ny, nz).project(camera);
    if (_v2.z > 1 || _v2.z < -1) { n.labelEl.classList.add('is-hidden'); continue; }
    const x = (_v2.x * 0.5 + 0.5) * window.innerWidth, y = (-_v2.y * 0.5 + 0.5) * window.innerHeight;
    n.labelEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    n.labelEl.classList.remove('is-hidden');
    n.labelEl.style.opacity = String(clamp(1.15 - Math.sqrt(d2) / 26, 0.25, 1));
  }

  world.update(dt, tSec, beat);
  updateFx(dt);
  updateCamera(dt);
  renderer.render(scene, camera);

  /* 저사양 자동 화질 조정 */
  if (!window.__holdQuality && !tuned && elapsed > 6) {
    if (fpsAvg < 18) {
      renderer.setPixelRatio(1); resize();
      if (window.__club) window.__club.lowQuality = true;
    }
    tuned = true;
  }
}
function projectBubble(el, worldPos, maxDist) {
  const d2 = (worldPos.x - pos.x) ** 2 + (worldPos.z - pos.z) ** 2;
  if (d2 > maxDist * maxDist) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; return; }
  _v2.copy(worldPos).project(camera);
  if (_v2.z > 1 || _v2.z < -1) { el.style.opacity = '0'; return; }
  const x = (_v2.x * 0.5 + 0.5) * window.innerWidth, y = (-_v2.y * 0.5 + 0.5) * window.innerHeight;
  el.style.opacity = '1';
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}

/* ─────────── 부트 ─────────── */
function boot() {
  detectLocale();
  document.documentElement.lang = getLocale();
  Sfx.setVolume(save.volume);
  Sfx.setEnabled(save.sound !== false);
  Sfx.setTrack(save.track || 0);
  const unlockOnce = () => { Sfx.unlock(); };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  world.setLocale(getLocale());
  world.setTrackName(trackName());
  restoreCheerBoard();
  renderHUD();
  refreshLocaleUI();
  onLocaleChange(() => refreshLocaleUI());

  /* 시작 위치·방향 (레드카펫 입구 → 클럽 바라봄) */
  pos.x = LAYOUT.spawn.x; pos.z = LAYOUT.spawn.z;
  playerY = world.heightAt(pos.x, pos.z);
  rotY = targetRotY = Math.PI;
  camYaw = 0; camPitch = 0.25; camDist = 10.2;
  smoothTarget.set(pos.x, 1.6, pos.z);
  camPos.set(0, 5.2, pos.z + 9.2);
  avatar.root.position.set(pos.x, 0, pos.z);
  avatar.root.rotation.y = rotY;
  playerShadow.position.set(pos.x, 0.04, pos.z);

  requestAnimationFrame((ms) => { lastT = ms; requestAnimationFrame(loop); });

  setTimeout(() => {
    const sp = $('splash');
    sp.classList.add('is-hide');
    $('hud').hidden = false;
    setTimeout(() => { sp.hidden = true; }, 700);
    started = true;
    toast(t('toast.welcome'), 3000);
    setTimeout(() => { if (!modalStack.length) toast(t('toast.firstHint'), 3600); }, 3600);
  }, 550);
}

function teleportSnap() {
  const cp = Math.cos(camPitch);
  let cx = pos.x + Math.sin(camYaw) * cp * camDist;
  let cz = pos.z + Math.cos(camYaw) * cp * camDist;
  let cy = (playerY + (currentSit ? 1.25 : 1.6)) + Math.sin(camPitch) * camDist + 0.6;
  [cx, cy, cz] = clampCam(cx, cz, cy, pos.x, pos.z);
  smoothTarget.set(pos.x, playerY + (currentSit ? 1.25 : 1.6), pos.z);
  camPos.set(cx, cy, cz);
  camera.position.copy(camPos);
  camera.lookAt(smoothTarget.x, smoothTarget.y + (inHall(pos.x, pos.z) ? 0.8 : 0.45), smoothTarget.z);
}

boot();

/* ─────────── 검증 · 테스트 훅 ─────────── */
window.__club = {
  get ready() { return started; },
  lowQuality: false,
  ctxLost() { try { return renderer.getContext().isContextLost(); } catch (e) { return true; } },
  scene, camera, renderer, world, avatar,
  errors,
  state() {
    return {
      x: +pos.x.toFixed(2), y: +playerY.toFixed(2), z: +pos.z.toFixed(2), rotY: +rotY.toFixed(2),
      avatarState: avatar.getState(), vibe: save.vibe, danceToday: save.danceCount, sitting: !!currentSit, prompt: promptType,
      locale: getLocale(), champagnes: save.champagnes.length, shoutouts: save.shoutouts.length, vips: save.vips.length,
      look: { ...save.look }, audio: Sfx.debug(), fps: Math.round(fpsAvg),
      cam: { yaw: +camYaw.toFixed(2), pitch: +camPitch.toFixed(2), dist: +camDist.toFixed(1), x: +camera.position.x.toFixed(1), y: +camera.position.y.toFixed(1), z: +camera.position.z.toFixed(1) },
      modal: modalStack[modalStack.length - 1] || null,
      banners: world.debug(),
      cue: cueStick.visible,
      dartSeq: dartSeq ? { t: +dartSeq.t.toFixed(2), machine: dartSeq.machine, total: dartSeq.total, done: dartSeq.done, finished: dartSeq.finished, throws: dartSeq.throws.map((th) => ({ kind: th.outcome.kind, sector: th.outcome.sector, score: th.outcome.score, launched: th.launched, landed: th.landed })) } : null,
      meshes: (() => { let n = 0; scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) n++; }); return n; })()
    };
  },
  teleport(x, z, yaw) {
    if (currentSit) standIfSitting();
    pos.x = x; pos.z = z; playerY = world.heightAt(x, z);
    if (yaw !== undefined) { rotY = targetRotY = yaw; camYaw = yaw; }
    smoothTarget.set(x, playerY + 1.6, z);
    avatar.root.position.set(x, playerY, z);
    promptScanT = 0;
    teleportSnap();
  },
  setCam(yaw, pitch, dist) {
    if (yaw !== undefined) camYaw = yaw;
    if (pitch !== undefined) camPitch = pitch;
    if (dist !== undefined) camDist = dist;
    camUserDraggedAt = performance.now();
    teleportSnap();
  },
  pause(flag) { paused = !!flag; },
  renderOnce() { try { world.update(0.016, elapsed, Sfx.beatInfo()); updateCamera(0.016); renderer.render(scene, camera); } catch (e) {} },
  action(name) {
    if (name === 'dance1' || name === 'dance2' || name === 'dance3') actDance(Number(name.slice(-1)));
    else if (name === 'toast') actToast();
    else if (name === 'photo') actPhoto();
    else if (name === 'track') actTrack();
    else if (name === 'champagne') openChampagneModal();
    else if (name === 'shoutout') openShoutoutModal();
    else if (name === 'vip') openVipModal();
    else if (name === 'billiards') {
      const p = findPrompt();
      if (p && p.type === 'billiards') actBilliards(p);
      else { let bi = 0, bd = 1e9; for (const b of LAYOUT.billiards) { const d = Math.hypot(pos.x - b.x, pos.z - b.z); if (d < bd) { bd = d; bi = b.idx; } } actBilliards({ idx: bi }); }
    } else if (name === 'dart') {
      const p = findPrompt();
      if (p && p.type === 'dart') actDart(p);
      else { let mi = 0, md = 1e9; for (const d of LAYOUT.dart) { const v = Math.hypot(pos.x - d.x, pos.z - d.z); if (v < md) { md = v; mi = d.machine; } } actDart({ machine: mi }); }
    }
    else if (name === 'stand') { standIfSitting(); }
  },
  closeModal(id) { closeModal(id); },
  openModal(id) { openModal(id); },
  setLocale(l) { setLocale(l); },
  toggleLocale() { toggleLocale(); },
  hasPromptText() { return $('prompt').hidden ? '' : $('prompt').textContent; },
  chatSend(text) { if (chat) chat.send(text, save.name || 'Tester'); },
  chatMessages() { return chat ? chat.messages.length : 0; },
  decoState() { return { tab: decoTab, options: document.querySelectorAll('#decoGrid .deco-opt').length, tabs: document.querySelectorAll('#decoTabs .deco-tab').length }; }
};
