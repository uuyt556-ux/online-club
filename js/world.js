/* ============================================================
   FOXY (3D Online Club) v1.0.1 — 3D 월드
   야외 입구(네온 간판 · 레드카펫 · 벨벳 로프 · 야자수 · 네온 가로등)
   → 메인 댄스 플로어 & DJ 부스(대형 LED 무대 · 회전 미러볼 · 레이저 빔 ·
     움직이는 스포트라이트 · 스피커 타워 · 비트에 맞춰 빛나는 타일 플로어)
   → VIP 라운지(소파 · 샴페인 테이블 · 골든 스포트라이트)
   → 칵테일 바(바텐더 · 네온 병 진열대) → 포토존 / 응원 전광판
   → 웨스트 라운지 존(v1.0.1): 당구다이 3대(🎱 브레이크샷) ·
     벽면 라운지 소파 3세트(🪑 앉기) · 네온 전자 다트 머신 2대(🎯 3발)
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

const DOOR_HALF = 2.8;
const STAGE = { x0: -11.2, x1: 11.2, z0: -30.2, z1: -22.2, h: 0.9 };
const VIP = { x0: -18.2, x1: -9.6, z0: -18.5, z1: -4.2, h: 0.18 };

export const LAYOUT = {
  plaza: { xMin: -18, xMax: 18, zMin: 16.8, zMax: 52 },
  door: { xMin: -DOOR_HALF, xMax: DOOR_HALF, zMin: 14.4, zMax: 17.0 },
  hall: { xMin: -18.2, xMax: 18.2, zMin: -30.0, zMax: 14.6 },
  spawn: { x: 0, z: 44 },
  stage: STAGE,
  dance: { xMin: -7.5, xMax: 7.5, zMin: -20.5, zMax: -2.5 },
  vipZone: VIP,
  barPoint: { x: 11.0, z: -7.2, r: 2.9 },
  djPoint: { x: 0, z: -20.6, r: 3.0 },
  vipPoint: { x: -8.3, z: -11.5, r: 2.7 },
  photoPoint: { x: 12.5, z: 12.6, r: 2.6 },
  /* v1.0.1 — 서쪽 빈 홀: 당구다이 3대(🎱) · 벽면 라운지 소파 · 네온 전자 다트 2대(🎯) */
  billiards: [
    { idx: 0, x: -11.6, z: 10.2, r: 2.9 },
    { idx: 1, x: -11.6, z: 4.6, r: 2.9 },
    { idx: 2, x: -11.6, z: -1.0, r: 2.9 }
  ],
  dart: [
    { idx: 0, x: -15.75, z: 11.4, r: 1.8, machine: 0 },
    { idx: 1, x: -15.75, z: 13.0, r: 1.8, machine: 1 }
  ]
};

/* ── 작은 유틸 ── */
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  return tex;
}
function stdMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...extra });
}
function neonMat(color, extra = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
}
function mesh(geo, mat, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.parent) opts.parent.add(m);
  return m;
}
function Box(w, h, d, mat, x, y, z, opts = {}) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, opts); }
function Cyl(rt, rb, h, seg, mat, x, y, z, opts = {}) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, opts); }
function Plane(w, h, mat, x, y, z, opts = {}) { return mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, opts); }

