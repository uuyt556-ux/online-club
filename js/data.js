/* ============================================================
   모두의메타클럽 (Everyone’s Meta Club) v1.0.0 — 정적 데이터
   트랙 · 클러버 NPC · 아바타 꾸미기 · 상품 가격
   ============================================================ */

/* BGM 트랙 3곡 (js/audio.js 가 순수 코드 합성) */
export const TRACKS = [
  { id: 'neon',   ko: '네온 펄스',        en: 'Neon Pulse',        bpm: 124, ico: '🪩' },
  { id: 'sunset', ko: '신스웨이브 선셋', en: 'Synthwave Sunset', bpm: 108, ico: '🌆' },
  { id: 'disco',  ko: '하이퍼 디스코',    en: 'Hyper Disco',      bpm: 128, ico: '💫' }
];

/* 클러버 NPC (자리 · 이름 · 룩) */
export const NPCS = {
  dj: { ko: 'DJ 루나', en: 'DJ Luna', x: 0, z: -28.55, y: 0.9, ry: 0, outfit: 0xff2e8a, hair: 0x49e6ff, hairStyle: 'bob', jacket: 'black', accessory: 'headset' },
  bartender: { ko: '바텐더 몬스', en: 'Bartender Mon', x: 16.3, z: -7.2, ry: -Math.PI / 2, outfit: 0xf2f0ea, hair: 0x6b4423, hairStyle: 'short', jacket: 'none', accessory: 'none' },

  /* 댄스 플로어에서 비트에 맞춰 추는 클러버들 (dance: 1|2|3) */
  floor: [
    { ko: '네온별', en: 'NeonStar', x: -4.6, z: -16.4, ry: 0.4, dance: 1, outfit: 0xff2e8a, hair: 0x2b2118, hairStyle: 'long', jacket: 'black', accessory: 'glowstick' },
    { ko: '킥드럼', en: 'KickDrum', x: -1.6, z: -17.2, ry: -0.2, dance: 2, outfit: 0x2f6bff, hair: 0x6b4423, hairStyle: 'short', jacket: 'cyan', accessory: 'shades' },
    { ko: '미러볼', en: 'MirrorBall', x: 2.3, z: -16.9, ry: 0.1, dance: 3, outfit: 0xffc83a, hair: 0xd9a94e, hairStyle: 'wave', jacket: 'none', accessory: 'headset' },
    { ko: '샴페인걸', en: 'Champagne', x: 5.0, z: -15.5, ry: -0.5, dance: 1, outfit: 0x8a3dff, hair: 0xff4fa3, hairStyle: 'bob', jacket: 'pink', accessory: 'none' },
    { ko: '베이스라인', en: 'Bassline', x: -5.5, z: -12.9, ry: 0.7, dance: 2, outfit: 0x8dff3a, hair: 0x2b2118, hairStyle: 'short', jacket: 'none', accessory: 'visor' },
    { ko: '글로우', en: 'Glow', x: -2.4, z: -12.2, ry: 0.3, dance: 1, outfit: 0xff2e8a, hair: 0xcfd3da, hairStyle: 'bun', jacket: 'gold', accessory: 'none' },
    { ko: '레드카펫', en: 'RedCarpet', x: 1.2, z: -12.7, ry: -0.3, dance: 3, outfit: 0xe0243c, hair: 0x2b2118, hairStyle: 'long', jacket: 'black', accessory: 'shades' },
    { ko: '주말엔클럽', en: 'Weekend', x: 4.7, z: -11.9, ry: 0.2, dance: 2, outfit: 0x2f6bff, hair: 0x8a3a2a, hairStyle: 'short', jacket: 'pink', accessory: 'glowstick' },
    { ko: '디스코팡팡', en: 'DiscoPop', x: -4.7, z: -8.5, ry: -0.4, dance: 3, outfit: 0xffc83a, hair: 0x2b2118, hairStyle: 'wave', jacket: 'none', accessory: 'shades' },
    { ko: '문라이트', en: 'Moonlight', x: -0.7, z: -8.1, ry: 0.5, dance: 1, outfit: 0x8a3dff, hair: 0x2b2118, hairStyle: 'long', jacket: 'cyan', accessory: 'glowstick' },
    { ko: '하이볼', en: 'Highball', x: 3.4, z: -8.8, ry: -0.6, dance: 2, outfit: 0xf2f0ea, hair: 0x6b4423, hairStyle: 'short', jacket: 'gold', accessory: 'visor' },
    { ko: '스텝여왕', en: 'StepQueen', x: 6.3, z: -6.1, ry: 0.8, dance: 1, outfit: 0x8dff3a, hair: 0xff4fa3, hairStyle: 'bob', jacket: 'black', accessory: 'headset' }
  ],
  /* 칵테일 바에 서 있는 클러버 */
  bar: [
    { ko: '칵테일러', en: 'Cocktailer', x: 10.9, z: -10.6, ry: Math.PI / 2, outfit: 0x8a3dff, hair: 0x2b2118, hairStyle: 'wave', jacket: 'none', accessory: 'glowstick' },
    { ko: '한잔더', en: 'OneMore', x: 10.9, z: -3.4, ry: Math.PI / 2, outfit: 0x2f6bff, hair: 0xd9a94e, hairStyle: 'short', jacket: 'black', accessory: 'shades' }
  ],
  /* VIP 소파에 앉아 있는 클러버 */
  vip: [
    { ko: '골든나잇', en: 'GoldenNight', x: -17.0, z: -12.3, ry: Math.PI / 2, outfit: 0xffc83a, hair: 0x2b2118, hairStyle: 'bun', jacket: 'gold', accessory: 'crown' },
    { ko: '럭키세븐', en: 'LuckySeven', x: -14.95, z: -17.4, ry: 0, outfit: 0xff2e8a, hair: 0x6b4423, hairStyle: 'short', jacket: 'black', accessory: 'shades' }
  ],
  /* 포토존 클러버 */
  photo: [
    { ko: '인증샷요정', en: 'PhotoFairy', x: 14.9, z: 9.9, ry: -1.9, outfit: 0xff2e8a, hair: 0xff4fa3, hairStyle: 'long', jacket: 'cyan', accessory: 'visor' }
  ]
};

