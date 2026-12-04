"""Madar identity kit: the orbit-face mark, the constructed wordmark and the lockups, as clean SVG."""
import math, json

# ---- Mark geometry (256 grid) -------------------------------------------------------------
CX, CY, RX, RY, TILT = 119, 150, 100, 68, -10      # the orbit: a tilted ellipse
RING = 24                                          # ring and antenna weight
MOON_T, MOON_R, GAP = math.radians(4), 18, 6     # the moon rides the orbit, with a clear gap
EYE_W, EYE_H = 24, 40

def pt(t, cx=CX, cy=CY, rx=RX, ry=RY, tilt=TILT):
    c, s = math.cos(math.radians(tilt)), math.sin(math.radians(tilt))
    return (cx + rx*math.cos(t)*c - ry*math.sin(t)*s, cy + rx*math.cos(t)*s + ry*math.sin(t)*c)

def f(v): return f"{v:.2f}".rstrip("0").rstrip(".")
def P(p): return f"{f(p[0])} {f(p[1])}"

def ring_path(cx=CX, cy=CY, rx=RX, ry=RY, tilt=TILT, moon_t=MOON_T, moon_r=MOON_R, gap=GAP, weight=RING):
    """The orbit as one open arc that stops short of the moon: a real gap, not a white patch."""
    m = pt(moon_t, cx, cy, rx, ry, tilt)
    need = moon_r + gap + weight/2
    dt = 0.0
    while math.dist(pt(moon_t+dt, cx, cy, rx, ry, tilt), m) < need: dt += 0.002
    a, b = pt(moon_t+dt, cx, cy, rx, ry, tilt), pt(moon_t-dt+2*math.pi, cx, cy, rx, ry, tilt)
    return f"M{P(a)}A{rx} {ry} {tilt} 1 1 {P(b)}", m

def top_of_ring(cx=CX, cy=CY, rx=RX, ry=RY, tilt=TILT):
    ts = [i/2000*2*math.pi for i in range(2000)]
    return min((pt(t, cx, cy, rx, ry, tilt) for t in ts), key=lambda p: p[1])

def mark(ink="#0f6cbd", moon="#f2a93b", weight=RING, small=False):
    """The symbol. ink: ring, antenna and eyes; moon: the one accent."""
    w = weight + (6 if small else 0)
    mr = MOON_R + (4 if small else 0)
    d, m = ring_path(moon_r=mr, weight=w, gap=GAP + (2 if small else 0))
    top = top_of_ring()
    stem_top = top[1] - (20 if small else 22)
    ball = 14 + (2 if small else 0)
    ew, eh = (EYE_W + 4, EYE_H + 2) if small else (EYE_W, EYE_H)
    # Eyes sit on a line parallel to the orbit's tilt, a touch above its centre (optical centre).
    dx = 25
    dy = dx * math.tan(math.radians(TILT))
    ey = CY - 8
    eyes = "".join(
        f'<rect x="{f(CX+sx*dx-ew/2)}" y="{f(ey+sx*dy-eh/2)}" width="{ew}" height="{eh}" rx="{ew/2:g}"/>'
        for sx in (-1, 1))
    return (f'<g fill="{ink}"><path d="{d}" fill="none" stroke="{ink}" stroke-width="{w}" stroke-linecap="round"/>'
            f'<path d="M{f(top[0])} {f(top[1]+2)}V{f(stem_top)}" stroke="{ink}" stroke-width="{w-6}" stroke-linecap="round"/>'
            f'<circle cx="{f(top[0])}" cy="{f(stem_top-ball+5)}" r="{ball}"/>{eyes}</g>'
            f'<circle cx="{f(m[0])}" cy="{f(m[1])}" r="{mr}" fill="{moon}"/>')

# ---- Wordmark: lowercase, built from the mark's own strokes and circles ----------------------
H, ASC, S = 92, 150, 20          # x-height, ascender, stroke
def wordmark(ink="#0f6cbd", x0=0.0, base=0.0):
    top = base - H + S/2; bot = base - S/2
    r = (H - S)/2; cy = base - H/2; ra = 25
    out = []; x = x0
    def adv(width, space): 
        nonlocal x; x += width + space
    # m: two arches on three stems
    s1 = x + S/2
    out.append(f"M{f(s1)} {f(bot)}V{f(top+ra)}A{ra} {ra} 0 0 1 {f(s1+2*ra)} {f(top+ra)}V{f(bot)}"
               f"M{f(s1+2*ra)} {f(top+ra)}A{ra} {ra} 0 0 1 {f(s1+4*ra)} {f(top+ra)}V{f(bot)}")
    adv(4*ra + S, 15)
    # a: a full circle (an orbit) and its stem
    def bowl(stem_top):
        cx = x + S/2 + r
        out.append(f"M{f(cx-r)} {f(cy)}A{r} {r} 0 1 0 {f(cx+r)} {f(cy)}A{r} {r} 0 1 0 {f(cx-r)} {f(cy)}"
                   f"M{f(cx+r)} {f(stem_top)}V{f(bot)}")
    bowl(top); adv(2*r + S, 15)
    bowl(base - ASC + S/2); adv(2*r + S, 15)   # d
    bowl(top); adv(2*r + S, 15)                # a
    # r: a stem and a shoulder that turns toward the next letter
    s1 = x + S/2
    out.append(f"M{f(s1)} {f(bot)}V{f(top+ra)}A{ra} {ra} 0 0 1 {f(s1+ra)} {f(top)}H{f(s1+ra+8)}")
    adv(ra + 8 + S, 0)
    return f'<path d="{" ".join(out)}" fill="none" stroke="{ink}" stroke-width="{S}" stroke-linecap="round" stroke-linejoin="round"/>', x - x0

