import sys, json, time, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8093/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/club_final'
ONLY = [s.strip() for s in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if s.strip()]
os.makedirs(OUT, exist_ok=True)

UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'
LAUNCH = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist', '--renderer-process-limit=1', '--num-raster-threads=1', '--no-zygote', '--disable-features=AudioServiceOutOfProcess', '--in-process-gpu']
LAUNCH_ALT = LAUNCH + ['--single-process']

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


class H:
    def __init__(self, page, prefix='', ctx=None):
        self.page = page; self.prefix = prefix; self.ctx = ctx
    def js(self, code):
        return self.page.evaluate(code)
    def state(self):
        return self.page.evaluate('window.__club.state()')
    def wait(self, s):
        time.sleep(s)
    def tele(self, x, z, yaw=None, cam=None):
        y = 'undefined' if yaw is None else str(yaw)
        self.js(f"window.__club.teleport({x}, {z}, {y})")
        if cam is not None:
            self.js(f"window.__club.setCam({cam[0]}, {cam[1]}, {cam[2]})")
        time.sleep(0.45)
    def wait_prompt(self, want='', timeout=5.0):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                st = self.state()
                if want and st['prompt'] == want: return st['prompt']
                if not want and st['prompt']: return st['prompt']
            except Exception: pass
            time.sleep(0.25)
        try: return self.state()['prompt']
        except Exception: return None
    def shot(self, name, wait=0.5):
        if os.environ.get('NOSHOT') == '1':
            time.sleep(min(wait, 0.25)); return
        time.sleep(wait)
        if not self.js('!!(window.__club && window.__club.ready)'):
            self.page.wait_for_function('window.__club && window.__club.ready === true', timeout=60000)
            time.sleep(1.0)
        self.js('window.__club.pause(true)')
        time.sleep(0.15)
        self.js('window.__club.renderOnce()')
        time.sleep(0.2)
        last = None
        for attempt in range(2):
            try:
                self.page.screenshot(path=os.path.join(OUT, self.prefix + name + '.png'), timeout=60000)
                last = None
                break
            except Exception as e:
                last = e
                time.sleep(0.8)
                try: self.js('window.__club.renderOnce()')
                except Exception: pass
        self.js('window.__club.pause(false)')
        if last is not None: raise last
        if (self.prefix + name) not in report['shots']: report['shots'].append(self.prefix + name)
    def direct_shot(self, name, wait=0.2):
        if os.environ.get('NOSHOT') == '1':
            time.sleep(0.2); return
        time.sleep(wait)
        self.page.screenshot(path=os.path.join(OUT, self.prefix + name + '.png'), timeout=60000)
        if (self.prefix + name) not in report['shots']: report['shots'].append(self.prefix + name)
    def click(self, sel):
        self.page.click(sel, timeout=10000)
    def jclick(self, sel):
        self.js(f"document.querySelector('{sel}').click()")
    def fill(self, sel, val):
        self.page.fill(sel, val)
    def press(self, sel, key):
        self.page.press(sel, key)
    def text(self, sel):
        return self.page.inner_text(sel)
    def toast(self):
        try: return self.js("document.getElementById('toast').textContent")
        except Exception: return ''
    def key(self, k, hold=0.0):
        self.page.keyboard.down(k)
        if hold > 0: time.sleep(hold)
        self.page.keyboard.up(k)
    def wait_banner(self, mode, timeout=7.0):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                b = self.state()['banners']
                if b.get('activeBanner') == mode: return b
            except Exception: pass
            time.sleep(0.25)
        return self.state()['banners']
    def wait_state(self, pred, timeout=8.0):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                st = self.state()
                if pred(st): return st
            except Exception: pass
            time.sleep(0.2)
        return self.state()
    def reload(self):
        self.page.reload(wait_until='load')
        self.page.wait_for_function('window.__club && window.__club.ready === true', timeout=70000)
        time.sleep(1.3)


def open_page(ctx):
    page = ctx.new_page()
    page.add_init_script('window.__holdQuality = true;')
    def on_console(m):
        if m.type in ('error', 'warning'):
            txt = m.text
            if 'AudioContext was not allowed' in txt: return
            if txt not in report['console']: report['console'].append(txt[:300])
    page.on('console', on_console)
    page.on('pageerror', lambda e: report['errors'].append(str(e)[:300]))
    page.goto(BASE, wait_until='load', timeout=90000)
    page.wait_for_function('window.__club && window.__club.ready === true', timeout=70000)
    time.sleep(1.4)
    return page


