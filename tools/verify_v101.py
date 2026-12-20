"""FOXY v1.0.1 검증 + 스크린샷 (당구 3대 · 벽면 소파 · 전자 다트 2대 · FOXY 리브랜드)
usage: LD_LIBRARY_PATH=/workspace/.cache/browser-libs python3 -u tools/verify_v101.py [OUT_DIR] [BASE_URL] [ONLY]
  ONLY: 쉼표 구분 섹션/샷 이름 필터 (예: dart_motion,billiards_motion)
"""
import sys, os, time, json, threading, functools, signal
from http.server import HTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/deliverables/online-club-v101'
BASE = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8093/index.html'
ONLY = [s.strip() for s in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if s.strip()]
os.makedirs(OUT, exist_ok=True)
REPORT_PATH = os.path.join(OUT, '_report.json')
if os.path.exists(REPORT_PATH) and ONLY:
    try: report = json.load(open(REPORT_PATH, encoding='utf-8'))
    except Exception: report = {'checks': [], 'errors': [], 'console': [], 'shots': []}
else:
    report = {'checks': [], 'errors': [], 'console': [], 'shots': []}


def check(name, ok, detail=''):
    report['checks'] = [c for c in report['checks'] if c['name'] != name]
    report['checks'].append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('PASS' if ok else 'FAIL'), name, '-', str(detail)[:170], flush=True)


def save_report():
    with open(REPORT_PATH, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
    def handle_one_request(self):
        try:
            super().handle_one_request()
        except Exception:
            self.close_connection = True
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class OneServer(HTTPServer):
    allow_reuse_address = True


srv = None
if '127.0.0.1' in BASE:
    srv = OneServer(('127.0.0.1', 8093), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'
LAUNCH = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist',
          '--renderer-process-limit=1', '--num-raster-threads=1', '--no-zygote', '--disable-features=AudioServiceOutOfProcess', '--in-process-gpu']
LAUNCH_ALT = LAUNCH + ['--single-process']


CUR_SEC = ['']


def want(name):
    return (not ONLY) or any(o == name or o in name for o in ONLY)


class SectionTimeout(Exception):
    pass


def _alarm(signum, frame):
    raise SectionTimeout('section timeout')


signal.signal(signal.SIGALRM, _alarm)


class H:
    def __init__(self, page, prefix=''):
        self.page = page; self.prefix = prefix
    def js(self, code): return self.page.evaluate(code)
    def state(self): return self.page.evaluate('window.__club.state()')
    def wait(self, s): time.sleep(s)
    def tele(self, x, z, yaw=None, cam=None):
        y = 'undefined' if yaw is None else str(yaw)
        self.js(f"window.__club.teleport({x}, {z}, {y})")
        if cam is not None: self.js(f"window.__club.setCam({cam[0]}, {cam[1]}, {cam[2]})")
        time.sleep(0.45)
    def poll(self, fn, timeout=120.0, step=0.25):
        t0 = time.time(); last = None
        while time.time() - t0 < timeout:
            try:
                st = self.state()
                last = st
                if fn(st): return st
            except Exception:
                pass
            time.sleep(step)
        return last
    def prompt(self, want_type='', timeout=15.0):
        st = self.poll(lambda s: (s['prompt'] == want_type) if want_type else bool(s['prompt']), timeout=timeout)
        return st
    def shot(self, name, wait=0.0, pause=True):
        if ONLY and not (any(o in name for o in ONLY) or any(o in SECTION_SHOTS.get(CUR_SEC[0], ()) for o in ONLY) or any(o == CUR_SEC[0] for o in ONLY)):
            return
        if wait: time.sleep(wait)
        if pause:
            self.js('window.__club.pause(true)')
            time.sleep(0.1)
            self.js('window.__club.renderOnce()')
            time.sleep(0.12)
        self.page.screenshot(path=os.path.join(OUT, self.prefix + name + '.png'), timeout=90000)
        if pause:
            self.js('window.__club.pause(false)')
        if (self.prefix + name) not in report['shots']:
            report['shots'].append(self.prefix + name)
        print('SHOT', self.prefix + name, flush=True)
    def click(self, sel):
        self.js(f"document.querySelector('{sel}').click()")
    def clear_toast(self):
        self.js("document.getElementById('toast').classList.remove('is-show')")
    def poll_expr(self, expr, timeout=25.0, step=0.2):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                if self.js(expr): return True
            except Exception:
                pass
            time.sleep(step)
        return False
    def toast(self):
        try: return self.js("document.getElementById('toast').textContent")
        except Exception: return ''


def new_page(browser, mobile=False, lang='ko'):
    if mobile:
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                  locale=('ko-KR' if lang == 'ko' else 'en-US'), user_agent=UA_MOB)
    else:
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1,
                                  locale=('ko-KR' if lang == 'ko' else 'en-US'), user_agent=UA_DESK)
    page = ctx.new_page()
    page.add_init_script(f"window.__holdQuality = true; try {{ localStorage.setItem('onlineClub.lang', '{lang}'); }} catch (e) {{}}")
    def on_console(m):
        if m.type in ('error', 'warning'):
            txt = m.text
            if 'AudioContext was not allowed' in txt: return
            if txt not in report['console']: report['console'].append(txt[:300])
    page.on('console', on_console)
    page.on('pageerror', lambda e: report['errors'].append(str(e)[:300]))
    page.goto(BASE, wait_until='load', timeout=90000)
    page.wait_for_function('window.__club && window.__club.ready === true', timeout=80000)
    time.sleep(1.4)
    return ctx, page


