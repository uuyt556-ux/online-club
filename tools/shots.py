"""모두의메타클럽 — 최종 스크린샷 촬영 (브라우저 재사용 + 크래시 시 자동 재시도)
usage: python3 tools/shots.py <BASE_URL> <OUT_DIR> [names...]
"""
import sys, time, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8093/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/club_shots'
ONLY = [s.strip() for s in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if s.strip()]
os.makedirs(OUT, exist_ok=True)

UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'
LAUNCH = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist', '--renderer-process-limit=1', '--num-raster-threads=1', '--no-zygote', '--disable-features=AudioServiceOutOfProcess', '--in-process-gpu']
LAUNCH_ALT = LAUNCH + ['--single-process']


class H:
    def __init__(self, page):
        self.page = page
    def js(self, code):
        return self.page.evaluate(code)
    def wait(self, s):
        time.sleep(s)
    def tele(self, x, z, yaw=0, cam=(0, 0.22, 9)):
        self.js(f"window.__club.teleport({x}, {z}, {yaw}); window.__club.setCam({cam[0]}, {cam[1]}, {cam[2]})")
        time.sleep(0.5)
    def click(self, sel):
        try:
            self.page.click(sel, timeout=6000)
        except Exception:
            self.js(f"document.querySelector('{sel}').click()")
        time.sleep(0.3)
    def fill(self, sel, val):
        self.page.fill(sel, val); time.sleep(0.12)
    def wait_banner(self, mode='', timeout=9.0):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                b = self.js('window.__club.state().banners')
                if (mode and b.get('activeBanner') == mode) or (not mode and b.get('activeBanner')): return b
            except Exception: pass
            time.sleep(0.25)
        return self.js('window.__club.state().banners')
    def wait_state(self, pred, timeout=8.0):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                st = self.js('window.__club.state()')
                if pred(st): return True
            except Exception: pass
            time.sleep(0.2)
        return False


