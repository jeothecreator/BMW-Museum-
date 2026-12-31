"""Exterior jewellery: lamps, kidneys, badges, mirrors, handles, exhausts and aero parts."""
from __future__ import annotations

import numpy as np

from .geom import (
    Mesh, Shape2D, as_curve, border_loops, disc, extract, extrude, field_normals, grid, join, lathe, mirror_weld,
    rbox, resample, round_poly, round_profile, smax, smin, smoothstep, split, sweep, torus, tube,
)
from .parts import roundel_flat

X = np.array([1.0, 0, 0])


def _facing(m, s):
    """Lamp parts are modelled facing the front (-x); s=+1 turns them to the rear."""
    return m if s < 0 else Mesh(m.V * [-1, 1, 1], m.F[:, ::-1].copy(), m.N * [-1, 1, 1])


def lamp(car, view, u, v, r, *, node="body", recess=0.012, depth=0.05, style="halogen", ring="chrome", emit="light_head", lens="lens_clear", bezel=0.005, proud=False):
    s = -1 if view == "front" else 1
    c = car.B.at(view, u, v)[0] - np.array([s, 0, 0]) * recess
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    ring_p = np.stack([0 * a, np.cos(a) * r * 1.06, np.sin(a) * r * 1.06], 1)
    if proud:  # free-standing lamp: sit half out of the wing, with its own shell behind
        while np.percentile(car.B(c + ring_p), 15) < 0.003:
            c = c + np.array([s, 0, 0]) * 0.004
        sh = lathe([(-0.002, r * 1.05), (0.03, r * 1.10), (0.10, r * 1.06), (0.20, r * 0.80), (0.26, 0.0)], 44, "x", 60)
        car.both(node, "paint", _facing(sh, s).moved(c))
    for _ in range(0 if proud else 30):  # slide back until the whole unit sits behind the lens
        if car.B(c + ring_p).max() < -0.007:
            break
        c = c - np.array([s, 0, 0]) * 0.004
    put = lambda mat, m: car.both(node, mat, _facing(m, s).moved(c))
    bowl = lathe([(0.0, r * 0.96), (depth * 0.5, r * 0.86), (depth * 0.9, r * 0.55), (depth, r * 0.25), (depth, 0.0)], 40, "x", 60)
    if (bowl.N[:, 0]).mean() > 0:
        bowl = bowl.flip()
    put("light_housing", bowl)
    if ring:
        put(ring, torus((0, 0, 0), (-1, 0, 0), r, bezel, 48, 8))
    if style == "halogen":
        put(emit, disc((depth * 0.72, 0, 0), (-1, 0, 0), r * 0.42, 24, bulge=r * 0.12))
    elif style == "tail":
        put(emit, disc((depth * 0.35, 0, 0), (-1, 0, 0), r * 0.86, 32, bulge=r * 0.05))
    else:  # projector, optionally with corona rings
        put("chrome", torus((depth * 0.35, 0, 0), (-1, 0, 0), r * 0.62, r * 0.05, 40, 8))
        put("gloss_black", lathe([(depth * 0.35, r * 0.62), (depth * 0.8, r * 0.60), (depth * 0.9, 0.0)], 32, "x", 40).flip())
        put(emit, disc((depth * 0.45, 0, 0), (-1, 0, 0), r * 0.46, 28, bulge=r * 0.20))
        if style == "corona":
            put("light_drl", torus((depth * 0.10, 0, 0), (-1, 0, 0), r * 0.86, r * 0.055, 48, 8))
    if lens:
        put(lens, disc((0, 0, 0), (-1, 0, 0), r * 0.985, 40, bulge=r * 0.10))


def bar(car, view, pts, mat, *, node="body", w=0.012, h=0.010, off=-0.010, closed=False, smooth=1.0, weld=False):
    car.strip(view, pts, mat, node, w, h, -h / 2, closed=closed, off=off, smooth=smooth, step=0.010, weld=weld)