/* 아바타 꾸미기 5탭 (총 30종) */
export const DECO = {
  tabs: [
    { id: 'hair', key: 'deco.tabHair', icon: '💇' },
    { id: 'hairColor', key: 'deco.tabHairColor', icon: '🎨' },
    { id: 'outfit', key: 'deco.tabOutfit', icon: '👕' },
    { id: 'jacket', key: 'deco.tabJacket', icon: '🧥' },
    { id: 'accessory', key: 'deco.tabAccessory', icon: '😎' }
  ],
  hair: [
    { id: 'short', key: 'deco.hair.short', ico: '💇' },
    { id: 'long', key: 'deco.hair.long', ico: '👩‍🎤' },
    { id: 'bob', key: 'deco.hair.bob', ico: '🕶️' },
    { id: 'bun', key: 'deco.hair.bun', ico: '🍡' },
    { id: 'wave', key: 'deco.hair.wave', ico: '🌀' }
  ],
  hairColor: [
    { id: 0x2b2118, key: 'deco.hc.black' },
    { id: 0x6b4423, key: 'deco.hc.brown' },
    { id: 0x8a3a2a, key: 'deco.hc.auburn' },
    { id: 0xd9a94e, key: 'deco.hc.blonde' },
    { id: 0xcfd3da, key: 'deco.hc.silver' },
    { id: 0xff4fa3, key: 'deco.hc.pink' },
    { id: 0x49e6ff, key: 'deco.hc.cyan' }
  ],
  outfit: [
    { id: 0xff2e8a, key: 'deco.of.pink' },
    { id: 0x2f6bff, key: 'deco.of.blue' },
    { id: 0x8dff3a, key: 'deco.of.lime' },
    { id: 0xffc83a, key: 'deco.of.gold' },
    { id: 0x1b1b2a, key: 'deco.of.black' },
    { id: 0xf2f0ea, key: 'deco.of.white' },
    { id: 0x8a3dff, key: 'deco.of.purple' }
  ],
  jacket: [
    { id: 'none', key: 'deco.jk.none', ico: '🚫' },
    { id: 'pink', key: 'deco.jk.pink', ico: '🧥' },
    { id: 'cyan', key: 'deco.jk.cyan', ico: '🧥' },
    { id: 'gold', key: 'deco.jk.gold', ico: '🥇' },
    { id: 'black', key: 'deco.jk.black', ico: '🖤' }
  ],
  accessory: [
    { id: 'none', key: 'deco.acc.none', ico: '🚫' },
    { id: 'shades', key: 'deco.acc.shades', ico: '🕶️' },
    { id: 'headset', key: 'deco.acc.headset', ico: '🎧' },
    { id: 'glowstick', key: 'deco.acc.glowstick', ico: '🌟' },
    { id: 'visor', key: 'deco.acc.visor', ico: '🤖' },
    { id: 'crown', key: 'deco.acc.crown', ico: '👑' }
  ]
};

/* 재킷 색상 정의 (avatar.js 공용) */
export const JACKETS = {
  pink:  { base: 0xff4fa3, neon: 0xff8fd0 },
  cyan:  { base: 0x2fd8ff, neon: 0x9df3ff },
  gold:  { base: 0xffc83a, neon: 0xffe9a0 },
  black: { base: 0x1c1c2c, neon: 0xff4fa3 }
};

/* VIP · 후원 종류 */
export const VIP_TYPES = [
  { id: 'vip', key: 'vip.typeVip', ico: '👑' },
  { id: 'support', key: 'vip.typeSupport', ico: '🎁' }
];
export const VIP_PRESETS = [1000, 5000, 10000, 50000, 100000, 500000];

/* 가격 · 한도 · Play 인앱결제 SKU (Play Console 미등록 시에도 웹은 테스트 모달) */
export const CHAMPAGNE_PRICE = 3000;
export const SHOUTOUT_PRICE = 3000;
export const VIP_MIN = 1000;
export const VIP_MAX = 1000000;
export const VIP_PLAY_MAX = 700000;

/* 닉네임 추천 */
export const NAME_SUGGESTIONS = [
  '클럽의밤', '네온스타', '댄스머신', '미러볼퀸', '비트헌터', '샴페인파티', '골든아워', '스텝마스터'
];

export const STORAGE_KEYS = {
  save: 'onlineClub.save.v1',
  chat: 'onlineClub.chat.v1',
  lang: 'onlineClub.lang'
};