SHOTS = [
    ('01_plaza_entrance', 'desk', "h.wait(0.9)"),
    ('02_plaza_redcarpet', 'desk', "h.tele(0, 27.5, 0, (0, 0.14, 9.5)); h.wait(0.7)"),
    ('03_plaza_side_palms', 'desk', "h.tele(7.5, 31.0, -0.45, (-0.5, 0.16, 10)); h.wait(0.7)"),
    ('04_hall_entrance', 'desk', "h.tele(0, 13.4, 0, (0, 0.16, 9.5)); h.wait(0.7)"),
    ('05_dance_floor_wide', 'desk', "h.tele(0, -1.0, 0, (0, 0.2, 11.5)); h.wait(0.8)"),
    ('06_stage_dj', 'desk', "h.tele(0, -16.8, 0, (0, 0.08, 8.6)); h.wait(0.8)"),
    ('07_stage_mid', 'desk', "h.tele(0, -11.0, 0, (0.05, 0.14, 11)); h.wait(0.8)"),
    ('08_bar', 'desk', "h.tele(9.4, -7.2, -1.57, (-1.57, 0.14, 8.6)); h.wait(0.8)"),
    ('09_bar_wide', 'desk', "h.tele(6.0, -7.0, -1.0, (-1.0, 0.2, 11)); h.wait(0.8)"),
    ('10_vip_lounge', 'desk', "h.tele(-7.4, -11.5, 1.57, (1.57, 0.2, 9.5)); h.wait(0.8)"),
    ('11_vip_sofa', 'desk', "h.tele(-15.7, -12.3, 1.57, (1.2, 0.18, 6.4)); h.wait(1.1); h.js(\"document.getElementById('prompt').click()\"); h.wait(1.0)"),
    ('12_photo_zone', 'desk', "h.tele(12.5, 12.0, 3.14, (3.14, 0.12, 8.4)); h.wait(0.8)"),
    ('13_cheer_board', 'desk', "h.tele(10.2, 7.6, -1.57, (-1.57, 0.1, 10.5)); h.wait(0.8)"),
    ('14_dance1', 'desk', "h.tele(0.6, -11.5, 0, (0.6, 0.16, 6.8)); h.click('#btnDance1'); h.wait(1.1)"),
    ('15_dance2', 'desk', "h.tele(-1.2, -12.0, 0, (-0.5, 0.14, 6.8)); h.click('#btnDance2'); h.wait(0.85)"),
    ('16_dance3', 'desk', "h.tele(1.4, -10.2, 0, (0.4, 0.16, 6.8)); h.click('#btnDance3'); h.wait(0.95)"),
    ('17_toast', 'desk', "h.tele(-0.4, -13.0, 0, (-0.4, 0.15, 6.4)); h.click('#btnToast'); h.wait(0.8)"),
    ('18_champagne_modal', 'desk', "h.tele(0, -12.5, 0, (0, 0.22, 8)); h.click('#btnChampagne'); h.wait(0.5)"),
    ('19_champagne_pay_modal', 'desk', "h.tele(0, -12.5, 0, (0, 0.22, 8)); h.click('#btnChampagne'); h.wait(0.4); h.fill('#champagneName', '원철대표'); h.fill('#champagneMsg', '오늘 밤 다 같이 신나게 놀자!'); h.click('#btnPayChampagne'); h.wait(0.45)"),
    ('20_champagne_burst', 'desk', "h.tele(0, -12.5, 0, (0, 0.17, 11.0)); h.wait(0.4); h.click('#btnChampagne'); h.wait(0.3); h.fill('#champagneName', '원철대표'); h.fill('#champagneMsg', '오늘 밤 다 같이 신나게 놀자!'); h.click('#btnPayChampagne'); h.wait(0.35); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait_banner('champagne'); h.wait(0.4)"),
    ('21_shoutout_modal', 'desk', "h.tele(0, -12.5, 0, (0, 0.22, 8)); h.click('#btnShoutout'); h.wait(0.4); h.fill('#shoutoutName', '비트마스터'); h.fill('#shoutoutMsg', '다음 곡은 신나는 하우스로 틀어 주세요!'); h.wait(0.3)"),
    ('22_shoutout_led', 'desk', "h.tele(0, -17.6, 0, (0, 0.06, 6.6)); h.wait(0.4); h.click('#btnShoutout'); h.wait(0.3); h.fill('#shoutoutName', '비트마스터'); h.fill('#shoutoutMsg', '다음 곡은 신나는 하우스로 틀어 주세요!'); h.click('#btnPayShoutout'); h.wait(0.35); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait_banner('shoutout'); h.wait(0.35)"),
    ('23_vip_modal', 'desk', "h.tele(-7.4, -11.5, 1.57, (1.57, 0.2, 9)); h.click('#btnVip'); h.wait(0.5)"),
    ('24_vip_glory', 'desk', "h.tele(-7.6, -11.5, 1.57, (1.57, 0.16, 10.5)); h.wait(0.4); h.click('#btnVip'); h.wait(0.3); h.js(\"document.querySelectorAll('#vipAmountGrid .amount-btn')[2].click()\"); h.fill('#vipName', '원철대표'); h.fill('#vipWish', '우리 팀 오늘 밤 최고!'); h.click('#btnPayVip'); h.wait(0.35); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait_banner('champagne'); h.wait(0.5)"),
    ('25_cheer_board_after', 'desk', "h.tele(10.2, 7.6, -1.57, (-1.57, 0.1, 10.5)); h.wait(0.4); h.click('#btnChampagne'); h.wait(0.3); h.fill('#champagneName', '원철대표'); h.fill('#champagneMsg', '오늘 밤 다 같이 신나게 놀자!'); h.click('#btnPayChampagne'); h.wait(0.3); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait_banner('champagne'); h.wait(0.8)"),
    ('26_deco_modal', 'desk', "h.tele(0, 30, 0, (0, 0.2, 7)); h.click('#btnDeco'); h.wait(0.6)"),
    ('27_deco_accessory', 'desk', "h.tele(0, 30, 0, (0, 0.2, 6)); h.click('#btnDeco'); h.wait(0.4); h.js(\"document.querySelectorAll('#decoTabs .deco-tab')[4].click()\"); h.wait(0.4); h.js(\"document.querySelectorAll('#decoGrid .deco-opt')[3].click()\"); h.wait(0.5)"),
    ('28_avatar_new_look', 'desk', "h.tele(0, 30, 0.3, (0.6, 0.14, 5.2)); h.click('#btnDeco'); h.wait(0.4); h.js(\"document.querySelectorAll('#decoTabs .deco-tab')[3].click()\"); h.wait(0.35); h.js(\"document.querySelectorAll('#decoGrid .deco-opt')[1].click()\"); h.wait(0.35); h.js(\"document.querySelectorAll('#decoTabs .deco-tab')[4].click()\"); h.wait(0.35); h.js(\"document.querySelectorAll('#decoGrid .deco-opt')[4].click()\"); h.wait(0.35); h.js(\"document.querySelectorAll('#decoTabs .deco-tab')[0].click()\"); h.wait(0.3); h.js(\"document.querySelectorAll('#decoGrid .deco-opt')[2].click()\"); h.wait(0.4); h.js(\"document.getElementById('btnDecoDone').click()\"); h.wait(0.8)"),
    ('29_settings', 'desk', "h.tele(0, 30, 0, (0, 0.2, 7)); h.click('#btnProfile'); h.wait(0.5)"),
    ('30_chat', 'desk', "h.tele(0, 30, 0, (0, 0.2, 7)); h.click('#btnChat'); h.wait(0.5); h.fill('#chatInput', '오늘 클럽 분위기 최고예요!'); h.js(\"document.getElementById('btnChatSend').click()\"); h.wait(1.9)"),
    ('31_english_plaza', 'desk', "h.click('#btnLang'); h.wait(2.5); h.tele(0, 27.5, 0, (0, 0.14, 9.5)); h.wait(0.7)"),
    ('32_english_stage', 'desk', "h.click('#btnLang'); h.wait(2.5); h.tele(0, -8.0, 0, (0, 0.1, 10.5)); h.click('#btnTrack'); h.wait(1.3)"),
    ('05_dance_floor_wide', 'desk', "h.tele(0, -1.0, 0, (0, 0.2, 11.5)); h.wait(0.8)"),
    ('06_stage_dj', 'desk', "h.tele(0, -15.2, 0, (0, 0.08, 8.0)); h.wait(0.8)"),
    ('07_stage_mid', 'desk', "h.tele(0, -11.0, 0, (0.05, 0.14, 11)); h.wait(0.8)"),
    ('09_bar_wide', 'desk', "h.tele(6.0, -7.0, -1.0, (-1.0, 0.2, 11)); h.wait(0.8)"),
    ('13_cheer_board', 'desk', "h.tele(10.2, 7.6, -1.57, (-1.57, 0.1, 10.5)); h.wait(0.8)"),
    ('29_settings', 'desk', "h.tele(0, 30, 0, (0, 0.2, 7)); h.click('#btnProfile'); h.wait(0.5)"),
    ('m01_mobile_start', 'mob', "h.wait(0.9)"),
    ('m02_mobile_hall', 'mob', "h.tele(0, 13.4, 0, (0, 0.16, 9.5)); h.wait(0.7)"),
    ('m03_mobile_dance', 'mob', "h.tele(0, -10.5, 0, (0, 0.18, 8)); h.click('#btnDance2'); h.wait(0.9)"),
    ('m04_mobile_stage', 'mob', "h.tele(0, -14.5, 0, (0, 0.1, 9)); h.wait(0.8)"),
    ('m05_mobile_champagne_modal', 'mob', "h.tele(0, -10.5, 0, (0, 0.18, 8)); h.click('#btnChampagne'); h.wait(0.5)"),
    ('m06_mobile_deco_modal', 'mob', "h.tele(0, -10.5, 0, (0, 0.18, 8)); h.click('#btnDeco'); h.wait(0.6)"),
    ('m07_mobile_chat_modal', 'mob', "h.tele(0, -10.5, 0, (0, 0.18, 8)); h.click('#btnChat'); h.wait(0.6)"),
    ('m08_mobile_vip_modal', 'mob', "h.tele(0, -10.5, 0, (0, 0.18, 8)); h.click('#btnVip'); h.wait(0.6)"),
    ('m09_mobile_vip_lounge', 'mob', "h.tele(-7.4, -11.5, 1.57, (1.57, 0.2, 9.5)); h.wait(0.8)"),
    ('m10_mobile_bar', 'mob', "h.tele(9.4, -7.2, -1.57, (-1.57, 0.14, 8.6)); h.wait(0.8)"),
]