def slats(car, view, poly, n, mat, *, node="body", vertical=True, w=0.006, h=0.018, off=-0.022, r=0.03, central=False):
    """Fill an outline with parallel bars, each clipped to the outline."""
    P = round_poly(poly, r) if not isinstance(poly, np.ndarray) else poly
    k = 0 if vertical else 1
    lo, hi = max(P[:, k].min(), 0.0 if (vertical and central) else -9), P[:, k].max()
    out = []
    ts = np.linspace(lo, hi, n + 2)[1:-1] if not (vertical and central) else np.linspace(lo, hi, n + 1)[:-1] + (hi - lo) / n * 0.5
    for t in ts:
        a, b = P[:, k] - t, np.roll(P[:, k], -1) - t
        i = np.where(a * b < 0)[0]
        if len(i) < 2:
            continue
        q = np.sort([P[j, 1 - k] + a[j] / (a[j] - b[j]) * (P[(j + 1) % len(P), 1 - k] - P[j, 1 - k]) for j in i])
        s0, s1 = q[0] + 0.002, q[-1] - 0.002
        if central and not vertical:
            s0 = 0.0
        s = np.linspace(s0, s1, 14)
        u, v = (np.full(14, t), s) if vertical else (s, np.full(14, t))
        pts = car.B.at(view, u, v)
        N = field_normals(car.B, pts)
        N = N * [1, 1, 0.0]
        N /= np.linalg.norm(N, axis=1, keepdims=True)
        if central and not vertical:
            pts = np.vstack([pts[::-1] * [1, -1, 1], pts[1:]])
            N = np.vstack([N[::-1] * [1, -1, 1], N[1:]])
        out.append(sweep(pts + N * off, N, False, round_profile(w, h, 2, -h)))
    m = join(out)
    if central and not vertical:
        car.add(node, mat, m)
    else:
        car.both(node, mat, m)


def kidney(car, poly, *, view="front", node="body", n=7, frame="chrome", fw=0.016, fh=0.016, slat="trim_black", r=0.02, off=-0.018, slat_w=0.006, vertical=True, central=False, slat_h=0.02, plane=False):
    """Frame and bars; the opening itself is cut by a matching entry in `details`."""
    P = round_poly(poly, r)
    if frame:
        q = np.vstack([P, P[:1]])
        seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        t = np.linspace(0, seg[-1], max(24, int(seg[-1] / 0.010)), endpoint=False)
        pts = car.B.at(view, np.interp(t, seg, q[:, 0]), np.interp(t, seg, q[:, 1]))
        N = field_normals(car.B, pts)
        if plane:  # upright classic kidney: one flat casting rather than a wrap of the nose
            low = pts[:, 2] < np.quantile(pts[:, 2], 0.62)  # the top may already roll over onto the bonnet
            pts = np.stack([pts[:, 0], np.interp(t, seg, q[:, 0]) * np.sign(pts[:, 1].sum() or 1), np.interp(t, seg, q[:, 1])], 1)
            k = np.polyfit(pts[low, 2], pts[low, 0], 1)
            pts[:, 0] = np.polyval(k, pts[:, 2]) - 0.004
            N = np.tile(np.array([-1.0, 0, k[0]]) / np.hypot(1, k[0]), (len(pts), 1))
        car.both(node, frame, sweep(pts, N, True, round_profile(fw, fh, 4, -fh * 0.45), smooth=0.8))
    if n:
        slats(car, view, P, n, slat, node=node, vertical=vertical, w=slat_w, h=slat_h, off=off, central=central)