def svg(w, h, body, title): 
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(w)} {f(h)}"><title>{title}</title>{body}</svg>\n'

BLUE, AMBER = "#0f6cbd", "#f2a93b"
files = {}
files["madar-symbol.svg"] = svg(256, 256, mark(), "Madar")
files["madar-symbol-black.svg"] = svg(256, 256, mark("#000000", "#000000"), "Madar")
files["madar-symbol-white.svg"] = svg(256, 256, mark("#ffffff", "#ffffff"), "Madar")
files["madar-symbol-small.svg"] = svg(256, 256, mark(small=True), "Madar")
wm, ww = wordmark(BLUE, 0, 150)
files["madar-wordmark.svg"] = svg(ww, 170, f'<g transform="translate(0 10)">{wm}</g>', "madar")
# Horizontal lockup: the wordmark's x-height centred on the eyes; gap = one eye width x 1.6.
wm2, ww2 = wordmark(BLUE, 256 + 30, 150 + 34)
files["madar-lockup-horizontal.svg"] = svg(256 + 30 + ww2 + 8, 256, mark() + wm2, "Madar")
wm3, ww3 = wordmark(BLUE, 0, 0)
files["madar-lockup-stacked.svg"] = svg(max(256, ww3) + 20, 256 + 190,
    f'<g transform="translate({f((max(256, ww3)+20-256)/2)} 0)">{mark()}</g>'
    f'<g transform="translate({f((max(256, ww3)+20-ww3)/2)} {256+170})">{wm3}</g>', "Madar")
# App icon: the mark in white on Madar blue, with the amber moon; small-size weights.
files["madar-app-icon.svg"] = svg(256, 256,
    f'<rect width="256" height="256" rx="56" fill="{BLUE}"/><g transform="translate(26 22) scale(0.8)">{mark("#ffffff", "#ffc65c", small=True)}</g>', "Madar")
for name, body in files.items(): open(name, "w").write(body)
json.dump({"top": top_of_ring(), "moon": pt(MOON_T)}, open("geometry.json", "w"))
print("\n".join(files))

# ---- Dark-ground versions and the app's geometry module --------------------------------------
import os
WHITE, MOON_ON_BLUE = "#ffffff", "#ffc65c"
extra = {}
extra["madar-symbol-reversed.svg"] = svg(256, 256, mark(WHITE, MOON_ON_BLUE), "Madar")
wmw, _ = wordmark(WHITE, 256 + 30, 150 + 34)
extra["madar-lockup-horizontal-reversed.svg"] = svg(256 + 30 + ww2 + 8, 256, mark(WHITE, MOON_ON_BLUE) + wmw, "Madar")
for name, body in extra.items(): open(name, "w").write(body)

# The pieces of the mark, as data, so the app draws exactly the kit's geometry.
d_ring, moon = ring_path()
top = top_of_ring()
stem_top = top[1] - 22
ball = (top[0], stem_top - 14 + 5)
dx = 25; dy = dx*math.tan(math.radians(TILT)); ey = CY - 8
wm_app, wm_w = wordmark("x", 256 + 30, 150 + 34)
wm_d = wm_app.split('d="')[1].split('"')[0]
ts = f'''// Generated by the brand kit build (docs/brand/README.md). Edit the build, not this file.
// The orbit face: a tilted orbit is the robot's head, with eyes, an antenna and a moon on the orbit.

/** The orbit, as one arc that leaves a gap for the moon. */
export const ORBIT = "{d_ring}";
/** The orbit as an ellipse, for the sign-in robot whose moon goes round it. */
export const ELLIPSE = {{ cx: {CX}, cy: {CY}, rx: {RX}, ry: {RY}, tilt: {TILT} }} as const;
export const RING_WEIGHT = {RING};
export const ANTENNA = "M{f(top[0])} {f(top[1]+2)}V{f(stem_top)}";
export const ANTENNA_WEIGHT = {RING-6};
export const BALL = {{ cx: {f(ball[0])}, cy: {f(ball[1])}, r: 14 }} as const;
export const EYES = [
  {{ x: {f(CX-dx-EYE_W/2)}, y: {f(ey-dy-EYE_H/2)}, width: {EYE_W}, height: {EYE_H} }},
  {{ x: {f(CX+dx-EYE_W/2)}, y: {f(ey+dy-EYE_H/2)}, width: {EYE_W}, height: {EYE_H} }},
] as const;
export const MOON = {{ cx: {f(moon[0])}, cy: {f(moon[1])}, r: {MOON_R}, t: {MOON_T} }} as const;
/** "madar", constructed from the mark's own strokes and circles; placed right of the mark. */
export const WORDMARK = "{wm_d}";
export const WORDMARK_WEIGHT = {S};
export const LOCKUP_WIDTH = {f(256 + 30 + wm_w + 8)};
'''
open("geometry.ts", "w").write(ts)
print("geometry.ts", f(256 + 30 + wm_w + 8))
