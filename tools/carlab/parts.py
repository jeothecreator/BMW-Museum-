"""Shared components: wheels, tyres, brakes, seats, steering wheels and engines."""
from __future__ import annotations

import numpy as np

from .geom import (
    Mesh, disc, extract, extrude, grid, join, lathe, mirror_weld, rbox, rot, smin, smoothstep, split,
    border_loops, round_profile, sweep, torus, tube, with_normals,
)

TAU = 2 * np.pi


# ================================================================ wheels
# Rims are normalised: radius 1, width 1, axle on y, face towards +y.
def _spoke(r, ang, w, y, t, edge=0.35, k=5):
    """Loft a spoke. All arguments are arrays along its length; `t` is depth behind the face."""
    r, ang, w, y, t = (np.broadcast_to(np.asarray(q, float), (len(r),)) for q in (r, ang, w, y, t))
    prof = []
    for a in np.linspace(0, np.pi, k * 2):  # rounded face, open back
        c, s = np.cos(a), np.sin(a)
        prof.append((np.sign(c) * abs(c) ** edge, abs(s) ** edge))
    prof += [(-0.82, -1.0), (0.82, -1.0)]
    P0 = np.stack([r * np.cos(ang), y, r * np.sin(ang)], 1)
    side = np.stack([-np.sin(ang), 0 * r, np.cos(ang)], 1)
    T = np.gradient(P0, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    side = side - T * (side * T).sum(1, keepdims=True)
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    up = np.cross(T, side)
    up *= np.sign(up[:, 1:2] + 1e-9)
    rows = []
    for u, v in prof:
        h = np.where(v >= 0, (v - 1) * t * 0.35, -t)
        rows.append(P0 + side * (u * w / 2)[:, None] + up * h[:, None])
    V = np.stack(rows)  # profile x length
    m, n = V.shape[:2]
    F = []
    i = np.arange(n - 1)
    for a in range(m):
        b = (a + 1) % m
        F += [np.stack([a * n + i, a * n + i + 1, b * n + i + 1], 1), np.stack([a * n + i, b * n + i + 1, b * n + i], 1)]
    V, F = V.reshape(-1, 3), np.vstack(F)
    cen = np.tile(P0 - up * (t / 2)[:, None], (m, 1))
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (fn * (V - cen)[F].mean(1)).sum() < 0:
        F = F[:, ::-1]
    return with_normals(Mesh(V, F), 50)


def _ring(m, n, off=0.0):
    return join([m.rotated((0, 1, 0), TAU * i / n + off) for i in range(n)])


BARREL = [(0.50, 0.985), (0.505, 1.0), (0.485, 1.012), (0.46, 0.99), (0.445, 0.955), (0.36, 0.925), (0.10, 0.885), (-0.34, 0.90), (-0.44, 0.955), (-0.48, 1.01), (-0.50, 1.0), (-0.47, 0.94), (-0.36, 0.875), (0.10, 0.855), (0.38, 0.90), (0.47, 0.945)]


def _barrel(mat="rim", lip=None):
    prof = np.array(BARREL + BARREL[:1])
    out = [(mat, lathe(prof, 72, "y", 40))]
    if lip:
        out.append((lip, lathe([(0.508, 0.90), (0.515, 0.94), (0.515, 0.99), (0.50, 1.006), (0.47, 0.97), (0.44, 0.90)], 72, "y", 40)))
    return out


def _hub(y=0.34, r=0.17, mat="rim", cap=True, bolts=5, br=0.105, bolt_mat="metal_dark"):
    out = [(mat, lathe([(-0.10, 0.0), (-0.10, r * 1.05), (y - 0.08, r * 1.05), (y - 0.01, r * 0.97), (y, r * 0.86), (y, 0.0)], 40, "y", 32))]
    if cap:
        c = (0, y + 0.004, 0)
        out.append(("trim_black", disc(c, (0, 1, 0), 0.082, 28)))
        out.append(("chrome", torus(c, (0, 1, 0), 0.082, 0.006, 28, 6)))
        out += [(m, q.moved((0, y + 0.010, 0))) for m, q in roundel_flat(0.056)]
    if bolts:
        b = lathe([(0, 0.0), (0, 0.021), (0.022, 0.019), (0.022, 0.0)], 6, "y", 20)
        out.append((bolt_mat, _ring(b.moved((br * 1.22, y - 0.006, 0)), bolts, 0.3)))
    return out


def roundel_flat(r):
    """Quartered centre of the badge, lying in the x-z plane facing +y."""
    out = []
    for q in range(4):
        a = np.linspace(q * np.pi / 2, (q + 1) * np.pi / 2, 9)
        V = np.vstack([[0, 0, 0], np.stack([r * np.cos(a), 0 * a, r * np.sin(a)], 1)])
        F = np.stack([np.zeros(8, int), np.arange(2, 10), np.arange(1, 9)], 1)
        out.append(("badge_white" if q % 2 else "badge_blue", Mesh(V, F, np.tile([0, 1.0, 0], (10, 1)))))
    return out


def rim(style):
    L = lambda *a: np.linspace(*a)
    s = L(0, 1, 14)
    r = 0.13 + s * 0.80
    dish = lambda hub, lip, p=1.6: hub + (lip - hub) * s**p
    if style == "bbs":  # lattice wheel, polished lip
        out = _barrel("rim", "chrome") + _hub(0.30, 0.20, bolts=5)
        sp = [_spoke(r, sg * 0.24 * s, 0.070 - 0.012 * s, dish(0.30, 0.36, 1.2), 0.11) for sg in (-1, 1)]
        out.append(("rim", join([_ring(sp[0], 14), _ring(sp[1], 14)])))
        studs = lathe([(0, 0), (0, 0.011), (0.016, 0.009), (0.016, 0)], 8, "y", 30)
        out.append(("chrome", _ring(studs.moved((0.925, 0.372, 0)), 32)))
        return out
    if style == "m_double":  # five split spokes
        out = _barrel() + _hub(0.33, 0.17)
        sp = [_spoke(r, sg * (0.060 + 0.115 * s), 0.115 - 0.035 * s, dish(0.33, 0.43, 1.5), 0.17) for sg in (-1, 1)]
        out.append(("rim", join([_ring(q, 5) for q in sp])))
        return out
    if style == "m_parallel":  # ten straight spokes in pairs
        out = _barrel() + _hub(0.30, 0.18)
        sp = [_spoke(r, sg * np.arcsin(np.minimum(0.060 / r, 0.9)), 0.078 - 0.006 * s, dish(0.31, 0.42, 1.3), 0.15) for sg in (-1, 1)]
        out.append(("rim", join([_ring(q, 5) for q in sp])))
        return out
    if style == "csl":  # ten slender forked spokes
        out = _barrel() + _hub(0.27, 0.18)
        a = _spoke(r[:8], 0 * s[:8], 0.080 - 0.02 * s[:8], dish(0.27, 0.42, 1.3)[:8], 0.13)
        rr = r[7:]
        t = L(0, 1, len(rr))
        f = [_spoke(rr, sg * 0.095 * t, 0.055 - 0.012 * t, dish(0.27, 0.42, 1.3)[7:], 0.12) for sg in (-1, 1)]
        out.append(("rim", _ring(join([a] + f), 10)))
        return out
    if style == "m_v":  # forged double-spoke, two tone
        out = _barrel("rim") + _hub(0.26, 0.17)
        sp = [_spoke(r, sg * (0.03 + 0.20 * s**1.15), 0.098 - 0.040 * s, dish(0.27, 0.45, 1.25), 0.16, 0.25) for sg in (-1, 1)]
        out.append(("rim", join([_ring(q, 5) for q in sp])))
        out.append(("rim", _ring(_spoke(r, 0 * s, 0.045 - 0.008 * s, dish(0.24, 0.40, 1.3), 0.12, 0.25), 5, np.pi / 5)))
        return out
    if style == "star":  # five broad spokes
        out = _barrel() + _hub(0.32, 0.19)
        out.append(("rim", _ring(_spoke(r, 0 * s, 0.25 - 0.06 * s + 0.10 * s**4, dish(0.33, 0.43, 1.4), 0.18, 0.4), 5)))
        return out
    if style == "turbine":  # twenty fine spokes
        out = _barrel() + _hub(0.35, 0.20)
        out.append(("rim", _ring(_spoke(r, 0 * s, 0.052 - 0.006 * s, dish(0.35, 0.44, 1.2), 0.14), 20)))
        return out
    if style == "aero":  # closed blades for low drag
        out = _barrel("rim") + _hub(0.40, 0.17, bolts=0)
        out.append(("rim", _ring(_spoke(r, 0.55 * s**1.3, 0.13 + 0.10 * s, dish(0.41, 0.45, 1), 0.07, 0.25), 5)))
        out.append(("gloss_black", _ring(_spoke(r, 0.55 * s**1.3 + 0.12, 0.10 + 0.25 * s, dish(0.36, 0.40, 1), 0.05, 0.25), 5, np.pi / 5)))
        return out
    if style == "blade":  # directional aero wheel for the i cars
        out = _barrel("rim") + _hub(0.36, 0.16, bolts=0)
        out.append(("rim", _ring(_spoke(r, 0.35 * s, 0.075 + 0.055 * s, dish(0.37, 0.45, 1.1), 0.10, 0.25), 10)))
        out.append(("gloss_black", lathe([(0.24, 0.15), (0.27, 0.5), (0.32, 0.92), (0.30, 0.92), (0.22, 0.5), (0.20, 0.15)], 60, "y", 40)))
        return out
    if style == "steel":  # painted steel disc with chrome cap
        out = _barrel("rim")
        out.append(("rim", lathe([(0.10, 0.0), (0.12, 0.30), (0.26, 0.42), (0.30, 0.52), (0.20, 0.72), (0.16, 0.90), (0.10, 0.90), (0.14, 0.72), (0.24, 0.52), (0.06, 0.30), (0.04, 0.0)], 64, "y", 45)))
        out.append(("chrome", lathe([(0.22, 0.47), (0.28, 0.45), (0.36, 0.38), (0.40, 0.24), (0.42, 0.10), (0.425, 0.0)], 56, "y", 60)))
        out += [(m, q.moved((0, 0.43, 0))) for m, q in roundel_flat(0.10)]
        slot = rbox((0.13, 0.02, 0.055), 0.009).moved((0.72, 0.195, 0))
        out.append(("trim_black", _ring(slot, 14)))
        return out
    if style == "campagnolo":  # cast disc with a ring of openings
        out = _barrel("rim")
        out.append(("rim", lathe([(0.24, 0.0), (0.24, 0.34), (0.32, 0.46), (0.36, 0.66), (0.40, 0.90), (0.30, 0.90), (0.27, 0.66), (0.20, 0.46), (0.12, 0.34), (0.10, 0.0)], 64, "y", 45)))
        a = np.linspace(-0.30, 0.30, 12)
        sec = np.vstack([np.stack([0.86 * np.cos(a), 0.86 * np.sin(a)], 1), np.stack([0.50 * np.cos(a[::-1] * 0.8), 0.50 * np.sin(a[::-1] * 0.8)], 1)])
        from .geom import round_poly

        slot = extrude(round_poly(sec, 0.05, 4), 0.012, "y", 0.0).rotated((0, 0, 1), 0.155).moved((0, 0.268, 0))
        out.append(("void", _ring(slot, 5)))
        ridge = _spoke(L(0.30, 0.92, 10), np.zeros(10), 0.12, 0.30 + 0.13 * L(0, 1, 10), 0.09)
        out.append(("rim", _ring(ridge, 5, np.pi / 5)))
        return out + _hub(0.30, 0.16)
    if style == "knockoff":  # centre-lock disc wheel, pre-war and fifties
        out = _barrel("rim")
        out.append(("rim", lathe([(0.20, 0.0), (0.22, 0.30), (0.30, 0.55), (0.22, 0.75), (0.18, 0.90), (0.12, 0.90), (0.16, 0.75), (0.24, 0.55), (0.14, 0.30), (0.12, 0.0)], 64, "y", 45)))
        hole = lathe([(0, 0), (0, 0.05), (0.012, 0.05), (0.012, 0)], 16, "y", 30).rotated((0, 0, 1), 0.35).moved((0.70, 0.243, 0))
        out.append(("trim_black", _ring(hole, 16)))
        out.append(("chrome", lathe([(0.20, 0.17), (0.34, 0.15), (0.40, 0.09), (0.42, 0.0)], 32, "y", 40)))
        ear = rbox((0.17, 0.05, 0.05), 0.014).moved((0.12, 0.33, 0))
        out.append(("chrome", _ring(ear, 2)))
        return out
    raise KeyError(style)


RIMS = ["bbs", "m_double", "m_parallel", "csl", "m_v", "star", "turbine", "aero", "blade", "steel", "campagnolo", "knockoff"]


def tyre(R, rim_r, w):
    """Tyre with rounded shoulders and four circumferential grooves (metres, axle on y)."""
    h = w / 2
    sw = R - rim_r
    side = [(h * 0.80, rim_r * 0.985), (h * 0.93, rim_r + sw * 0.10), (h * 1.00, rim_r + sw * 0.34), (h * 1.015, rim_r + sw * 0.52), (h * 0.985, rim_r + sw * 0.74), (h * 0.93, rim_r + sw * 0.89), (h * 0.84, R - 0.004)]
    tread = [(h * 0.76, R)]
    gw, gd = 0.0045, 0.006
    for c in (0.46, 0.16, -0.16, -0.46):
        y = h * c
        tread += [(y + gw, R + 0.0006), (y + gw * 0.7, R - gd), (y - gw * 0.7, R - gd), (y - gw, R + 0.0006)]
    prof = side + tread + [(-a, b) for a, b in reversed(side + [(h * 0.76, R)])]
    prof += [(-h * 0.6, rim_r * 0.96), (h * 0.6, rim_r * 0.96), prof[0]]
    return lathe(prof, 72, "y", 38)


def brake(rim_r, w):
    r = rim_r * 0.80
    out = [("disc", lathe([(0.012, r * 0.52), (0.013, r), (-0.013, r), (-0.012, r * 0.52), (0.012, r * 0.52)], 64, "y", 30))]
    out.append(("metal_dark", lathe([(-0.02, 0.0), (-0.02, r * 0.55), (0.030, r * 0.53), (0.045, r * 0.40), (0.045, 0.0)], 40, "y", 30)))
    d = disc((0, 0, 0), (0, 1, 0), 0.0042, 7)
    hs = [d.moved(((r * q) * np.cos(a), 0.0136, (r * q) * np.sin(a))) for i, a in enumerate(np.linspace(0, TAU, 40, endpoint=False)) for q in (((0.62, 0.80, 0.95)[i % 3]),)]
    out.append(("void", join(hs)))
    return out


def caliper(rim_r):
    r = rim_r * 0.80
    a = np.linspace(-0.62, 0.62, 16)
    outer = np.stack([(r * 1.115) * np.cos(a), (r * 1.115) * np.sin(a)], 1)
    b = np.linspace(0.58, -0.58, 14)
    inner = np.stack([(r * 0.66) * np.cos(b), (r * 0.66) * np.sin(b)], 1)
    body = extrude(np.vstack([outer, inner]), 0.105, "y", 0.004, 0.012)
    rib = [extrude(np.array([(r * 0.74, q - 0.012), (r * 1.07, q - 0.016), (r * 1.07, q + 0.016), (r * 0.74, q + 0.012)]), 0.012, "y", 0.061, 0.003) for q in (-0.055, 0.055)]
    return join([body] + rib)


# ================================================================ seats
# x rearwards, y sideways, z up; origin on the floor below the hip point.
def _rb(P, c, half, r, ang=0.0, about=(0, 0, 0)):
    q = P - np.asarray(about)
    if ang:
        q = q @ rot((0, 1, 0), ang)
    d = np.abs(q - (np.asarray(c, float) - np.asarray(about))) - (np.asarray(half) - r)
    return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - r


SEATS = {
    #            width  bolster  back h  recline  headrest  flutes
    "sport":   dict(w=0.25, b=0.060, h=0.62, a=0.36, hr="split", fl=0.10, shell="trim_black"),
    "bucket":  dict(w=0.255, b=0.085, h=0.66, a=0.33, hr="integral", fl=0.0, shell="carbon"),
    "modern":  dict(w=0.26, b=0.070, h=0.66, a=0.36, hr="integral", fl=0.085, shell="trim_black"),
    "comfort": dict(w=0.26, b=0.040, h=0.62, a=0.38, hr="split", fl=0.12, shell="leather"),
    "classic": dict(w=0.245, b=0.016, h=0.52, a=0.34, hr="post", fl=0.055, shell="leather"),
    "vintage": dict(w=0.245, b=0.012, h=0.42, a=0.32, hr=None, fl=0.050, shell="leather"),
}


def seat(style):
    q = SEATS[style]
    w, b, h, a = q["w"], q["b"], q["h"], q["a"]
    piv = np.array([0.235, 0, 0.235])

    def local(P):  # coordinates along the reclined back
        return (P - piv) @ rot((0, 1, 0), a) + piv

    def f(P):
        P = P * [1, 1, 1]
        y = np.abs(P[:, 1])
        cush = _rb(P, (-0.02, 0, 0.215), (0.275, w * 0.90, 0.075), 0.05, 0.10, (0.2, 0, 0.2))
        Q = P.copy()
        Q[:, 1] = y
        bol = _rb(Q, (-0.01, w - 0.035, 0.238 + b * 0.35), (0.25, 0.045, 0.060 + b * 0.55), 0.042, 0.10, (0.2, 0, 0.2))
        L = local(P)
        z = L[:, 2] - piv[2]
        taper = 1 - 0.20 * smoothstep((z - h * 0.55) / (h * 0.5))
        LL = np.stack([L[:, 0], y / taper, L[:, 2]], 1)
        back = _rb(LL, (piv[0] + 0.045, 0, piv[2] + h / 2 - 0.02), (0.055, w * 0.90, h / 2 + 0.03), 0.045)
        bb = _rb(LL, (piv[0] - 0.002 - b * 0.35, w - 0.035, piv[2] + h * 0.40), (0.052 + b * 0.5, 0.045, h * 0.36), 0.042)
        g = smin(smin(cush, bol, 0.03), smin(back, bb, 0.03), 0.035)
        if q["fl"]:
            fl = q["fl"]
            inside = smoothstep((w * 0.66 - y) / 0.02 + 0.5)
            if style in ("classic", "vintage"):
                c = np.abs(np.sin(np.pi * P[:, 1] / fl))
            else:
                t = np.where(z > 0.06, z, P[:, 0])
                c = np.abs(np.sin(np.pi * t / fl))
            g = g + inside * 0.006 * np.exp(-((c / 0.16) ** 2))
        if q["hr"] == "integral":
            hd = _rb(LL, (piv[0] + 0.040, 0, piv[2] + h + 0.085), (0.045, 0.150, 0.105), 0.042)
            g = smin(g, hd, 0.07)
        elif q["hr"]:
            hh = 0.075 if q["hr"] == "split" else 0.062
            hd = _rb(L, (piv[0] + 0.030, 0, piv[2] + h + 0.070 + hh * 0.5), (0.048, 0.135, hh), 0.040)
            g = np.minimum(g, hd)
        if style == "bucket":  # belt openings and lightening cut-out
            slot = _rb(LL, (piv[0], 0.085, piv[2] + h - 0.075), (0.2, 0.050, 0.022), 0.02)
            slot2 = _rb(LL, (piv[0], 0.205, piv[2] + 0.13), (0.2, 0.012, 0.08), 0.012)
            g = np.maximum(g, -np.minimum(slot, slot2))
        return g

    m = extract(f, (-0.36, 0, 0.09), (0.66, w + 0.09, piv[2] + h + 0.34), 0.0125)

    def insert(P):
        L = local(P)
        z = L[:, 2] - piv[2]
        y = np.abs(P[:, 1])
        front = L[:, 0] - (piv[0] + 0.030)
        backp = np.maximum(np.maximum(y - w * 0.60, z - h * 0.93), np.maximum(front, 0.03 - z))
        cu = np.maximum(np.maximum(y - w * 0.62, 0.225 + (0.1 * (0.2 - P[:, 0])) - P[:, 2]), np.maximum(-0.215 - P[:, 0], z - 0.03))
        return np.minimum(backp, cu)

    ins, rest = split(m, insert(m.V), f)

    def shell(P):
        L = local(P)
        return (piv[0] + 0.062) - L[:, 0]

    out = [("leather2", mirror_weld(ins))]
    seams = []
    for idx, closed in border_loops(ins, 0.2, skip_seam=True):
        seams.append(sweep(ins.V[idx], ins.N[idx], closed, round_profile(0.006, 0.005, 2, -0.0015), step=0.016, smooth=1))
    sm = join(seams)
    out.append(("stitch", join([sm, sm.mirrored()])))
    if q["shell"] != "leather":
        sh, rest = split(rest, np.maximum(shell(rest.V), 0.20 - rest.V[:, 2]), f)
        out.append((q["shell"], mirror_weld(sh)))
    out.append(("leather", mirror_weld(rest)))
    if q["hr"] in ("split", "post"):
        R = rot((0, 1, 0), a)
        for y in (-0.055, 0.055):
            p = np.array([[piv[0] + 0.04, y, piv[2] + h - 0.03], [piv[0] + 0.04, y, piv[2] + h + 0.09]])
            out.append(("chrome", tube((p - piv) @ R.T + piv, 0.006, 8)))
    base = [rbox((0.50, 0.035, 0.030), 0.008, (0.0, y, 0.035)) for y in (-0.18, 0.18)]
    base.append(rbox((0.42, 0.38, 0.11), 0.03, (0.0, 0, 0.115)))
    out.append(("trim_black", join(base)))
    return out


def bench(width, h=0.52, a=0.42, rests=2, split_mid=True):
    """Rear bench: two scalloped places."""
    piv = np.array([0.22, 0, 0.215])

    def f(P):
        y = np.abs(P[:, 1])
        c = np.abs(y - width * 0.25)
        dish = 0.022 * np.exp(-((c / 0.13) ** 2))
        cu = _rb(P + np.stack([0 * y, 0 * y, dish], 1), (-0.02, 0, 0.20), (0.25, width / 2, 0.085), 0.05, 0.10, (0.2, 0, 0.2))
        L = (P - piv) @ rot((0, 1, 0), a) + piv
        L = L - np.stack([dish, 0 * y, 0 * y], 1)
        bk = _rb(L, (piv[0] + 0.05, 0, piv[2] + h / 2), (0.055, width / 2, h / 2 + 0.02), 0.045)
        g = smin(cu, bk, 0.03)
        for yy in ([width * 0.26] if rests else []):
            hd = _rb(np.stack([L[:, 0], y, L[:, 2]], 1), (piv[0] + 0.05, yy, piv[2] + h + 0.06), (0.040, 0.12, 0.05), 0.035)
            g = np.minimum(g, hd)
        return g + 0.005 * np.exp(-(((c - 0.155) / 0.008) ** 2))

    m = extract(f, (-0.33, 0, 0.09), (0.66, width / 2 + 0.05, piv[2] + h + 0.2), 0.0165)

    def ins(P):
        L = (P - piv) @ rot((0, 1, 0), a) + piv
        c = np.abs(np.abs(P[:, 1]) - width * 0.25) - 0.155
        z = L[:, 2] - piv[2]
        return np.maximum(c, np.minimum(np.maximum(np.maximum(L[:, 0] - piv[0] - 0.04, z - h * 0.92), 0.03 - z), np.maximum(np.maximum(-0.21 - P[:, 0], z - 0.03), 0.22 - P[:, 2])))

    i, r = split(m, ins(m.V), f)
    return [("leather2", mirror_weld(i)), ("leather", mirror_weld(r))]


# ================================================================ steering wheels
# Wheel plane is y-z, facing the driver (+x). Origin at the hub.
STEERING = ["m_sport", "m_classic", "m_modern", "wood", "yoke"]


def steering(style):
    out = []
    R = {"m_sport": 0.186, "m_classic": 0.190, "m_modern": 0.184, "wood": 0.205, "yoke": 0.183}[style]
    n = 72
    a = np.linspace(0, TAU, n, endpoint=False)
    rad = np.full(n, 0.0150)
    y, z = R * np.cos(a), R * np.sin(a)
    if style in ("m_modern", "yoke"):
        z = np.where(z < -R * 0.80, -R * 0.80 + (z + R * 0.80) * 0.18, z)
    if style == "yoke":
        z = np.where(z > R * 0.80, R * 0.80 + (z - R * 0.80) * 0.25, z)
    if style in ("m_sport", "m_modern", "yoke"):  # thumb rests
        for c in (0.62, np.pi - 0.62):
            rad = rad + 0.0035 * np.exp(-(((a - c) / 0.20) ** 2))
    if style == "wood":
        rad = np.full(n, 0.0125)
    P = np.stack([0 * a, y, z], 1)
    out.append(("wood" if style == "wood" else "leather_wheel", tube(P, rad, 14, True, up=(1, 0, 0))))

    def spoke(ang, w0, w1, mat, x0=-0.030, t=0.012):
        s = np.linspace(0.045, R - 0.004, 8)
        m = _spoke(s, np.full(8, ang), np.linspace(w0, w1, 8), np.linspace(-x0, 0.004, 8) * 0 + np.linspace(0.016, 0.002, 8), t, 0.3)
        # local (x cos, y=up, z sin) -> plane (y,z), face +x
        V = np.stack([m.V[:, 1], m.V[:, 0], m.V[:, 2]], 1)
        N = np.stack([m.N[:, 1], m.N[:, 0], m.N[:, 2]], 1)
        out.append((mat, Mesh(V, m.F[:, ::-1], N)))

    if style == "wood":
        for q in (0.0, np.pi, -np.pi / 2):
            spoke(q, 0.034, 0.026, "chrome", t=0.004)
            for k in (0.35, 0.55, 0.75):
                out.append(("void", disc((0.0135 - k * 0.010, R * k * np.cos(q), R * k * np.sin(q)), (1, 0, 0), 0.007, 14)))
        out.append(("gloss_black", lathe([(-0.03, 0.0), (-0.03, 0.045), (0.018, 0.045), (0.028, 0.034), (0.030, 0.0)], 36, "x", 32)))
        br = 0.024
        bx = 0.031
    elif style == "m_classic":
        for q in (0.05, np.pi - 0.05, -np.pi / 2):
            spoke(q, 0.075, 0.032, "trim_black")
        out.append(("trim_black", lathe([(-0.04, 0.0), (-0.04, 0.070), (0.012, 0.070), (0.026, 0.056), (0.030, 0.0)], 40, "x", 32)))
        br, bx = 0.021, 0.0305
        for i, m in enumerate(("m_blue", "m_navy", "m_red")):
            out.append((m, rbox((0.004, 0.0065, 0.024), 0.001, (0.008, 0.006 * 0 + (i - 1) * 0.0072, -0.122))))
    else:
        for q in (0.02, np.pi - 0.02):
            spoke(q, 0.082, 0.040, "trim_black")
            spoke(q - 0.12 * np.sign(np.cos(q)) * 1.0, 0.030, 0.016, "satin", t=0.006)
        for q in (-np.pi / 2 - 0.16, -np.pi / 2 + 0.16):
            spoke(q, 0.030, 0.022, "satin", t=0.010)
        pad = [(-0.075, 0.030), (0.075, 0.030), (0.068, -0.030), (0.030, -0.062), (-0.030, -0.062), (-0.068, -0.030)]
        from .geom import round_poly

        out.append(("dash", extrude(round_poly(pad, 0.03), 0.050, "x", 0.004, 0.012)))
        br, bx = 0.021, 0.0300
        for sg in (-1, 1):  # buttons and shift paddles
            for k in range(3):
                out.append(("gloss_black", rbox((0.006, 0.022, 0.011), 0.003, (0.016, sg * 0.108, 0.016 - k * 0.015))))
            out.append(("satin", rbox((0.006, 0.030, 0.090), 0.003, (-0.030, sg * 0.128, 0.022))))
        for i, m in enumerate(("m_blue", "m_navy", "m_red")):
            out.append((m, rbox((0.004, 0.004, 0.018), 0.001, (0.0115, 0.090 + i * 0.0046, -0.030))))
        if style == "m_modern":  # twelve o'clock marker
            out.append(("m_red", tube(P[(a > np.pi / 2 - 0.10) & (a < np.pi / 2 + 0.10)], 0.0158, 14, up=(1, 0, 0))))
    out.append(("chrome", torus((bx, 0, 0), (1, 0, 0), br, 0.0018, 28, 6)))
    out.append(("trim_black", disc((bx, 0, 0), (1, 0, 0), br, 28)))
    for m, q in roundel_flat(br * 0.66):
        V = np.stack([q.V[:, 1] + bx + 0.001, q.V[:, 0], q.V[:, 2]], 1)
        out.append((m, Mesh(V, q.F[:, ::-1], np.tile([1.0, 0, 0], (len(V), 1)))))
    out.append(("trim_black", lathe([(-0.18, 0.0), (-0.18, 0.040), (-0.02, 0.040), (-0.02, 0.0)], 24, "x", 30)))
    return out


# ================================================================ engines (as seen under the hood)
def engine(kind):
    """Origin at the crank centre below the front cylinder; x rearwards. Roughly to scale."""
    out = []
    A = lambda m, q: out.append((m, q))
    if kind.startswith("i"):
        n = int(kind[1])
        turbo = kind.endswith("t")
        ln = n * 0.093 + 0.06
        tilt = 0.42 if n == 6 else 0.26  # BMW cants its straight engines over

        def T(m):
            return m.rotated((1, 0, 0), -tilt)

        A("engine", T(rbox((ln, 0.24, 0.34), 0.02, (ln / 2, 0, 0.12))))
        A("engine", T(rbox((ln + 0.01, 0.26, 0.10), 0.02, (ln / 2, 0, 0.34))))
        cover = rbox((ln - 0.02, 0.215, 0.075), 0.03, (ln / 2, 0, 0.42))
        A("engine_cover", T(cover))
        for i in range(-3, 4):
            A("engine", T(rbox((ln - 0.10, 0.007, 0.008), 0.003, (ln / 2, i * 0.022, 0.459))))
        for i, m in enumerate(("m_blue", "m_navy", "m_red")):
            A(m, T(rbox((0.028, 0.013, 0.003), 0.001, (ln * 0.80, (i - 1) * 0.014, 0.4655))))
        A("satin", T(lathe([(0, 0), (0, 0.030), (0.018, 0.030), (0.022, 0.020), (0.022, 0)], 24, "z", 30).moved((ln * 0.16, 0.045, 0.455))))
        for i in range(n):  # individual intake runners feeding a plenum
            x = 0.075 + i * 0.093
            pth = [(x, 0.12, 0.35), (x, 0.20, 0.375), (x, 0.28, 0.36), (x, 0.34, 0.31)]
            A("satin", T(tube(pth, 0.024, 12)))
        A("engine_cover" if turbo else "metal_dark", T(tube([(0.02, 0.36, 0.29), (ln * 0.5, 0.375, 0.29), (ln - 0.02, 0.36, 0.29)], [0.055, 0.062, 0.055], 18)))
        for i in range(n):
            x = 0.075 + i * 0.093
            A("metal_dark", T(tube([(x, -0.12, 0.31), (x + 0.02, -0.19, 0.26), (ln * 0.55, -0.22, 0.12)], 0.018, 9)))
        if turbo:
            for x in (0.24, 0.42) if n == 6 else (0.24,):
                A("engine", T(lathe([(-0.05, 0.03), (-0.045, 0.07), (0.02, 0.075), (0.05, 0.045), (0.05, 0.0), (-0.05, 0)], 28, "x", 40).moved((x, -0.24, 0.20))))
            A("trim_black", T(tube([(0.20, -0.28, 0.24), (-0.02, -0.28, 0.30), (-0.10, -0.10, 0.30), (-0.08, 0.20, 0.28), (0.04, 0.36, 0.29)], 0.034, 14)))
        A("trim_black", rbox((0.05, 0.30, 0.30), 0.02, (-0.035, 0.0, 0.16)))
        for y, z, r in ((0.0, 0.0, 0.075), (0.13, 0.14, 0.045), (-0.13, 0.12, 0.050), (0.02, 0.25, 0.045)):
            A("metal_dark", lathe([(-0.09, 0), (-0.09, r), (-0.065, r), (-0.065, 0)], 28, "x", 30).moved((0, y, z)))
    elif kind[0] == "v":
        n = int(kind[1:].rstrip("t")) // 2
        turbo = kind.endswith("t")
        ln = n * 0.104 + 0.07
        A("engine", rbox((ln, 0.26, 0.26), 0.02, (ln / 2, 0, 0.06)))
        for sg in (-1, 1):
            T = lambda m, sg=sg: m.rotated((1, 0, 0), -sg * 0.75)
            A("engine", T(rbox((ln, 0.19, 0.30), 0.02, (ln / 2, 0, 0.22))))
            A("engine_cover", T(rbox((ln - 0.01, 0.18, 0.07), 0.025, (ln / 2, 0, 0.40))))
            for i in range(-2, 3):
                A("engine", T(rbox((ln - 0.12, 0.007, 0.008), 0.003, (ln / 2, i * 0.024, 0.437))))
            for i in range(n):
                x = 0.09 + i * 0.104
                A("metal_dark", T(tube([(x, sg * 0.09, 0.30), (x, sg * 0.17, 0.26), (x + 0.04, sg * 0.20, 0.12)], 0.018, 9)))
        if turbo:
            A("engine_cover", rbox((ln - 0.02, 0.26, 0.07), 0.03, (ln / 2, 0, 0.47)))
            for x in (0.14, 0.32):
                A("metal_dark", lathe([(0, 0), (0, 0.055), (0.05, 0.055), (0.05, 0)], 24, "z", 30).moved((x, 0, 0.44)))
        else:
            A("metal_dark", rbox((ln - 0.02, 0.36, 0.11), 0.045, (ln / 2, 0, 0.475)))
            for i in range(n):
                for sg in (-1, 1):
                    x = 0.09 + i * 0.104
                    A("satin", tube([(x, sg * 0.05, 0.36), (x, sg * 0.07, 0.42), (x, sg * 0.10, 0.45)], 0.030, 14))
        for i, m in enumerate(("m_blue", "m_navy", "m_red")):
            A(m, rbox((0.030, 0.014, 0.003), 0.001, (ln * 0.55, (i - 1) * 0.015, 0.531 if not turbo else 0.5065)))
        A("trim_black", rbox((0.05, 0.42, 0.34), 0.02, (-0.035, 0.0, 0.16)))
        for y, z, r in ((0.0, 0.0, 0.08), (0.17, 0.22, 0.05), (-0.17, 0.22, 0.05), (0.0, 0.26, 0.05)):
            A("metal_dark", lathe([(-0.09, 0), (-0.09, r), (-0.065, r), (-0.065, 0)], 28, "x", 30).moved((0, y, z)))
    elif kind == "single":  # Isetta: air-cooled single
        A("engine", rbox((0.26, 0.22, 0.20), 0.03, (0.13, 0, 0.0)))
        for i in range(7):
            A("engine", rbox((0.17, 0.16, 0.006), 0.003, (0.13, 0, 0.12 + i * 0.017)))
        A("trim_black", rbox((0.20, 0.20, 0.05), 0.02, (0.13, 0, 0.26)))
        A("metal_dark", lathe([(-0.05, 0), (-0.05, 0.11), (0.0, 0.11), (0.0, 0)], 32, "x", 30))
    elif kind == "ev":  # sealed front cover over the drive unit
        A("trim_black", rbox((0.62, 0.95, 0.10), 0.04, (0.28, 0, 0.42)))
        A("satin", rbox((0.40, 0.012, 0.006), 0.002, (0.28, 0.26, 0.473)))
        A("satin", rbox((0.40, 0.012, 0.006), 0.002, (0.28, -0.26, 0.473)))
        A("engine", rbox((0.34, 0.46, 0.26), 0.06, (0.28, 0, 0.16)))
        for y in (-0.10, 0.10):
            A("m_hv", tube([(0.20, y, 0.30), (0.10, y * 1.6, 0.33), (-0.02, y * 2.4, 0.26)], 0.013, 10))
    return out