def badge(car, view, u, v, r, node="body", tilt=None):
    P = car.B.at(view, u, v)
    n = field_normals(car.B, P)[0]
    c = P[0] + n * 0.003
    if abs(v if view != "top" else v) < 1e-6 or view in ("front", "rear", "top"):
        n = n * [1, 0, 1] if u < 1e-6 or view == "top" else n
        n = n / np.linalg.norm(n)
    put = (lambda mat, m: car.add(node, mat, m)) if (view == "top" and v == 0) or (view != "top" and u == 0) else (lambda mat, m: car.both(node, mat, m))
    put("gloss_black", disc(c, n, r, 40, bulge=r * 0.05))
    put("chrome", torus(c, n, r, r * 0.055, 48, 8))
    put("chrome", torus(c + n * r * 0.04, n, r * 0.62, r * 0.028, 40, 6))
    # roundel_flat faces +y with x/z in plane: build a frame (right, normal, up)
    up = np.array([0, 0, 1.0]) if abs(n[2]) < 0.8 else np.array([1.0, 0, 0]) * np.sign(-n[0] if abs(n[0]) > 0.05 else 1)
    right = np.cross(n, up)
    right /= np.linalg.norm(right)
    up = np.cross(right, n)
    M = np.stack([right, n, up])
    for mat, q in roundel_flat(r * 0.60):
        m = Mesh(q.V @ M + c + n * r * 0.055, q.F, q.N @ M)
        fn = np.cross(m.V[m.F[0, 1]] - m.V[m.F[0, 0]], m.V[m.F[0, 2]] - m.V[m.F[0, 0]])
        if fn @ n < 0:
            m = Mesh(m.V, m.F[:, ::-1], m.N)
        if (view == "top" and v == 0) or (view != "top" and u == 0):
            car.add(node, mat, m)
        else:  # a mirrored roundel would show its quarters the wrong way round
            car.add(node.format(s="R"), mat, m)
            car.add(node.format(s="L"), "badge_blue" if mat == "badge_white" else "badge_white", m.mirrored())


def handle(car, x, z, door, style="flap", mat="paint"):
    P = car.B.on_side(x, z)
    n = field_normals(car.B, P)[0]
    c = P[0]
    node = f"door_{door}{{s}}"
    ang = np.arctan2(n[0], n[1])
    if style == "flap":  # recessed pull
        car.both(node, "trim_black", rbox((0.150, 0.010, 0.040), 0.004).rotated((0, 0, 1), -ang).moved(c - n * 0.003))
        car.both(node, mat, rbox((0.140, 0.012, 0.024), 0.005).rotated((0, 0, 1), -ang).moved(c + n * 0.002 + [0, 0, 0.006]))
    elif style == "bow":  # grab handle
        q = np.array([[-0.105, 0.0, 0], [-0.085, 0.030, 0.002], [0.0, 0.038, 0.004], [0.085, 0.032, 0.002], [0.105, 0.0, 0]])
        q = q @ np.array([[np.cos(ang), -np.sin(ang), 0], [np.sin(ang), np.cos(ang), 0], [0, 0, 1]]).T
        m = tube(resample(q, np.tile([0, 0, 1.0], (5, 1)), False, 0.014)[0], 0.0115, 12)
        car.both(node, mat, m.moved(c))
        car.both(node, "trim_black", rbox((0.10, 0.004, 0.040), 0.002).rotated((0, 0, 1), -ang).moved(c))
    elif style == "chrome":  # slim push-button bar
        car.both(node, "chrome", rbox((0.155, 0.018, 0.016), 0.007).rotated((0, 0, 1), -ang).moved(c + n * 0.022))
        for d in (-0.066, 0.066):
            car.both(node, "chrome", rbox((0.022, 0.026, 0.020), 0.006).rotated((0, 0, 1), -ang).moved(c + n * 0.010 + [d * np.cos(ang), 0, 0]))
    else:  # flush
        car.both(node, "trim_black", rbox((0.200, 0.004, 0.034), 0.002).rotated((0, 0, 1), -ang).moved(c - n * 0.0005))
        car.both(node, mat, rbox((0.192, 0.006, 0.027), 0.003).rotated((0, 0, 1), -ang).moved(c + n * 0.0005))