_pw = None


def save_report():
    try:
        with open(REPORT_PATH, 'w', encoding='utf-8') as f:
            json.dump(report, f, ensure_ascii=False, indent=1)
    except Exception:
        pass


def host_load():
    try:
        return float(open('/proc/loadavg').read().split()[0])
    except Exception:
        return 0.0


def launch_browser():
    last = None
    alt_first = host_load() > 5.0
    for attempt in range(12):
        use_alt = (attempt < 8) if alt_first else (attempt >= 8)
        args = LAUNCH_ALT if use_alt else LAUNCH
        try:
            b = _pw.chromium.launch(headless=True, args=args)
            return b
        except Exception as e:
            last = e
            time.sleep(1.2 + (attempt % 4) * 0.8)
    raise last


def sec(name, fn, kind='desktop', retries=3):
    if ONLY and not any(o == name or o in name for o in ONLY):
        return
    print('==', name, flush=True)
    for attempt in range(retries + 1):
        browser = None
        try:
            browser = launch_browser()
            if kind == 'mobile':
                ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ko-KR', user_agent=UA_MOB)
            else:
                ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1, locale='ko-KR', user_agent=UA_DESK)
            page = open_page(ctx)
            h = H(page)
            err = None
            try:
                fn(h)
            except Exception as e:
                err = str(e)
            finally:
                try: browser.close()
                except Exception: pass
            if err is None:
                report['errors'] = [e for e in report['errors'] if not str(e).startswith(name)]
                break
            retriable = any(k in err for k in ('captureScreenshot', 'Target', 'closed', 'pause', 'ctxLost', 'Timeout', 'crash', 'new thread'))
            if retriable and attempt < retries:
                print('  retry', attempt + 1, name, '-', err[:100].replace('\n', ' '), flush=True)
                time.sleep(1.5 + attempt)
                continue
            print('  SECTION ERROR', name, err[:200], flush=True)
            report['errors'].append(f'{name}: {err[:200]}')
            break
        except Exception as e:
            err = str(e)
            try:
                if browser: browser.close()
            except Exception: pass
            if attempt < retries:
                print('  retry-launch', attempt + 1, name, '-', err[:100].replace('\n', ' '), flush=True)
                time.sleep(2.0 + attempt)
                continue
            print('  SECTION ERROR(launch)', name, err[:200], flush=True)
            report['errors'].append(f'{name}: {err[:200]}')
            break
    save_report()


