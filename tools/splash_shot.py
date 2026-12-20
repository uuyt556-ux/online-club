"""모두의메타클럽 — 스플래시 스크린 캡처 (KO/EN · 데스크톱/모바일)
usage: python3 tools/splash_shot.py <BASE_URL> <OUT_DIR>
"""
import sys, time, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'https://woncheollab.com/online-club/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/deliverables/online-club-v100'
os.makedirs(OUT, exist_ok=True)

UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'
LAUNCH = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist',
          '--renderer-process-limit=1', '--num-raster-threads=1', '--no-zygote', '--disable-features=AudioServiceOutOfProcess', '--in-process-gpu']
LAUNCH_ALT = LAUNCH + ['--single-process']


def show_splash(page):
    page.evaluate("""() => {
      const sp = document.getElementById('splash');
      sp.style.transition = 'none';
      sp.hidden = false;
      sp.classList.remove('is-hide');
    }""")
    time.sleep(0.4)


with sync_playwright() as pw:
    for (name, w, h, dsf, mob, lang) in [
        ('00_splash_desktop_ko', 1280, 800, 1, False, 'ko'),
        ('00_splash_desktop_en', 1280, 800, 1, False, 'en'),
        ('m00_splash_mobile_ko', 390, 844, 2, True, 'ko'),
        ('m00_splash_mobile_en', 390, 844, 2, True, 'en'),
    ]:
        ok = False
        for attempt in range(10):
            b = None
            try:
                b = pw.chromium.launch(headless=True, args=(LAUNCH_ALT if attempt >= 6 else LAUNCH))
                if mob:
                    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, is_mobile=True, has_touch=True, locale=('ko-KR' if lang == 'ko' else 'en-US'), user_agent=UA_MOB)
                else:
                    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, locale=('ko-KR' if lang == 'ko' else 'en-US'), user_agent=UA_DESK)
                page = ctx.new_page()
                page.add_init_script(f"try {{ localStorage.setItem('onlineClub.lang', '{lang}'); }} catch (e) {{}}")
                page.goto(BASE, wait_until='load', timeout=90000)
                page.wait_for_function('window.__club && window.__club.ready === true', timeout=70000)
                time.sleep(0.8)
                show_splash(page)
                brand = page.inner_text('.splash-brand')
                page.screenshot(path=os.path.join(OUT, name + '.png'), timeout=60000)
                print('OK  ', name, '| splash-brand:', brand, flush=True)
                b.close()
                ok = True
                break
            except Exception as e:
                print('  retry', name, attempt, str(e)[:90].replace('\n', ' '), flush=True)
                try:
                    if b: b.close()
                except Exception:
                    pass
                time.sleep(1.5)
        if not ok:
            print('FAIL', name)
print('done')