def mirror(car, x, z, door, style="body", scale=1.0, up=0.075, out=0.10):
    """Folding door mirror. The housing is a small implicit shape with its own hinge."""
    base = car.B.on_side(x, z)[0]
    w, h, d = {"body": (0.105, 0.066, 0.075), "m": (0.110, 0.062, 0.085), "flag": (0.100, 0.070, 0.070), "chrome": (0.058, 0.058, 0.040), "camera": (0.075, 0.030, 0.060)}[style]
    w, h, d = w * scale, h * scale, d * scale
    c = base + [0.015, out + w * 0.35, up]

    def f(P):
        q = (P - c) / [d, w, h]
        e = 2.0 if style == "chrome" else 2.8
        g = ((np.abs(q) ** e).sum(1) + 1e-9) ** (1 / e)
        v = (g - 1) * min(w, h, d)
        if style == "m":  # twin-stalk M mirror: scooped lower edge
            v = smax(v, -(P[:, 2] - (c[2] - h * 0.86 + 0.10 * np.abs(P[:, 1] - c[1] - w * 0.1))), 0.02)
        return smax(v, P[:, 0] - (c[0] + d * 0.30), 0.010)

    m = extract(f, c - [d, w, h] - np.array([0.02] * 3), c + [d, w, h] + np.array([0.02] * 3), 0.0105 * scale, half=False)
    node = "mirror_{s}"
    piv = base + [0.01, 0.030, up * 0.4]
    for s, sg in (("R", 1), ("L", -1)):
        car.node(f"mirror_{s}", f"door_{door}{s}" if door else "body", (piv[0], sg * piv[1], piv[2]), kind="mirror", axis=[0, 0, 1], angle=-sg * 58, side=s)
    glass, rest = split(m, np.maximum(((P := m.V)[:, 0] * -1 + c[0] + d * 0.285), (np.abs((P - c) / [1, w * 0.90, h * 0.86]) ** 3)[:, 1:].sum(1) ** (1 / 3) * min(w, h) - min(w, h)), f)
    car.both(node, "mirror_glass", glass)
    if style in ("body", "m", "flag", "camera"):
        low, top = split(rest, rest.V[:, 2] - (c[2] - h * (0.42 if style != "m" else 0.30)), f)
        car.both(node, "paint_mirror", top)
        car.both(node, "gloss_black", low)
    else:
        car.both(node, "chrome", rest)
    r = 0.011 if style == "chrome" else 0.020
    a, b = piv + [0, -0.004, 0], c + [0, -w * 0.45, -h * 0.55]
    t = np.linspace(0, 1, 8)[:, None]
    path = a * (1 - t) + b * t + np.array([0, 0, 0.012]) * np.sin(np.pi * t)
    car.both(node, "chrome" if style == "chrome" else "gloss_black", tube(path, np.linspace(r * 1.15, r, 8), 12))
    car.both(f"door_{door}{{s}}" if door else "body", "chrome" if style == "chrome" else "gloss_black", rbox((0.075, 0.055, 0.030), 0.012).moved(base + [0.01, 0.006, up * 0.28]))


def exhaust(car, y, z, r=0.040, x=None, mat="chrome", oval=1.0, both=True, length=0.10):
    x = x if x is not None else float(car.B.rear_z(z)) + 0.004
    p = lathe([(-length, r * 0.94), (0.0, r), (0.004, r * 0.97), (0.0, r * 0.90), (-length, r * 0.86), (-length, r * 0.94)], 36, "x", 40).scaled((1, oval, 1)).moved((x, y, z))
    q = disc((x - length * 0.8, y, z), (1, 0, 0), r * 0.86, 28)
    q = Mesh((q.V - [0, y, 0]) * [1, oval, 1] + [0, y, 0], q.F, q.N)
    (car.both if both else car.add)("body", mat, p)
    (car.both if both else car.add)("body", "void", q)