# ================= DESKTOP =================
def desktop_sections():
    def S01_brand_world(h):
        st = h.state()
        check('brand_ko_name', '모두의메타클럽' in h.text('.brand-text b'), h.text('.brand-text b'))
        check('page_title', h.js('document.title') == '모두의메타클럽 — 3D 온라인 클럽', h.js('document.title'))
        wd = st['banners']
        check('world_features', wd['tiles'] == 120 and wd['lasers'] == 12 and wd['spots'] == 6 and wd['eq'] == 16, json.dumps(wd))
        check('mesh_budget', 500 < st['meshes'] < 1600, st['meshes'])
        check('spawn_no_prompt', st['prompt'] is None, st['prompt'])
        check('fps_sane', st['fps'] > 0, st['fps'])
        h.shot('01_plaza_entrance', 0.6)
        h.tele(0, 27.5, 0, (0, 0.14, 9.5)); h.wait(0.5)
        h.shot('02_plaza_redcarpet', 0.4)
        h.tele(7.5, 31.0, -0.45, (-0.5, 0.16, 10)); h.wait(0.4)
        h.shot('03_plaza_side_palms', 0.4)
    sec('S01_brand_world', S01_brand_world)

    def S02_walk_collide(h):
        h.tele(0, 44, 0)
        st0 = h.state()
        h.page.keyboard.down('ArrowUp')
        t0 = time.time(); stmid = h.state()
        while time.time() - t0 < 8.0:
            stmid = h.state()
            if stmid['z'] < st0['z'] - 1.2 and stmid['avatarState'] == 'walk': break
            time.sleep(0.25)
        h.page.keyboard.up('ArrowUp'); time.sleep(0.3)
        st1 = h.state()
        check('walk_forward', stmid['z'] < st0['z'] - 1.2 and stmid['avatarState'] == 'walk', f"z {st0['z']} -> {st1['z']} state={stmid['avatarState']} fps={stmid['fps']}")
        h.tele(0, 13.4, 0, (0, 0.16, 9.5)); h.wait(0.4)
        h.shot('04_hall_entrance', 0.4)
        # 무대 충돌
        h.tele(0, -20.6, 0, (0, 0.14, 9))
        pr = h.wait_prompt('dj')
        check('prompt_dj', pr == 'dj', h.has_prompt_text() if hasattr(h, 'has_prompt_text') else h.js('window.__club.hasPromptText()'))
        h.page.keyboard.down('ArrowUp'); time.sleep(2.2); h.page.keyboard.up('ArrowUp'); time.sleep(0.2)
        stk = h.state()
        check('stage_collision', stk['z'] > -22.1 and stk['z'] < -20.9, f"z={stk['z']}")
        # 칵테일 바 프롬프트
        h.tele(11.0, -7.2, 0, (-1.2, 0.14, 9))
        pr = h.wait_prompt('bar')
        check('prompt_bar', pr == 'bar', h.js('window.__club.hasPromptText()'))
        h.shot('08_bar', 0.4)
        # VIP 입구 프롬프트
        h.tele(-8.3, -11.5, 0, (1.5, 0.18, 9.5))
        pr = h.wait_prompt('vip')
        check('prompt_vip', pr == 'vip', h.js('window.__club.hasPromptText()'))
        h.shot('10_vip_lounge', 0.4)
        # 포토존 프롬프트
        h.tele(12.5, 12.6, 3.14, (3.14, 0.12, 8.4))
        pr = h.wait_prompt('photo')
        check('prompt_photo', pr == 'photo', h.js('window.__club.hasPromptText()'))
        h.shot('12_photo_zone', 0.4)
        # 소파 앉기 프롬프트
        h.tele(-15.75, -12.3, 1.57)
        pr = h.wait_prompt('sit')
        check('prompt_sit', pr == 'sit', h.js('window.__club.hasPromptText()'))
    sec('S02_walk_collide', S02_walk_collide)

    def S03_dance_actions(h):
        h.tele(0.6, -11.5, 0, (0.6, 0.16, 6.8))
        st0 = h.state()
        h.click('#btnDance1'); h.wait(0.9)
        st = h.state()
        check('dance1_action', st['avatarState'] == 'dance1' and st['vibe'] == st0['vibe'] + 5 and st['danceToday'] == st0['danceToday'] + 1, f"state={st['avatarState']} vibe {st0['vibe']}->{st['vibe']} dance {st0['danceToday']}->{st['danceToday']}")
        h.shot('14_dance1', 0.3)
        h.click('#btnDance1'); h.wait(0.4)
        check('dance1_toggle_off', h.state()['avatarState'] == 'idle', h.state()['avatarState'])
        h.tele(-1.2, -12.0, 0, (-0.5, 0.14, 6.8))
        v0 = h.state()['vibe']
        h.click('#btnDance2'); h.wait(0.8)
        st = h.state()
        check('dance2_action', st['avatarState'] == 'dance2' and st['vibe'] == v0 + 6, f"state={st['avatarState']} vibe {v0}->{st['vibe']}")
        h.shot('15_dance2', 0.25)
        h.tele(1.4, -10.2, 0, (0.4, 0.16, 6.8))
        v0 = h.state()['vibe']
        h.click('#btnDance3'); h.wait(0.9)
        st = h.state()
        check('dance3_action', st['avatarState'] == 'dance3' and st['vibe'] == v0 + 5, f"state={st['avatarState']} vibe {v0}->{st['vibe']}")
        h.shot('16_dance3', 0.25)
        # 이동 시 즉시 복귀
        h.page.keyboard.down('ArrowLeft'); time.sleep(1.2)
        st_d = h.wait_state(lambda s: s['avatarState'] in ('walk', 'idle'), 5.0)
        h.page.keyboard.up('ArrowLeft'); time.sleep(0.3)
        check('move_cancels_dance', st_d['avatarState'] in ('walk', 'idle'), st_d['avatarState'])
        # 건배 모션 (임시)
        h.tele(-0.4, -13.0, 0, (-0.4, 0.15, 6.4))
        v0 = h.state()['vibe']
        h.click('#btnToast'); h.wait(0.7)
        st = h.state()
        check('toast_action', st['avatarState'] == 'toast' and st['vibe'] == v0 + 3, f"state={st['avatarState']} vibe {v0}->{st['vibe']}")
        h.shot('17_toast', 0.2)
        st = h.wait_state(lambda s: s['avatarState'] == 'idle', 7.0)
        check('toast_ends_idle', st['avatarState'] == 'idle', st['avatarState'])
        # 포토존 인증샷
        h.tele(12.5, 12.6, 3.14, (3.14, 0.12, 8.4))
        h.wait_prompt('photo')
        v0 = h.state()['vibe']
        h.jclick('#prompt'); h.wait(0.9)
        st = h.state()
        check('photo_pose', st['avatarState'] == 'pose' and st['vibe'] == v0 + 4, f"state={st['avatarState']} vibe {v0}->{st['vibe']}")
        st = h.wait_state(lambda s: s['avatarState'] == 'idle', 7.0)
        check('pose_ends_idle', st['avatarState'] == 'idle', st['avatarState'])
    sec('S03_dance_actions', S03_dance_actions)

    def S04_sit(h):
        h.tele(-15.75, -12.3, 1.57)
        h.wait_prompt('sit')
        h.jclick('#prompt'); h.wait(0.9)
        st = h.state()
        check('sit_action', st['avatarState'] == 'sit' and st['sitting'] and abs(st['y'] - 0.18) < 0.03, f"state={st['avatarState']} sitting={st['sitting']} y={st['y']}")
        h.js('window.__club.setCam(1.15, 0.16, 6.6)'); h.wait(0.7)
        h.shot('11_vip_sofa', 0.3)
        h.page.keyboard.down('ArrowLeft'); time.sleep(1.2)
        st = h.wait_state(lambda s: (not s['sitting']) and s['avatarState'] in ('walk', 'idle'), 5.0)
        h.page.keyboard.up('ArrowLeft'); time.sleep(0.3)
        check('move_stands_up', (not st['sitting']) and st['avatarState'] in ('walk', 'idle'), f"state={st['avatarState']} sitting={st['sitting']}")
    sec('S04_sit', S04_sit)

    def S05_champagne(h):
        h.tele(0, -12.5, 0, (0, 0.22, 8))
        h.click('#btnChampagne'); h.wait(0.4)
        check('champagne_modal_open', h.state()['modal'] == 'champagneModal', h.state()['modal'])
        h.shot('18_champagne_modal', 0.2)
        h.click('#btnPayChampagne'); h.wait(0.3)
        check('champagne_name_validation', '닉네임' in h.toast() and h.state()['modal'] == 'champagneModal', h.toast())
        h.fill('#champagneName', '원철대표'); h.fill('#champagneMsg', '오늘 밤 다 같이 신나게 놀자!'); h.wait(0.2)
        h.click('#btnPayChampagne'); h.wait(0.4)
        check('champagne_pay_modal', h.state()['modal'] == 'payModal', h.state()['modal'])
        h.shot('19_champagne_pay_modal', 0.15)
        v0 = h.state()['vibe']
        h.jclick('#btnPayConfirm'); h.wait(0.6)
        st = h.state()
        check('champagne_paid', st['champagnes'] == 1 and st['vibe'] == v0 + 25 and st['avatarState'] == 'toast', f"champagnes={st['champagnes']} vibe {v0}->{st['vibe']} state={st['avatarState']}")
        wd = h.wait_banner('champagne')
        check('champagne_effects', wd['rain'] and wd['laserBurst'] and wd.get('activeBanner') == 'champagne', json.dumps(wd))
        h.tele(0, -12.5, 0, (0, 0.17, 11.0)); h.wait(0.45)
        h.shot('20_champagne_burst', 0.15)
        # 새로고침 후 보존
        h.reload()
        st = h.state()
        check('persist_after_reload', st['champagnes'] == 1 and st['vibe'] == v0 + 25 and st['banners']['cheer'] >= 1, f"champagnes={st['champagnes']} vibe={st['vibe']} cheer={st['banners']['cheer']}")
        h.tele(10.2, 7.6, -1.57, (-1.57, 0.1, 10.5)); h.wait(0.5)
        h.shot('25_cheer_board_after', 0.3)
    sec('S05_champagne', S05_champagne)

    def S06_shoutout(h):
        h.tele(0, -12.5, 0, (0, 0.22, 8))
        h.click('#btnShoutout'); h.wait(0.4)
        check('shoutout_modal_open', h.state()['modal'] == 'shoutoutModal', h.state()['modal'])
        h.click('#btnPayShoutout'); h.wait(0.3)
        check('shoutout_name_validation', '닉네임' in h.toast() and h.state()['modal'] == 'shoutoutModal', h.toast())
        h.fill('#shoutoutName', '비트마스터'); h.wait(0.15)
        h.click('#btnPayShoutout'); h.wait(0.3)
        check('shoutout_msg_validation', '메시지' in h.toast() and h.state()['modal'] == 'shoutoutModal', h.toast())
        h.fill('#shoutoutMsg', '다음 곡은 신나는 하우스로 틀어 주세요!'); h.wait(0.2)
        h.shot('21_shoutout_modal', 0.15)
        h.click('#btnPayShoutout'); h.wait(0.4)
        check('shoutout_pay_modal', h.state()['modal'] == 'payModal', h.state()['modal'])
        v0 = h.state()['vibe']
        h.jclick('#btnPayConfirm'); h.wait(0.6)
        wd = h.wait_banner('shoutout')
        st = h.state()
        check('shoutout_paid', st['shoutouts'] == 1 and st['vibe'] == v0 + 20 and wd.get('activeBanner') == 'shoutout', f"shoutouts={st['shoutouts']} vibe {v0}->{st['vibe']} banner={wd.get('activeBanner')}")
        # 춤·음표가 잦아든 뒤 무대 LED 배너를 멈추지 않고 그대로 촬영 (배너 유지 10초)
        h.wait_state(lambda s: s['avatarState'] == 'idle', 8.0)
        h.wait(2.3)
        h.tele(0, -18.0, 0, (0, 0.05, 6.0)); h.wait(0.5)
        h.direct_shot('22_shoutout_led', 0.15)
        h.reload()
        st = h.state()
        check('shoutout_persist', st['shoutouts'] == 1 and st['vibe'] == v0 + 20, f"shoutouts={st['shoutouts']} vibe={st['vibe']}")
    sec('S06_shoutout', S06_shoutout)

    def S07_vip(h):
        h.tele(-7.4, -11.5, 1.57, (1.57, 0.2, 9))
        h.click('#btnVip'); h.wait(0.4)
        check('vip_modal_open', h.state()['modal'] == 'vipModal', h.state()['modal'])
        h.shot('23_vip_modal', 0.2)
        h.fill('#vipCustom', '500'); h.wait(0.15)
        h.click('#btnPayVip'); h.wait(0.3)
        check('vip_amount_validation', '1,000원 이상' in h.toast(), h.toast())
        h.fill('#vipCustom', ''); h.wait(0.1)
        h.jclick("#vipAmountGrid .amount-btn:nth-child(3)"); h.wait(0.25)
        check('vip_total_10000', '10,000' in h.text('#vipTotal'), h.text('#vipTotal'))
        h.fill('#vipName', '원철대표'); h.fill('#vipWish', '우리 팀 오늘 밤 최고!'); h.wait(0.15)
        h.click('#btnPayVip'); h.wait(0.4)
        check('vip_pay_modal', h.state()['modal'] == 'payModal', h.state()['modal'])
        v0 = h.state()['vibe']
        h.jclick('#btnPayConfirm'); h.wait(1.0)
        st = h.state()
        check('vip_paid', st['vips'] == 1 and st['vibe'] == v0 + 30 and st['banners']['vipGlory'] and st['banners']['gold'], f"vips={st['vips']} vibe {v0}->{st['vibe']} {json.dumps(st['banners'])}")
        h.tele(-7.6, -11.5, 1.57, (1.57, 0.16, 10.5)); h.wait(0.5)
        h.shot('24_vip_glory', 0.2)
        h.reload()
        st = h.state()
        check('vip_persist', st['vips'] == 1 and st['banners']['cheer'] >= 1, f"vips={st['vips']} cheer={st['banners']['cheer']}")
    sec('S07_vip', S07_vip)

    def S08_deco_settings(h):
        h.tele(0, 30, 0, (0, 0.2, 7))
        h.click('#btnDeco'); h.wait(0.5)
        check('deco_modal_open', h.state()['modal'] == 'decoModal', h.state()['modal'])
        ds = h.js('window.__club.decoState()')
        check('deco_tabs_options', ds['tabs'] == 5 and ds['options'] == 5, json.dumps(ds))
        h.shot('26_deco_modal', 0.2)
        h.jclick("#decoTabs .deco-tab:nth-child(4)"); h.wait(0.3)
        h.jclick("#decoGrid .deco-opt:nth-child(2)"); h.wait(0.3)
        h.jclick("#decoTabs .deco-tab:nth-child(5)"); h.wait(0.3)
        h.jclick("#decoGrid .deco-opt:nth-child(4)"); h.wait(0.3)
        h.jclick("#decoTabs .deco-tab:nth-child(1)"); h.wait(0.3)
        h.jclick("#decoGrid .deco-opt:nth-child(3)"); h.wait(0.3)
        look = h.state()['look']
        check('deco_look_changed', look['hair'] == 'bob' and look['jacket'] == 'pink' and look['accessory'] == 'glowstick', json.dumps(look))
        h.shot('27_deco_changed', 0.2)
        h.click('#btnDecoDone'); h.wait(0.35)
        check('deco_modal_closed', h.state()['modal'] is None, h.state()['modal'])
        h.tele(0, 30, 0.3, (0.6, 0.14, 5.2)); h.wait(0.6)
        h.shot('28_avatar_new_look', 0.2)
        h.click('#btnProfile'); h.wait(0.45)
        check('settings_open', h.state()['modal'] == 'settingsModal', h.state()['modal'])
        stats = h.text('#settingsStats')
        check('settings_stats', '바이브' in stats and '샴페인' in stats, stats[:80])
        h.fill('#settingsName', '클럽의밤')
        h.click('#btnSettingsSave'); h.wait(0.35)
        check('settings_save', h.state()['modal'] is None, h.state()['modal'])
        saved = h.js("JSON.parse(localStorage.getItem('onlineClub.save.v1') || '{}').name")
        check('settings_name_saved', saved == '클럽의밤', saved)
    sec('S08_deco_settings', S08_deco_settings)

    def S09_chat(h):
        h.click('#btnChat'); h.wait(0.45)
        check('chat_open', h.state()['modal'] == 'chatModal', h.state()['modal'])
        m0 = h.js('window.__club.chatMessages()')
        h.fill('#chatInput', '오늘 클럽 분위기 최고예요!')
        h.jclick('#btnChatSend'); h.wait(0.6)
        m1 = h.js('window.__club.chatMessages()')
        check('chat_send', m1 == m0 + 1, f'{m0}->{m1}')
        h.wait(3.4)
        m2 = h.js('window.__club.chatMessages()')
        check('chat_bot_reply', m2 >= m1 + 1, f'{m1}->{m2}')
        h.shot('30_chat', 0.2)
        h.jclick('#chatModal .sheet-x'); h.wait(0.3)
        check('chat_close', h.state()['modal'] is None, h.state()['modal'])
    sec('S09_chat', S09_chat)

    def S10_audio_track(h):
        h.click('#btnDance1'); h.wait(0.5)
        a0 = h.state()['audio']
        h.wait(1.1)
        a1 = h.state()['audio']
        check('audio_running', a1['state'] == 'running' and a1['stepsPlayed'] > a0['stepsPlayed'] - 1 and a1['stepsPlayed'] > 0, f"state={a1['state']} steps {a0['stepsPlayed']}->{a1['stepsPlayed']} level={a1['level']}")
        lvl = 0
        for _ in range(10):
            lvl = max(lvl, h.state()['audio']['level']); time.sleep(0.22)
        check('audio_level', lvl > 0.002, lvl)
        h.click('#btnTrack'); h.wait(0.4)
        a2 = h.state()['audio']
        check('track_next_1', a2['trackIndex'] == 1 and a2['bpm'] == 108, f"track={a2['trackIndex']} bpm={a2['bpm']}")
        h.click('#btnTrack'); h.wait(0.4)
        a3 = h.state()['audio']
        check('track_next_2', a3['trackIndex'] == 2 and a3['bpm'] == 128, f"track={a3['trackIndex']} bpm={a3['bpm']}")
        h.click('#btnSound'); h.wait(0.3)
        check('sound_toggle_off', h.state()['audio']['enabled'] is False, h.state()['audio']['enabled'])
        h.click('#btnSound'); h.wait(0.3)
        check('sound_toggle_on', h.state()['audio']['enabled'] is True, h.state()['audio']['enabled'])
        h.tele(0, -8.0, 0, (0, 0.1, 10.5)); h.wait(0.5)
        h.shot('32_english_stage', 0.2)
    sec('S10_audio_track', S10_audio_track)

    def S11_english(h):
        h.click('#btnLang'); h.wait(1.6)
        check('locale_en', h.state()['locale'] == 'en', h.state()['locale'])
        check('brand_en_name', 'Everyone’s Meta Club' in h.text('.brand-text b'), h.text('.brand-text b'))
        check('title_en', 'Everyone’s Meta Club' in h.js('document.title'), h.js('document.title'))
        h.tele(0, 27.5, 0, (0, 0.14, 9.5)); h.wait(0.6)
        h.shot('31_english_plaza', 0.2)
        h.tele(11.0, -7.2, 0, (-1.2, 0.14, 9))
        pr = h.wait_prompt('bar')
        ptxt = h.js('window.__club.hasPromptText()')
        check('prompt_en_text', pr == 'bar' and 'Cocktail bar' in ptxt, ptxt)
        h.click('#btnLang'); h.wait(0.6)
        check('locale_back_ko', h.state()['locale'] == 'ko', h.state()['locale'])
    sec('S11_english', S11_english)