# ───────────────────────────── 섹션들 ─────────────────────────────

def S_splash(pw):
    def show_splash(page):
        page.evaluate("""() => { const sp = document.getElementById('splash'); sp.style.transition = 'none'; sp.hidden = false; sp.classList.remove('is-hide'); }""")
        time.sleep(0.3)
    for name, lang in [('00_splash_desktop_ko', 'ko'), ('00_splash_desktop_en', 'en')]:
        if not want(name) and not want('splash'):
            continue
        b = None
        for attempt in range(5):
            try:
                b = pw.chromium.launch(headless=True, timeout=30000, args=LAUNCH_ALT)
                ctx, page = new_page(b, False, lang)
                show_splash(page)
                title = page.inner_text('.splash-title')
                sub = page.inner_text('.splash-sub')
                page.screenshot(path=os.path.join(OUT, name + '.png'), timeout=90000)
                if name not in report['shots']: report['shots'].append(name)
                check(f'splash_{lang}', ('FOXY' in title) and ('3D ONLINE CLUB' in sub), f'{title!r} / {sub!r}')
                b.close(); break
            except Exception as e:
                print('  retry', name, attempt, str(e)[:90].replace('\n', ' '), flush=True)
                try: b.close()
                except Exception: pass
                time.sleep(1.5)


def S_plaza(h):
    st = h.state()
    check('title_ko', h.page.title() == 'FOXY — 3D 온라인 클럽', h.page.title())
    brand = h.page.inner_text('.brand-text')
    check('hud_brand_foxy', 'FOXY' in brand and '3D ONLINE CLUB' in brand, brand.replace('\n', ' / '))
    check('welcome_toast_foxy', 'FOXY' in h.toast(), h.toast())
    check('world_v101_counts', st['banners']['billiards'] == 3 and st['banners']['dartMachines'] == 2 and st['banners']['billiardLights'] == 3 and st['banners']['seatSpots'] == 15,
          json.dumps({k: st['banners'][k] for k in ('billiards', 'billiardLights', 'dartMachines', 'seatSpots')}))
    check('fps_sane', st['fps'] >= 8, f"fps={st['fps']} meshes={st['meshes']}")
    h.shot('01_plaza_foxy', wait=0.2)
    wait_first_hint(h); h.clear_toast()
    # 사용자 캡처와 동일 앵글: 무대 쪽 → 입구 방향 (+Z 바라봄), 서쪽 존이 오른쪽
    h.tele(-1.0, -6.0, 3.14, (3.14, 0.18, 11.5))
    h.wait(0.8)
    h.shot('02_user_angle_west_zone', wait=0.2)


