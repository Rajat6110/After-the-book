"""Render the AfterTheBook intro film.

A lamp warms up over an open book, three pages turn, the camera eases back
and the title settles in above the book with the tagline.

Usage:
    python3 scripts/intro/render_intro.py --fonts DIR --out public/intro [--orientation landscape|portrait]

DIR must hold Fraunces.ttf and Fraunces-Italic.ttf (the variable fonts from
Google Fonts) and Inter-Medium.otf. Needs Pillow, numpy and ffmpeg.
Writes intro-<orientation>.mp4 (H.264), intro-<orientation>.webm (VP9)
and intro-<orientation>.jpg (the last frame, used as the still image).
"""

from __future__ import annotations

import argparse
import math
import os
import subprocess
from dataclasses import dataclass
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FPS = 30
DURATION = 10.0
FRAMES = int(FPS * DURATION)

BG = np.array([20, 18, 15], dtype=np.float32)
LAMP = np.array([255, 205, 150], dtype=np.float32)
PAPER = (241, 234, 219)
PAPER_SHADE = (222, 212, 192)
BOARD = (45, 58, 46)
BOARD_EDGE = (35, 45, 36)
GILT = (176, 146, 92)
INK_LINE = (128, 116, 98)
TITLE = (245, 241, 232)
TAGLINE = (214, 205, 188)
KICKER = (168, 156, 136)


# ---------------------------------------------------------------- easing ---

def clamp(x: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, x))


def ease_in_out(x: float) -> float:
    x = clamp(x)
    return 4 * x * x * x if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out(x: float) -> float:
    x = clamp(x)
    return 1 - (1 - x) ** 3


def progress(t: float, start: float, length: float) -> float:
    return clamp((t - start) / length)


def lerp(a: float, b: float, x: float) -> float:
    return a + (b - a) * x


# ---------------------------------------------------------------- layout ---

@dataclass
class Layout:
    w: int
    h: int
    title_size: int
    tagline_size: int
    kicker_size: int
    title_y: float
    page_w: float
    page_h: float
    book_y_start: float
    book_y_end: float
    book_scale_start: float
    book_scale_end: float


LAYOUTS = {
    "landscape": Layout(1920, 1080, 156, 46, 19, 0.255, 300, 390, 0.50, 0.735, 1.12, 0.86),
    "portrait": Layout(1080, 1920, 138, 42, 18, 0.285, 275, 360, 0.50, 0.70, 1.15, 0.92),
}


# ------------------------------------------------------------------ text ---

def fraunces(path: str, size: int, weight: int, italic: bool = False) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(path, size)
    # Optical size, weight, softness, wonky
    font.set_variation_by_axes([min(144, size), weight, 50, 0])
    return font