def wipers(car, x0, reach=0.50, y=(-0.52, 0.06), angle=0.10):
    B = car.B
    for y0 in y:
        t = np.linspace(0, 1, 18)
        yy = y0 + reach * t
        xx = x0 + 0.16 * yy**2 * 0.9 + 0.018 + angle * t * 0.30
        P = B.on_top(xx, yy)
        N = field_normals(B, P)
        car.add("body", "trim_black", sweep(P + N * 0.010, N, False, round_profile(0.012, 0.010, 2)))
        car.add("body", "trim_black", sweep((P + N * 0.018)[:9] - [0.03, 0, 0], N[:9], False, round_profile(0.014, 0.008, 2)))


def plate(car, view, z, w=0.52, h=0.11, node="body", push=0.006):
    P = car.B.at(view, 0.0, z)[0]
    s = -1 if view == "front" else 1
    n = field_normals(car.B, np.array([P + [0, 1e-4, 0]]))[0] * [1, 0, 1]
    n /= np.linalg.norm(n)
    ang = np.arctan2(n[2], s * n[0])
    m = rbox((0.006, w, h), 0.003).rotated((0, 1, 0), -s * ang)
    car.add(node, "trim_black", rbox((0.010, w + 0.02, h + 0.02), 0.004).rotated((0, 1, 0), -s * ang).moved(P + n * (push - 0.003)))
    car.add(node, "plate", m.moved(P + n * (push + 0.003)))


def fin(car, x, h=0.055, ln=0.15, mat="paint"):
    c = car.B.on_top(x, 0.0)[0]

    def f(P):
        q = P - c
        t = np.clip((q[:, 0] + ln / 2) / ln, 0, 1)
        top = h * t ** 0.75
        return np.maximum(np.abs(q[:, 1]) / np.maximum(0.018 * (1 - 0.55 * q[:, 2] / h) * np.sin(np.pi * np.clip(t * 0.86 + 0.08, 0, 1)), 1e-3) - 1, 0) * 0.01 + np.maximum(np.maximum(q[:, 2] - top, np.abs(q[:, 0]) - ln / 2), np.maximum(-q[:, 2] - 0.01, np.abs(q[:, 1]) - 0.018 * (1 - 0.55 * np.clip(q[:, 2] / h, 0, 1)) * np.sin(np.pi * np.clip(t * 0.86 + 0.08, 0, 1))))

    m = extract(f, c - [ln * 0.6, 0.0, 0.02], c + [ln * 0.6, 0.03, h + 0.01], 0.006)
    car.add("body", mat, mirror_weld(m))


# ---------------------------------------------------------------- aero parts (configurator options)
def _tail_line(car, x, w, n=40):
    y = np.linspace(-w, w, n)
    B = car.B
    zt = float(B.on_top(x - 0.05, 0.0)[0, 2]) - 0.02
    edge = float(B.rear_z(zt)) - B.rear_y(np.abs(y)) - 0.030  # follow the tail's plan curve
    P = B.on_top(np.minimum(x - 0.04 * (y / w) ** 2, edge), np.abs(y))
    P[:, 1] = y
    N = field_normals(car.B, P)
    return P, N


def lip_spoiler(car, node, x, w=0.60, h=0.030, mat="carbon", chord=0.07):
    P, N = _tail_line(car, x, w)
    e = np.sin(np.pi * np.clip((np.linspace(0, 1, len(P)) * 1.12 - 0.06), 0, 1)) ** 0.35
    prof = [(-chord, 0.0), (-chord * 0.4, 0.35), (0, 1.0), (0.006, 0.98), (0.0, 0.70), (-chord * 0.3, 0.02), (-chord * 0.5, -0.05)]
    rows = []
    for a, b in prof + prof[:1]:
        q = P + X * (a * (0.4 + 0.6 * e))[:, None] + np.array([0, 0, 1.0]) * (b * h * e)[:, None]
        base = car.B.on_top(q[:, 0], np.abs(q[:, 1]))[:, 2]
        q[:, 2] = np.maximum(q[:, 2], base - 0.002) if b <= 0.05 else base + b * h * e
        rows.append((q, N))
    m = grid(rows, False)
    from .geom import with_normals

    car.add(node, mat, with_normals(Mesh(m.V, m.F), 40))