def S_zone_static(h):
    wait_first_hint(h); h.clear_toast()
    # 서쪽 존 와이드
    h.tele(-8.6, 3.2, 3.1, (2.25, 0.30, 12.5))
    h.wait(0.8)
    h.shot('03_west_zone_wide', wait=0.2)
    # 당구다이 프롬프트
    h.tele(-9.3, 4.6, -1.57, (-1.15, 0.28, 6.8))
    st = h.prompt('billiards', 20)
    check('prompt_billiards', st['prompt'] == 'billiards' and st['avatarState'] in ('idle', 'walk'), f"prompt={st['prompt']} text={h.js('window.__club.hasPromptText()')}")
    check('prompt_billiards_ko', '당구 치기' in h.js('window.__club.hasPromptText()') and '🎱' in h.js('window.__club.hasPromptText()'), h.js('window.__club.hasPromptText()'))
    h.shot('04_billiards_prompt', wait=0.15)
    # 벽면 소파 프롬프트
    h.tele(-16.55, 6.9, -1.57, (2.2, 0.16, 6.4))
    st = h.prompt('sit', 20)
    check('prompt_wall_sofa', st['prompt'] == 'sit', f"prompt={st['prompt']} text={h.js('window.__club.hasPromptText()')}")
    check('prompt_sit_text_ko', '소파 앉기' in h.js('window.__club.hasPromptText()'), h.js('window.__club.hasPromptText()'))
    h.shot('05_wall_sofa_prompt', wait=0.15)
    # 다트 머신 프롬프트
    h.tele(-15.75, 12.2, -1.57, (2.25, 0.12, 6.2))
    st = h.prompt('dart', 20)
    check('prompt_dart', st['prompt'] == 'dart', f"prompt={st['prompt']} text={h.js('window.__club.hasPromptText()')}")
    check('prompt_dart_ko', '다트 던지기' in h.js('window.__club.hasPromptText()') and '🎯' in h.js('window.__club.hasPromptText()'), h.js('window.__club.hasPromptText()'))
    h.shot('06_dart_machines_prompt', wait=0.15)
    # 다트 머신 클로즈업 (프롬프트 없이 가까이)
    h.tele(-14.7, 12.2, -1.57, (2.45, 0.06, 5.2))
    h.wait(0.6)
    h.shot('07_dart_machines_closeup', wait=0.15)


def wait_first_hint(h, timeout=14.0):
    t0 = time.time()
    while time.time() - t0 < timeout:
        if '레드카펫' in h.toast(): time.sleep(0.3); return
        time.sleep(0.2)


def S_billiards_motion(h):
    wait_first_hint(h)
    h.tele(-9.3, 4.6, -1.57, (-1.15, 0.28, 6.8))
    st = h.prompt('billiards', 20)
    vibe0 = st['vibe']
    h.js("document.querySelector('#prompt').click()")
    st = h.poll(lambda s: s['avatarState'] == 'billiards' and s['banners']['billiardState'].count('aim') == 1 and s['cue'] is True, 40)
    check('billiards_aim_started', st['avatarState'] == 'billiards' and 'aim' in st['banners']['billiardState'] and st['cue'] is True, f"state={st['avatarState']} cue={st['cue']} tables={st['banners']['billiardState']}")
    check('billiards_toast_ko', '당구' in h.toast(), h.toast())
    h.shot('08_billiards_aim', wait=0.0)
    st = h.poll(lambda s: s['banners']['billiardState'].count('roll') >= 1 and s['banners']['billiardMoving'] >= 3, 40)
    check('billiards_break_roll', st['banners']['billiardMoving'] >= 3, f"moving={st['banners']['billiardMoving']} state={st['banners']['billiardState']} pocketed={st['banners']['billiardPocketed']}")
    h.shot('09_billiards_break', wait=0.0)
    st = h.poll(lambda s: s['banners']['billiardPocketed'][1] >= 1 or (s['banners']['billiardState'][1] == 'rest'), 60)
    check('billiards_scatter', st['banners']['billiardState'].count('rest') + st['banners']['billiardState'].count('roll') >= 1, f"state={st['banners']['billiardState']} pocketed={st['banners']['billiardPocketed']} moving={st['banners']['billiardMoving']}")
    h.shot('10_billiards_scatter', wait=0.0)
    # 이동 시 즉시 복귀: 다시 겨냥 시작 후 이동키
    st = h.poll(lambda s: s['avatarState'] in ('idle',), 40)
    h.js("document.querySelector('#prompt').click()")
    st = h.poll(lambda s: s['avatarState'] == 'billiards' and s['cue'] is True, 30)
    h.page.keyboard.down('w')
    st = h.poll(lambda s: s['avatarState'] != 'billiards' and s['cue'] is False, 15)
    h.page.keyboard.up('w')
    st = h.poll(lambda s: 'aim' not in s['banners']['billiardState'], 10)
    check('billiards_move_cancels', st['avatarState'] != 'billiards' and st['cue'] is False and 'aim' not in st['banners']['billiardState'], f"state={st['avatarState']} cue={st['cue']} tables={st['banners']['billiardState']}")
    check('billiards_vibe_awarded', st['vibe'] >= vibe0 + 4, f"vibe {vibe0} -> {st['vibe']}")