/* 네온 간판 텍스처 (어두운 바탕 + 발광 텍스트) */
function neonSignTex(lines, opt = {}) {
  const w = opt.w || 768, h = opt.h || 256;
  return canvasTex(w, h, (g) => {
    const bg = opt.bg || '#0c0726';
    if (bg !== 'transparent') { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    if (opt.frame) {
      g.strokeStyle = opt.frame; g.lineWidth = Math.max(4, h * 0.025);
      g.shadowColor = opt.frame; g.shadowBlur = 16;
      g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
      g.shadowBlur = 0;
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((ln, i) => {
      const size = ln.size || Math.floor(h * (n === 1 ? 0.5 : 0.34));
      const color = ln.color || opt.color || '#ff5fc8';
      const yy = ln.y !== undefined ? h * ln.y : h * ((i + 0.55) / (n + 0.12));
      g.font = `${ln.weight || 800} ${size}px "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
      g.shadowColor = color; g.shadowBlur = size * 0.55;
      g.fillStyle = color;
      g.fillText(ln.t, w * (ln.x || 0.5), yy);
      g.shadowBlur = size * 0.2;
      g.fillText(ln.t, w * (ln.x || 0.5), yy);
      g.shadowBlur = 0; g.globalAlpha = 0.6; g.fillStyle = '#ffffff';
      g.fillText(ln.t, w * (ln.x || 0.5), yy);
      g.globalAlpha = 1;
    });
  });
}

/* ── 정적 텍스처 ── */
function makeTextures() {
  const T = {};

  T.plaza = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1c1740'; g.fillRect(0, 0, w, h);
    const r = mulberry(3);
    for (let i = 0; i < 2400; i++) {
      const x = r() * w, y = r() * h;
      g.fillStyle = `rgba(${90 + r() * 60}, ${80 + r() * 50}, ${150 + r() * 70}, ${0.05 + r() * 0.1})`;
      g.fillRect(x, y, 1.5, 1.5);
    }
    /* 젖은 아스팔트 위 네온 반사 */
    for (let i = 0; i < 7; i++) {
      const x = r() * w, ww = 10 + r() * 26;
      const col = ['255,79,163', '73,230,255', '170,90,255', '255,200,80'][Math.floor(r() * 4)];
      const gr = g.createLinearGradient(x, 0, x + ww, 0);
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},0.16)`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x, 0, ww, h);
    }
    g.strokeStyle = 'rgba(8,6,20,0.75)'; g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
  }, [9, 9]);

  T.hallFloor = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1a1538'; g.fillRect(0, 0, w, h);
    const r = mulberry(9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const t = Math.floor(28 + r() * 16);
      g.fillStyle = `rgb(${t + 6}, ${t}, ${t + 30})`;
      g.fillRect(j * 64 + 2, i * 64 + 2, 60, 60);
      g.fillStyle = 'rgba(255,255,255,0.035)';
      g.fillRect(j * 64 + 4, i * 64 + 4, 56, 10);
    }
    g.strokeStyle = 'rgba(80,60,160,0.35)'; g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
  }, [10, 12]);

  T.wall = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1b1538'; g.fillRect(0, 0, w, h);
    const r = mulberry(17);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 64) {
        const off = (y / 32) % 2 ? 32 : 0;
        const t = Math.floor(22 + r() * 14);
        g.fillStyle = `rgb(${t + 10}, ${t + 2}, ${t + 40})`;
        g.fillRect(x + off + 1, y + 1, 62, 30);
      }
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(255,90,200,${0.03 + r() * 0.05})`;
      g.fillRect(r() * w, 0, 2 + r() * 4, h);
    }
  }, [5, 2.4]);

  T.carpet = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#a8102e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d0a22'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h);
    g.fillStyle = '#ffd069'; g.fillRect(12, 0, 4, h); g.fillRect(w - 16, 0, 4, h);
    g.strokeStyle = 'rgba(255,208,105,0.5)'; g.lineWidth = 2;
    for (let y = 14; y < h; y += 36) {
      g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + 14, y + 10); g.lineTo(w / 2, y + 20); g.lineTo(w / 2 - 14, y + 10); g.closePath(); g.stroke();
    }
  }, [1, 6]);

  T.vipRug = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2a0d3f'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7);
    gr.addColorStop(0, 'rgba(90,20,120,0.85)'); gr.addColorStop(1, 'rgba(20,6,36,0.9)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,205,90,0.55)'; g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = 'rgba(255,205,90,0.28)'; g.lineWidth = 2;
    g.strokeRect(22, 22, w - 44, h - 44);
    g.fillStyle = 'rgba(255,205,90,0.22)';
    for (let y = 48; y < h; y += 64) {
      g.beginPath(); g.moveTo(w / 2, y - 10); g.lineTo(w / 2 + 16, y); g.lineTo(w / 2, y + 10); g.lineTo(w / 2 - 16, y); g.closePath(); g.fill();
    }
  }, [3, 5]);

  T.glow = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  T.sparkle = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2 + 7, h / 2 - 7); g.lineTo(w - 6, h / 2); g.lineTo(w / 2 + 7, h / 2 + 7);
    g.lineTo(w / 2, h - 6); g.lineTo(w / 2 - 7, h / 2 + 7); g.lineTo(6, h / 2); g.lineTo(w / 2 - 7, h / 2 - 7); g.closePath(); g.fill();
  });

  T.dot = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  T.shadow = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  /* 레이저 빔: 길이 방향(세로) 균일, 폭 방향 밝은 코어 */
  T.laser = canvasTex(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.42, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.5, 'rgba(255,255,255,1)');
    gr.addColorStop(0.58, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  /* 스포트라이트 콘: 위(소스) 밝고 아래로 투명 + 좌우 가장자리 소멸 */
  T.spotCone = canvasTex(64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0.05)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gh = g.createLinearGradient(0, 0, w, 0);
    gh.addColorStop(0, 'rgba(0,0,0,1)'); gh.addColorStop(0.3, 'rgba(0,0,0,0)'); gh.addColorStop(0.7, 'rgba(0,0,0,0)'); gh.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = gh; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  });

  T.mirror = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#2a2a48'; g.fillRect(0, 0, w, h);
    const r = mulberry(31);
    const cols = 16, rows = 8, cw = w / cols, ch = h / rows;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const t = r();
      let col = '#9aa0d8';
      if (t > 0.8) col = '#ffffff';
      else if (t > 0.58) col = '#b9f4ff';
      else if (t > 0.36) col = '#ffd9f4';
      else if (t > 0.2) col = '#cdd0ff';
      g.fillStyle = col;
      g.fillRect(j * cw + 1.5, i * ch + 1.5, cw - 3, ch - 3);
    }
  });

  T.skyline = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = mulberry(77);
    let x = 0;
    while (x < w) {
      const bw = 34 + Math.floor(r() * 62);
      const bh = 60 + Math.floor(r() * 170);
      g.fillStyle = `rgb(${12 + Math.floor(r() * 8)}, ${8 + Math.floor(r() * 6)}, ${30 + Math.floor(r() * 18)})`;
      g.fillRect(x, h - bh, bw, bh);
      /* 창문 */
      for (let wy = h - bh + 8; wy < h - 8; wy += 10) {
        for (let wx = x + 5; wx < x + bw - 6; wx += 9) {
          if (r() < 0.34) {
            g.fillStyle = r() < 0.5 ? 'rgba(255,214,120,0.9)' : (r() < 0.5 ? 'rgba(110,225,255,0.9)' : 'rgba(255,110,200,0.85)');
            g.fillRect(wx, wy, 4, 5);
          }
        }
      }
      if (r() < 0.3) {
        g.fillStyle = ['#ff4fa3', '#49e6ff', '#ffd23f'][Math.floor(r() * 3)];
        g.fillRect(x + bw * 0.2, h - bh + 14, bw * 0.6, 5);
      }
      x += bw + 2;
    }
  });

  T.photoBackdrop = canvasTex(1024, 640, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2b0a5e'); gr.addColorStop(0.55, '#6a1a8a'); gr.addColorStop(1, '#ff4fa3');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    /* 방사형 빛줄기 */
    g.save(); g.translate(w / 2, h * 0.5);
    for (let i = 0; i < 18; i++) {
      g.rotate(Math.PI / 9);
      const lg = g.createLinearGradient(0, 0, w * 0.6, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0.16)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.6, -w * 0.035); g.lineTo(w * 0.6, w * 0.035); g.closePath(); g.fill();
    }
    g.restore();
    /* 네온 하트 */
    g.strokeStyle = '#49e6ff'; g.lineWidth = 16; g.shadowColor = '#49e6ff'; g.shadowBlur = 34;
    g.beginPath();
    g.moveTo(w / 2, h * 0.62);
    g.bezierCurveTo(w * 0.2, h * 0.42, w * 0.16, h * 0.16, w / 2, h * 0.34);
    g.bezierCurveTo(w * 0.84, h * 0.16, w * 0.8, h * 0.42, w / 2, h * 0.62);
    g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.stroke();
    /* 양옆 네온 윙 아크 */
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = s < 0 ? '#ff4fa3' : '#ffd23f';
        g.lineWidth = 12; g.shadowColor = g.strokeStyle; g.shadowBlur = 24;
        g.beginPath();
        g.arc(w / 2 + s * (230 + k * 62), h * 0.5, 120 + k * 46, s < 0 ? Math.PI * 0.72 : -Math.PI * 0.28, s < 0 ? Math.PI * 1.28 : Math.PI * 0.28, s > 0);
        g.stroke();
      }
    }
    g.shadowBlur = 0;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '900 122px "Noto Sans KR", "Malgun Gothic", sans-serif';
    g.shadowColor = '#ff4fa3'; g.shadowBlur = 30;
    g.fillText('FOXY', w / 2, h * 0.15);
    g.shadowBlur = 0; g.fillStyle = '#ffe9a6'; g.font = '700 34px "Noto Sans KR", sans-serif';
    g.fillText('📸 PHOTO ZONE · 오늘 밤 최고의 한 컷', w / 2, h * 0.91);
  });

  T.tileDecal = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(73,230,255,0.4)'); gr.addColorStop(0.65, 'rgba(255,79,163,0.28)'); gr.addColorStop(1, 'rgba(255,79,163,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#49e6ff'; g.lineWidth = 6; g.shadowColor = '#49e6ff'; g.shadowBlur = 14;
    g.beginPath(); g.arc(w / 2, h / 2, 92, 0, Math.PI * 2); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = '#ff8fd0'; g.lineWidth = 4;
    g.beginPath(); g.arc(w / 2, h / 2, 70, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('★', w / 2, h / 2 + 4);
  });

  T.arrow = canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#49e6ff'; g.lineWidth = 10; g.lineCap = 'round'; g.shadowColor = '#49e6ff'; g.shadowBlur = 14;
    for (let i = 0; i < 2; i++) {
      const y = 30 + i * 44;
      g.beginPath(); g.moveTo(w * 0.2, y + 28); g.lineTo(w * 0.5, y); g.lineTo(w * 0.8, y + 28); g.stroke();
    }
  });

  /* 간판들 */
  T.signMain = neonSignTex([
    { t: '🦊 FOXY', size: 132, color: '#ff5fc8', y: 0.42 },
    { t: '3D ONLINE CLUB · OPEN 24/7', size: 40, color: '#49e6ff', y: 0.8, weight: 700 }
  ], { w: 1280, h: 280, bg: '#0c0726', frame: '#49e6ff' });
  T.signOpen = neonSignTex([{ t: '🪩 OPEN 24/7', size: 66, color: '#ffd23f', y: 0.4 }, { t: 'LIVE DJ EVERY NIGHT', size: 34, color: '#49e6ff', y: 0.78, weight: 700 }], { w: 640, h: 200, bg: '#0c0726', frame: '#ff4fa3' });
  T.signLineup = neonSignTex([{ t: 'LIVE DJ · COCKTAIL · VIP', size: 52, color: '#ff5fc8', y: 0.4 }, { t: 'NEON NIGHTS', size: 38, color: '#ffd23f', y: 0.78, weight: 700 }], { w: 640, h: 200, bg: '#0c0726', frame: '#49e6ff' });
  T.signBar = neonSignTex([{ t: '🍸 칵테일 바', size: 92, color: '#49e6ff', y: 0.4 }, { t: 'COCKTAIL BAR', size: 44, color: '#ff5fc8', y: 0.79, weight: 700 }], { w: 768, h: 256, bg: '#0a0b26', frame: '#49e6ff' });
  T.signVip = neonSignTex([{ t: '👑 VIP', size: 116, color: '#ffd23f', y: 0.38 }, { t: 'LOUNGE', size: 52, color: '#ffb84a', y: 0.78, weight: 700 }], { w: 512, h: 256, bg: '#160a22', frame: '#ffd23f' });
  T.signPhoto = neonSignTex([{ t: '📸 PHOTO ZONE', size: 72, color: '#ff5fc8', y: 0.4 }, { t: 'FOXY', size: 52, color: '#49e6ff', y: 0.78, weight: 800 }], { w: 640, h: 200, bg: '#160a2c', frame: '#ff5fc8' });
  T.signCheer = neonSignTex([{ t: '💬 응원 전광판', size: 80, color: '#49e6ff', y: 0.4 }, { t: 'CHEER BOARD', size: 40, color: '#ffd23f', y: 0.8, weight: 700 }], { w: 768, h: 200, bg: '#0a0b26', frame: '#49e6ff' });
  T.signDance = neonSignTex([{ t: '💃 DANCE FLOOR', size: 66, color: '#ff5fc8', y: 0.42 }, { t: 'FEEL THE BEAT', size: 34, color: '#49e6ff', y: 0.8, weight: 700 }], { w: 640, h: 200, bg: '#120826', frame: '#ff5fc8' });

  /* v1.0.1 — 당구 · 다트 존 텍스처 */
  T.signBilliards = neonSignTex([
    { t: '🎱 BILLIARDS', size: 86, color: '#4dff9a', y: 0.42 },
    { t: 'POOL · DARTS · LOUNGE', size: 34, color: '#49e6ff', y: 0.8, weight: 700 }
  ], { w: 768, h: 224, bg: '#06161c', frame: '#4dff9a' });
  T.signDarts = neonSignTex([
    { t: '🎯 DARTS', size: 80, color: '#ff5fc8', y: 0.5 }
  ], { w: 512, h: 160, bg: '#160a2c', frame: '#49e6ff' });

  /* 당구존 러그 (에메랄드 펠트 + 골드 프레임) */
  T.billiardRug = canvasTex(256, 768, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0a453a'); gr.addColorStop(0.5, '#072c28'); gr.addColorStop(1, '#0a453a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,205,90,0.62)'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = 'rgba(77,255,154,0.4)'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = 'rgba(255,205,90,0.28)'; g.lineWidth = 2;
    for (let y = 110; y < h - 40; y += 128) {
      g.beginPath(); g.moveTo(w / 2, y - 26); g.lineTo(w / 2 + 30, y); g.lineTo(w / 2, y + 26); g.lineTo(w / 2 - 30, y); g.closePath(); g.stroke();
    }
    g.fillStyle = 'rgba(77,255,154,0.08)';
    for (let i = 0; i < 26; i++) g.fillRect(40, 40 + i * 27, w - 80, 2);
  });

  /* 전자 다트 과녁판 (동심원·2섹터 컬러·숫자 링) */
  T.dartboard = canvasTex(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2, R = w * 0.40;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#07070f'; g.beginPath(); g.arc(cx, cy, R * 1.25, 0, Math.PI * 2); g.fill();
    const wedge = (r0, r1, a0, a1, col) => {
      g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath(); g.fillStyle = col; g.fill();
    };
    const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    const N = 20, step = Math.PI * 2 / N;
    for (let k = 0; k < N; k++) {
      const a0 = -Math.PI / 2 + (k - 0.5) * step, a1 = a0 + step;
      const dark = k % 2 === 0;
      const base = dark ? '#14141f' : '#efe6cf';
      wedge(R * 0.095, R * 0.56, a0, a1, base);
      wedge(R * 0.56, R * 0.62, a0, a1, dark ? '#e0243c' : '#2fd06a');
      wedge(R * 0.62, R * 0.93, a0, a1, base);
      wedge(R * 0.93, R * 1.0, a0, a1, dark ? '#e0243c' : '#2fd06a');
      g.strokeStyle = 'rgba(210,220,240,0.55)'; g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a0) * R * 0.095, cy + Math.sin(a0) * R * 0.095);
      g.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
      g.stroke();
      const am = -Math.PI / 2 + k * step;
      g.fillStyle = '#f4f2ff'; g.font = '700 30px "Noto Sans KR", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(order[k]), cx + Math.cos(am) * R * 1.13, cy + Math.sin(am) * R * 1.13);
    }
    g.strokeStyle = 'rgba(210,220,240,0.6)'; g.lineWidth = 2;
    for (const rr of [0.095, 0.56, 0.62, 0.93, 1.0]) { g.beginPath(); g.arc(cx, cy, R * rr, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.arc(cx, cy, R * 0.095, 0, Math.PI * 2); g.fillStyle = '#2fd06a'; g.fill();
    g.beginPath(); g.arc(cx, cy, R * 0.045, 0, Math.PI * 2); g.fillStyle = '#e0243c'; g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * 0.045, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, R * 0.095, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#49e6ff'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R * 1.25 - 4, 0, Math.PI * 2); g.stroke();
  });

  /* 바닥 던지기 라인 (THROW LINE) */
  T.throwLine = canvasTex(1024, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, 'rgba(73,230,255,0)'); lg.addColorStop(0.55, 'rgba(73,230,255,0.22)'); lg.addColorStop(1, 'rgba(73,230,255,0)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#49e6ff'; g.lineWidth = 7; g.shadowColor = '#49e6ff'; g.shadowBlur = 18;
    g.beginPath(); g.moveTo(12, h - 16); g.lineTo(w - 12, h - 16); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,95,200,0.9)'; g.lineWidth = 3; g.setLineDash([26, 16]);
    g.beginPath(); g.moveTo(12, h - 32); g.lineTo(w - 12, h - 32); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 64px "Noto Sans KR", "Malgun Gothic", sans-serif';
    g.fillStyle = '#ffe9a6'; g.shadowColor = '#ff5fc8'; g.shadowBlur = 18;
    g.fillText('🎯 THROW LINE', w * 0.5, 58);
    g.shadowBlur = 0;
  });

  return T;
}

/* ============================================================ */
export function buildWorld(scene) {
  const T = makeTextures();
  const updaters = [];
  const colliders = { circles: [], rects: [] };
  const seatSpots = [];
  const flickers = [];       /* { mat, base, sp, ph } 네온 깜빡임 */
  let lang = 'ko';
  let nowT = 0;
  let trackName = '네온 펄스';

  scene.background = new THREE.Color(0x07041a);
  scene.fog = new THREE.Fog(0x0a0524, 70, 150);

  /* ─────────── 기본 매터리얼 ─────────── */
  const M = {
    plaza: stdMat(0xffffff, { map: T.plaza, roughness: 0.62, metalness: 0.25 }),
    hallFloor: stdMat(0xffffff, { map: T.hallFloor, roughness: 0.38, metalness: 0.35 }),
    wall: stdMat(0xffffff, { map: T.wall, roughness: 0.92 }),
    wallDark: stdMat(0x120e28, { roughness: 0.9 }),
    ceiling: stdMat(0x0c0820, { roughness: 0.95 }),
    metal: stdMat(0x1c1a30, { roughness: 0.45, metalness: 0.7 }),
    metalDark: stdMat(0x0f0d1e, { roughness: 0.5, metalness: 0.6 }),
    gold: stdMat(0xffc83a, { metalness: 0.85, roughness: 0.28, emissive: 0x5a3a08, emissiveIntensity: 0.55 }),
    goldDark: stdMat(0x8a6a20, { metalness: 0.8, roughness: 0.4 }),
    carpet: stdMat(0xffffff, { map: T.carpet, roughness: 0.95 }),
    velvet: stdMat(0x5a1030, { roughness: 0.95 }),
    sofa: stdMat(0x2c1450, { roughness: 0.85, emissive: 0x160a2a, emissiveIntensity: 0.5 }),
    sofaSeat: stdMat(0x3d1c68, { roughness: 0.8, emissive: 0x1e0e38, emissiveIntensity: 0.5 }),
    vipRug: stdMat(0xffffff, { map: T.vipRug, roughness: 0.88 }),
    trunk: stdMat(0x3a2a3a, { roughness: 0.9 }),
    leaf: stdMat(0x1f6e4a, { roughness: 0.85, emissive: 0x062416, emissiveIntensity: 0.6 }),
    leaf2: stdMat(0x2b8a5a, { roughness: 0.85, emissive: 0x082a1a, emissiveIntensity: 0.6 }),
    glassDark: stdMat(0x14122a, { roughness: 0.2, metalness: 0.4 }),
    candle: stdMat(0xfff2cc, { roughness: 0.6, emissive: 0xffd070, emissiveIntensity: 0.8 }),
    /* v1.0.1 — 당구 · 라운지 소파 · 다트 머신 */
    felt: stdMat(0x0f8558, { roughness: 0.9, metalness: 0.02, emissive: 0x043222, emissiveIntensity: 0.75 }),
    cushion: stdMat(0x0a5a3a, { roughness: 0.9, emissive: 0x021e12, emissiveIntensity: 0.5 }),
    tableWood: stdMat(0x1b1226, { roughness: 0.46, metalness: 0.35, emissive: 0x07040e, emissiveIntensity: 0.5 }),
    wallSofa: stdMat(0x3b1a68, { roughness: 0.88, metalness: 0.02, emissive: 0x180a30, emissiveIntensity: 0.55 }),
    pillowPink: stdMat(0xd62a86, { roughness: 0.8, emissive: 0x4a0a2a, emissiveIntensity: 0.55 }),
    pillowGold: stdMat(0xd9a520, { roughness: 0.7, metalness: 0.2, emissive: 0x4a3206, emissiveIntensity: 0.55 }),
    pillowCyan: stdMat(0x1e8fa8, { roughness: 0.8, emissive: 0x06303a, emissiveIntensity: 0.55 }),
    /* 네온 (기본 매터리얼 = 자체 발광) */
    nPink: neonMat(0xff3f9f), nPinkSoft: neonMat(0xff7ac8),
    nCyan: neonMat(0x35e0ff), nCyanSoft: neonMat(0x8defff),
    nPurple: neonMat(0xa25cff), nGold: neonMat(0xffd23f),
    nGreen: neonMat(0x4dff9a), nOrange: neonMat(0xff7a3a), nWhite: neonMat(0xf4f2ff),
    nRed: neonMat(0xff3d5e), nBlue: neonMat(0x4c7dff)
  };

  /* ─────────── 조명 ─────────── */
  const hemi = new THREE.HemisphereLight(0x9a86ff, 0x1a0f2e, 0.95);
  const ambient = new THREE.AmbientLight(0x7a6cff, 0.42);
  const dir = new THREE.DirectionalLight(0xd6c8ff, 1.25);
  dir.position.set(16, 34, 30); dir.target.position.set(0, 0, 2);
  scene.add(hemi, ambient, dir, dir.target);

  const pStage = new THREE.PointLight(0xff3fa0, 240, 50, 2); pStage.position.set(0, 7.5, -23.5); scene.add(pStage);
  const pDance = new THREE.PointLight(0x2fd8ff, 110, 36, 2); pDance.position.set(0, 8.6, -9); scene.add(pDance);
  const pVip = new THREE.PointLight(0xffc44a, 65, 24, 2); pVip.position.set(-14, 4.2, -11); scene.add(pVip);
  const pPlaza = new THREE.PointLight(0xff5fc8, 85, 34, 2); pPlaza.position.set(0, 7.5, 30); scene.add(pPlaza);
  const pBar = new THREE.PointLight(0x49e6ff, 60, 22, 2); pBar.position.set(15.5, 4.5, -7); scene.add(pBar);

  /* ─────────── 그룹 ─────────── */
  const plaza = new THREE.Group(); scene.add(plaza);
  const building = new THREE.Group(); scene.add(building);
  const hall = new THREE.Group(); scene.add(hall);
  const stageG = new THREE.Group(); scene.add(stageG);
  const barG = new THREE.Group(); scene.add(barG);
  const vipG = new THREE.Group(); scene.add(vipG);
  const photoG = new THREE.Group(); scene.add(photoG);
  const billiardG = new THREE.Group(); scene.add(billiardG); /* v1.0.1 당구 · 라운지 소파 · 다트 (정적) */
  const dartG = new THREE.Group(); scene.add(dartG);
  const dynamic = new THREE.Group(); scene.add(dynamic); /* 병합 제외 동적 오브젝트 */

  /* ============================================================
     A. 야외 입구 광장 (z 16.8 ~ 52)
     ============================================================ */
  {
    /* 바닥 */
    Box(36, 0.3, 35.6, M.plaza, 0, -0.15, 34.2, { parent: plaza });
    /* 레드카펫 + 금색 테두리 */
    Box(3.8, 0.06, 17.2, M.carpet, 0, 0.035, 25.4, { parent: plaza });
    Box(0.16, 0.075, 17.2, M.gold, -2.0, 0.04, 25.4, { parent: plaza });
    Box(0.16, 0.075, 17.2, M.gold, 2.0, 0.04, 25.4, { parent: plaza });
    /* 벨벳 로프 스탠치언 (양쪽 4개씩) */
    const postZ = [18.6, 22.2, 25.8, 29.4];
    for (const sx of [-2.72, 2.72]) {
      for (const z of postZ) {
        Cyl(0.2, 0.24, 0.06, 14, M.gold, sx, 0.03, z, { parent: plaza });
        Cyl(0.055, 0.07, 1.02, 10, M.gold, sx, 0.56, z, { parent: plaza });
        mesh(new THREE.SphereGeometry(0.11, 12, 10), M.gold, sx, 1.14, z, { parent: plaza });
        colliders.circles.push({ x: sx, z, r: 0.28 });
      }
      for (let i = 0; i < postZ.length - 1; i++) {
        const z0 = postZ[i] + 0.1, z1 = postZ[i + 1] - 0.1;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(sx, 1.02, z0), new THREE.Vector3(sx, 0.68, (z0 + z1) / 2), new THREE.Vector3(sx, 1.02, z1)
        );
        mesh(new THREE.TubeGeometry(curve, 12, 0.05, 6, false), M.velvet, 0, 0, 0, { parent: plaza });
      }
    }
    /* 카펫 옆 네온 볼라드 */
    for (const z of [20.4, 24.2, 28.0, 31.8]) {
      for (const sx of [-2.15, 2.15]) {
        Cyl(0.08, 0.1, 0.42, 8, M.metal, sx, 0.21, z, { parent: plaza });
        mesh(new THREE.SphereGeometry(0.095, 10, 8), sx < 0 ? M.nCyan : M.nPink, sx, 0.46, z, { parent: plaza });
      }
    }

    /* 입구 게이트 아치 */
    for (const sx of [-3.5, 3.5]) {
      Box(0.72, 5.4, 0.72, M.metalDark, sx, 2.7, 16.4, { parent: building });
      Box(0.1, 4.9, 0.1, M.nPink, sx - 0.28 * Math.sign(sx), 2.55, 16.8, { parent: building });
      Box(0.1, 4.9, 0.1, M.nCyan, sx + 0.2 * Math.sign(sx), 2.55, 16.8, { parent: building });
      colliders.circles.push({ x: sx, z: 16.6, r: 0.62 });
    }
    Box(8.9, 0.62, 0.82, M.metalDark, 0, 5.7, 16.4, { parent: building });
    Box(7.6, 0.12, 0.12, M.nPink, 0, 5.36, 16.84, { parent: building });
    Box(7.6, 0.08, 0.1, M.nCyan, 0, 6.04, 16.84, { parent: building });

    /* 건물 파사드 (앞면 z=16.4, 안쪽 z=15.2) */
    Box(16.2, 10.4, 1.2, M.wall, -10.9, 5.2, 15.8, { parent: building });
    Box(16.2, 10.4, 1.2, M.wall, 10.9, 5.2, 15.8, { parent: building });
    Box(5.6, 5.6, 1.2, M.wall, 0, 7.6, 15.8, { parent: building });
    /* 파사드 네온 라인 */
    Box(38.4, 0.16, 0.1, M.nPink, 0, 5.02, 16.44, { parent: building });
    Box(16.2, 0.12, 0.08, M.nCyan, -10.9, 1.15, 16.44, { parent: building });
    Box(16.2, 0.12, 0.08, M.nCyan, 10.9, 1.15, 16.44, { parent: building });
    Box(38.4, 0.18, 0.16, M.nCyan, 0, 10.42, 16.5, { parent: building });
    for (const [x, mat] of [[-5.6, M.nCyan], [5.6, M.nPink], [-13.5, M.nPurple], [13.5, M.nPurple]]) {
      Box(0.16, 9.2, 0.08, mat, x, 5.0, 16.44, { parent: building });
    }
    /* 파사드 창 (보라빛 발광) */
    for (const sx of [-8.4, -14.4, 8.4, 14.4]) {
      Box(2.8, 2.3, 0.08, neonMat(0x6a2cff), sx, 3.1, 16.42, { parent: building });
      Box(3.0, 0.12, 0.12, M.metalDark, sx, 4.32, 16.44, { parent: building });
      Box(3.0, 0.12, 0.12, M.metalDark, sx, 1.88, 16.44, { parent: building });
      Box(0.1, 2.5, 0.12, M.metalDark, sx, 3.1, 16.44, { parent: building });
    }
    /* 문 프레임 네온 */
    Box(0.16, 4.8, 0.16, M.nPink, -2.88, 2.4, 16.46, { parent: building });
    Box(0.16, 4.8, 0.16, M.nPink, 2.88, 2.4, 16.46, { parent: building });
    Box(5.9, 0.16, 0.16, M.nCyan, 0, 4.84, 16.46, { parent: building });

    /* 메인 네온 간판 + 좌우 LED 간판 */
    Plane(12.8, 3.1, neonMat(0xffffff, { map: T.signMain }), 0, 8.45, 16.48, { parent: building });
    Box(13.2, 3.5, 0.24, M.metalDark, 0, 8.45, 16.32, { parent: building });
    Plane(5.4, 1.7, neonMat(0xffffff, { map: T.signOpen }), -10.6, 8.55, 16.48, { parent: building });
    Box(5.7, 2.0, 0.2, M.metalDark, -10.6, 8.55, 16.36, { parent: building });
    Plane(5.4, 1.7, neonMat(0xffffff, { map: T.signLineup }), 10.6, 8.55, 16.48, { parent: building });
    Box(5.7, 2.0, 0.2, M.metalDark, 10.6, 8.55, 16.36, { parent: building });

    /* 옥상 회전 미러볼 + 기둥 */
    Cyl(0.07, 0.09, 1.4, 10, M.metal, 0, 11.1, 15.8, { parent: building });
    const roofBall = mesh(new THREE.SphereGeometry(0.9, 28, 20), new THREE.MeshStandardMaterial({ map: T.mirror, metalness: 0.6, roughness: 0.25, emissive: 0xffffff, emissiveMap: T.mirror, emissiveIntensity: 0.85 }), 0, 12.35, 15.8, { parent: building });
    const roofGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xff7ac8, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    roofGlow.position.set(0, 12.35, 16.4); roofGlow.scale.set(7, 7, 1); scene.add(roofGlow);
    updaters.push((dt, t) => { roofBall.rotation.y += dt * 0.6; roofBall.rotation.x = 0.25 + Math.sin(t * 0.4) * 0.1; roofGlow.material.opacity = 0.4 + 0.2 * Math.sin(t * 2.1); });

    /* 입구 옆 안내 스탠드 간판 */
    const standSign = (tex, x, z, ry) => {
      Box(2.3, 1.5, 0.14, M.metalDark, x, 1.15, z, { py: 0, parent: plaza });
      Plane(2.15, 1.35, neonMat(0xffffff, { map: tex }), x, 1.15, z + 0.08, { parent: plaza });
      Box(0.12, 0.9, 0.12, M.metal, x - 0.8, 0.45, z, { parent: plaza });
      Box(0.12, 0.9, 0.12, M.metal, x + 0.8, 0.45, z, { parent: plaza });
      colliders.circles.push({ x, z, r: 0.5 });
    };
    standSign(T.signOpen, -5.8, 18.8);
    standSign(T.signLineup, 5.8, 18.8);

    /* 야자수 6그루 */
    const palmAt = (x, z, seed) => {
      const rnd = mulberry(seed);
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = (rnd() - 0.5) * 0.14; g.rotation.x = (rnd() - 0.5) * 0.08;
      Cyl(0.24, 0.32, 2.6, 8, M.trunk, 0, 1.3, 0, { parent: g });
      Cyl(0.2, 0.25, 2.3, 8, M.trunk, 0, 3.7, 0, { parent: g });
      Cyl(0.17, 0.21, 2.0, 8, M.trunk, 0, 5.8, 0, { parent: g });
      const top = new THREE.Group(); top.position.y = 6.75; g.add(top);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + rnd() * 0.2;
        const piv = new THREE.Group(); piv.rotation.y = a; top.add(piv);
        const mat = i % 2 ? M.leaf : M.leaf2;
        const seg1 = Box(0.66, 0.07, 1.5, mat, 0, 0, 0.72, { parent: piv });
        seg1.rotation.x = 0.16;
        const seg2 = Box(0.44, 0.055, 1.5, mat, 0, -0.24, 2.05, { parent: piv });
        seg2.rotation.x = 0.55;
        const tip = Box(0.2, 0.04, 0.9, mat, 0, -0.86, 3.05, { parent: piv });
        tip.rotation.x = 0.9;
        piv.rotation.x = 0.4 + rnd() * 0.28;
      }
      /* 업라이트 네온 + 글로우 */
      Cyl(0.16, 0.2, 0.14, 10, M.metalDark, 0, 0.07, 0, { parent: g });
      const up = Cyl(0.1, 0.13, 0.1, 10, rnd() < 0.5 ? M.nPink : M.nCyan, 0, 0.17, 0, { parent: g });
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: rnd() < 0.5 ? 0xff5fc8 : 0x49e6ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(x, 0.5, z); gl.scale.set(2.6, 2.6, 1); scene.add(gl);
      plaza.add(g);
      colliders.circles.push({ x, z, r: 0.55 });
    };
    palmAt(-8.6, 22.6, 11); palmAt(8.6, 22.6, 12);
    palmAt(-13.4, 28.4, 13); palmAt(13.4, 28.4, 14);
    palmAt(-15.2, 36.2, 15); palmAt(15.2, 36.2, 16);

    /* 네온 가로등 8기 */
    for (const z of [20.0, 27.5, 35.0, 42.5]) {
      for (const sx of [-16.4, 16.4]) {
        Cyl(0.08, 0.11, 4.8, 8, M.metal, sx, 2.4, z, { parent: plaza });
        const inx = -Math.sign(sx);
        Box(1.25, 0.08, 0.08, M.metal, sx + inx * 0.62, 4.78, z, { parent: plaza });
        Box(1.0, 0.13, 0.2, (sx < 0 ? M.nCyan : M.nPink), sx + inx * 1.2, 4.68, z, { parent: plaza });
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: sx < 0 ? 0x35e0ff : 0xff3f9f, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
        gl.position.set(sx + inx * 1.2, 4.68, z); gl.scale.set(4.2, 4.2, 1); scene.add(gl);
        colliders.circles.push({ x: sx, z, r: 0.32 });
      }
    }

    /* 스카이라인 배경 + 별 + 달 */
    const skyMat = new THREE.MeshBasicMaterial({ map: T.skyline, transparent: true, toneMapped: false, side: THREE.DoubleSide, fog: false });
    Plane(90, 17, skyMat, 0, 8.0, 62, { parent: plaza });
    Plane(70, 16, skyMat, -42, 7.6, 34, { parent: plaza, ry: Math.PI / 2 });
    Plane(70, 16, skyMat, 42, 7.6, 34, { parent: plaza, ry: -Math.PI / 2 });

    const starGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(480 * 3);
    const rs = mulberry(41);
    for (let i = 0; i < 480; i++) {
      const a = rs() * Math.PI * 2, el = Math.asin(rs() * 0.92 + 0.05), r = 120 + rs() * 60;
      sp[i * 3] = Math.cos(a) * Math.cos(el) * r;
      sp[i * 3 + 1] = Math.sin(el) * r + 8;
      sp[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xcfe0ff, size: 1.1, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
    scene.add(new THREE.Points(starGeo, starMat));
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xfff2cc, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    moon.position.set(-52, 66, -70); moon.scale.set(26, 26, 1); scene.add(moon);
    mesh(new THREE.SphereGeometry(3.4, 18, 14), neonMat(0xfff6e0), -52, 66, -71.5, { parent: plaza });
  }

  /* ============================================================
     B. 클럽 홀 (실내 x -19..19, z -31..15.2, 천장 12)
     ============================================================ */
  {
    Box(38.4, 0.3, 46.6, M.hallFloor, 0, -0.15, -7.7, { parent: hall });
    Box(38.8, 0.5, 47.0, M.ceiling, 0, 12.25, -7.7, { parent: hall });
    /* 벽 */
    Box(0.4, 12, 46.6, M.wall, -19.2, 6.0, -7.7, { parent: hall });
    Box(0.4, 12, 46.6, M.wall, 19.2, 6.0, -7.7, { parent: hall });
    Box(38.8, 12, 0.4, M.wall, 0, 6.0, -31.2, { parent: hall });
    Box(38.8, 2.0, 0.4, M.wall, 0, 11.1, 15.4, { parent: hall });
    /* 천장 트러스 + 네온 라인 */
    for (const z of [-24, -16, -8, 0, 8]) Box(38, 0.28, 0.34, M.metalDark, 0, 11.78, z, { parent: hall });
    Box(38, 0.07, 0.07, M.nPink, 0, 11.6, -20, { parent: hall });
    Box(38, 0.07, 0.07, M.nCyan, 0, 11.6, -4, { parent: hall });
    Box(38, 0.07, 0.07, M.nPurple, 0, 11.6, 10, { parent: hall });
    /* 벽면 네온 라인 (하단 시안 / 상단 핑크) */
    Box(0.08, 0.16, 46.2, M.nCyan, -18.92, 0.45, -7.8, { parent: hall });
    Box(0.08, 0.16, 46.2, M.nCyan, 18.92, 0.45, -7.8, { parent: hall });
    Box(38.2, 0.16, 0.08, M.nCyan, 0, 0.45, -30.92, { parent: hall });
    Box(0.08, 0.16, 46.2, M.nPink, -18.92, 9.4, -7.8, { parent: hall });
    Box(0.08, 0.16, 46.2, M.nPink, 18.92, 9.4, -7.8, { parent: hall });
    Box(38.2, 0.16, 0.08, M.nPink, 0, 9.4, -30.92, { parent: hall });
    /* 벽면 필라스터 + 수직 네온 (서쪽 VIP 사인·동쪽 바·전광판 구간은 비워 둠) */
    for (const z of [-26, -19, -12, -5, 2, 9]) {
      for (const sx of [-18.9, 18.9]) {
        if (sx > 0 && z > -20) continue;
        if (sx < 0 && (z === -12 || z === -5)) continue;
        Box(0.34, 9.6, 0.7, M.metalDark, sx, 5.0, z, { parent: hall });
        Box(0.08, 8.4, 0.1, sx < 0 ? M.nPurple : M.nCyan, sx + (sx < 0 ? 0.2 : -0.2), 5.2, z, { parent: hall });
      }
    }
    /* 벽 장식 네온 간판 */
    Plane(5.0, 1.6, neonMat(0xffffff, { map: T.signDance }), -18.86, 6.6, -22.6, { parent: hall, ry: Math.PI / 2 });
    Plane(5.0, 1.6, neonMat(0xffffff, { map: T.signCheer }), 18.86, 8.65, 7.6, { parent: hall, ry: -Math.PI / 2 });

    /* 입구 안쪽 커튼 */
    for (const sx of [-1, 1]) {
      Box(1.9, 4.6, 0.3, stdMat(0x4a1f7a, { roughness: 0.95 }), sx * 2.2, 2.3, 14.82, { parent: hall });
    }
    Box(6.0, 0.1, 0.1, M.nGold, 0, 4.68, 14.66, { parent: hall });
    /* 바닥 유도 화살표 */
    const arrowMat = neonMat(0xffffff, { map: T.arrow, transparent: true, opacity: 0.75, depthWrite: false });
    Plane(1.6, 1.6, arrowMat, 0, 0.03, 12.4, { parent: hall, rx: -Math.PI / 2 });
    Plane(1.6, 1.6, arrowMat, 0, 0.03, 8.6, { parent: hall, rx: -Math.PI / 2 });

    /* 천장 LED 링 3겹 */
    const ringSpecs = [[5.4, 10.9, 0xff3f9f, -11.5], [4.3, 10.5, 0x35e0ff, -11.5], [3.2, 10.1, 0xffd23f, -11.5]];
    const ringMats = [];
    for (const [rad, y, col, z] of ringSpecs) {
      const mat = neonMat(col);
      mesh(new THREE.TorusGeometry(rad, 0.07, 8, 56), mat, 0, y, z, { parent: hall, rx: Math.PI / 2 });
      ringMats.push({ mat, base: new THREE.Color(col) });
    }
    updaters.push((dt, t, beat) => {
      const p = beat ? beat.pulse : 0.5;
      for (let i = 0; i < ringMats.length; i++) {
        const r = ringMats[i];
        const k = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.5 + i * 1.3 + (beat ? beat.beat * Math.PI : 0)), 2) * (0.6 + 0.4 * p);
        r.mat.color.copy(r.base).multiplyScalar(Math.min(1.4, k + 0.15));
      }
    });
  }

  /* ============================================================
     C. 댄스 플로어 (InstancedMesh 타일 120개) + 미러볼 + 레이저
     ============================================================ */
  const TILE_COLS = 10, TILE_ROWS = 12, TILE_S = 1.5;
  const tileX0 = -7.5, tileZ0 = -20.5;
  let tiles = null, tilePalette = [];
  {
    Box(15.9, 0.06, 18.9, M.metalDark, 0, 0.012, -11.5, { parent: hall });
    Box(15.9, 0.08, 0.12, M.nCyan, 0, 0.085, -2.42, { parent: hall });
    Box(15.9, 0.08, 0.12, M.nCyan, 0, 0.085, -20.58, { parent: hall });
    Box(0.12, 0.08, 18.9, M.nCyan, -7.58, 0.085, -11.5, { parent: hall });
    Box(0.12, 0.08, 18.9, M.nCyan, 7.58, 0.085, -11.5, { parent: hall });

    tilePalette = ['#ff2e8a', '#2fd8ff', '#9a4dff', '#ffd23f', '#3dff8f', '#ff7a3a'];
    const geo = new THREE.BoxGeometry(1.4, 0.07, 1.4);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    tiles = new THREE.InstancedMesh(geo, mat, TILE_COLS * TILE_ROWS);
    tiles.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < TILE_ROWS; r++) for (let c = 0; c < TILE_COLS; c++) {
      dummy.position.set(tileX0 + c * TILE_S + TILE_S / 2, 0.045, tileZ0 + r * TILE_S + TILE_S / 2);
      dummy.updateMatrix();
      tiles.setMatrixAt(idx, dummy.matrix);
      col.set(tilePalette[(c + r) % tilePalette.length]).multiplyScalar(0.5);
      tiles.setColorAt(idx, col);
      idx++;
    }
    tiles.instanceColor.needsUpdate = true;
    tiles.frustumCulled = false;
    dynamic.add(tiles);
  }
  const tileCols = tilePalette.map((h) => new THREE.Color(h));
  let tileAcc = 0;

  /* 미러볼 (중앙 천장) */
  const mirrorGroup = new THREE.Group();
  {
    Cyl(0.035, 0.035, 2.9, 8, M.metal, 0, 10.75, -8.5, { parent: hall });
    const ballMat = new THREE.MeshStandardMaterial({ map: T.mirror, metalness: 0.55, roughness: 0.22, emissive: 0xffffff, emissiveMap: T.mirror, emissiveIntensity: 0.95 });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.12, 32, 24), ballMat);
    mirrorGroup.position.set(0, 9.15, -8.5);
    mirrorGroup.add(ball);
    scene.add(mirrorGroup);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xff9ad8, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(8.5, 8.5, 1); halo.position.set(0, 9.15, -8.5); scene.add(halo);
    updaters.push((dt, t, beat) => {
      const p = beat ? beat.pulse : 0.5;
      mirrorGroup.rotation.y += dt * 0.9;
      mirrorGroup.rotation.x = Math.sin(t * 0.5) * 0.12;
      halo.material.opacity = 0.28 + 0.28 * p;
      halo.scale.setScalar(8.0 + p * 1.6);
    });
  }
  /* 미러볼이 흩뿌리는 바닥 빛점 12개 */
  const discoSpots = [];
  {
    const cols = [0x8defff, 0xff8fd0, 0xffe9a0, 0xffffff, 0xb79cff];
    const rnd = mulberry(55);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: T.dot, color: cols[i % cols.length], transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
      const m = Plane(1.7 + rnd() * 1.0, 1.7 + rnd() * 1.0, mat, 0, 0.1, 0, { parent: dynamic, rx: -Math.PI / 2 });
      discoSpots.push({ m, mat, r: 3.8 + rnd() * 7.5, sp: (0.25 + rnd() * 0.35) * (i % 2 ? 1 : -1), ph: rnd() * Math.PI * 2, cx: (rnd() - 0.5) * 8, cz: -11.5 + (rnd() - 0.5) * 10 });
    }
    updaters.push((dt, t, beat) => {
      const p = beat ? beat.pulse : 0.5;
      for (const s of discoSpots) {
        const a = t * s.sp + s.ph;
        s.m.position.set(s.cx + Math.cos(a) * s.r, 0.1, s.cz + Math.sin(a) * s.r * 0.8);
        s.mat.opacity = 0.12 + 0.5 * p * (0.5 + 0.5 * Math.sin(a * 2.3));
      }
    });
  }

  /* ============================================================
     D. 무대 · DJ 부스 · LED 스크린 · 레이저 · 스포트라이트 · 스피커
     ============================================================ */
  /* LED 캔버스 (무대 대형 전광판) */
  const ledCanvas = document.createElement('canvas'); ledCanvas.width = 1024; ledCanvas.height = 384;
  const ledCtx = ledCanvas.getContext('2d');
  const ledTex = new THREE.CanvasTexture(ledCanvas); ledTex.colorSpace = THREE.SRGBColorSpace;
  let ledAcc = 1;

  /* 응원 전광판 캔버스 */
  const cheerCanvas = document.createElement('canvas'); cheerCanvas.width = 768; cheerCanvas.height = 320;
  const cheerCtx = cheerCanvas.getContext('2d');
  const cheerTex = new THREE.CanvasTexture(cheerCanvas); cheerTex.colorSpace = THREE.SRGBColorSpace;
  let cheerDirty = true;
  let cheerEntries = [];

  const EQ_BARS = 16;
  const eqBars = [];
  const laserGroups = [];
  const laserMats = [];
  const spotCones = [];
  const subCones = [];
  let vipCone = null, vipConeMat = null;
  let laserBurstUntil = -1, vipGloryUntil = -1;

  {
    /* 무대 */
    Box(22.4, 0.9, 8.0, M.metalDark, 0, 0.45, -26.2, { parent: stageG });
    Box(22.4, 0.08, 8.0, stdMat(0x1a1636, { roughness: 0.32, metalness: 0.5 }), 0, 0.94, -26.2, { parent: stageG });
    Box(22.4, 0.12, 0.1, M.nPink, 0, 0.88, -22.16, { parent: stageG });
    Box(22.4, 0.1, 0.1, M.nCyan, 0, 0.97, -22.16, { parent: stageG });
    colliders.rects.push({ x0: STAGE.x0, x1: STAGE.x1, z0: STAGE.z0 - 0.4, z1: STAGE.z1 });

    /* 무대 앞 LED 이퀄라이저 바 16개 */
    for (let i = 0; i < EQ_BARS; i++) {
      const mat = neonMat(i % 2 ? 0x35e0ff : 0xff3f9f);
      const b = Box(0.62, 0.6, 0.06, mat, -7.5 + i * 1.0, 0.42, -22.11, { parent: dynamic });
      eqBars.push({ m: b, mat, ph: i * 0.7, base: mat.color.clone() });
    }

    /* DJ 부스 */
    Box(4.7, 1.06, 1.25, M.metalDark, 0, 1.5, -27.2, { parent: stageG });
    Box(5.0, 0.1, 1.5, stdMat(0x17132c, { roughness: 0.3, metalness: 0.55 }), 0, 2.08, -27.2, { parent: stageG });
    Box(4.7, 0.08, 0.1, M.nPink, 0, 2.02, -26.56, { parent: stageG });
    Box(4.4, 0.3, 0.05, M.nCyan, 0, 1.35, -26.56, { parent: stageG });
    Box(0.09, 1.0, 0.09, M.nPurple, -2.32, 1.5, -26.57, { parent: stageG });
    Box(0.09, 1.0, 0.09, M.nPurple, 2.32, 1.5, -26.57, { parent: stageG });
    /* 데크 2개 + 믹서 */
    for (const [dx, col] of [[-1.3, 0x35e0ff], [1.3, 0xff3f9f]]) {
      Cyl(0.46, 0.46, 0.08, 24, M.glassDark, dx, 2.18, -27.2, { parent: stageG });
      const ring = mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 24), neonMat(col), dx, 2.23, -27.2, { parent: stageG, rx: Math.PI / 2 });
      Cyl(0.1, 0.1, 0.1, 12, M.gold, dx, 2.26, -27.2, { parent: stageG });
      void ring;
    }
    Box(0.9, 0.12, 0.7, M.metal, 0, 2.2, -27.2, { parent: stageG });
    for (let k = 0; k < 5; k++) {
      Cyl(0.045, 0.045, 0.07, 8, k % 2 ? M.nGold : M.nCyan, -0.32 + k * 0.16, 2.3, -27.32, { parent: stageG });
    }
    /* 스피커 타워 2기 */
    for (const sx of [-12.9, 12.9]) {
      for (let k = 0; k < 3; k++) {
        Box(2.05, 1.95, 1.5, M.wallDark, sx, 1.0 + k * 2.05, -22.4, { parent: stageG });
        Box(1.85, 0.07, 1.56, k === 2 ? (sx < 0 ? M.nCyan : M.nPink) : M.metal, sx, 2.0 + k * 2.05, -22.4, { parent: stageG });
      }
      for (const cy of [1.0, 3.05]) {
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 20), stdMat(0x1b1836, { roughness: 0.4, metalness: 0.5 }));
        cone.rotation.x = Math.PI / 2; cone.position.set(sx, cy, -21.6);
        stageG.add(cone);
        const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 24), sx < 0 ? M.nCyan : M.nPink);
        ringM.position.set(sx, cy, -21.55);
        stageG.add(ringM);
        subCones.push(cone);
      }
      colliders.circles.push({ x: sx, z: -22.4, r: 1.5 });
    }

    /* 대형 LED 스크린 */
    Box(18.2, 7.1, 0.3, M.metalDark, 0, 4.95, -30.85, { parent: stageG });
    const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false, fog: false });
    Plane(17.1, 6.4, ledMat, 0, 4.95, -30.68, { parent: stageG });
    Box(17.4, 0.1, 0.12, M.nPink, 0, 8.42, -30.64, { parent: stageG });
    Box(17.4, 0.1, 0.12, M.nCyan, 0, 1.48, -30.64, { parent: stageG });
    Box(0.1, 6.9, 0.12, M.nPurple, -8.62, 4.95, -30.64, { parent: stageG });
    Box(0.1, 6.9, 0.12, M.nPurple, 8.62, 4.95, -30.64, { parent: stageG });
    /* DJ 이름 네온 */
    Plane(3.8, 0.8, neonMat(0xffffff, { map: neonSignTex([{ t: '🎧 DJ BOOTH', size: 84, color: '#49e6ff', y: 0.5 }], { w: 512, h: 120, bg: '#0c0726', frame: '#ff4fa3' }) }), 0, 1.76, -30.62, { parent: stageG });

    /* 트러스 + 무빙 스포트라이트 6기 */
    for (const z of [-22.7, -23.4]) Box(25.0, 0.2, 0.2, M.metal, 0, 10.55, z, { parent: stageG });
    for (let x = -12; x <= 12; x += 3) Box(0.14, 0.14, 0.8, M.metal, x, 10.55, -23.05, { parent: stageG });
    const spotCols = [0xff3f9f, 0x35e0ff, 0xa25cff, 0xffd23f, 0x35e0ff, 0xff3f9f];
    for (let i = 0; i < 6; i++) {
      const x = -10 + i * 4;
      const g = new THREE.Group(); g.position.set(x, 10.35, -22.9); stageG.add(g);
      Cyl(0.2, 0.26, 0.46, 12, M.metalDark, 0, 0, 0, { parent: g });
      Cyl(0.21, 0.21, 0.04, 12, neonMat(spotCols[i]), 0, -0.25, 0, { parent: g });
      const mat = new THREE.MeshBasicMaterial({ map: T.spotCone, color: spotCols[i], transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 3.4, 9.4, 22, 1, true), mat);
      cone.position.y = -4.95;
      g.add(cone);
      spotCones.push({ g, mat, i, baseCol: spotCols[i] });
    }

    /* 레이저 빔 (무대 양옆 이미터 2기 × 6줄) */
    const laserCols = [0xff3f9f, 0x35e0ff, 0x4dff9a, 0xffd23f, 0xa25cff, 0xffffff];
    for (const [ex, flip] of [[-10.6, 1], [10.6, -1]]) {
      const emit = new THREE.Group(); emit.position.set(ex, 6.6, -29.6); stageG.add(emit);
      Box(0.5, 0.5, 0.6, M.metalDark, 0, 0, 0, { parent: emit });
      Cyl(0.14, 0.14, 0.12, 10, M.nCyan, 0, 0, 0.34, { parent: emit, rx: Math.PI / 2 });
      const pivot = new THREE.Group(); emit.add(pivot);
      pivot.rotation.x = 1.31; /* +Y → 거의 +Z(관객석) 방향, 살짝 위로 */
      for (let i = 0; i < 6; i++) {
        const col = laserCols[i];
        const mat = new THREE.MeshBasicMaterial({ map: T.laser, color: col, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
        const geo = new THREE.PlaneGeometry(0.22, 30);
        geo.translate(0, 15, 0);
        const beam = new THREE.Mesh(geo, mat);
        beam.rotation.z = (i - 2.5) * 0.115 * flip;
        beam.rotation.y = (i - 2.5) * 0.05;
        pivot.add(beam);
        laserMats.push(mat);
      }
      laserGroups.push({ emit, pivot, flip, ph: ex < 0 ? 0 : 1.7 });
    }

    /* VIP 골든 스포트라이트 콘 */
    vipConeMat = new THREE.MeshBasicMaterial({ map: T.spotCone, color: 0xffd23f, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
    vipCone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 4.6, 11.6, 24, 1, true), vipConeMat);
    vipCone.position.set(-14.1, 6.0, -11.5);
    scene.add(vipCone);
  }

  /* 혼네온 병 진열대 (칵테일 바) */
  let bottleMesh = null;
  {
    Box(0.3, 6.4, 15.4, M.wallDark, 18.83, 4.1, -7.1, { parent: barG });
    for (const y of [2.0, 3.2, 4.4, 5.6]) Box(0.55, 0.08, 15.0, M.metal, 18.5, y, -7.1, { parent: barG });
    const bottleGeo = new THREE.CylinderGeometry(0.062, 0.078, 0.42, 8);
    const bottleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const perShelf = 30, shelfN = 4;
    bottleMesh = new THREE.InstancedMesh(bottleGeo, bottleMat, perShelf * shelfN);
    const dummy = new THREE.Object3D(); const col = new THREE.Color();
    const bcols = ['#35e0ff', '#ff4fa3', '#ffd23f', '#4dff9a', '#a25cff', '#ff8a3a'];
    let bi = 0;
    for (let sh = 0; sh < shelfN; sh++) {
      for (let k = 0; k < perShelf; k++) {
        const z = -14.0 + k * 0.48;
        dummy.position.set(18.42, [2.0, 3.2, 4.4, 5.6][sh] + 0.27, z);
        dummy.scale.set(1, 0.8 + ((k * 7 + sh * 3) % 5) * 0.08, 1);
        dummy.updateMatrix();
        bottleMesh.setMatrixAt(bi, dummy.matrix);
        col.set(bcols[(k + sh * 2) % bcols.length]);
        bottleMesh.setColorAt(bi, col);
        bi++;
      }
    }
    bottleMesh.instanceColor.needsUpdate = true;
    dynamic.add(bottleMesh);
  }

  /* 응원 전광판 스크린 */
  let cheerPlaneMat = null;
  {
    Box(0.32, 4.9, 13.3, M.metalDark, 18.95, 5.0, 7.6, { parent: hall });
    cheerPlaneMat = new THREE.MeshBasicMaterial({ map: cheerTex, toneMapped: false, fog: false });
    Plane(12.5, 4.35, cheerPlaneMat, 18.77, 5.0, 7.6, { parent: hall, ry: -Math.PI / 2 });
    Box(0.1, 0.12, 12.8, M.nPink, 18.72, 7.26, 7.6, { parent: hall });
    Box(0.1, 0.12, 12.8, M.nCyan, 18.72, 2.74, 7.6, { parent: hall });
    Box(0.1, 4.6, 0.12, M.nPurple, 18.72, 5.0, 1.3, { parent: hall });
    Box(0.1, 4.6, 0.12, M.nPurple, 18.72, 5.0, 13.9, { parent: hall });
  }

  /* ============================================================
     E. 칵테일 바 (동쪽, x 12.4..14.6, z -14.5..0.3)
     ============================================================ */
  {
    Box(2.2, 1.15, 14.8, stdMat(0x1a1438, { roughness: 0.5, metalness: 0.3 }), 13.5, 0.575, -7.1, { parent: barG });
    Box(2.5, 0.1, 15.2, stdMat(0x241a4a, { roughness: 0.25, metalness: 0.5 }), 13.5, 1.2, -7.1, { parent: barG });
    Box(0.08, 0.1, 14.8, M.nCyan, 12.37, 1.06, -7.1, { parent: barG });
    Box(0.08, 0.08, 14.8, M.nPink, 12.37, 0.24, -7.1, { parent: barG });
    for (const z of [-14.2, -7.1, 0.0]) Box(0.1, 0.86, 0.16, M.metalDark, 12.42, 0.52, z, { parent: barG });
    Cyl(0.04, 0.04, 14.6, 8, M.gold, 12.16, 0.3, -7.1, { parent: barG, rx: Math.PI / 2 });
    colliders.rects.push({ x0: 12.4, x1: 14.6, z0: -14.6, z1: 0.4 });

    /* 바 스툴 5개 */
    for (const z of [-12.5, -10.0, -7.5, -5.0, -2.5]) {
      Cyl(0.3, 0.3, 0.1, 16, stdMat(0xb02070, { roughness: 0.6, emissive: 0x5a0a34, emissiveIntensity: 0.6 }), 11.75, 0.8, z, { parent: barG });
      mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 20), M.gold, 11.75, 0.86, z, { parent: barG, rx: Math.PI / 2 });
      Cyl(0.05, 0.07, 0.76, 8, M.gold, 11.75, 0.4, z, { parent: barG });
      Cyl(0.22, 0.26, 0.05, 14, M.goldDark, 11.75, 0.03, z, { parent: barG });
      colliders.circles.push({ x: 11.75, z, r: 0.34 });
    }
    /* 바 카운터 소품: 샴페인 버킷 + 병 + 잔 */
    Cyl(0.27, 0.2, 0.34, 16, M.gold, 13.3, 1.42, -6.2, { parent: barG });
    Cyl(0.05, 0.07, 0.44, 10, stdMat(0x0f3a2a, { roughness: 0.2, metalness: 0.4, emissive: 0x0a2a1c, emissiveIntensity: 0.7 }), 13.3, 1.72, -6.2, { parent: barG });
    Cyl(0.055, 0.05, 0.12, 10, M.gold, 13.3, 1.94, -6.2, { parent: barG });
    const bkGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffe08a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    bkGlow.position.set(13.3, 1.9, -5.9); bkGlow.scale.set(1.8, 1.8, 1); scene.add(bkGlow);
    for (const z of [-8.3, -9.1, -4.2, -3.4]) {
      Cyl(0.075, 0.04, 0.16, 10, neonMat(0xffd6f0), 13.2, 1.35, z, { parent: barG });
      Cyl(0.012, 0.012, 0.12, 6, M.nWhite, 13.2, 1.48, z, { parent: barG });
    }
    /* 탭 3개 */
    for (const z of [-11.4, -11.0, -10.6]) {
      Cyl(0.03, 0.03, 0.3, 8, M.gold, 13.9, 1.4, z, { parent: barG });
      Box(0.16, 0.07, 0.07, M.nGold, 13.9, 1.58, z + 0.05, { parent: barG });
    }
    /* 펜던트 조명 3개 */
    for (const z of [-11.2, -7.1, -3.0]) {
      Cyl(0.012, 0.012, 2.8, 6, M.metalDark, 13.5, 10.6, z, { parent: barG });
      Cyl(0.12, 0.42, 0.42, 16, M.metalDark, 13.5, 9.0, z, { parent: barG });
      mesh(new THREE.SphereGeometry(0.13, 12, 10), M.nGold, 13.5, 8.82, z, { parent: barG });
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffd67a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(13.5, 8.8, z); gl.scale.set(2.6, 2.6, 1); scene.add(gl);
    }
    /* 칵테일 바 네온 간판 */
    Plane(5.6, 2.0, neonMat(0xffffff, { map: T.signBar }), 18.76, 7.15, -7.1, { parent: barG, ry: -Math.PI / 2 });
  }

  /* ============================================================
     F. VIP 라운지 (서쪽, x -18.2..-9.6, z -18.5..-4.2, h 0.18)
     ============================================================ */
  const sofaSpots = [
    { standX: -15.75, standZ: -12.3, seatX: -17.0, seatZ: -12.3, ry: Math.PI / 2 },
    { standX: -15.75, standZ: -10.7, seatX: -17.0, seatZ: -10.7, ry: Math.PI / 2 },
    { standX: -12.55, standZ: -12.3, seatX: -11.4, seatZ: -12.3, ry: -Math.PI / 2 },
    { standX: -12.55, standZ: -10.7, seatX: -11.4, seatZ: -10.7, ry: -Math.PI / 2 },
    { standX: -14.95, standZ: -16.0, seatX: -14.95, seatZ: -17.4, ry: 0 },
    { standX: -13.45, standZ: -16.0, seatX: -13.45, seatZ: -17.4, ry: 0 }
  ];
  {
    Box(8.6, 0.18, 14.3, M.vipRug, -13.9, 0.09, -11.35, { parent: vipG });
    Box(0.09, 0.2, 14.3, M.gold, -9.57, 0.1, -11.35, { parent: vipG });
    Box(8.6, 0.06, 0.09, M.nGold, -13.9, 0.2, -4.22, { parent: vipG });
    /* VIP 네온 간판 */
    Plane(4.6, 2.3, neonMat(0xffffff, { map: T.signVip }), -18.86, 6.9, -11.0, { parent: vipG, ry: Math.PI / 2 });

    /* 소파 빌더 */
    const makeSofa = (cx, cz, ry, trimMat) => {
      const g = new THREE.Group(); g.position.set(cx, VIP.h, cz); g.rotation.y = ry; vipG.add(g);
      Box(2.1, 0.42, 0.85, M.sofa, 0, 0.21, 0, { parent: g });
      Box(0.95, 0.16, 0.7, M.sofaSeat, -0.48, 0.44, 0.06, { parent: g });
      Box(0.95, 0.16, 0.7, M.sofaSeat, 0.48, 0.44, 0.06, { parent: g });
      Box(2.1, 0.78, 0.22, M.sofa, 0, 0.72, -0.38, { parent: g });
      Box(0.2, 0.6, 0.85, M.sofa, -0.95, 0.48, 0, { parent: g });
      Box(0.2, 0.6, 0.85, M.sofa, 0.95, 0.48, 0, { parent: g });
      Box(2.0, 0.06, 0.06, trimMat, 0, 1.12, -0.38, { parent: g });
      Box(0.07, 0.56, 0.07, trimMat, -0.95, 0.55, 0.4, { parent: g });
      Box(0.07, 0.56, 0.07, trimMat, 0.95, 0.55, 0.4, { parent: g });
      return g;
    };
    makeSofa(-17.0, -11.5, Math.PI / 2, M.nPink);
    makeSofa(-11.4, -11.5, -Math.PI / 2, M.nCyan);
    makeSofa(-14.2, -17.4, 0, M.nGold);
    colliders.rects.push({ x0: -18.2, x1: -16.42, z0: -13.3, z1: -9.7 });
    colliders.rects.push({ x0: -11.98, x1: -10.2, z0: -13.3, z1: -9.7 });
    colliders.rects.push({ x0: -15.95, x1: -12.45, z0: -18.3, z1: -16.95 });

    /* VIP 테이블 + 샴페인 버킷 + 잔 */
    Cyl(0.88, 0.88, 0.1, 28, stdMat(0x2a1240, { roughness: 0.3, metalness: 0.45 }), -14.2, VIP.h + 0.62, -11.5, { parent: vipG });
    mesh(new THREE.TorusGeometry(0.88, 0.035, 8, 32), M.gold, -14.2, VIP.h + 0.67, -11.5, { parent: vipG, rx: Math.PI / 2 });
    Cyl(0.1, 0.16, 0.58, 12, M.goldDark, -14.2, VIP.h + 0.3, -11.5, { parent: vipG });
    Cyl(0.34, 0.34, 0.05, 10, M.goldDark, -14.2, VIP.h + 0.02, -11.5, { parent: vipG });
    Cyl(0.28, 0.2, 0.36, 16, M.gold, -14.4, VIP.h + 0.85, -11.6, { parent: vipG });
    Cyl(0.05, 0.07, 0.46, 10, stdMat(0x0f3a2a, { roughness: 0.2, metalness: 0.4, emissive: 0x0a2a1c, emissiveIntensity: 0.7 }), -14.4, VIP.h + 1.16, -11.6, { parent: vipG });
    Cyl(0.055, 0.05, 0.12, 10, M.gold, -14.4, VIP.h + 1.38, -11.6, { parent: vipG });
    for (const [gx, gz] of [[-13.7, -11.2], [-13.9, -11.8]]) {
      Cyl(0.08, 0.045, 0.18, 10, neonMat(0xffd6f0), gx, VIP.h + 0.76, gz, { parent: vipG });
    }
    const tGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffe08a, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    tGlow.position.set(-14.4, VIP.h + 1.3, -11.5); tGlow.scale.set(2.2, 2.2, 1); scene.add(tGlow);
    colliders.circles.push({ x: -14.2, z: -11.5, r: 1.05 });

    /* VIP 입구 벨벳 로프 (양쪽 구간) */
    const vipPosts = [[-9.42, -17.9], [-9.42, -16.5], [-9.42, -15.1], [-9.42, -6.3], [-9.42, -5.1]];
    for (const [px, pz] of vipPosts) {
      Cyl(0.18, 0.22, 0.06, 12, M.gold, px, VIP.h + 0.03, pz, { parent: vipG });
      Cyl(0.05, 0.06, 0.95, 10, M.gold, px, VIP.h + 0.55, pz, { parent: vipG });
      mesh(new THREE.SphereGeometry(0.1, 10, 8), M.gold, px, VIP.h + 1.08, pz, { parent: vipG });
      colliders.circles.push({ x: px, z: pz, r: 0.24 });
    }
    const vipRope = (z0, z1) => {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-9.42, VIP.h + 0.96, z0), new THREE.Vector3(-9.42, VIP.h + 0.64, (z0 + z1) / 2), new THREE.Vector3(-9.42, VIP.h + 0.96, z1));
      mesh(new THREE.TubeGeometry(curve, 10, 0.048, 6, false), M.velvet, 0, 0, 0, { parent: vipG });
    };
    vipRope(-17.8, -16.6); vipRope(-16.4, -15.2);
    vipRope(-6.2, -5.2);
    colliders.rects.push({ x0: -9.75, x1: -9.1, z0: -18.4, z1: -15.1 });
    colliders.rects.push({ x0: -9.75, x1: -9.1, z0: -6.5, z1: -4.2 });
    /* VIP 플로어 랜턴 */
    Cyl(0.14, 0.18, 0.34, 10, M.candle, -14.2, VIP.h + 0.17, -14.9, { parent: vipG });
    const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffd67a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    lg.position.set(-14.2, VIP.h + 0.5, -14.9); lg.scale.set(1.8, 1.8, 1); scene.add(lg);
  }

  /* ============================================================
     G. 포토존 (남쪽 벽 앞, x 12.5, z 12.6)
     ============================================================ */
  {
    /* 배경 월 (남쪽 벽면) */
    Box(9.2, 5.6, 0.14, M.metalDark, 12.5, 3.6, 15.08, { parent: photoG });
    Plane(8.8, 5.2, neonMat(0xffffff, { map: T.photoBackdrop }), 12.5, 3.6, 14.99, { parent: photoG, ry: Math.PI });
    Box(9.2, 0.1, 0.1, M.nPink, 12.5, 6.44, 14.94, { parent: photoG });
    Box(9.2, 0.1, 0.1, M.nCyan, 12.5, 0.9, 14.94, { parent: photoG });
    /* 포토존 간판 */
    Plane(4.4, 1.35, neonMat(0xffffff, { map: T.signPhoto }), 12.5, 7.45, 15.0, { parent: photoG, ry: Math.PI });
    /* 바닥 별 마크 */
    Plane(2.8, 2.8, neonMat(0xffffff, { map: T.tileDecal, transparent: true, depthWrite: false }), 12.5, 0.035, 12.6, { parent: photoG, rx: -Math.PI / 2 });
    /* 링 라이트 (스탠드) */
    const ringX = 10.55, ringZ = 9.7;
    Cyl(0.05, 0.07, 2.25, 8, M.metalDark, ringX, 1.12, ringZ, { parent: photoG });
    Cyl(0.3, 0.36, 0.05, 14, M.metalDark, ringX, 0.03, ringZ, { parent: photoG });
    const ringLight = mesh(new THREE.TorusGeometry(0.46, 0.07, 10, 32), neonMat(0xfff0f8), ringX, 2.5, ringZ, { parent: photoG });
    ringLight.rotation.y = Math.PI / 2 - 0.35;
    const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffe6f4, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    ringGlow.position.set(ringX + 0.2, 2.5, ringZ); ringGlow.scale.set(3.4, 3.4, 1); scene.add(ringGlow);
    colliders.circles.push({ x: ringX, z: ringZ, r: 0.45 });
    /* 카메라 삼각대 (12.5, 8.6) */
    const camX = 12.5, camZ = 8.6;
    Cyl(0.035, 0.045, 1.35, 8, M.metalDark, camX, 0.68, camZ, { parent: photoG });
    Box(0.5, 0.34, 0.34, M.metalDark, camX, 1.5, camZ, { parent: photoG });
    Cyl(0.14, 0.16, 0.26, 14, M.glassDark, camX, 1.5, camZ + 0.28, { parent: photoG, rx: Math.PI / 2 });
    const camLed = mesh(new THREE.SphereGeometry(0.035, 8, 6), M.nRed, camX + 0.18, 1.62, camZ - 0.18, { parent: photoG });
    colliders.circles.push({ x: camX, z: camZ, r: 0.42 });
    updaters.push((dt, t) => {
      camLed.visible = Math.sin(t * 4.2) > 0;
      ringGlow.material.opacity = 0.45 + 0.15 * Math.sin(t * 2.4);
    });
  }

  /* ============================================================
     G2. 웨스트 라운지 존 (v1.0.1)
         서쪽 벽 앞 빈 홀(VIP 라운지 남쪽 ~ 입구 쪽):
         🎱 당구다이 3대 · 🪑 벽면 라운지 소파 3세트 · 🎯 네온 전자 다트 머신 2대
     ============================================================ */
  const BALL_R = 0.052;
  const FELT_Y = 0.865;
  const BALL_Y = FELT_Y + BALL_R;
  const BOUND_X = 0.68 - BALL_R;
  const BOUND_Z = 1.26 - BALL_R;
  const POCKETS = [[-0.66, -1.22], [0.66, -1.22], [-0.66, 1.22], [0.66, 1.22], [-0.68, 0], [0.68, 0]];
  const BALL_COLORS = [0xffd23f, 0x2f6bff, 0xe0243c, 0x8a3dff, 0x111118, 0xff7a3a, 0x2fbf6a, 0x7a1f2e,
                       0xffd23f, 0x2f6bff, 0xe0243c, 0x8a3dff, 0xff7a3a, 0x2fbf6a, 0x7a1f2e];
  const billiardTables = [];
  const billiardLights = [];
  const wallSeatSpots = [];
  const dartScores = [{ total: 0, last: 0, label: '', hits: 0 }, { total: 0, last: 0, label: '', hits: 0 }];
  const dartCtxs = [], dartTexs = [];
  const DART_Z = [11.4, 13.0];
  const DART_BOARD = { x: -18.44, y: 1.80, z: DART_Z, r: 0.44 };

  {
    /* ── 당구존 러그 ── */
    Box(4.6, 0.02, 16.4, stdMat(0xffffff, { map: T.billiardRug, roughness: 0.9 }), -11.6, 0.012, 4.6, { parent: billiardG });

    /* 테이블 옆에 기대어 세운 장식용 큐대 */
    const makeTableCue = (parent) => {
      const g = new THREE.Group();
      Cyl(0.026, 0.03, 0.38, 8, stdMat(0x141220, { roughness: 0.6 }), 0, 0.19, 0, { parent: g });
      Cyl(0.03, 0.026, 0.04, 8, M.gold, 0, 0.40, 0, { parent: g });
      Cyl(0.014, 0.026, 0.96, 8, stdMat(0xc99a5a, { roughness: 0.5, metalness: 0.15, emissive: 0x2a1a08, emissiveIntensity: 0.45 }), 0, 0.90, 0, { parent: g });
      Cyl(0.015, 0.014, 0.05, 8, neonMat(0x4ce8ff), 0, 1.405, 0, { parent: g });
      parent.add(g);
      return g;
    };

    /* ── 🎱 당구다이 3대 ── */
    const makeBilliardTable = (idx, cz) => {
      const cx = LAYOUT.billiards[idx].x;
      const g = new THREE.Group(); g.position.set(cx, 0, cz); billiardG.add(g);

      /* 다리 4개 + 골드 풋 */
      for (const sx of [-0.68, 0.68]) for (const sz of [-1.16, 1.16]) {
        Box(0.22, 0.62, 0.22, M.tableWood, sx, 0.31, sz, { parent: g });
        Box(0.24, 0.05, 0.24, M.gold, sx, 0.045, sz, { parent: g });
      }
      /* 묵직한 다크 프레임(에이프런) + 골드 트림 — 펠트 상판(0.865) 아래로 */
      Box(1.74, 0.24, 2.96, M.tableWood, 0, 0.695, 0, { parent: g });
      Box(1.78, 0.05, 3.0, M.metalDark, 0, 0.59, 0, { parent: g });
      Box(1.80, 0.035, 3.02, M.gold, 0, 0.555, 0, { parent: g });
      /* 에메랄드 펠트 상판 (상판 높이 0.865) */
      Box(1.38, 0.05, 2.54, M.felt, 0, FELT_Y - 0.025, 0, { parent: g });
      /* 레일(다크 우드) + 쿠션 립 */
      for (const sx of [-0.77, 0.77]) {
        Box(0.16, 0.15, 2.9, M.tableWood, sx, 0.89, 0, { parent: g });
        Box(0.06, 0.07, 2.5, M.cushion, sx * 0.925, 0.90, 0, { parent: g });
        Box(0.03, 0.02, 2.86, M.goldDark, sx * 1.115, 0.90, 0, { parent: g });
      }
      for (const sz of [-1.36, 1.36]) {
        Box(1.7, 0.15, 0.18, M.tableWood, 0, 0.89, sz, { parent: g });
        Box(1.44, 0.07, 0.06, M.cushion, 0, 0.90, sz * 0.925, { parent: g });
        Box(1.66, 0.02, 0.03, M.goldDark, 0, 0.90, sz * 1.115, { parent: g });
      }
      /* 코너 포켓 4 + 사이드 포켓 2 (골드 링) */
      for (const [px, pz] of POCKETS) {
        Cyl(0.12, 0.12, 0.1, 14, stdMat(0x05050a, { roughness: 0.8 }), px, 0.88, pz, { parent: g });
        mesh(new THREE.TorusGeometry(0.115, 0.026, 8, 20), M.gold, px, 0.962, pz, { parent: g, rx: Math.PI / 2 });
      }
      /* 레일 다이아몬드 사이트 (금색 포인트) */
      for (const sz of [-0.9, -0.3, 0.3, 0.9]) for (const sx of [-0.77, 0.77]) Box(0.05, 0.012, 0.05, M.nGold, sx, 0.965, sz, { parent: g });
      for (const sx of [-0.38, 0.38]) for (const sz of [-1.36, 1.36]) Box(0.05, 0.012, 0.05, M.nGold, sx, 0.965, sz, { parent: g });
      /* 큐대 2자루 — 동쪽 사이드에 기대어 둠 */
      for (const dz of [-0.45, 0.2]) {
        const c = makeTableCue(g);
        c.position.set(1.11, 0.02, dz);
        c.rotation.z = 0.16;
      }
      /* 당구 전용 펜던트 조명 — 테이블당 1개(3구) */
      for (const lz of [-0.72, 0.72]) Cyl(0.016, 0.016, 8.2, 6, M.metalDark, 0, 7.95, lz, { parent: g });
      Box(0.42, 0.22, 2.15, M.metalDark, 0, 3.74, 0, { parent: g });
      Box(0.45, 0.035, 2.2, M.gold, 0, 3.86, 0, { parent: g });
      Box(0.18, 0.05, 1.95, neonMat(0xfff0c8), 0, 3.62, 0, { parent: g });
      for (const lz of [-0.66, 0, 0.66]) {
        mesh(new THREE.SphereGeometry(0.09, 12, 10), neonMat(0xfff6da), 0, 3.64, lz, { parent: g });
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffe2a8, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending }));
        gl.position.set(cx, 3.55, cz + lz); gl.scale.set(1.7, 1.7, 1); scene.add(gl);
      }
      const pl = new THREE.PointLight(0xffe2b0, 46, 9.5, 2);
      pl.position.set(cx, 3.35, cz); scene.add(pl);
      billiardLights.push(pl);

      /* 당구공 16개 (큐볼 + 15구 랙) — dynamic 그룹 */
      const balls = [];
      const ballGeo = new THREE.SphereGeometry(BALL_R, 16, 12);
      const makeBall = (color, u, v, isCue) => {
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.12, emissive: color, emissiveIntensity: isCue ? 0.34 : 0.26 });
        const m = new THREE.Mesh(ballGeo, mat);
        m.position.set(cx + v, BALL_Y, cz + u);
        dynamic.add(m);
        return { m, mat, u, v, homeU: u, homeV: v, vu: 0, vv: 0, pocketed: false, scale: 1, isCue };
      };
      balls.push(makeBall(0xf7f4e6, 0.86, 0, true)); /* 큐볼 */
      let bi = 0;
      for (let row = 0; row < 5; row++) {
        for (let k = 0; k <= row; k++) {
          const u = -0.72 - row * 0.0975;
          const v = (k - row / 2) * 0.108;
          balls.push(makeBall(BALL_COLORS[bi], u, v, false));
          bi++;
        }
      }
      /* 겨냥 가이드 라인 (aim 단계에서만 표시) */
      const aimMat = neonMat(0x8defff, { transparent: true, opacity: 0.8, depthWrite: false });
      const aimLine = Box(0.03, 0.012, 1.56, aimMat, cx, FELT_Y + 0.014, cz + 0.07, { parent: dynamic });
      aimLine.visible = false;

      billiardTables.push({ idx, cx, cz, balls, aimLine, aimMat, state: 'idle', t: 0, moving: 0 });
      colliders.rects.push({ x0: cx - 0.89, x1: cx + 0.89, z0: cz - 1.49, z1: cz + 1.49 });
    };
    LAYOUT.billiards.forEach((b) => makeBilliardTable(b.idx, b.z));

    /* 벽면 네온 사인 🎱 BILLIARDS */
    Box(0.1, 1.72, 5.2, M.metalDark, -18.9, 6.5, 5.5, { parent: billiardG });
    Plane(4.9, 1.44, neonMat(0xffffff, { map: T.signBilliards }), -18.82, 6.5, 5.5, { parent: billiardG, ry: Math.PI / 2 });

    /* ── 🪑 벽면 라운지 소파 3세트 (서쪽 벽, +X 바라봄) ── */
    const wallSofaZ = [6.9, 3.4, -1.2];
    const sofaTrims = [M.nCyan, M.nPink, M.nGold];
    const pillows = [M.pillowPink, M.pillowGold, M.pillowCyan];
    const makeWallSofa = (zc, trimMat) => {
      const g = new THREE.Group(); g.position.set(-18.08, 0, zc); g.rotation.y = Math.PI / 2; billiardG.add(g);
      /* 베이스 + 네온 하부 조명 */
      Box(2.5, 0.34, 0.86, M.wallSofa, 0, 0.19, 0, { parent: g });
      Box(2.36, 0.035, 0.05, trimMat, 0, 0.075, 0.415, { parent: g });
      Box(2.36, 0.03, 0.04, trimMat, 0, 0.075, -0.415, { parent: g });
      /* 푹신한 좌석 쿠션 3개 */
      for (const px of [-0.78, 0, 0.78]) Box(0.74, 0.17, 0.72, M.sofaSeat, px, 0.45, 0.05, { parent: g });
      /* 등받이 + 상단 네온 트림 */
      Box(2.5, 0.88, 0.22, M.wallSofa, 0, 0.80, -0.34, { parent: g });
      Box(2.42, 0.05, 0.06, trimMat, 0, 1.25, -0.36, { parent: g });
      /* 팔걸이 2개 */
      for (const ax of [-1.16, 1.16]) {
        Box(0.2, 0.62, 0.86, M.wallSofa, ax, 0.5, 0, { parent: g });
        Box(0.06, 0.05, 0.8, trimMat, ax, 0.82, 0.02, { parent: g });
      }
      /* 등받이 쿠션 3개 + 모서리 쿠션 2개 */
      for (let i = 0; i < 3; i++) Box(0.6, 0.42, 0.14, pillows[i], (i - 1) * 0.78, 0.74, -0.18, { parent: g, rz: (i - 1) * 0.06 });
      Box(0.26, 0.26, 0.12, pillows[1], -0.95, 0.56, 0.16, { parent: g, rz: 0.25 });
      Box(0.26, 0.26, 0.12, pillows[0], 0.95, 0.56, 0.16, { parent: g, rz: -0.25 });
      /* 골드 풋 */
      for (const lx of [-1.12, 1.12]) for (const lz of [-0.33, 0.33]) Box(0.08, 0.05, 0.08, M.gold, lx, 0.025, lz, { parent: g });
    };
    wallSofaZ.forEach((zc, i) => {
      makeWallSofa(zc, sofaTrims[i]);
      colliders.rects.push({ x0: -18.55, x1: -17.6, z0: zc - 1.3, z1: zc + 1.3 });
      for (const dz of [-0.78, 0, 0.78]) wallSeatSpots.push({ standX: -16.55, standZ: zc + dz, seatX: -18.07, seatZ: zc + dz, ry: Math.PI / 2 });
    });

    /* ── 작은 라운드 칵테일 테이블 3개 ── */
    for (const [tx, tz] of [[-16.95, 5.15], [-16.95, 1.1], [-16.95, -3.0]]) {
      Cyl(0.2, 0.24, 0.05, 16, M.goldDark, tx, 0.03, tz, { parent: billiardG });
      Cyl(0.05, 0.07, 0.62, 10, M.gold, tx, 0.36, tz, { parent: billiardG });
      Cyl(0.42, 0.42, 0.06, 28, stdMat(0x2a1240, { roughness: 0.25, metalness: 0.45 }), tx, 0.7, tz, { parent: billiardG });
      mesh(new THREE.TorusGeometry(0.42, 0.028, 8, 32), M.gold, tx, 0.735, tz, { parent: billiardG, rx: Math.PI / 2 });
      mesh(new THREE.TorusGeometry(0.33, 0.02, 8, 28), M.nCyan, tx, 0.665, tz, { parent: billiardG, rx: Math.PI / 2 });
      Cyl(0.07, 0.045, 0.14, 10, neonMat(0xffd6f0), tx + 0.14, 0.80, tz + 0.12, { parent: billiardG });
      Cyl(0.012, 0.012, 0.1, 6, M.nWhite, tx + 0.14, 0.92, tz + 0.12, { parent: billiardG });
      Cyl(0.07, 0.045, 0.14, 10, neonMat(0xbff4ff), tx - 0.12, 0.80, tz - 0.14, { parent: billiardG });
      Cyl(0.06, 0.07, 0.1, 10, M.candle, tx - 0.05, 0.78, tz + 0.16, { parent: billiardG });
      colliders.circles.push({ x: tx, z: tz, r: 0.44 });
    }

    /* ── 🎯 네온 전자 다트 머신 2대 (서쪽 벽, 입구 쪽) ── */
    const drawDartScore = (i) => {
      const g = dartCtxs[i], w = 320, h = 128, sc = dartScores[i];
      if (!g) return;
      g.fillStyle = '#070a18'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#49e6ff'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = '#49e6ff'; g.font = '800 21px "Noto Sans KR", sans-serif';
      g.fillText('🎯 NEON DARTS', 14, 27);
      if (sc.hits > 0) {
        g.fillStyle = '#ffd23f'; g.font = '900 52px "Noto Sans KR", sans-serif';
        g.fillText(String(sc.total), 16, 88);
        g.fillStyle = '#ff8fd0'; g.font = '800 22px "Noto Sans KR", sans-serif'; g.textAlign = 'right';
        g.fillText('LAST +' + sc.last, w - 14, 78);
        g.fillStyle = '#b9a8ff'; g.font = '700 17px "Noto Sans KR", sans-serif';
        g.fillText(sc.label || '', w - 14, 104);
      } else {
        g.fillStyle = '#ff8fd0'; g.font = '800 25px "Noto Sans KR", sans-serif'; g.textAlign = 'center';
        g.fillText('READY · 3 DARTS', w / 2, 84);
      }
      dartTexs[i].needsUpdate = true;
    };

    DART_Z.forEach((zc, i) => {
      const g = new THREE.Group(); g.position.set(-18.62, 0, zc); g.rotation.y = Math.PI / 2; dartG.add(g);
      /* 스탠드 받침대(페디스탈) + 네온 언더글로우 */
      Box(0.86, 0.66, 0.42, M.metalDark, 0, 0.33, 0.24, { parent: g });
      Box(0.9, 0.05, 0.46, M.goldDark, 0, 0.68, 0.24, { parent: g });
      Box(0.76, 0.05, 0.03, i === 0 ? M.nPink : M.nCyan, 0, 0.1, 0.455, { parent: g });
      /* 상단 캐비닛 + 네온 프레임 */
      Box(1.0, 1.95, 0.14, M.metalDark, 0, 1.58, 0.09, { parent: g });
      Box(1.04, 0.05, 0.05, i === 0 ? M.nPink : M.nCyan, 0, 2.565, 0.17, { parent: g });
      Box(1.04, 0.05, 0.05, i === 0 ? M.nCyan : M.nPink, 0, 0.60, 0.17, { parent: g });
      for (const fx of [-0.505, 0.505]) Box(0.05, 2.0, 0.05, i === 0 ? M.nPurple : M.nPink, fx, 1.58, 0.17, { parent: g });
      /* 사이드 네온 스트립 + 골드 장식 */
      for (const fx of [-0.54, 0.54]) Box(0.045, 1.1, 0.045, i === 0 ? M.nCyan : M.nPurple, fx, 1.15, 0.1, { parent: g });
      Box(1.02, 0.03, 0.03, M.gold, 0, 2.50, 0.16, { parent: g });
      Box(1.02, 0.03, 0.03, M.gold, 0, 0.74, 0.16, { parent: g });
      /* LED 스코어보드 하우징 + 마운트 */
      Box(0.16, 0.16, 0.08, M.metalDark, 0, 2.62, 0.1, { parent: g });
      Box(0.9, 0.38, 0.08, M.metalDark, 0, 2.87, 0.12, { parent: g });
      Box(0.92, 0.035, 0.09, M.nGold, 0, 3.06, 0.12, { parent: g });

      /* 클래식 과녁판 (캔버스 텍스처) — 동적 그룹 */
      const boardMat = new THREE.MeshBasicMaterial({ map: T.dartboard, transparent: true, toneMapped: false });
      mesh(new THREE.CircleGeometry(DART_BOARD.r, 48), boardMat, DART_BOARD.x, DART_BOARD.y, zc, { parent: dynamic, ry: Math.PI / 2 });
      /* 과녁 네온 링 */
      mesh(new THREE.TorusGeometry(0.47, 0.026, 10, 44), i === 0 ? M.nPink : M.nCyan, -18.44, DART_BOARD.y, zc, { parent: dartG, ry: Math.PI / 2 });
      const bGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: i === 0 ? 0xff7ad0 : 0x7fe6ff, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending }));
      bGlow.position.set(DART_BOARD.x + 0.06, DART_BOARD.y, zc); bGlow.scale.set(2.4, 2.4, 1); scene.add(bGlow);

      /* 스코어보드 LED 캔버스 */
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 128;
      dartCtxs.push(cv.getContext('2d')); dartTexs.push(new THREE.CanvasTexture(cv));
      dartTexs[i].colorSpace = THREE.SRGBColorSpace;
      mesh(new THREE.PlaneGeometry(0.8, 0.32), new THREE.MeshBasicMaterial({ map: dartTexs[i], toneMapped: false, fog: false }), -18.455, 2.87, zc, { parent: dynamic, ry: Math.PI / 2 });
      drawDartScore(i);

      /* 다트 꽂이 장식 (작은 3발) */
      for (let k = 0; k < 3; k++) {
        Box(0.03, 0.05, 0.14, M.gold, -0.3 + k * 0.09, 0.84, 0.175, { parent: g });
        Box(0.01, 0.03, 0.03, neonMat(k === 0 ? 0xff5fc8 : k === 1 ? 0x49e6ff : 0xffd23f), -0.3 + k * 0.09, 0.84, 0.245, { parent: g });
      }
      /* 충돌 박스 (obstacles) */
      colliders.rects.push({ x0: -19.0, x1: -18.08, z0: zc - 0.56, z1: zc + 0.56 });
    });

    /* 다트존 벽면 네온 사인 🎯 DARTS */
    Box(0.08, 1.0, 2.9, M.metalDark, -18.9, 3.5, 12.2, { parent: dartG });
    Plane(2.7, 0.84, neonMat(0xffffff, { map: T.signDarts }), -18.83, 3.5, 12.2, { parent: dartG, ry: Math.PI / 2 });

    /* 바닥 던지기 라인 (THROW LINE) 마크 */
    const throwMat = new THREE.MeshBasicMaterial({ map: T.throwLine, transparent: true, toneMapped: false, depthWrite: false });
    const throwPlane = Plane(3.6, 0.5, throwMat, -16.2, 0.034, 12.2, { parent: dynamic });
    throwPlane.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    Box(0.05, 0.02, 3.6, M.nCyan, -15.95, 0.03, 12.2, { parent: billiardG });
  }

  /* ============================================================
     H. 입자 연출 (샴페인 네온 샤워 / VIP 골드 컨페티)
     ============================================================ */
  const makeParticles = (count, size, tex) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    const mat = new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { pts, geo, mat, pos, colArr, count, vel: new Float32Array(count * 3), active: false, t: 0, dur: 0 };
  };
  const rainParams = { x0: -9, x1: 9, z0: -22, z1: -1, y: 11.4 };
  const confettiParams = { x0: -17.8, x1: -10.4, z0: -18, z1: -4.8, y: 11.4 };
  const neonRain = makeParticles(200, 0.55, T.sparkle);
  const goldRain = makeParticles(160, 0.6, T.sparkle);

  function resetParticles(sys, P, palette) {
    const c = new THREE.Color();
    for (let i = 0; i < sys.count; i++) {
      sys.pos[i * 3] = P.x0 + Math.random() * (P.x1 - P.x0);
      /* 시작부터 플로어 전체 높이에 흩뿌려 샤워가 즉시 보이게 */
      sys.pos[i * 3 + 1] = 2.0 + Math.random() * (P.y - 1.8);
      sys.pos[i * 3 + 2] = P.z0 + Math.random() * (P.z1 - P.z0);
      sys.vel[i * 3] = (Math.random() - 0.5) * 1.8;
      sys.vel[i * 3 + 1] = -(3.4 + Math.random() * 4.0);
      sys.vel[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
      c.set(palette[Math.floor(Math.random() * palette.length)]);
      sys.colArr[i * 3] = c.r; sys.colArr[i * 3 + 1] = c.g; sys.colArr[i * 3 + 2] = c.b;
    }
    sys.geo.attributes.position.needsUpdate = true;
    sys.geo.attributes.color.needsUpdate = true;
    sys.active = true; sys.t = 0; sys.mat.opacity = 1;
  }
  function updateParticles(sys, dt, dur) {
    if (!sys.active) return;
    sys.t += dt;
    for (let i = 0; i < sys.count; i++) {
      sys.pos[i * 3] += sys.vel[i * 3] * dt;
      sys.pos[i * 3 + 1] += sys.vel[i * 3 + 1] * dt;
      sys.pos[i * 3 + 2] += sys.vel[i * 3 + 2] * dt;
      if (sys.pos[i * 3 + 1] < 0.15) sys.pos[i * 3 + 1] = 11.4;
    }
    sys.geo.attributes.position.needsUpdate = true;
    sys.mat.opacity = Math.max(0, Math.min(1, (dur - sys.t) / 1.2));
    if (sys.t >= dur) { sys.active = false; sys.mat.opacity = 0; }
  }

  /* ============================================================
     I. LED · 응원 전광판 캔버스 그리기
     ============================================================ */
  const bannerQueue = [];
  let activeBanner = null;

  function pushBanner(b) { bannerQueue.push(b); }

  const ko = () => lang === 'ko';

  function drawLedDefault(t, beat) {
    const g = ledCtx, w = 1024, h = 384;
    const pulse = beat ? beat.pulse : 0.5;
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#12062e'); grd.addColorStop(0.5, '#2a0a4e'); grd.addColorStop(1, '#0a1240');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    /* 사선 무빙 스트라이프 */
    g.save(); g.globalAlpha = 0.09; g.strokeStyle = '#8defff'; g.lineWidth = 22;
    for (let i = -8; i < 16; i++) {
      const x = ((i * 110 + t * 90) % (w + 500)) - 250;
      g.beginPath(); g.moveTo(x, h); g.lineTo(x + 250, 0); g.stroke();
    }
    g.restore();
    /* 타이틀 */
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#49e6ff'; g.font = '900 46px "Noto Sans KR", "Malgun Gothic", sans-serif';
    g.shadowColor = '#49e6ff'; g.shadowBlur = 18;
    g.fillText('🦊 FOXY', 42, 56);
    g.shadowBlur = 0;
    /* LIVE 표시 */
    if (Math.sin(t * 5) > -0.2) {
      g.fillStyle = '#ff3f6f'; g.beginPath(); g.arc(w - 250, 58, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.font = '800 34px sans-serif'; g.fillText('LIVE', w - 226, 58);
    }
    g.fillStyle = '#ffd23f'; g.font = '700 28px "Noto Sans KR", sans-serif';
    g.fillText(ko() ? '지금 트랙 · NOW PLAYING' : 'NOW PLAYING', 46, 118);
    g.fillStyle = '#ffffff'; g.font = '900 78px "Noto Sans KR", "Malgun Gothic", sans-serif';
    g.shadowColor = '#ff4fa3'; g.shadowBlur = 26 * pulse + 8;
    g.fillText(trackName, 42, 196);
    g.shadowBlur = 0;
    g.fillStyle = '#b9a8ff'; g.font = '600 26px "Noto Sans KR", sans-serif';
    g.fillText(ko() ? '오늘 밤도 뜨겁게 — DJ 루나' : 'Keep the night hot — DJ Luna', 46, 256);
    /* 이퀄라이저 바 */
    const n = 44, bw = 18, gap = 4, baseY = h - 26, maxH = 92;
    for (let i = 0; i < n; i++) {
      const ph = t * (3.4 + (i % 5) * 0.5) + i * 0.65;
      const v = 0.35 + 0.65 * Math.abs(Math.sin(ph) * Math.cos(ph * 0.37 + i * 0.2));
      const bh = 8 + v * maxH * (0.55 + 0.45 * pulse) * (i < 22 ? 1 : 0.72);
      const hue = 190 + (i / n) * 140;
      g.fillStyle = `hsl(${hue}, 95%, ${55 + v * 15}%)`;
      g.fillRect(42 + i * (bw + gap), baseY - bh, bw, bh);
    }
    /* 프레임 */
    g.strokeStyle = 'rgba(141,239,255,0.5)'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  }

  function drawLedBanner(b, t, beat) {
    const g = ledCtx, w = 1024, h = 384;
    const age = t - b.born;
    const pulse = beat ? beat.pulse : 0.5;
    if (b.mode === 'shoutout') {
      const grd = g.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, '#3a0a5e'); grd.addColorStop(0.5, '#7a1050'); grd.addColorStop(1, '#0a2a5e');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.save(); g.globalAlpha = 0.2; g.fillStyle = '#ff4fa3';
      for (let i = 0; i < 3; i++) {
        const r = ((age * 160 + i * 240) % 760);
        g.globalAlpha = 0.22 * (1 - r / 760);
        g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.lineWidth = 16; g.strokeStyle = '#ff8fd0'; g.stroke();
      }
      g.restore();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffd23f'; g.font = '900 46px "Noto Sans KR", sans-serif';
      g.shadowColor = '#ffd23f'; g.shadowBlur = 16;
      g.fillText('📢 DJ SHOUTOUT · 신청곡', w / 2, 52);
      g.shadowBlur = 0;
      g.fillStyle = '#ffffff'; g.font = '900 96px "Noto Sans KR", "Malgun Gothic", sans-serif';
      g.shadowColor = '#ff4fa3'; g.shadowBlur = 30 * pulse + 10;
      g.fillText('@' + b.name, w / 2, 148);
      g.shadowBlur = 0;
      /* 메시지 마퀴 */
      g.fillStyle = 'rgba(10,4,40,0.55)'; g.fillRect(0, 224, w, 112);
      g.fillStyle = '#49e6ff'; g.fillRect(0, 224, w, 5); g.fillRect(0, 331, w, 5);
      g.font = '900 64px "Noto Sans KR", "Malgun Gothic", sans-serif';
      g.textAlign = 'left'; g.fillStyle = '#fff6da';
      g.shadowColor = '#49e6ff'; g.shadowBlur = 14;
      const msg = b.msg || (ko() ? '오늘 밤 최고!' : 'Best night ever!');
      const tw = g.measureText(msg).width;
      if (tw < w - 80) {
        g.textAlign = 'center'; g.fillText(msg, w / 2, 282);
      } else {
        /* 끊김 없이 순환하는 마퀴 (사본 2개를 이어 그려 메시지가 항상 화면에 보임) */
        const span = tw + w + 120;
        const x = w + 60 - ((age * 150) % span);
        g.textAlign = 'left';
        g.fillText(msg, x, 282);
        g.fillText(msg, x + span, 282);
      }
      g.shadowBlur = 0; g.textAlign = 'center';
      g.fillStyle = '#ff8fd0'; g.font = '700 26px "Noto Sans KR", sans-serif';
      g.fillText('🦊 FOXY · LIVE REQUEST', w / 2, 362);
    } else if (b.mode === 'champagne') {
      const grd = g.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, '#5a0a4a'); grd.addColorStop(0.5, '#a01262'); grd.addColorStop(1, '#3a0a7a');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      /* 거품 */
      for (let i = 0; i < 26; i++) {
        const bx = (i * 137 + 40) % w;
        const by = h - ((age * (60 + (i % 5) * 30) + i * 53) % (h + 60));
        g.strokeStyle = `rgba(255,255,255,${0.25 + (i % 3) * 0.12})`; g.lineWidth = 3;
        g.beginPath(); g.arc(bx, by, 8 + (i % 4) * 6, 0, Math.PI * 2); g.stroke();
      }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffd23f'; g.font = '900 44px "Noto Sans KR", sans-serif';
      g.fillText('🥂 CHAMPAGNE FOR THE HOUSE', w / 2, 52);
      g.fillStyle = '#ffffff'; g.font = '900 104px "Noto Sans KR", "Malgun Gothic", sans-serif';
      g.shadowColor = '#49e6ff'; g.shadowBlur = 26 * pulse + 8;
      g.fillText(b.name, w / 2, 150);
      g.shadowBlur = 0;
      g.fillStyle = '#fff6da'; g.font = '800 52px "Noto Sans KR", sans-serif';
      g.fillText(ko() ? '님의 샴페인이 쏟아집니다!' : ' just popped champagne for everyone!', w / 2, 252);
      if (b.msg) {
        g.fillStyle = '#49e6ff'; g.font = '700 36px "Noto Sans KR", sans-serif';
        g.fillText('“' + b.msg + '”', w / 2, 326);
      }
    } else if (b.mode === 'track') {
      const grd = g.createLinearGradient(0, 0, w, 0);
      grd.addColorStop(0, '#0a1a4e'); grd.addColorStop(0.5, '#2a0a5e'); grd.addColorStop(1, '#0a1a4e');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffd23f'; g.font = '800 42px "Noto Sans KR", sans-serif';
      g.fillText('🎵 NOW PLAYING · 다음 트랙', w / 2, 70);
      g.fillStyle = '#ffffff'; g.font = '900 112px "Noto Sans KR", "Malgun Gothic", sans-serif';
      g.shadowColor = '#49e6ff'; g.shadowBlur = 26;
      g.fillText(b.name, w / 2, 200);
      g.shadowBlur = 0;
      g.fillStyle = '#49e6ff'; g.font = '700 40px "Noto Sans KR", sans-serif';
      g.fillText(`DJ LUNA · ${b.bpm || ''} BPM`, w / 2, 318);
    }
  }

  function drawCheerBoard() {
    const g = cheerCtx, w = 768, h = 320;
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0a0b2e'); grd.addColorStop(1, '#1a0a40');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#49e6ff'; g.font = '900 34px "Noto Sans KR", "Malgun Gothic", sans-serif';
    g.shadowColor = '#49e6ff'; g.shadowBlur = 14;
    g.fillText(ko() ? '💬 응원 전광판 · CHEER BOARD' : '💬 CHEER BOARD', 26, 36);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(73,230,255,0.4)'; g.fillRect(20, 62, w - 40, 3);
    const rows = cheerEntries.slice(0, 5);
    if (!rows.length) {
      g.fillStyle = '#ffd23f'; g.font = '700 30px "Noto Sans KR", sans-serif';
      g.fillText(ko() ? '🥂 샴페인 · 📢 DJ 샤라웃 · 👑 VIP 를 보내면' : 'Send 🥂 champagne · 📢 shoutout · 👑 VIP', 30, 120);
      g.fillStyle = '#ffffff';
      g.fillText(ko() ? '이 전광판에 이름이 빛납니다!' : 'and your name shines right here!', 30, 168);
      g.fillStyle = '#b9a8ff'; g.font = '600 26px "Noto Sans KR", sans-serif';
      g.fillText('🦊 FOXY · 3D ONLINE CLUB', 30, 240);
    } else {
      rows.forEach((e, i) => {
        const y = 96 + i * 46;
        const col = e.type === 'champagne' ? '#ff8fd0' : (e.type === 'shoutout' ? '#49e6ff' : '#ffd23f');
        const ico = e.type === 'champagne' ? '🥂' : (e.type === 'shoutout' ? '📢' : '👑');
        g.fillStyle = col; g.font = '800 30px "Noto Sans KR", "Malgun Gothic", sans-serif';
        g.shadowColor = col; g.shadowBlur = 10;
        const head = `${ico} ${e.name}`;
        g.fillText(head, 28, y);
        g.shadowBlur = 0;
        const hw = g.measureText(head).width;
        g.fillStyle = '#f2edff'; g.font = '600 26px "Noto Sans KR", sans-serif';
        let tail = e.msg || '';
        if (e.type === 'vip' && e.amount) tail = `${Number(e.amount).toLocaleString()}${ko() ? '원' : ' KRW'} ${tail ? '· ' + tail : ''}`;
        const maxW = w - 60 - hw;
        while (tail && g.measureText(tail).width > maxW) tail = tail.slice(0, -1);
        if (tail && tail !== e.msg) tail = tail.slice(0, -1) + '…';
        g.fillText(tail, 28 + hw + 14, y + 1);
      });
    }
    g.strokeStyle = 'rgba(255,79,163,0.6)'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
    cheerTex.needsUpdate = true;
    cheerDirty = false;
  }

  /* ============================================================
     J. 정적 지오메트리 병합 (드로우콜 절감)
     ============================================================ */
  function mergeStatic(root, skip) {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      if (Array.isArray(o.material)) return;
      for (const sk of skip) {
        if (!sk) continue;
        let p = o;
        while (p) { if (p === sk) return; p = p.parent; }
      }
      const m = o.material;
      if (!m || m.isShaderMaterial || m.isSpriteMaterial) return;
      if (m.transparent) return;
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      let b = buckets.get(m); if (!b) { b = []; buckets.set(m, b); }
      b.push(o);
    });
    let mergedCount = 0, removed = 0;
    for (const [mat, list] of buckets) {
      if (list.length < 3) continue;
      const geos = []; let total = 0;
      for (const o of list) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        total += g.attributes.position.count;
        geos.push(g);
      }
      const out = new THREE.BufferGeometry();
      for (const nm of ['position', 'normal', 'uv']) {
        const size = nm === 'uv' ? 2 : 3;
        const arr = new Float32Array(total * size);
        let off = 0;
        for (const g of geos) {
          const a = g.attributes[nm];
          const cnt = g.attributes.position.count;
          if (a && a.array && a.array.length === cnt * size) arr.set(a.array, off * size);
          off += cnt;
        }
        out.setAttribute(nm, new THREE.BufferAttribute(arr, size));
      }
      out.computeBoundingSphere();
      const mm = new THREE.Mesh(out, mat);
      mm.matrixAutoUpdate = false;
      scene.add(mm);
      mergedCount++;
      for (const o of list) { if (o.parent) { o.parent.remove(o); removed++; } }
      for (const g of geos) g.dispose();
    }
    return { mergedCount, removed };
  }
  {
    const skips = [stageG, dynamic, ledCanvas];
    void mergeStatic(plaza, skips);
    void mergeStatic(building, skips);
    void mergeStatic(hall, skips);   /* LED/cheer 평면은 transparent 아님 → 주의: map 캔버스 평면(ledMat, cheerPlaneMat)은 dynamic 밖(hall/stageG) → 개별 유지 필요 */
    void mergeStatic(barG, skips);
    void mergeStatic(vipG, skips);
    void mergeStatic(photoG, skips);
    void mergeStatic(billiardG, skips);
    void mergeStatic(dartG, skips);
  }

  /* ============================================================
     K. 캔버스 초기 그리기 & API
     ============================================================ */
  const _probe = new THREE.Color();
  void _probe;

  function setLocale(l) {
    lang = l === 'en' ? 'en' : 'ko';
    cheerDirty = true;
    ledAcc = 1;
  }
  function setTrackName(name) {
    trackName = name || trackName;
    ledAcc = 1;
  }
  function trackChanged(name, bpm) {
    trackName = name || trackName;
    pushBanner({ mode: 'track', name: trackName, bpm, dur: 4.0, born: 0 });
    ledAcc = 1;
  }
  function showShoutout({ name, msg }) {
    pushBanner({ mode: 'shoutout', name: String(name || 'CLUBBER').slice(0, 14), msg: String(msg || '').slice(0, 40), dur: 10, born: 0 });
  }
  function champagneBurst({ name, msg }) {
    laserBurstUntil = nowT + 5.0;
    pushBanner({ mode: 'champagne', name: String(name || 'CLUBBER').slice(0, 14), msg: String(msg || '').slice(0, 40), dur: 8, born: 0 });
    resetParticles(neonRain, rainParams, ['#ff4fa3', '#49e6ff', '#ffd23f', '#ffffff', '#b27cff', '#4dff9a']);
  }
  function vipGlory({ name, msg, amount, type }) {
    vipGloryUntil = nowT + 6.5;
    laserBurstUntil = Math.max(laserBurstUntil, nowT + 1.2);
    resetParticles(goldRain, confettiParams, ['#ffd23f', '#fff0a6', '#ffffff', '#ffb347', '#ff8fd0']);
    if (type === 'vip') {
      pushBanner({ mode: 'champagne', name: String(name || 'VIP').slice(0, 14), msg: msg || (ko() ? 'VIP 라운지 입장!' : 'Entering the VIP lounge!'), dur: 6, born: 0 });
    }
  }
  function pushCheer(entry) {
    cheerEntries.unshift({ type: entry.type, name: String(entry.name || 'CLUBBER').slice(0, 16), msg: String(entry.msg || '').slice(0, 40), amount: entry.amount || 0 });
    if (cheerEntries.length > 10) cheerEntries = cheerEntries.slice(0, 10);
    cheerDirty = true;
  }
  function setCheerEntries(list) {
    cheerEntries = (list || []).slice(0, 10).map((e) => ({ type: e.type, name: e.name, msg: e.msg || '', amount: e.amount || 0 }));
    cheerDirty = true;
  }

  /* ============================================================
     K2. v1.0.1 — 당구 브레이크샷 애니메이션 & 다트 스코어보드
     ============================================================ */
  function resetBalls(tb) {
    for (const b of tb.balls) {
      b.u = b.homeU; b.v = b.homeV; b.vu = 0; b.vv = 0; b.pocketed = false; b.scale = 1;
      b.m.visible = true; b.m.scale.setScalar(1);
      b.m.position.set(tb.cx + b.v, BALL_Y, tb.cz + b.u);
    }
  }
  function billiardsBreak(idx) {
    const tb = billiardTables[idx]; if (!tb) return false;
    resetBalls(tb);
    tb.state = 'aim'; tb.t = 0; tb.moving = 1;
    tb.aimLine.visible = true;
    return true;
  }
  function cancelBilliardsAim() {
    for (const tb of billiardTables) {
      if (tb.state === 'aim') { tb.state = 'idle'; tb.t = 0; tb.aimLine.visible = false; }
    }
  }
  function stepBilliards(tb, dt) {
    const balls = tb.balls;
    const FRICTION = 2.3, REST = 0.80, HIT = 0.96;
    for (const b of balls) {
      if (b.pocketed) continue;
      const sp = Math.hypot(b.vu, b.vv);
      if (sp > 0) {
        const ns = Math.max(0, sp - FRICTION * dt);
        if (ns <= 0.03) { b.vu = 0; b.vv = 0; }
        else { const k = ns / sp; b.vu *= k; b.vv *= k; }
        b.u += b.vu * dt; b.v += b.vv * dt;
      }
      for (const [px, pz] of POCKETS) {
        if (Math.hypot(b.v - px, b.u - pz) < 0.105) { b.pocketed = true; b.vu = 0; b.vv = 0; break; }
      }
      if (!b.pocketed) {
        if (b.v < -BOUND_X) { b.v = -BOUND_X; b.vv = Math.abs(b.vv) * REST; }
        else if (b.v > BOUND_X) { b.v = BOUND_X; b.vv = -Math.abs(b.vv) * REST; }
        if (b.u < -BOUND_Z) { b.u = -BOUND_Z; b.vu = Math.abs(b.vu) * REST; }
        else if (b.u > BOUND_Z) { b.u = BOUND_Z; b.vu = -Math.abs(b.vu) * REST; }
      }
    }
    const D = BALL_R * 2;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]; if (a.pocketed) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]; if (b.pocketed) continue;
        const dx = b.v - a.v, dz = b.u - a.u;
        const d = Math.hypot(dx, dz);
        if (d > 0 && d < D) {
          const nx = dx / d, nz = dz / d;
          const overlap = (D - d) / 2;
          a.v -= nx * overlap; a.u -= nz * overlap; b.v += nx * overlap; b.u += nz * overlap;
          const rel = (b.vv - a.vv) * nx + (b.vu - a.vu) * nz;
          if (rel < 0) {
            const imp = -(1 + HIT) * rel / 2;
            a.vv -= nx * imp; a.vu -= nz * imp;
            b.vv += nx * imp; b.vu += nz * imp;
          }
        }
      }
    }
    let moving = 0;
    for (const b of balls) {
      if (b.pocketed) {
        b.scale = Math.max(0, b.scale - dt * 4.5);
        b.m.scale.setScalar(b.scale);
        if (b.scale <= 0.02) b.m.visible = false;
      } else {
        b.m.position.set(tb.cx + b.v, BALL_Y, tb.cz + b.u);
        if (Math.abs(b.vu) + Math.abs(b.vv) > 0.1) moving++;
      }
    }
    return moving;
  }
  function dartHit(i, score, total, label) {
    const sc = dartScores[i]; if (!sc) return;
    sc.total = total; sc.last = score; sc.label = label || ''; sc.hits++;
    const g = dartCtxs[i], w = 320, h = 128;
    if (g) {
      g.fillStyle = '#070a18'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#49e6ff'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = '#49e6ff'; g.font = '800 21px "Noto Sans KR", sans-serif';
      g.fillText('🎯 NEON DARTS', 14, 27);
      g.fillStyle = '#ffd23f'; g.font = '900 52px "Noto Sans KR", sans-serif';
      g.fillText(String(sc.total), 16, 88);
      g.fillStyle = '#ff8fd0'; g.font = '800 22px "Noto Sans KR", sans-serif'; g.textAlign = 'right';
      g.fillText('LAST +' + sc.last, w - 14, 78);
      g.fillStyle = '#b9a8ff'; g.font = '700 17px "Noto Sans KR", sans-serif';
      g.fillText(sc.label || '', w - 14, 104);
      dartTexs[i].needsUpdate = true;
    }
  }

  /* ============================================================
     L. 업데이트 루프
     ============================================================ */
  function update(dt, t, beat) {
    nowT = t;
    const pulse = beat ? beat.pulse : (0.5 + 0.5 * Math.sin(t * 4));
    const energy = beat ? beat.energy : 0.7;

    /* 댄스 플로어 타일 (30fps) */
    tileAcc += dt;
    if (tiles && tileAcc > 0.033) {
      tileAcc = 0;
      const beatIdx = beat ? Math.floor(beat.beat) : Math.floor(t * 2);
      const shift = beat ? Math.floor(beat.bar) : Math.floor(t * 0.5);
      const col = new THREE.Color();
      let idx = 0;
      for (let r = 0; r < TILE_ROWS; r++) for (let c = 0; c < TILE_COLS; c++) {
        const pi = (c + r + shift + (beatIdx % 2 ? r : 0)) % tileCols.length;
        const hot = ((c + r) % 2) === (beatIdx % 2);
        const k = hot ? (0.5 + 0.62 * pulse) : (0.22 + 0.22 * pulse);
        col.copy(tileCols[pi]).multiplyScalar(k);
        tiles.setColorAt(idx, col);
        idx++;
      }
      tiles.instanceColor.needsUpdate = true;
    }

    /* LED 스크린 (약 12fps) */
    ledAcc += dt;
    if (ledAcc > 0.085) {
      ledAcc = 0;
      if (!activeBanner && bannerQueue.length) {
        activeBanner = bannerQueue.shift();
        activeBanner.born = t;
      }
      if (activeBanner && (t - activeBanner.born) >= activeBanner.dur) {
        activeBanner = bannerQueue.length ? bannerQueue.shift() : null;
        if (activeBanner) activeBanner.born = t;
        ledAcc = 1; /* 즉시 다시 그림 */
      }
      if (activeBanner) drawLedBanner(activeBanner, t, beat);
      else drawLedDefault(t, beat);
      ledTex.needsUpdate = true;
    }

    /* 응원 전광판 */
    if (cheerDirty) drawCheerBoard();

    /* 레이저 */
    const blaze = t < laserBurstUntil;
    for (const lg of laserGroups) {
      lg.emit.rotation.y = Math.sin(t * 0.55 + lg.ph) * 0.5;
      lg.pivot.rotation.x = 1.3 + Math.sin(t * 0.8 + lg.ph) * 0.16;
      lg.pivot.rotation.z = Math.sin(t * 0.42 + lg.ph * 2) * 0.35;
    }
    const beatIdx = beat ? Math.floor(beat.beat) : Math.floor(t * 2);
    for (let i = 0; i < laserMats.length; i++) {
      const m = laserMats[i];
      if (blaze) m.opacity = 0.75 + 0.25 * pulse;
      else if (beatIdx % 4 === 2) m.opacity = 0.28 + 0.42 * pulse;
      else if (beatIdx % 4 === 0) m.opacity = 0.1 + 0.16 * pulse;
      else m.opacity = 0.18 + 0.3 * pulse;
    }

    /* 무빙 스포트라이트 콘 */
    for (const s of spotCones) {
      s.g.rotation.z = Math.sin(t * 0.85 + s.i * 1.1) * 0.55;
      s.g.rotation.x = 0.32 + Math.sin(t * 1.25 + s.i * 0.7) * 0.26;
      s.mat.opacity = (0.16 + 0.24 * pulse) * (1 + 0.25 * Math.sin(t * 2.2 + s.i));
    }

    /* 스피커 서브우퍼 펄스 */
    for (const c of subCones) {
      const k = 1 + pulse * 0.1;
      c.scale.set(k, k, 1);
    }

    /* 무대 앞 이퀄라이저 바 */
    for (let i = 0; i < eqBars.length; i++) {
      const b = eqBars[i];
      const v = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.6 + b.ph * 1.7 + (beat ? beat.beat * 1.2 : 0)));
      const hgt = 0.2 + v * (0.5 + 0.5 * pulse) * 0.85;
      b.m.scale.y = hgt / 0.6;
      b.mat.color.copy(b.base).multiplyScalar(0.55 + 0.65 * pulse);
    }

    /* VIP 골든 스포트라이트 */
    if (vipCone) {
      const glory = t < vipGloryUntil;
      vipCone.rotation.y = Math.sin(t * 0.4) * 0.25;
      vipConeMat.opacity = glory ? (0.26 + 0.2 * pulse) : (0.035 + 0.025 * pulse);
    }

    /* 조명 펄스 */
    pStage.intensity = 190 + 150 * pulse;
    pDance.intensity = 80 + 70 * pulse;
    pVip.intensity = 50 + 30 * pulse + (t < vipGloryUntil ? 80 : 0);
    pBar.intensity = 45 + 25 * pulse;
    pPlaza.intensity = 70 + 20 * Math.sin(t * 1.9);
    /* 당구 펜던트 조명 (은은한 호흡) */
    for (let i = 0; i < billiardLights.length; i++) billiardLights[i].intensity = 42 + 6 * Math.sin(t * 1.3 + i * 1.1);

    /* 🎱 당구대 애니메이션 (겨냥 → 브레이크샷 → 공 물리) */
    for (const tb of billiardTables) {
      if (tb.state === 'idle') continue;
      tb.t += dt;
      if (tb.state === 'aim') {
        tb.aimMat.opacity = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t * 10));
        tb.aimLine.visible = true;
        if (tb.t >= 1.0) {
          tb.state = 'roll'; tb.aimLine.visible = false;
          const cue = tb.balls[0];
          const dx = 0.035, dz = -1, len = Math.hypot(dx, dz), sp = 5.8;
          cue.vv = (dx / len) * sp; cue.vu = (dz / len) * sp;
          tb.moving = 1;
        }
      } else if (tb.state === 'roll') {
        const mv = stepBilliards(tb, dt);
        if (tb.t > 1.4 && mv === 0) { tb.state = 'rest'; tb.t = 1.4; }
      } else if (tb.state === 'rest') {
        if (tb.t > 9.0) { tb.state = 'idle'; tb.t = 0; }
      }
    }

    /* 네온 깜빡임 (미세) */
    for (const f of flickers) {
      const v = f.base * (0.86 + 0.14 * Math.sin(t * f.sp + f.ph));
      f.mat.color.setScalar(v);
    }

    /* 입자 갱신 */
    updateParticles(neonRain, dt, 4.6);
    updateParticles(goldRain, dt, 5.2);

    /* 기타 updaters */
    for (const u of updaters) u(dt, t, beat);
  }

  /* ============================================================
     M. 이동 · 충돌 · 높이
     ============================================================ */
  function regionOK(x, z) {
    const p = LAYOUT.plaza, d = LAYOUT.door, h = LAYOUT.hall;
    if (x >= p.xMin && x <= p.xMax && z >= p.zMin && z <= p.zMax) return true;
    if (x >= d.xMin && x <= d.xMax && z >= d.zMin && z <= d.zMax) return true;
    if (x >= h.xMin && x <= h.xMax && z >= h.zMin && z <= h.zMax) return true;
    return false;
  }
  function heightAt(x, z) {
    if (z < 14.6 && z > -31 && x <= VIP.x1 && x >= VIP.x0 && z >= VIP.z0 && z <= VIP.z1) return VIP.h;
    return 0;
  }
  const PR = 0.42;
  function collides(x, z) {
    for (const c of colliders.circles) {
      const dx = x - c.x, dz = z - c.z;
      const rr = c.r + PR * 0.5;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    for (const r of colliders.rects) {
      if (x > r.x0 - PR * 0.5 && x < r.x1 + PR * 0.5 && z > r.z0 - PR * 0.5 && z < r.z1 + PR * 0.5) return true;
    }
    return false;
  }
  function resolveMove(fromX, fromZ, toX, toZ) {
    let nx = toX, nz = toZ;
    if (!regionOK(nx, nz)) {
      if (regionOK(nx, fromZ)) { nz = fromZ; }
      else if (regionOK(fromX, nz)) { nx = fromX; }
      else { nx = fromX; nz = fromZ; }
    }
    if (collides(nx, nz)) {
      if (!collides(nx, fromZ) && regionOK(nx, fromZ)) { nz = fromZ; }
      else if (!collides(fromX, nz) && regionOK(fromX, nz)) { nx = fromX; }
      else { nx = fromX; nz = fromZ; }
    }
    return { x: nx, z: nz };
  }

  /* 초기 그리기 */
  drawCheerBoard();
  drawLedDefault(0, null);
  ledTex.needsUpdate = true;

  return {
    LAYOUT, T, M,
    update,
    setLocale, setTrackName, trackChanged,
    showShoutout, champagneBurst, vipGlory,
    pushCheer, setCheerEntries,
    heightAt, regionOK, resolveMove,
    seatSpots: sofaSpots.concat(wallSeatSpots),
    billiardSpots: LAYOUT.billiards,
    dartSpots: LAYOUT.dart,
    dartBoard: DART_BOARD,
    billiardsBreak, cancelBilliardsAim, dartHit,
    ledCanvas, ledTex, cheerTex,
    get banners() { return { active: activeBanner ? activeBanner.mode : null, queued: bannerQueue.length }; },
    debug() {
      return {
        tiles: TILE_COLS * TILE_ROWS, lasers: laserMats.length, spots: spotCones.length,
        eq: eqBars.length, cheer: cheerEntries.length,
        activeBanner: activeBanner ? activeBanner.mode : null, queued: bannerQueue.length,
        laserBurst: laserBurstUntil > nowT, vipGlory: vipGloryUntil > nowT,
        rain: neonRain.active, gold: goldRain.active,
        /* v1.0.1 */
        billiards: billiardTables.length, billiardLights: billiardLights.length,
        billiardState: billiardTables.map((tb) => tb.state),
        billiardMoving: billiardTables.reduce((n, tb) => n + tb.balls.filter((b) => Math.abs(b.vu) + Math.abs(b.vv) > 0.1).length, 0),
        billiardPocketed: billiardTables.map((tb) => tb.balls.filter((b) => b.pocketed).length),
        dartMachines: DART_Z.length, dartScores: dartScores.map((s) => ({ total: s.total, hits: s.hits })),
        seatSpots: sofaSpots.length + wallSeatSpots.length
      };
    }
  };
}