def wing(car, node, x, z, span=1.50, chord=0.26, mat="carbon", post_x=None, post_y=0.42, gurney=True, aoa=0.10, plates=True, post_mat="trim_black", foot=None):
    t = np.linspace(0, np.pi, 15)
    cx = 0.5 * (1 - np.cos(t))
    th = 0.12 * (1.4845 * np.sqrt(cx) - 0.63 * cx - 1.758 * cx**2 + 1.4215 * cx**3 - 0.518 * cx**4) * 1.0
    camber = -0.055 * 4 * cx * (1 - cx)
    up, lo = np.stack([cx, camber + th * 5 * 0.12], 1), np.stack([cx, camber - th * 5 * 0.16], 1)
    sec = np.vstack([up, lo[::-1][1:-1]]) * chord
    R = np.array([[np.cos(aoa), np.sin(aoa)], [-np.sin(aoa), np.cos(aoa)]])
    sec = sec @ R
    car.add(node, mat, extrude(sec + [x, z], span, "y", 0.0, 0.002))
    if plates:
        ep = round_poly([(x - 0.03, z - 0.085), (x + chord + 0.02, z - 0.055), (x + chord + 0.03, z + 0.085), (x + 0.03, z + 0.055)], 0.03)
        car.both(node, mat, extrude(ep, 0.009, "y", span / 2, 0.002))
    fx = foot if foot is not None else x + chord * 0.30
    g = car.B.on_top(fx, post_y)[0, 2]
    p = round_poly([(fx - 0.07, g - 0.01), (fx + 0.07, g - 0.01), (x + chord * 0.62, z - 0.012), (x + chord * 0.25, z - 0.004)], 0.01)
    car.both(node, post_mat, extrude(p, 0.013, "y", post_y, 0.003))


def splitter(car, node, z=None, reach=0.055, t=0.012, mat="carbon", w1=1.0):
    B = car.B
    z = z if z is not None else float(B.bottom(-0.7)) + 0.015
    w = np.linspace(0, w1, 40)
    P = B.on_front(w, np.full(40, z + 0.03))
    N = field_normals(B, P) * [1, 1, 0]
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    fade = 1 - smoothstep((w - w1 * 0.72) / (w1 * 0.28)) * 0.75
    outer = P + N * (reach * fade)[:, None]
    inner = P - N * 0.10
    a = np.vstack([outer, inner[::-1]])[:, :2]
    pts = np.vstack([a, (a * [1, -1])[::-1]])
    pts = np.array([p for i, p in enumerate(pts) if i == 0 or np.linalg.norm(p - pts[i - 1]) > 1e-4])
    car.add(node, mat, _slab(outer, inner, z, t))


def _slab(outer, inner, z, t):
    from .geom import with_normals

    o = np.vstack([outer[::-1] * [1, -1, 1], outer[1:]])
    i = np.vstack([inner[::-1] * [1, -1, 1], inner[1:]])
    rows = []
    for p, q in ((i, z), (o, z), (o, z + t), (i, z + t), (i, z)):
        v = p.copy()
        v[:, 2] = q
        rows.append((v, np.tile([0, 0, 1.0], (len(v), 1))))
    m = grid(rows, False)
    V, F = m.V, m.F
    c = np.repeat(((o + i) / 2)[None], 5, 0).reshape(-1, 3)
    c[:, 2] = z + t / 2
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (fn * (V - c)[F].mean(1)).sum() < 0:
        F = F[:, ::-1]
    return with_normals(Mesh(V, F), 40)