def S_dart_motion(h):
    wait_first_hint(h)
    h.tele(-15.75, 12.2, -1.57, (2.25, 0.12, 6.2))
    st = h.prompt('dart', 20)
    vibe0 = st['vibe']
    h.js("document.querySelector('#prompt').click()")
    st = h.poll(lambda s: s['avatarState'] == 'dart' and s['dartSeq'] and s['dartSeq']['t'] >= 0.45, 30)
    check('dart_started', st['avatarState'] == 'dart' and st['dartSeq'] is not None, f"state={st['avatarState']} seq={st['dartSeq'] and st['dartSeq']['t']}")
    h.shot('11_dart_windup', wait=0.0)
    st = h.poll(lambda s: s['dartSeq'] and s['dartSeq']['done'] >= 1, 60)
    check('dart_hit_1', bool(st['dartSeq']) and st['dartSeq']['done'] >= 1 and st['banners']['dartScores'][0]['hits'] >= 1, f"done={st['dartSeq'] and st['dartSeq']['done']} scores={st['banners']['dartScores']} toast={h.toast()!r}")
    check('dart_toast_scored', ('🎯' in h.toast()) and (('점' in h.toast()) or ('바이브' in h.toast()) or ('빗나' in h.toast())), h.toast())
    h.shot('12_dart_hit', wait=0.0)
    st = h.poll(lambda s: s['dartSeq'] and s['dartSeq']['done'] >= 2, 60)
    h.shot('13_dart_second_hit', wait=0.0)
    st = h.poll(lambda s: s['dartSeq'] and s['dartSeq']['finished'], 90)
    check('dart_three_darts', bool(st['dartSeq']) and st['dartSeq']['done'] == 3 and st['dartSeq']['finished'], f"seq={st['dartSeq']}")
    check('dart_scoreboard_hits', st['banners']['dartScores'][0]['hits'] == 3, json.dumps(st['banners']['dartScores']))
    check('dart_final_toast', ('합계' in h.toast()) and ('3' in h.toast()), h.toast())
    check('dart_vibe_awarded', st['vibe'] >= vibe0 + 15 or st['dartSeq']['total'] > 0, f"vibe {vibe0} -> {st['vibe']} total={st['dartSeq']['total']}")
    h.shot('14_dart_done', wait=0.0)
    # 이동 시 즉시 복귀 (다트)
    st = h.poll(lambda s: s['avatarState'] in ('idle',), 60)
    h.js("document.querySelector('#prompt').click()")
    st = h.poll(lambda s: s['avatarState'] == 'dart', 30)
    h.page.keyboard.down('a')
    st = h.poll(lambda s: s['avatarState'] != 'dart' and s['dartSeq'] is None, 15)
    h.page.keyboard.up('a')
    check('dart_move_cancels', st['avatarState'] != 'dart' and st['dartSeq'] is None, f"state={st['avatarState']} seq={st['dartSeq']}")