def render_text(text: str, font: ImageFont.FreeTypeFont, color, tracking: float = 0.0) -> Image.Image:
    """Render text on a transparent image, with optional letter spacing in px."""
    if tracking == 0:
        bbox = font.getbbox(text)
        img = Image.new("RGBA", (bbox[2] - bbox[0] + 8, bbox[3] - bbox[1] + 8), (0, 0, 0, 0))
        ImageDraw.Draw(img).text((4 - bbox[0], 4 - bbox[1]), text, font=font, fill=color)
        return img
    widths = [font.getlength(c) for c in text]
    total = int(sum(widths) + tracking * (len(text) - 1)) + 8
    asc, desc = font.getmetrics()
    img = Image.new("RGBA", (total, asc + desc + 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x = 4.0
    for c, wdt in zip(text, widths):
        d.text((x, 4), c, font=font, fill=color)
        x += wdt + tracking
    return img


@dataclass
class Glyph:
    image: Image.Image
    x: float  # left edge, canvas coordinates
    y: float  # top edge, canvas coordinates


def title_glyphs(text: str, font: ImageFont.FreeTypeFont, center_x: float, center_y: float) -> list[Glyph]:
    """Lay the title out with real kerning, then cut it into one image per letter."""
    full_w = font.getlength(text)
    asc, desc = font.getmetrics()
    left = center_x - full_w / 2
    top = center_y - (asc + desc) / 2
    glyphs = []
    for i, c in enumerate(text):
        offset = font.getlength(text[:i])
        bbox = font.getbbox(c)
        pad = 24
        img = Image.new("RGBA", (bbox[2] - bbox[0] + pad * 2, asc + desc + pad * 2), (0, 0, 0, 0))
        ImageDraw.Draw(img).text((pad - bbox[0], pad), c, font=font, fill=TITLE)
        glyphs.append(Glyph(img, left + offset + bbox[0] - pad, top - pad))
    return glyphs


# ---------------------------------------------------------------- scene ---

class Scene:
    def __init__(self, layout: Layout, fonts: str, seed: int = 7):
        self.L = layout
        rng = np.random.default_rng(seed)
        w, h = layout.w, layout.h

        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        self.xx, self.yy = xx, yy
        nx, ny = (xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)
        self.vignette = np.clip(1.0 - 0.55 * (nx**2 * 0.7 + ny**2) ** 1.1, 0.25, 1.0)[..., None]

        title_font = fraunces(os.path.join(fonts, "Fraunces.ttf"), layout.title_size, 380)
        tag_font = fraunces(os.path.join(fonts, "Fraunces-Italic.ttf"), layout.tagline_size, 330)
        kicker_font = ImageFont.truetype(os.path.join(fonts, "Inter-Medium.otf"), layout.kicker_size)

        ty = layout.title_y * h
        self.glyphs = title_glyphs("AfterTheBook", title_font, w / 2, ty)
        self.tagline = render_text("What stays after the last page.", tag_font, TAGLINE)
        self.tagline_y = ty + layout.title_size * 0.62 + 52
        self.rule_y = ty + layout.title_size * 0.62 + 22
        self.kicker = render_text("A PRIVATE READING JOURNAL", kicker_font, KICKER, tracking=layout.kicker_size * 0.32)
        self.kicker_y = ty - layout.title_size * 0.72 - 26

        # Lines of "text" on each page: (v from top, [(start, end) word spans as fractions of the measure])
        self.page_lines = []
        for _ in range(5):
            rows = []
            v = 0.12
            line_no = 0
            while v < 0.9:
                if line_no and rng.random() < 0.1:
                    v += 0.042  # paragraph break
                    line_no = 0
                    continue
                full = 1.0 if rng.random() > 0.16 else float(rng.uniform(0.25, 0.6))
                words, x = [], 0.06 if line_no == 0 else 0.0
                while x < full:
                    wlen = float(rng.uniform(0.03, 0.11))
                    words.append((x, min(full, x + wlen)))
                    x += wlen + 0.015
                rows.append((v, words))
                v += 0.042
                line_no += 1
            self.page_lines.append(rows)

        # Dust in the lamp light
        n = 90
        self.dust = np.column_stack([
            rng.uniform(0, w, n), rng.uniform(0, h, n),
            rng.uniform(-6, 6, n), rng.uniform(-14, -3, n),
            rng.uniform(0.8, 2.6, n), rng.uniform(0, math.tau, n),
            rng.uniform(0.4, 1.0, n),
        ])
        size = 15
        g = np.mgrid[-size:size + 1, -size:size + 1].astype(np.float32)
        self.sprite_r = size
        self.sprite_base = g

    # -------------------------------------------------------------- book ---

    def book_geometry(self, t: float):
        L = self.L
        move = ease_in_out(progress(t, 3.6, 2.6))
        cy = lerp(L.book_y_start, L.book_y_end, move) * L.h
        scale = lerp(L.book_scale_start, L.book_scale_end, move)
        return L.w / 2, cy, L.page_w * scale, L.page_h * scale, scale

    def draw_book(self, t: float) -> Image.Image:
        """Draw the open book at 2x on a transparent layer the size of the frame."""
        L = self.L
        ss = 2
        cx, cy, pw, ph, scale = self.book_geometry(t)
        cx, cy, pw, ph = cx * ss, cy * ss, pw * ss, ph * ss
        top = cy - ph / 2
        bottom = cy + ph / 2
        layer = Image.new("RGBA", (L.w * ss, L.h * ss), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        dip = 16 * ss * scale

        def edge_y(u: float, base: float, sign: float) -> float:
            # u = 0 at the spine, 1 at the outer edge; pages dip into the gutter
            return base + sign * dip * (1 - u) ** 2.4

        # Soft shadow under the book
        sh = Image.new("L", layer.size, 0)
        ImageDraw.Draw(sh).ellipse([cx - pw * 1.25, bottom - 10 * ss, cx + pw * 1.25, bottom + 46 * ss], fill=150)
        sh = sh.filter(ImageFilter.GaussianBlur(26 * ss))
        layer.paste(Image.new("RGBA", layer.size, (0, 0, 0, 255)), (0, 0), sh)

        # Cloth boards behind the pages
        b = 14 * ss * scale
        d.rounded_rectangle([cx - pw - b, top - b * 0.4, cx + pw + b, bottom + b], radius=int(6 * ss), fill=BOARD)
        d.rectangle([cx - 3 * ss, top - b * 0.4, cx + 3 * ss, bottom + b], fill=BOARD_EDGE)

        # Page block: a few stacked edges suggest thickness
        for k in range(5, 0, -1):
            off = k * 2.2 * ss * scale
            shade = tuple(int(c * (0.86 + 0.02 * (5 - k))) for c in PAPER_SHADE)
            for side in (-1, 1):
                pts = []
                for i in range(41):
                    u = i / 40
                    pts.append((cx + side * u * (pw + off * 0.6), edge_y(u, top, 1) + off))
                for i in range(40, -1, -1):
                    u = i / 40
                    pts.append((cx + side * u * (pw + off * 0.6), bottom + off * 0.9))
                d.polygon(pts, fill=shade)

        def page_poly(side: int, width: float, lift: float = 0.0, ystretch: float = 1.0):
            pts = []
            for i in range(41):
                u = i / 40
                x = cx + side * u * width
                curl = lift * math.sin(u * math.pi * 0.5)
                pts.append((x, edge_y(u, cy - (ph / 2) * ystretch, 1) - curl))
            for i in range(40, -1, -1):
                u = i / 40
                x = cx + side * u * width
                curl = lift * math.sin(u * math.pi * 0.5) * 0.35
                pts.append((x, cy + (ph / 2) * ystretch - curl))
            return pts

        def draw_lines(side: int, width: float, rows, alpha: float, ystretch: float = 1.0, lift: float = 0.0,
                       from_spine: bool = True):
            if abs(width) < 6 * ss or alpha <= 0.02:
                return
            col = tuple(int(c) for c in INK_LINE) + (int(255 * alpha),)
            m_in, m_out = 0.13, 0.11
            span = 1 - m_in - m_out
            th = 1.9 * ss * scale
            for v, words in rows:
                y_base = cy - (ph / 2) * ystretch + v * ph * ystretch
                for a, b2 in words:
                    if from_spine:
                        u0, u1 = m_in + a * span, m_in + b2 * span
                    else:  # text runs from the outer edge toward the spine
                        u0, u1 = 1 - m_out - a * span, 1 - m_out - b2 * span
                    x0 = cx + side * u0 * width
                    x1 = cx + side * u1 * width
                    y0 = y_base - lift * math.sin(u0 * math.pi * 0.5) * (1 - v * 0.65)
                    y1 = y_base - lift * math.sin(u1 * math.pi * 0.5) * (1 - v * 0.65)
                    d.polygon([(x0, y0 - th / 2), (x1, y1 - th / 2), (x1, y1 + th / 2), (x0, y0 + th / 2)], fill=col)
            # A small page number at the foot of the page
            un = 0.5
            xn = cx + side * un * width
            yn = cy + (ph / 2) * ystretch - 0.055 * ph
            d.polygon([(xn - 5 * ss * scale, yn - th / 2), (xn + 5 * ss * scale, yn - th / 2),
                       (xn + 5 * ss * scale, yn + th / 2), (xn - 5 * ss * scale, yn + th / 2)], fill=col)

        # The two resting pages
        for side, rows in ((-1, self.page_lines[0]), (1, self.page_lines[1])):
            d.polygon(page_poly(side, pw), fill=PAPER)
            draw_lines(side, pw, rows, 0.22, from_spine=side > 0)

        # Gutter shadow
        gut = Image.new("L", layer.size, 0)
        ImageDraw.Draw(gut).rectangle([cx - 30 * ss * scale, top - dip, cx + 30 * ss * scale, bottom], fill=120)
        gut = gut.filter(ImageFilter.GaussianBlur(18 * ss * scale))
        layer.paste(Image.new("RGBA", layer.size, (60, 46, 30, 255)), (0, 0), gut)

        # Turning pages
        flips = [(0.9, 1.25), (2.05, 1.25), (3.2, 1.35)]
        for n, (start, length) in enumerate(flips):
            p = progress(t, start, length)
            if p <= 0 or p >= 1:
                continue
            theta = ease_in_out(p) * math.pi
            c = math.cos(theta)
            s = math.sin(theta)
            width = pw * c  # signed: positive on the right, negative on the left
            side = 1 if width >= 0 else -1
            ww = abs(width)
            lift = s * 26 * ss * scale
            ystretch = 1 + 0.06 * s
            # Shadow the turning page casts on the right-hand page
            if c > 0:
                cast = Image.new("L", layer.size, 0)
                ImageDraw.Draw(cast).polygon(page_poly(1, ww + 20 * ss * s), fill=int(110 * s))
                cast = cast.filter(ImageFilter.GaussianBlur(14 * ss))
                layer.paste(Image.new("RGBA", layer.size, (40, 30, 20, 255)), (0, 0), cast)
            front = c > 0
            light = 0.78 + 0.22 * abs(c) if front else 0.7 + 0.3 * abs(c)
            fill = tuple(int(ch * light) for ch in PAPER)
            d.polygon(page_poly(side, ww, lift, ystretch), fill=fill)
            rows = self.page_lines[2 + n % 3]
            draw_lines(side, ww, rows, 0.22 * abs(c) ** 0.6, ystretch, lift, from_spine=side > 0)

        # Ribbon bookmark
        rx = cx + pw * 0.18
        d.polygon([(rx, bottom - 4 * ss), (rx + 9 * ss * scale, bottom - 4 * ss),
                   (rx + 9 * ss * scale, bottom + 46 * ss * scale), (rx + 4.5 * ss * scale, bottom + 38 * ss * scale),
                   (rx, bottom + 46 * ss * scale)], fill=(122, 46, 46))
        # Gilt hairline on the boards
        d.line([(cx - pw - b, bottom + b - 3 * ss), (cx + pw + b, bottom + b - 3 * ss)], fill=GILT, width=int(1.5 * ss))

        return layer.resize((L.w, L.h), Image.LANCZOS)

    # ------------------------------------------------------------- frame ---

    def frame(self, i: int) -> bytes:
        L = self.L
        t = i / FPS
        w, h = L.w, L.h
        cx, cy, pw, ph, scale = self.book_geometry(t)

        # Lamp warms up, then breathes gently
        warm = ease_out(progress(t, 0.0, 2.2)) * (0.96 + 0.04 * math.sin(t * 1.7))
        lx, ly = cx, cy - ph * 0.55
        dist = np.sqrt(((self.xx - lx) / (w * 0.52)) ** 2 + ((self.yy - ly) / (h * 0.62)) ** 2)
        glow = np.exp(-(dist**2) * 2.4) * 0.34 * warm
        img = BG[None, None, :] * (0.55 + 0.45 * warm) + LAMP[None, None, :] * glow[..., None]

        # Dust motes, lit only where the lamp reaches
        for x0, y0, vx, vy, r, ph0, br in self.dust:
            x = (x0 + vx * t) % w
            y = (y0 + vy * t) % h
            xi, yi = int(x), int(y)
            if not (0 <= xi < w and 0 <= yi < h):
                continue
            lit = glow[yi, xi] * 3.2 * (0.55 + 0.45 * math.sin(t * 1.3 + ph0)) * br
            if lit < 0.01:
                continue
            R = self.sprite_r
            gx, gy = self.sprite_base
            spr = np.exp(-((gx - (x - xi)) ** 2 + (gy - (y - yi)) ** 2) / (2 * r * r))
            ya, yb = max(0, yi - R), min(h, yi + R + 1)
            xa, xb = max(0, xi - R), min(w, xi + R + 1)
            s = spr[ya - (yi - R): yb - (yi - R), xa - (xi - R): xb - (xi - R)]
            img[ya:yb, xa:xb] += (s * lit * 120)[..., None] * (LAMP / 255.0)[None, None, :]

        frame = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

        # Book fades up with the lamp
        book = self.draw_book(t)
        book_alpha = ease_out(progress(t, 0.15, 1.6))
        if book_alpha < 1:
            a = book.getchannel("A").point(lambda v: int(v * book_alpha))
            book.putalpha(a)
        # Light falls off across the book as well
        frame.alpha_composite(book)

        # Kicker, title letters, rule, tagline
        k = ease_out(progress(t, 4.4, 1.2))
        if k > 0:
            self.paste_fade(frame, self.kicker, w / 2 - self.kicker.width / 2, self.kicker_y + (1 - k) * 10, k * 0.9)
        for n, g in enumerate(self.glyphs):
            p = progress(t, 4.7 + n * 0.075, 1.0)
            if p <= 0:
                continue
            e = ease_out(p)
            img_g = g.image
            blur = (1 - e) * 7
            if blur > 0.3:
                img_g = img_g.filter(ImageFilter.GaussianBlur(blur))
            self.paste_fade(frame, img_g, g.x, g.y + (1 - e) * 26, e)
        r = ease_in_out(progress(t, 6.3, 1.1))
        if r > 0:
            half = 90 * r
            ImageDraw.Draw(frame).line([(w / 2 - half, self.rule_y), (w / 2 + half, self.rule_y)], fill=GILT + (int(210 * r),), width=2)
        tg = ease_out(progress(t, 6.7, 1.4))
        if tg > 0:
            self.paste_fade(frame, self.tagline, w / 2 - self.tagline.width / 2, self.tagline_y + (1 - tg) * 14, tg)

        out = np.asarray(frame.convert("RGB")).astype(np.float32)
        out *= self.vignette
        # Fine film grain, a little warm
        rng = np.random.default_rng(1000 + i // 2)
        grain = rng.normal(0, 1.8, (h, w, 1)).astype(np.float32)
        out += grain
        # Fade in from black
        out *= ease_out(progress(t, 0.0, 0.9))
        return np.clip(out, 0, 255).astype(np.uint8).tobytes()

    @staticmethod
    def paste_fade(frame: Image.Image, img: Image.Image, x: float, y: float, alpha: float):
        if alpha <= 0:
            return
        if alpha < 1:
            img = img.copy()
            img.putalpha(img.getchannel("A").point(lambda v: int(v * alpha)))
        frame.alpha_composite(img, (int(round(x)), int(round(y))))


_scene: Scene | None = None


def _init(orientation: str, fonts: str):
    global _scene
    _scene = Scene(LAYOUTS[orientation], fonts)


def _render(i: int) -> bytes:
    assert _scene is not None
    return _scene.frame(i)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--orientation", default="landscape", choices=sorted(LAYOUTS))
    ap.add_argument("--frames", type=int, default=FRAMES)
    args = ap.parse_args()

    L = LAYOUTS[args.orientation]
    os.makedirs(args.out, exist_ok=True)
    raw = os.path.join(args.out, f".intro-{args.orientation}.rgb")
    last = None
    with open(raw, "wb") as fh, Pool(os.cpu_count() or 2, initializer=_init, initargs=(args.orientation, args.fonts)) as pool:
        for n, data in enumerate(pool.imap(_render, range(args.frames), chunksize=2)):
            fh.write(data)
            last = data
            if n % 30 == 0:
                print(f"{args.orientation}: frame {n}/{args.frames}", flush=True)

    base = os.path.join(args.out, f"intro-{args.orientation}")
    src = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{L.w}x{L.h}", "-r", str(FPS), "-i", raw]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *src, "-c:v", "libx264", "-preset", "slow", "-crf", "24",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", base + ".mp4"], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *src, "-c:v", "libvpx-vp9", "-crf", "33", "-b:v", "0",
                    "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", "-pix_fmt", "yuv420p", base + ".webm"], check=True)
    Image.frombytes("RGB", (L.w, L.h), last).save(base + ".jpg", quality=88, optimize=True, progressive=True)
    os.remove(raw)
    print("wrote", base + ".{mp4,webm,jpg}")


if __name__ == "__main__":
    main()