# ================= MOBILE =================
def mobile_sections():
    def hud_geometry(h):
        return h.js('''() => {
          const q = (s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
          const els = {};
          ['.brand', '.pill--vibe', '.pill--dance', '#btnSound', '#btnTrack', '#btnLang', '#btnDeco', '#btnChat', '#btnProfile', '#joystick', '#actions', '#prompt'].forEach((s) => { els[s] = q(s); });
          return els;
        }''')

    def overlap(a, b):
        if not a or not b: return False
        return not (a['r'] <= b['l'] or b['r'] <= a['l'] or a['b'] <= b['t'] or b['b'] <= a['t'])

    def M01_mobile_start(h):
        h.shot('m01_mobile_start', 0.8)
        m = hud_geometry(h)
        W, Hh = 390, 844
        row1 = ['.brand', '.pill--vibe', '.pill--dance']
        row2 = ['#btnSound', '#btnTrack', '#btnLang', '#btnDeco', '#btnChat', '#btnProfile']
        probs = []
        for k, v in m.items():
            if v is None or k == '#prompt': continue
            if v['l'] < -0.5 or v['r'] > W + 0.5 or v['t'] < -0.5 or v['b'] > Hh + 0.5: probs.append(f'{k} out {v}')
        for i in range(len(row1)):
            for j in range(i + 1, len(row1)):
                if overlap(m[row1[i]], m[row1[j]]): probs.append(f'overlap {row1[i]}~{row1[j]}')
        for i in range(len(row2)):
            for j in range(i + 1, len(row2)):
                if overlap(m[row2[i]], m[row2[j]]): probs.append(f'overlap {row2[i]}~{row2[j]}')
        r1b = max(m[k]['b'] for k in row1 if m[k])
        r2t = min(m[k]['t'] for k in row2 if m[k])
        if r1b > r2t + 0.5: probs.append(f'row1 bottom {r1b:.1f} > row2 top {r2t:.1f}')
        if overlap(m['#joystick'], m['#actions']): probs.append('joystick overlaps actions')
        check('mobile_390_no_hud_overlap', len(probs) == 0, '; '.join(probs) or json.dumps({k: [round(v['l']), round(v['r']), round(v['t']), round(v['b'])] for k, v in m.items() if v}))
        check('mobile_actions_in_view', m['#actions']['b'] <= Hh and m['#joystick']['b'] <= Hh, f"actions b={m['#actions']['b']} joy b={m['#joystick']['b']}")
    sec('M01_mobile_start', M01_mobile_start, 'mobile')

    def M02_mobile_play(h):
        h.tele(0, 13.4, 0, (0, 0.16, 9.5)); h.wait(0.6)
        h.shot('m02_mobile_hall', 0.3)
        h.tele(0, -10.5, 0, (0, 0.18, 8))
        h.click('#btnDance2'); h.wait(0.85)
        check('mobile_dance2', h.state()['avatarState'] == 'dance2', h.state()['avatarState'])
        h.shot('m03_mobile_dance', 0.2)
        # 프롬프트·버튼 겹침 없음 확인 (DJ 앞)
        h.tele(0, -20.6, 0, (0, 0.14, 9)); h.wait_prompt('dj')
        m = hud_geometry(h)
        check('mobile_prompt_no_overlap', m['#prompt'] is not None and not overlap(m['#prompt'], m['#actions']) and not overlap(m['#prompt'], m['#joystick']) and m['#prompt']['l'] >= -0.5 and m['#prompt']['r'] <= 390.5, json.dumps(m['#prompt']))
        h.tele(0, -14.5, 0, (0, 0.1, 9)); h.wait(0.5)
        h.shot('m04_mobile_stage', 0.25)
    sec('M02_mobile_play', M02_mobile_play, 'mobile')

    def M03_mobile_modals(h):
        def fits(sel):
            return h.js(f'''() => {{ const s = document.querySelector('{sel}'); const r = s.getBoundingClientRect(); return {{ t: Math.round(r.top), b: Math.round(r.bottom), vh: innerHeight }}; }}''')
        h.tele(0, -10.5, 0, (0, 0.18, 8))
        h.click('#btnChampagne'); h.wait(0.5)
        f = fits('#champagneModal .sheet')
        check('mobile_champagne_sheet_fits', f['b'] <= f['vh'] + 1 and f['t'] >= 0, json.dumps(f))
        h.shot('m05_mobile_champagne_modal', 0.15)
        h.jclick('#champagneModal .sheet-x'); h.wait(0.3)
        h.click('#btnDeco'); h.wait(0.5)
        h.shot('m06_mobile_deco_modal', 0.15)
        h.jclick('#decoModal .sheet-x'); h.wait(0.3)
        h.click('#btnChat'); h.wait(0.5)
        h.shot('m07_mobile_chat_modal', 0.15)
        h.jclick('#chatModal .sheet-x'); h.wait(0.3)
        h.click('#btnVip'); h.wait(0.5)
        f = fits('#vipModal .sheet')
        check('mobile_vip_sheet_fits', f['b'] <= f['vh'] + 1 and f['t'] >= 0, json.dumps(f))
        h.shot('m08_mobile_vip_modal', 0.15)
        h.jclick('#vipModal .sheet-x'); h.wait(0.3)
        check('mobile_modals_close', h.state()['modal'] is None, h.state()['modal'])
    sec('M03_mobile_modals', M03_mobile_modals, 'mobile')

    def M04_mobile_scenes(h):
        h.tele(-7.4, -11.5, 1.57, (1.57, 0.2, 9.5)); h.wait(0.6)
        h.shot('m09_mobile_vip_lounge', 0.3)
        h.tele(9.4, -7.2, -1.57, (-1.57, 0.14, 8.6))
        pr = h.wait_prompt('bar')
        check('mobile_prompt_bar', pr == 'bar', h.js('window.__club.hasPromptText()'))
        h.shot('m10_mobile_bar', 0.3)
        # 모바일 샴페인 결제 흐름 (터치)
        h.jclick('#prompt'); h.wait(0.5)
        check('mobile_prompt_opens_modal', h.state()['modal'] == 'champagneModal', h.state()['modal'])
        h.fill('#champagneName', '모바일클러버')
        h.jclick('#btnPayChampagne'); h.wait(0.4)
        h.jclick('#btnPayConfirm'); h.wait(0.6)
        st = h.state()
        check('mobile_champagne_paid', st['champagnes'] == 1 and st['banners']['rain'], f"champagnes={st['champagnes']} rain={st['banners']['rain']}")
    sec('M04_mobile_scenes', M04_mobile_scenes, 'mobile')


with sync_playwright() as p:
    _pw = p
    desktop_sections()
    mobile_sections()

with open(REPORT_PATH, 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=1)
fails = [c for c in report['checks'] if not c['ok']]
print('\n==== SUMMARY: checks', len(report['checks']), 'pass', len(report['checks']) - len(fails), 'fail', len(fails))
for c in fails: print('  FAIL:', c['name'], '-', c['detail'][:160])
print('errors', report['errors'][:10])
print('console', report['console'][:10])
print('shots', len(report['shots']))