def S_sofa_sit(h):
    wait_first_hint(h); h.clear_toast()
    h.tele(-16.55, 6.9, -1.57, (2.05, 0.14, 5.8))
    st = h.prompt('sit', 20)
    h.js("document.querySelector('#prompt').click()")
    st = h.poll(lambda s: s['sitting'] is True and s['avatarState'] == 'sit', 30)
    h.poll_expr('window.__club.avatar.getStateT() >= 0.5', 30)
    check('wall_sofa_sit', st['sitting'] is True and st['avatarState'] == 'sit', f"sitting={st['sitting']} state={st['avatarState']} pos=({st['x']},{st['z']}) toast={h.toast()!r}")
    check('wall_sofa_sit_toast', '소파' in h.toast(), h.toast())
    h.shot('15_wall_sofa_sit', wait=0.0)
    h.page.keyboard.down('w')
    st = h.poll(lambda s: s['sitting'] is False, 15)
    h.page.keyboard.up('w')
    check('wall_sofa_stand_on_move', st['sitting'] is False, f"sitting={st['sitting']} state={st['avatarState']}")
    # 기존 VIP 소파도 그대로 동작
    h.tele(-15.75, -12.3, 1.57, (1.57, 0.18, 6.4))
    st = h.prompt('sit', 20)
    h.js("document.querySelector('#prompt').click()")
    st = h.poll(lambda s: s['sitting'] is True, 30)
    check('vip_sofa_still_works', st['sitting'] is True, f"sitting={st['sitting']} prompt_at_spot={'sit'}")
    h.page.keyboard.down('w')
    h.poll(lambda s: s['sitting'] is False, 15)
    h.page.keyboard.up('w')
    h.wait(0.2)


def S_brand_and_en(h):
    wait_first_hint(h); h.clear_toast()
    # 포토존 FOXY 배경
    h.tele(12.5, 11.4, 3.14, (3.14, 0.14, 8.6))
    h.wait(0.6)
    h.shot('16_photo_zone_foxy', wait=0.15)
    # 응원 전광판 FOXY 기본 타이틀
    h.tele(10.2, 4.0, -1.57, (-1.57, 0.10, 10.5))
    h.wait(0.6)
    h.shot('17_cheer_board_foxy', wait=0.15)
    # English 모드
    h.click('#btnLang')
    h.wait(0.5)
    st = h.poll(lambda s: s['locale'] == 'en', 20)
    check('locale_en', st['locale'] == 'en', st['locale'])
    check('title_en', h.page.title() == 'FOXY — 3D Online Club', h.page.title())
    check('hud_brand_en', 'FOXY' in h.page.inner_text('.brand-text'), h.page.inner_text('.brand-text').replace('\n', ' / '))
    h.tele(-9.3, 4.6, -1.57, (-1.15, 0.28, 6.8))
    st = h.prompt('billiards', 20)
    check('prompt_billiards_en', 'Play billiards' in h.js('window.__club.hasPromptText()') and '🎱' in h.js('window.__club.hasPromptText()'), h.js('window.__club.hasPromptText()'))
    h.shot('18_english_billiards', wait=0.1)
    h.tele(-15.75, 12.2, -1.57, (2.25, 0.12, 6.2))
    st = h.prompt('dart', 20)
    check('prompt_dart_en', 'Throw darts' in h.js('window.__club.hasPromptText()'), h.js('window.__club.hasPromptText()'))
    h.tele(-16.55, 6.9, -1.57, (2.2, 0.16, 6.4))
    st = h.prompt('sit', 20)
    check('prompt_sit_en', 'Sit on the sofa' in h.js('window.__club.hasPromptText()'), h.js('window.__club.hasPromptText()'))
    h.shot('19_english_west_zone', wait=0.1)
    h.click('#btnLang')
    h.wait(0.4)


