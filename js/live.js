/* ============================================================
   모두의메타클럽 — 실시간 채팅 (로컬 폴백)
   · 같은 기기의 다른 탭·창과 BroadcastChannel + localStorage 로 실시간 공유
   · 혼자일 때도 클러버들의 활기찬 반응을 살짝 들려줌
   · 샴페인 · DJ 샤라웃 · VIP 이벤트에 클러버들이 반응(pushBot)
   ============================================================ */

const KEY = 'onlineClub.chat.v1';
const CH = 'online-club-chat-v1';
const MAX = 60;

const BOTS = ['네온별', '킥드럼', '미러볼', '베이스라인', '샴페인걸', '주말엔클럽'];

export function createChat({ onMessages, t }) {
  let messages = [];
  let bc = null;
  let botTimer = null;
  let replyTimer = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) messages = arr.slice(-MAX);
      }
    } catch (e) {}
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(messages.slice(-MAX))); } catch (e) {}
  }
  function emit() { onMessages && onMessages(messages.slice()); }

  function push(msg, broadcast) {
    messages.push(msg);
    if (messages.length > MAX) messages = messages.slice(-MAX);
    persist();
    emit();
    if (broadcast && bc) {
      try { bc.postMessage({ type: 'msg', msg }); } catch (e) {}
    }
  }

  load();
  if (!messages.length) {
    push({ id: 'sys1', system: true, text: '🪩 모두의메타클럽에 오신 것을 환영합니다', ts: Date.now() }, false);
    push({ id: 'bot-seed-1', name: '네온별', text: '이 비트 미쳤다 🔥', ts: Date.now() - 60000 }, false);
    push({ id: 'bot-seed-2', name: '미러볼', text: '미러볼 각도 진짜 예술이다 🪩', ts: Date.now() - 30000 }, false);
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CH);
      bc.onmessage = (ev) => {
        const d = ev.data;
        if (d && d.type === 'msg' && d.msg && d.msg.id) {
          if (!messages.some((m) => m.id === d.msg.id)) {
            messages.push(d.msg);
            if (messages.length > MAX) messages = messages.slice(-MAX);
            emit();
          }
        }
      };
    }
  } catch (e) { bc = null; }

  window.addEventListener('storage', (ev) => {
    if (ev.key === KEY && ev.newValue) {
      try {
        const arr = JSON.parse(ev.newValue);
        if (Array.isArray(arr) && arr.length !== messages.length) { messages = arr.slice(-MAX); emit(); }
      } catch (e) {}
    }
  });

  function send(text, name) {
    const txt = String(text || '').trim().slice(0, 80);
    if (!txt) return false;
    const msg = { id: 'm' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: name || '클러버', text: txt, ts: Date.now(), me: true };
    push(msg, true);
    /* 다른 클러버의 활기찬 응답 (로컬 폴백) */
    if (replyTimer) clearTimeout(replyTimer);
    replyTimer = setTimeout(() => {
      const keys = ['chat.bot1', 'chat.bot2', 'chat.bot3', 'chat.bot4', 'chat.bot6'];
      const b = BOTS[Math.floor(Math.random() * BOTS.length)];
      const key = keys[Math.floor(Math.random() * keys.length)];
      push({ id: 'bot' + Date.now(), name: b, text: t(key), ts: Date.now(), bot: true }, true);
    }, 1300 + Math.random() * 1500);
    return true;
  }

  /* 이벤트 반응 (샴페인·샤라웃·VIP) */
  function pushBot(name, text) {
    if (!text) return;
    push({ id: 'bot' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), name: name || BOTS[Math.floor(Math.random() * BOTS.length)], text: String(text).slice(0, 120), ts: Date.now(), bot: true }, true);
  }

  /* 잔잔한 클러버 수다 (가끔) */
  function startAmbient() {
    if (botTimer) return;
    botTimer = setInterval(() => {
      if (document.hidden) return;
      const last = messages[messages.length - 1];
      if (last && Date.now() - last.ts < 45000) return;
      const keys = ['chat.bot1', 'chat.bot2', 'chat.bot3', 'chat.bot4', 'chat.bot5', 'chat.bot6', 'chat.bot7', 'chat.bot8'];
      const b = BOTS[Math.floor(Math.random() * BOTS.length)];
      push({ id: 'bot' + Date.now(), name: b, text: t(keys[Math.floor(Math.random() * keys.length)]), ts: Date.now(), bot: true }, true);
    }, 36000);
  }

  function clear() {
    messages = [];
    persist();
    emit();
  }

  return { get messages() { return messages; }, send, pushBot, clear, startAmbient };
}
