/* ============================================================
   FOXY — 아바타 빌더 & 3D 포즈 애니메이션
   SD 스타일 클러버: 걷기 · 스텝 댄스 · 점프 바이브 · 웨이브 ·
   건배 · VIP 소파 앉기 · 포토 포즈 · DJ · 바텐더
   룩: 헤어 5 · 헤어색 7 · 의상 7 · 재킷 4 · 액세서리 5
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { JACKETS } from './data.js';

const SKIN = 0xf7d0b4;
const PANTS = 0x23233a;
const SHOES = 0xf2f2f8;

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.74, metalness: 0.04, ...extra });
}
function neonMat(color, extra = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
}

export function buildAvatar(lookIn = {}, opts = {}) {
  const look = {
    hair: 'short', hairColor: 0x2b2118, outfit: 0xff2e8a, jacket: 'none', accessory: 'shades',
    ...lookIn
  };
  const scale = opts.scale || 1;

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const matSkin = std(SKIN, { roughness: 0.62 });
  const matHair = std(look.hairColor, { roughness: 0.55 });
  const matOutfit = std(look.outfit, { roughness: 0.66, emissive: new THREE.Color(look.outfit).multiplyScalar(0.12) });
  const matPants = std(PANTS, { roughness: 0.7 });
  const matShoes = std(SHOES, { roughness: 0.5, emissive: 0x333344, emissiveIntensity: 0.4 });

  /* ── 다리 ── */
  const legGeo = new THREE.CapsuleGeometry(0.105, 0.56, 4, 10);
  const shoeGeo = new THREE.BoxGeometry(0.2, 0.13, 0.34);
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.17, 0.88, 0);
    const leg = new THREE.Mesh(legGeo, matPants);
    leg.position.y = -0.39; leg.castShadow = true; g.add(leg);
    const shoe = new THREE.Mesh(shoeGeo, matShoes);
    shoe.position.set(0, -0.79, 0.06); shoe.castShadow = true; g.add(shoe);
    return g;
  }
  const legL = makeLeg(-1), legR = makeLeg(1);
  rig.add(legL, legR);

  /* ── 몸통 ── */
  const torso = new THREE.Group();
  torso.position.y = 0.88;
  rig.add(torso);

  const bodyGeo = new THREE.CapsuleGeometry(0.30, 0.28, 6, 16);
  const body = new THREE.Mesh(bodyGeo, matOutfit);
  body.position.y = 0.36; body.scale.set(1.1, 0.92, 0.86); body.castShadow = true;
  torso.add(body);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 0.06, 16), neonMat(0xf4f4ff));
  collar.position.y = 0.735;
  if (!opts.lowDetail) torso.add(collar);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.34, 0.07, 18), std(0x111122, { roughness: 0.4, metalness: 0.5 }));
  belt.position.y = 0.05; belt.scale.set(1.08, 1, 0.86);
  if (!opts.lowDetail) torso.add(belt);
  /* 벨트 버클 네온 */
  if (!opts.lowDetail) {
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.03), neonMat(0xffe066));
    buckle.position.set(0, 0.05, 0.295);
    torso.add(buckle);
  }

  /* ── 머리 ── */
  const head = new THREE.Group();
  head.position.y = 0.80;
  torso.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.30, 26, 20), matSkin);
  headMesh.position.y = 0.24; headMesh.scale.set(1, 1.03, 0.97); headMesh.castShadow = true;
  head.add(headMesh);

  const matEye = std(0x201826, { roughness: 0.3 });
  const eyeGeo = new THREE.SphereGeometry(0.047, 12, 10);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, matEye);
    eye.position.set(s * 0.105, 0.26, 0.268); eye.scale.set(1, 1.28, 0.55);
    head.add(eye);
    if (opts.lowDetail) continue;
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), neonMat(0xffffff));
    shine.position.set(s * 0.105 + 0.015, 0.29, 0.29);
    head.add(shine);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), std(0xff8fb0));
    blush.position.set(s * 0.185, 0.155, 0.232); blush.scale.set(1, 0.55, 0.25);
    head.add(blush);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 6, 14, Math.PI), matEye);
  mouth.position.set(0, 0.145, 0.283); mouth.rotation.z = Math.PI;
  head.add(mouth);
  /* 웃는 입꼬리 볼륨감 — 살짝 벌린 파티 스마일 */
  if (!opts.lowDetail) {
    const smile = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), std(0xc94a66));
    smile.position.set(0, 0.135, 0.272); smile.scale.set(1.15, 0.6, 0.3);
    head.add(smile);
  }

  /* ── 머리카락 ── */
  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  const capGeo = new THREE.SphereGeometry(0.325, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);

  function buildHair(style) {
    while (hairGroup.children.length) hairGroup.remove(hairGroup.children[0]);
    const cap = new THREE.Mesh(capGeo, matHair);
    cap.position.set(0, 0.255, -0.015); cap.rotation.x = -0.16; cap.castShadow = true;
    hairGroup.add(cap);
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), matHair);
    fringe.position.set(0, 0.42, 0.15); fringe.scale.set(1.35, 0.5, 0.72);
    hairGroup.add(fringe);
    if (style === 'long') {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.46, 4, 12), matHair);
      back.position.set(0, -0.1, -0.19); back.scale.set(1.35, 1, 0.5); back.castShadow = true;
      hairGroup.add(back);
      for (const s of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 4, 10), matHair);
        side.position.set(s * 0.275, 0.02, 0.0); side.castShadow = true;
        hairGroup.add(side);
      }
    } else if (style === 'bob') {
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.315, 18, 14), matHair);
      back.position.set(0, 0.21, -0.045); back.scale.set(1.04, 0.98, 1.0);
      hairGroup.add(back);
      for (const s of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.2, 4, 10), matHair);
        side.position.set(s * 0.29, 0.1, 0.04); side.castShadow = true;
        hairGroup.add(side);
      }
      /* 앞머리 일자 */
      const bang = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.1), matHair);
      bang.position.set(0, 0.39, 0.25);
      hairGroup.add(bang);
    } else if (style === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), matHair);
      bun.position.set(0, 0.53, -0.16); bun.castShadow = true;
      hairGroup.add(bun);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.026, 8, 16), neonMat(0xffe066));
      tie.position.set(0, 0.47, -0.15); tie.rotation.x = 1.05;
      hairGroup.add(tie);
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), matHair);
      back.position.set(0, 0.08, -0.16); back.scale.set(1.3, 1.05, 0.62);
      hairGroup.add(back);
    } else if (style === 'wave') {
      for (const s of [-1, 1]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), matHair);
        puff.position.set(s * 0.265, 0.14, -0.03); puff.castShadow = true;
        hairGroup.add(puff);
        const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), matHair);
        puff2.position.set(s * 0.24, -0.02, -0.12);
        hairGroup.add(puff2);
      }
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12), matHair);
      back.position.set(0, 0.07, -0.15); back.scale.set(1.3, 1.0, 0.66);
      hairGroup.add(back);
    }
  }
  buildHair(look.hair);

  /* ── 팔 (재킷 소매를 위해 참조 보관) ── */
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.375, 0.60, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.24, 4, 10), matOutfit);
    upper.position.y = -0.18; upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.38;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.073, 0.2, 4, 10), matOutfit);
    fore.position.y = -0.14; fore.castShadow = true;
    elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.078, 0.05, 12), neonMat(0xf4f4ff));
    cuff.position.y = -0.28;
    if (!opts.lowDetail) elbow.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), matSkin);
    hand.position.y = -0.35; hand.castShadow = true;
    elbow.add(hand);
    return { shoulder, elbow, upper, fore, cuff, hand };
  }
  const armL = makeArm(-1), armR = makeArm(1);
  torso.add(armL.shoulder, armR.shoulder);

  /* ── 재킷 ── */
  const jacketTorso = new THREE.Group();
  torso.add(jacketTorso);
  const jacketSleeves = []; /* 동적으로 추가되는 소매 메쉬 */
  function applyJacket(id) {
    while (jacketTorso.children.length) jacketTorso.remove(jacketTorso.children[0]);
    for (const m of jacketSleeves) if (m.parent) m.parent.remove(m);
    jacketSleeves.length = 0;
    if (!id || id === 'none' || !JACKETS[id]) return;
    const def = JACKETS[id];
    const matBase = std(def.base, { roughness: 0.52, metalness: 0.12, emissive: new THREE.Color(def.base).multiplyScalar(0.18), emissiveIntensity: 0.9 });
    const matTrim = neonMat(def.neon);
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true;
      jacketTorso.add(m); return m;
    };
    /* 등판 · 옆판 · 앞 라펠 */
    add(new THREE.BoxGeometry(0.6, 0.56, 0.1), matBase, 0, 0.38, -0.245);
    add(new THREE.BoxGeometry(0.12, 0.58, 0.44), matBase, -0.3, 0.38, -0.03);
    add(new THREE.BoxGeometry(0.12, 0.58, 0.44), matBase, 0.3, 0.38, -0.03);
    add(new THREE.BoxGeometry(0.16, 0.46, 0.07), matBase, -0.175, 0.43, 0.262, 0, 0.12, -0.16);
    add(new THREE.BoxGeometry(0.16, 0.46, 0.07), matBase, 0.175, 0.43, 0.262, 0, -0.12, 0.16);
    add(new THREE.BoxGeometry(0.18, 0.16, 0.1), matBase, -0.175, 0.33, 0.275, 0, 0, 0.2);
    add(new THREE.BoxGeometry(0.18, 0.16, 0.1), matBase, 0.175, 0.33, 0.275, 0, 0, -0.2);
    /* 어깨 견장 */
    add(new THREE.BoxGeometry(0.17, 0.05, 0.26), matBase, -0.39, 0.665, 0);
    add(new THREE.BoxGeometry(0.17, 0.05, 0.26), matBase, 0.39, 0.665, 0);
    /* 네온 트림 */
    add(new THREE.BoxGeometry(0.028, 0.5, 0.03), matTrim, -0.245, 0.43, 0.283, 0, 0.1, -0.16);
    add(new THREE.BoxGeometry(0.028, 0.5, 0.03), matTrim, 0.245, 0.43, 0.283, 0, -0.1, 0.16);
    add(new THREE.BoxGeometry(0.56, 0.03, 0.03), matTrim, 0, 0.66, 0.25);
    add(new THREE.BoxGeometry(0.03, 0.58, 0.03), matTrim, -0.355, 0.38, 0.205);
    add(new THREE.BoxGeometry(0.03, 0.58, 0.03), matTrim, 0.355, 0.38, 0.205);
    /* 소매 + 네온 커프 */
    for (const arm of [armL, armR]) {
      const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.096, 0.24, 4, 10), matBase);
      up.position.y = -0.18; up.castShadow = true;
      arm.shoulder.add(up); jacketSleeves.push(up);
      const fo = new THREE.Mesh(new THREE.CapsuleGeometry(0.083, 0.2, 4, 10), matBase);
      fo.position.y = -0.14; fo.castShadow = true;
      arm.elbow.add(fo); jacketSleeves.push(fo);
      const cuf = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.088, 0.04, 12), matTrim);
      cuf.position.y = -0.28;
      arm.elbow.add(cuf); jacketSleeves.push(cuf);
    }
  }
  applyJacket(look.jacket);

  /* ── 액세서리 ── */
  const accGroup = new THREE.Group();
  head.add(accGroup);
  const accTorso = new THREE.Group();
  torso.add(accTorso);
  const accHand = new THREE.Group();
  armR.elbow.add(accHand);

  function buildAccessory(id) {
    while (accGroup.children.length) accGroup.remove(accGroup.children[0]);
    while (accTorso.children.length) accTorso.remove(accTorso.children[0]);
    while (accHand.children.length) accHand.remove(accHand.children[0]);

    if (id === 'shades') {
      const lensMat = std(0x12101c, { roughness: 0.15, metalness: 0.5, emissive: 0x1a0a2a, emissiveIntensity: 0.5 });
      const frame = neonMat(0xff5fc8);
      for (const s of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.035), lensMat);
        lens.position.set(s * 0.108, 0.262, 0.292);
        accGroup.add(lens);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.018, 0.04), frame);
        rim.position.set(s * 0.108, 0.315, 0.292);
        accGroup.add(rim);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.28), frame);
        arm.position.set(s * 0.29, 0.29, 0.15);
        accGroup.add(arm);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.04), frame);
      bridge.position.set(0, 0.295, 0.295);
      accGroup.add(bridge);
    } else if (id === 'headset') {
      const dark = std(0x1a1826, { roughness: 0.4, metalness: 0.35 });
      const glow = neonMat(0x4ce8ff);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.028, 8, 22, Math.PI), dark);
      band.position.set(0, 0.30, 0.0);
      accGroup.add(band);
      for (const s of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.075, 16), dark);
        cup.position.set(s * 0.335, 0.24, 0.0); cup.rotation.z = Math.PI / 2;
        accGroup.add(cup);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 8, 18), glow);
        ring.position.set(s * 0.378, 0.24, 0.0); ring.rotation.y = Math.PI / 2;
        accGroup.add(ring);
      }
      /* 마이크 붐 */
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.02), dark);
      boom.position.set(-0.22, 0.12, 0.19); boom.rotation.set(0.25, -0.62, 0.22);
      accGroup.add(boom);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), glow);
      tip.position.set(-0.115, 0.11, 0.285);
      accGroup.add(tip);
    } else if (id === 'glowstick') {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 10), neonMat(0xff5fc0));
      stick.position.set(0, -0.58, 0.02);
      accHand.add(stick);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), neonMat(0xffd6f0));
      tip.position.set(0, -0.9, 0.02);
      accHand.add(tip);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 10), std(0x222233));
      grip.position.set(0, -0.34, 0.02);
      accHand.add(grip);
    } else if (id === 'visor') {
      const mat = neonMat(0x4ce8ff);
      const centre = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.075, 0.05), mat);
      centre.position.set(0, 0.27, 0.277);
      accGroup.add(centre);
      for (const s of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.05), mat);
        side.position.set(s * 0.21, 0.27, 0.235); side.rotation.y = s * 0.55;
        accGroup.add(side);
      }
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.05), std(0x161624));
      band.position.set(0, 0.305, 0.16);
      accGroup.add(band);
    } else if (id === 'crown') {
      const gold = std(0xffcf4a, { roughness: 0.28, metalness: 0.8, emissive: 0x8a5a10, emissiveIntensity: 0.5 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.175, 0.09, 16), gold);
      base.position.set(0, 0.565, 0);
      accGroup.add(base);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), gold);
        spike.position.set(Math.cos(a) * 0.165, 0.66, Math.sin(a) * 0.165);
        accGroup.add(spike);
      }
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), neonMat(0xff4fa3));
      gem.position.set(0, 0.6, 0.2);
      accGroup.add(gem);
    }
  }
  buildAccessory(look.accessory);

  /* ── 포즈 채널 ── */
  const cur = {
    rigY: 0, rigZ: 0, torsoX: 0, torsoY: 0, torsoZ: 0, headX: 0, headY: 0, headZ: 0,
    aLx: 0.04, aLy: 0, aLz: 0.08, aRx: 0.04, aRy: 0, aRz: -0.08,
    eL: -0.12, eR: -0.12, lL: 0, lLz: 0, lR: 0, lRz: 0
  };
  const tar = { ...cur };

  let state = 'idle';
  let stateT = 0;
  let walkT = 0;
  let rate = 9;
  let seatDrop = -0.33;

  function setState(s, snap = false) {
    if (state === s && !snap) return;
    state = s; stateT = 0; rate = snap ? 24 : 9;
  }

  function computeTarget(t, speed, extra = {}) {
    const o = tar;
    const beat = extra.beat;
    const pulse = beat ? beat.pulse : (0.5 + 0.5 * Math.sin(t * 4));
    const b4 = beat ? beat.beat : t * 2;
    o.rigY = 0; o.rigZ = 0; o.torsoX = 0; o.torsoY = 0; o.torsoZ = 0; o.headX = 0; o.headY = 0; o.headZ = 0;
    o.aLx = 0.04; o.aLy = 0; o.aLz = 0.08; o.aRx = 0.04; o.aRy = 0; o.aRz = -0.08;
    o.eL = -0.12; o.eR = -0.12; o.lL = 0; o.lLz = 0; o.lR = 0; o.lRz = 0;

    if (state === 'walk') {
      walkT += 0.0018 * speed;
      const ph = walkT;
      const amp = Math.min(1, speed / 4.4);
      o.lL = Math.sin(ph) * 0.62 * amp;
      o.lR = -Math.sin(ph) * 0.62 * amp;
      o.aLx = -Math.sin(ph) * 0.5 * amp;
      o.aRx = Math.sin(ph) * 0.5 * amp;
      o.eL = -0.3; o.eR = -0.3;
      o.rigY = Math.abs(Math.sin(ph)) * 0.05 * amp;
      o.torsoX = 0.07 * amp;
      o.torsoZ = Math.sin(ph) * 0.04 * amp;
    } else if (state === 'dance1') {
      /* 💃 스텝 댄스: 좌우 스텝 + 번갈아 팔 펌핑 + 힙 스웨이 */
      const sw = Math.sin(b4 * Math.PI); /* 비트당 한 번 좌우 */
      const upL = Math.max(0, sw), upR = Math.max(0, -sw);
      o.rigY = -0.04 + pulse * 0.09;
      o.torsoY = sw * 0.3;
      o.torsoZ = sw * 0.09;
      o.headY = sw * 0.2;
      o.headZ = -sw * 0.07;
      o.lL = 0.2 + upL * 0.55; o.lLz = 0.14 + upL * 0.24;
      o.lR = 0.2 + upR * 0.55; o.lRz = -0.14 - upR * 0.24;
      o.aLx = -0.55 - upL * 1.15; o.aLz = 0.35 + upL * 0.5; o.eL = -1.15 + upL * 0.55;
      o.aRx = -0.55 - upR * 1.15; o.aRz = -0.35 - upR * 0.5; o.eR = -1.15 + upR * 0.55;
    } else if (state === 'dance2') {
      /* 🙌 점프 바이브: 비트마다 점프 + 두 팔 만세 흔들기 */
      const jump = pulse * pulse;
      const sw = Math.sin(t * 6.6);
      o.rigY = jump * 0.36;
      o.aLz = -2.4 + sw * 0.22; o.aRz = 2.4 + sw * 0.22;
      o.aLx = -0.16; o.aRx = -0.16;
      o.eL = -0.32; o.eR = -0.32;
      o.torsoZ = sw * 0.09;
      o.headX = -0.18;
      o.lL = jump * 0.34; o.lR = jump * 0.34; o.lLz = 0.1; o.lRz = -0.1;
    } else if (state === 'dance3') {
      /* 🪩 웨이브: 몸통·팔 물결 + 좌우 흔들기 */
      const w = Math.sin(t * 3.8), w2 = Math.sin(t * 3.8 + 1.1);
      o.rigY = -0.06 + pulse * 0.07;
      o.torsoX = 0.12 + w * 0.15;
      o.torsoZ = w2 * 0.2;
      o.torsoY = w * 0.22;
      o.headX = -w * 0.2; o.headY = w2 * 0.16; o.headZ = w * 0.1;
      o.aLz = -1.5 + w * 0.85; o.aRz = 1.5 + w * 0.85;
      o.aLx = -0.35 + w2 * 0.45; o.aRx = -0.35 - w2 * 0.45;
      o.eL = -0.75 + w * 0.45; o.eR = -0.75 - w * 0.45;
      o.lL = 0.14 + Math.max(0, w) * 0.32; o.lR = 0.14 + Math.max(0, -w) * 0.32;
      o.lLz = 0.12; o.lRz = -0.12;
    } else if (state === 'toast') {
      /* 🥂 건배: 오른팔 번쩍 + 왼팔 허리 */
      o.aRz = 2.3 + Math.sin(t * 8) * 0.05; o.aRx = -0.32; o.eR = -0.72;
      o.aLx = 0.14; o.aLz = 0.44; o.eL = -1.05;
      o.torsoZ = -0.07; o.headX = -0.14; o.headZ = -0.08;
      o.rigY = pulse * 0.035;
    } else if (state === 'pose') {
      /* 📸 포토존 브이 포즈 */
      o.aRz = 2.55; o.aRx = -0.2; o.eR = -0.18;
      o.aLx = 0.16; o.aLz = 0.6; o.eL = -1.15;
      o.torsoZ = 0.13; o.torsoY = 0.22; o.headZ = -0.11; o.headX = -0.06;
      o.lL = 0.14; o.lLz = 0.22; o.lR = -0.04;
      o.rigY = pulse * 0.02;
    } else if (state === 'billiards') {
      /* 🎱 당구: 몸을 숙여 큐를 겨냥 → 두 번 스트로크 → 브레이크샷 */
      const s = stateT;
      let pull = 0;
      if (s >= 0.30 && s < 0.92) { const p = (s - 0.30) / 0.62; pull = Math.abs(Math.sin(p * Math.PI * 2)) * (0.5 + 0.5 * p); }
      else if (s >= 0.92 && s < 1.10) { const q = (s - 0.92) / 0.18; pull = -0.5 * Math.sin(q * Math.PI / 2); }
      else if (s >= 1.10) { pull = -0.5 * Math.exp(-(s - 1.10) * 2.2); }
      const rest = s > 2.4 ? Math.min(1, (s - 2.4) / 0.9) : 0;
      o.torsoX = (0.40 + pull * 0.10) * (1 - rest * 0.7);
      o.torsoY = -0.20 + pull * 0.08;
      o.torsoZ = 0.04;
      o.headX = -0.30 + pull * 0.04;
      o.headY = 0.16;
      /* 왼팔(브리지) — 앞으로 뻗어 큐대 받침 */
      o.aLx = -1.18 - pull * 0.10; o.aLz = 0.26; o.eL = -0.20 - pull * 0.12;
      /* 오른팔(스트로크) — 뒤로 당겼다가 밀어침 */
      o.aRx = -0.60 - pull * 0.22; o.aRz = -0.42; o.eR = -1.18 + pull * 0.82;
      o.lL = 0.26 + rest * 0.2; o.lR = -0.22 - rest * 0.1; o.lLz = 0.13; o.lRz = -0.13;
      o.rigY = -0.07 + pulse * 0.012 + rest * 0.05;
    } else if (state === 'dart') {
      /* 🎯 다트: 3발 — 팔을 뒤로 당겨 겨냉한 뒤 릴리스 */
      const cyc = 1.2, start = 0.25;
      const raw = (stateT - start) / cyc;
      let wind = 0, rel = 0;
      if (raw < 0) { wind = 0.3; }
      else if (raw < 3) {
        const i = Math.floor(raw), p = raw - i;
        if (p < 0.42) { wind = p / 0.42; rel = 0; }
        else if (p < 0.62) { wind = 1; rel = (p - 0.42) / 0.20; }
        else { const q = (p - 0.62) / 0.38; wind = 1 - q; rel = Math.max(0, 1 - q * 2.2); }
      } else { const q = Math.min(1, (raw - 3) * 2.2); wind = 0.3 * (1 - q); rel = 0; }
      o.torsoX = 0.05 + rel * 0.15 + wind * 0.05;
      o.torsoY = 0.30 * wind - 0.36 * rel + 0.12;
      o.torsoZ = -0.05 * rel;
      o.headX = -0.12; o.headY = -0.18 * wind + 0.12 * rel;
      /* 오른팔(스로잉) */
      o.aRx = -0.55 - wind * 1.75 + rel * 0.85;
      o.aRz = -0.82 + wind * 0.5 + rel * 0.35;
      o.eR = -0.35 - wind * 1.35 + rel * 1.6;
      /* 왼팔은 과녁을 가리킴 */
      o.aLx = -1.30 - rel * 0.15; o.aLz = 0.10; o.eL = -0.12;
      o.lL = 0.16 + rel * 0.12; o.lR = -0.12 - rel * 0.14; o.lLz = 0.08; o.lRz = -0.08;
      o.rigY = -0.02 + rel * 0.04 + pulse * 0.01;
    } else if (state === 'sit') {
      o.rigY = seatDrop;
      o.lL = -1.46; o.lR = -1.46; o.lLz = 0.1; o.lRz = -0.1;
      o.aLx = -0.55; o.aRx = -0.55; o.aLz = 0.14; o.aRz = -0.14;
      o.eL = -0.78; o.eR = -0.78;
      o.torsoX = 0.03 + Math.sin(t * 1.4) * 0.012 + pulse * 0.02;
      o.headX = 0.03 + pulse * 0.04;
    } else if (state === 'dj') {
      const barBoost = beat && (beat.bar % 4 === 3) ? pulse : 0;
      o.aLx = -0.95; o.aRx = -0.95 - barBoost * 0.7; o.aLz = 0.28; o.aRz = -0.28 - barBoost * 1.9;
      o.eL = -0.95; o.eR = -0.95 + barBoost * 0.8;
      o.headX = 0.1 + pulse * 0.16;
      o.torsoX = 0.08 + pulse * 0.05;
      o.rigY = pulse * 0.06;
      o.torsoY = Math.sin(t * 0.8) * 0.1;
    } else if (state === 'bartender') {
      const shake = Math.sin(t * 11);
      o.aRx = -1.55; o.aRz = -0.28 + shake * 0.26; o.eR = -1.3 + shake * 0.16;
      o.aLx = 0.12; o.aLz = 0.42; o.eL = -1.0;
      o.torsoY = Math.sin(t * 1.2) * 0.18;
      o.headY = Math.sin(t * 0.8) * 0.2;
      o.rigY = pulse * 0.025;
    } else {
      /* idle: 비트에 맞춘 살랑 노딩 */
      const br = Math.sin(t * 1.7);
      o.rigY = br * 0.012 + pulse * 0.02;
      o.torsoX = br * 0.014 + pulse * 0.025;
      o.headY = Math.sin(t * 0.5) * 0.1;
      o.headX = pulse * 0.05;
      o.aLz = 0.08 + br * 0.015;
      o.aRz = -0.08 - br * 0.015;
    }
  }

  function update(dt, t, speed = 0, extra = {}) {
    stateT += dt;
    if (state === 'walk') walkT += dt * 4.4 * Math.min(1.4, speed / 4.4) * 2.6;
    if (extra.seatDrop !== undefined) seatDrop = extra.seatDrop;
    computeTarget(t, speed, extra);
    const k = 1 - Math.exp(-dt * rate);
    for (const key in cur) cur[key] += (tar[key] - cur[key]) * k;
    rig.position.y = cur.rigY;
    rig.position.z = cur.rigZ;
    torso.rotation.set(cur.torsoX, cur.torsoY, cur.torsoZ);
    head.rotation.set(cur.headX, cur.headY, cur.headZ);
    armL.shoulder.rotation.set(cur.aLx, cur.aLy, cur.aLz);
    armR.shoulder.rotation.set(cur.aRx, cur.aRy, cur.aRz);
    armL.elbow.rotation.x = cur.eL;
    armR.elbow.rotation.x = cur.eR;
    legL.rotation.set(cur.lL, 0, cur.lLz);
    legR.rotation.set(cur.lR, 0, cur.lRz);
  }

  function setLook(patch) {
    Object.assign(look, patch);
    if (patch.hair) buildHair(look.hair);
    if (patch.hairColor !== undefined) matHair.color.set(look.hairColor);
    if (patch.outfit !== undefined) {
      matOutfit.color.set(look.outfit);
      matOutfit.emissive.set(new THREE.Color(look.outfit).multiplyScalar(0.12));
    }
    if (patch.jacket !== undefined) applyJacket(look.jacket);
    if (patch.accessory !== undefined) buildAccessory(look.accessory);
  }

  root.scale.setScalar(scale);
  return {
    root, rig, torso, head,
    parts: { legL, legR, armL, armR, hairGroup, accGroup, jacketTorso },
    look, setState, update, setLook,
    getState: () => state,
    getStateT: () => stateT
  };
}

/* 손 위치(월드 좌표) — 소품이 손에 들리도록 */
export function handWorldPos(avatar, side = 1) {
  const arm = side < 0 ? avatar.parts.armL : avatar.parts.armR;
  const v = new THREE.Vector3();
  arm.elbow.getWorldPosition(v);
  v.y -= 0.34;
  return v;
}