class Runner:
    def __init__(self, pw):
        self.pw = pw
        self.browser = None

    def ensure(self):
        for attempt in range(10):
            if self.browser:
                try:
                    if self.browser.is_connected():
                        return True
                except Exception:
                    pass
                try: self.browser.close()
                except Exception: pass
                self.browser = None
            try:
                try:
                    load = float(open('/proc/loadavg').read().split()[0])
                except Exception:
                    load = 0.0
                use_alt = (attempt < 7) if load > 5.0 else (attempt >= 7)
                self.browser = self.pw.chromium.launch(headless=True, args=(LAUNCH_ALT if use_alt else LAUNCH))
                return True
            except Exception as e:
                print('  launch retry', attempt, str(e)[:70].replace('\n', ' '), flush=True)
                time.sleep(1.2 + (attempt % 4) * 0.8)
        return False

    def shot(self, name, mode, body):
        for attempt in range(4):
            if not self.ensure():
                time.sleep(2.0); continue
            ctx = None
            try:
                if mode == 'mob':
                    ctx = self.browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ko-KR', user_agent=UA_MOB)
                else:
                    ctx = self.browser.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1, locale='ko-KR', user_agent=UA_DESK)
                page = ctx.new_page()
                page.add_init_script('window.__holdQuality = true;')
                page.goto(BASE, wait_until='load', timeout=90000)
                page.wait_for_function('window.__club && window.__club.ready === true', timeout=70000)
                time.sleep(1.2)
                h = H(page)
                exec(body, {'h': h, 'time': time})
                page.screenshot(path=os.path.join(OUT, name + '.png'), timeout=60000)
                ctx.close()
                return True
            except Exception as e:
                msg = str(e)[:110].replace('\n', ' ')
                print('  shot retry', name, attempt, msg, flush=True)
                try:
                    if ctx: ctx.close()
                except Exception: pass
                try:
                    if not self.browser.is_connected(): self.browser = None
                except Exception:
                    self.browser = None
                if 'Target' in msg or 'closed' in msg or 'crash' in msg or 'ERR_ABORTED' in msg:
                    try: self.browser.close()
                    except Exception: pass
                    self.browser = None
                time.sleep(1.2 + attempt * 0.8)
        return False


with sync_playwright() as pw:
    r = Runner(pw)
    for (name, mode, body) in SHOTS:
        if ONLY and not any(name == o or o in name for o in ONLY):
            continue
        ok = r.shot(name, mode, body)
        print(('OK  ' if ok else 'FAIL'), name, flush=True)
    try:
        if r.browser: r.browser.close()
    except Exception:
        pass
print('done')
