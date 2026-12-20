from PIL import Image, ImageDraw, ImageFilter
import math, os, random

OUT = os.path.join(os.path.dirname(__file__), 'icons')
os.makedirs(OUT, exist_ok=True)


def render(size=512, maskable=False):
    S = 1024
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # background gradient (deep purple -> magenta bottom)
    for y in range(S):
        t = y / S
        r = int(20 + (90 - 20) * t)
        g = int(4 + (10 - 4) * t)
        b = int(52 + (110 - 52) * t)
        d.line([(0, y), (S, y)], fill=(r, g, b, 255))

    # neon glow blobs
    for (cx, cy, rad, col) in [(S * 0.22, S * 0.26, S * 0.34, (255, 46, 138, 120)),
                               (S * 0.80, S * 0.30, S * 0.30, (52, 230, 255, 105)),
                               (S * 0.50, S * 0.86, S * 0.36, (150, 70, 255, 110))]:
        glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=col)
        glow = glow.filter(ImageFilter.GaussianBlur(70))
        img.alpha_composite(glow)
    d = ImageDraw.Draw(img)

    cx, cy = S / 2, S * 0.49
    R = S * 0.29

    # neon ring behind ball
    ring = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse([cx - R * 1.5, cy - R * 1.5, cx + R * 1.5, cy + R * 1.5], outline=(255, 74, 170, 255), width=int(S * 0.032))
    ring = ring.filter(ImageFilter.GaussianBlur(8))
    img.alpha_composite(ring)
    d = ImageDraw.Draw(img)
    d.ellipse([cx - R * 1.5, cy - R * 1.5, cx + R * 1.5, cy + R * 1.5], outline=(255, 150, 210, 255), width=int(S * 0.016))

    # light rays from the ball
    rays = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ry = ImageDraw.Draw(rays)
    for i in range(12):
        a = i * math.pi / 6 + 0.18
        x1, y1 = cx + math.cos(a) * R * 1.15, cy + math.sin(a) * R * 1.15
        x2, y2 = cx + math.cos(a) * R * 2.3, cy + math.sin(a) * R * 2.3
        ry.line([(x1, y1), (x2, y2)], fill=(120, 240, 255, 130), width=int(S * 0.014))
    rays = rays.filter(ImageFilter.GaussianBlur(10))
    img.alpha_composite(rays)
    d = ImageDraw.Draw(img)

    # mirror ball (silver sphere)
    ball = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(ball)
    for y in range(int(cy - R), int(cy + R) + 1):
        t = (y - (cy - R)) / (2 * R)
        shade = int(80 + 150 * math.sin(math.pi * (0.15 + 0.75 * (1 - t))))
        bd.line([(cx - R, y), (cx + R, y)], fill=(min(255, shade + 30), min(255, shade + 20), min(255, shade + 60), 255))
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
    img.paste(ball, (0, 0), mask)
    d = ImageDraw.Draw(img)
    # grid of mirror tiles
    rnd = random.Random(5)
    tiles = []
    step = R * 0.34
    rows = int(2 * R / step) + 1
    for r in range(-rows, rows + 1):
        for c in range(-rows, rows + 1):
            px = cx + c * step + (step * 0.5 if r % 2 else 0)
            py = cy + r * step * 0.86
            if (px - cx) ** 2 + (py - cy) ** 2 > (R * 0.93) ** 2:
                continue
            tone = rnd.random()
            if tone > 0.72:
                col = (255, 255, 255, 235)
            elif tone > 0.5:
                col = (190, 245, 255, 235)
            elif tone > 0.28:
                col = (225, 215, 255, 230)
            else:
                col = (150, 140, 205, 225)
            tiles.append((px, py, col))
    for (px, py, col) in tiles:
        hw, hh = step * 0.40, step * 0.34
        d.rectangle([px - hw, py - hh, px + hw, py + hh], fill=col, outline=(40, 30, 80, 255))

    # sparkles
    sp = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sp)
    for (px, py, rr) in [(S * 0.16, S * 0.20, S * 0.035), (S * 0.84, S * 0.16, S * 0.028),
                         (S * 0.86, S * 0.78, S * 0.030), (S * 0.12, S * 0.74, S * 0.024)]:
        sd.line([(px - rr, py), (px + rr, py)], fill=(255, 255, 255, 240), width=int(S * 0.012))
        sd.line([(px, py - rr), (px, py + rr)], fill=(255, 255, 255, 240), width=int(S * 0.012))
        sd.ellipse([px - rr * 0.35, py - rr * 0.35, px + rr * 0.35, py + rr * 0.35], fill=(255, 255, 255, 255))
    img.alpha_composite(sp)

    # hanger rod
    d = ImageDraw.Draw(img)
    d.rectangle([cx - S * 0.012, S * 0.02, cx + S * 0.012, cy - R], fill=(220, 225, 255, 255))

    # floor neon line
    d.rounded_rectangle([S * 0.18, S * 0.905, S * 0.82, S * 0.935], radius=S * 0.015, fill=(52, 230, 255, 255))
    d.rounded_rectangle([S * 0.26, S * 0.945, S * 0.74, S * 0.962], radius=S * 0.008, fill=(255, 46, 138, 255))

    if not maskable:
        mask = Image.new('L', (S, S), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, S, S], radius=S * 0.22, fill=255)
        img.putalpha(mask)
    else:
        inner = img.resize((int(S * 0.84), int(S * 0.84)), Image.LANCZOS)
        bg = Image.new('RGBA', (S, S), (20, 4, 52, 255))
        bd = ImageDraw.Draw(bg)
        for y in range(S):
            t = y / S
            r = int(20 + (90 - 20) * t); g = int(4 + (10 - 4) * t); b = int(52 + (110 - 52) * t)
            bd.line([(0, y), (S, y)], fill=(r, g, b, 255))
        bg.alpha_composite(inner, (int(S * 0.08), int(S * 0.08)))
        img = bg
    return img.resize((size, size), Image.LANCZOS)


render(512).save(os.path.join(OUT, 'icon-512.png'))
render(192).save(os.path.join(OUT, 'icon-192.png'))
render(180).save(os.path.join(OUT, 'apple-touch-icon.png'))
render(32).save(os.path.join(OUT, 'favicon-32.png'))
render(512, maskable=True).save(os.path.join(OUT, 'icon-maskable-512.png'))
print('icons written:', sorted(os.listdir(OUT)))