def skirts(car, node, x0, x1, z=None, reach=0.030, mat="carbon"):
    B = car.B
    x = np.linspace(x0, x1, 40)
    zz = (B.bottom(x) + 0.022) if z is None else np.full(40, z)
    P = B.on_side(x, zz + 0.03)
    P[:, 2] = zz
    e = np.minimum(smoothstep((x - x0) / 0.12), smoothstep((x1 - x) / 0.12)) * 0.7 + 0.3
    rows = []
    for a, b in ((-0.03, 0.0), (1, 0.0), (1, 0.010), (0.55, 0.018), (0.0, 0.034), (-0.03, 0.034), (-0.03, 0.0)):
        q = P + np.stack([0 * x, reach * a * e, 0 * x + b], 1)
        rows.append((q, np.tile([0, 0.6, 0.8], (40, 1))))
    m = grid(rows, False)
    from .geom import with_normals

    V, F = m.V, m.F
    c = np.repeat((P + [0, reach * 0.4, 0.014])[None], len(rows), 0).reshape(-1, 3)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (fn * (V - c)[F].mean(1)).sum() < 0:
        F = F[:, ::-1]
    car.both(node, mat, with_normals(Mesh(V, F), 40))


def diffuser(car, node, z0=None, w=0.50, h=0.13, fins=5, mat="carbon", run=0.30):
    B = car.B
    z0 = z0 if z0 is not None else float(B.bottom(B.L + 0.8)) - 0.005
    xr = float(B.rear_z(z0 + h * 0.8)) + 0.022
    ramp = extrude(np.array([(xr - run, z0 - 0.03), (xr, z0 + h * 0.62), (xr, z0 + h * 0.74), (xr - run, z0 - 0.015)]), w * 2, "y", 0.0, 0.002)
    car.add(node, mat, ramp)
    fin_p = round_poly([(xr - run * 0.9, z0 - 0.045), (xr + 0.006, z0 - 0.005), (xr + 0.012, z0 + h * 0.72), (xr - 0.03, z0 + h * 0.60)], 0.01)
    for y in np.linspace(-w * 0.92, w * 0.92, fins):
        car.add(node, mat, extrude(fin_p, 0.009, "y", y, 0.002))


def option(car, name, group, label, stock=False):
    car.node(name, "body" if "trunk" not in name else "trunk", car.nodes["trunk"].pivot if "trunk" in name else (0, 0, 0), kind="option", group=group, label=label, stock=stock)


def aero_kit(car, *, stock_spoiler=None, tail=None, tail_w=0.60, wing_z=None, wing_x=None, wing_span=1.50, split=True, skirt=(0.42, 2.12), diff=True, diff_w=0.48, lip_h=0.028, node_parent="trunk", wing_foot=None, wing_post=0.42, splitter_w=0.95, wing_plates=True, wing_mat="carbon", wing_chord=0.26):
    """Fit the configurator's optional aero parts to this body."""
    if split:
        option(car, "opt_splitter", "splitter", "Front splitter")
        splitter(car, "opt_splitter", w1=splitter_w)
    if skirt:
        option(car, "opt_skirts", "skirts", "Side sills")
        skirts(car, "opt_skirts", *skirt)
    if diff:
        option(car, "opt_diffuser", "diffuser", "Rear diffuser")
        diffuser(car, "opt_diffuser", w=diff_w)
    if tail:
        p = "trunk_" if node_parent == "trunk" else ""
        option(car, f"opt_{p}lip", "spoiler", "Lip spoiler", stock_spoiler == "lip")
        lip_spoiler(car, f"opt_{p}lip", tail, tail_w, lip_h, wing_mat)
        option(car, f"opt_{p}duck", "spoiler", "Ducktail", stock_spoiler == "duck")
        lip_spoiler(car, f"opt_{p}duck", tail, tail_w, lip_h * 2.4, chord=0.15)
        if wing_z:
            option(car, f"opt_{p}wing", "spoiler", "Rear wing", stock_spoiler == "wing")
            wing(car, f"opt_{p}wing", wing_x or tail - 0.16, wing_z, wing_span, chord=wing_chord, foot=wing_foot, post_y=wing_post, plates=wing_plates, mat=wing_mat, post_mat=wing_mat)