def S_mobile(pw):
    b = None
    for attempt in range(5):
        try:
            b = pw.chromium.launch(headless=True, timeout=30000, args=LAUNCH_ALT)
            ctx, page = new_page(b, True, 'ko')
            h = H(page, 'm_')
            wait_first_hint(h); h.clear_toast()
            h.tele(-15.75, 12.2, -1.57, (2.25, 0.12, 5.6))
            st = h.prompt('dart', 20)
            check('mobile_prompt_dart', st['prompt'] == 'dart', st['prompt'])
            h.shot('m01_mobile_dart', wait=0.15)
            h.tele(-16.55, 6.9, -1.57, (2.05, 0.14, 5.4))
            st = h.prompt('sit', 20)
            check('mobile_prompt_sofa', st['prompt'] == 'sit', st['prompt'])
            h.shot('m02_mobile_sofa', wait=0.15)
            h.tele(-9.3, 4.6, -1.57, (-1.15, 0.28, 6.8))
            st = h.prompt('billiards', 20)
            check('mobile_prompt_billiards', st['prompt'] == 'billiards', st['prompt'])
            h.shot('m03_mobile_billiards', wait=0.15)
            b.close(); break
        except Exception as e:
            print('  retry mobile', attempt, str(e)[:90].replace('\n', ' '), flush=True)
            try: b.close()
            except Exception: pass
            time.sleep(1.5)


from playwright.sync_api import sync_playwright

SECTIONS = [
    ('plaza', S_plaza, 'desk'),
    ('zone_static', S_zone_static, 'desk'),
    ('billiards_motion', S_billiards_motion, 'desk'),
    ('dart_motion', S_dart_motion, 'desk'),
    ('sofa_sit', S_sofa_sit, 'desk'),
    ('brand_and_en', S_brand_and_en, 'desk'),
]

SECTION_SHOTS = {
    'plaza': ('01_', '02_'),
    'zone_static': ('03_', '04_', '05_', '06_', '07_'),
    'billiards_motion': ('08_', '09_', '10_'),
    'dart_motion': ('11_', '12_', '13_', '14_'),
    'sofa_sit': ('15_',),
    'brand_and_en': ('16_', '17_', '18_', '19_'),
}


def section_wanted(name):
    if not ONLY: return True
    if any(o == name or o in name or name in o for o in ONLY): return True
    return any(o in SECTION_SHOTS.get(name, ()) for o in ONLY)


with sync_playwright() as pw:
    if want('splash') or any(o.startswith('00_') for o in ONLY):
        for a in range(3):
            try:
                signal.alarm(150)
                S_splash(pw); signal.alarm(0); break
            except Exception as e:
                signal.alarm(0)
                print('  splash section retry', a, str(e)[:120].replace('\n', ' '), flush=True)
                time.sleep(2)
    for name, fn, mode in SECTIONS:
        if not section_wanted(name):
            continue
        CUR_SEC[0] = name
        done = False
        for attempt in range(6):
            b = None
            try:
                signal.alarm(230)
                b = pw.chromium.launch(headless=True, timeout=30000, args=(LAUNCH_ALT if attempt < 2 else LAUNCH))
                ctx, page = new_page(b, False, 'ko')
                h = H(page)
                fn(h)
                signal.alarm(0)
                try: b.close()
                except Exception: pass
                done = True
                save_report()
                break
            except Exception as e:
                signal.alarm(0)
                print('  section retry', name, attempt, str(e)[:120].replace('\n', ' '), flush=True)
                try:
                    if b: b.close()
                except Exception: pass
                time.sleep(4.0 + attempt * 2.0)
        if not done:
            check(f'section_{name}', False, 'section failed after retries')
            save_report()
    if want('mobile') or any(o.startswith('m_') or o.startswith('m0') for o in ONLY):
        try:
            signal.alarm(230)
            S_mobile(pw)
            signal.alarm(0)
        except Exception as e:
            signal.alarm(0)
            print('  mobile section err', str(e)[:150].replace('\n', ' '), flush=True)
            check('section_mobile', False, str(e)[:120])
    save_report()

if srv:
    try: srv.shutdown()
    except Exception: pass

fails = [c for c in report['checks'] if not c['ok']]
print('\n==== SUMMARY: checks', len(report['checks']), 'pass', len(report['checks']) - len(fails), 'fail', len(fails))
for c in fails: print('  FAIL:', c['name'], '-', c['detail'][:160])
print('errors', report['errors'][:10])
print('console', report['console'][:10])
print('shots', len(report['shots']))
print('done')
