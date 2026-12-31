"""Shared components: wheels, tyres, brakes, seats, steering wheels and engines."""
from __future__ import annotations

import numpy as np

from .geom import (
    Mesh, disc, extract, extrude, grid, join, lathe, mirror_weld, rbox, rot, smax, smin, smoothstep, split,
    border_loops, round_profile, sweep, torus, tube, with_normals,
)

TAU = 2 * np.pi


# ================================================================ wheels
# Rims are normalised: radius 1, width 1, axle on y, face towards +y.
def _ring(m, n, off=0.0):
    return join([m.rotated((0, 1, 0), TAU * i / n + off) for i in range(n)])


BARREL = [(0.500, 0.970), (0.508, 0.985), (0.505, 1.003), (0.485, 1.012), (0.460, 0.990), (0.445, 0.965), (0.36, 0.935), (0.10, 0.895), (-0.34, 0.905), (-0.44, 0.955), (-0.48, 1.01), (-0.50, 1.0), (-0.47, 0.94), (-0.36, 0.875), (0.10, 0.860), (0.34, 0.880), (0.44, 0.925)]


def roundel_flat(r):
    """Quartered centre of the badge, lying in the x-z plane facing +y."""
    out = []
    for q in range(4):
        a = np.linspace(q * np.pi / 2, (q + 1) * np.pi / 2, 9)
        V = np.vstack([[0, 0, 0], np.stack([r * np.cos(a), 0 * a, r * np.sin(a)], 1)])
        F = np.stack([np.zeros(8, int), np.arange(2, 10), np.arange(1, 9)], 1)
        out.append(("badge_white" if q % 2 else "badge_blue", Mesh(V, F, np.tile([0, 1.0, 0], (10, 1)))))
    return out


def _cast(field, n=1, step=0.0105, y0=-0.30, y1=0.56, barrel=BARREL, blend=0.030):
    """A cast or forged wheel: spokes, hub and barrel flow into each other with fillets.

    `field(r, t, y, a)` describes one of `n` equal sectors: radius, distance across the
    sector, axial position and angle from its centre line."""
    from .geom import Shape2D

    shell = Shape2D(np.array(barrel))
    lo_b, hi_b = min(q[1] for q in barrel) - 0.06, 1.1

    def f(P):
        r = np.hypot(P[:, 0], P[:, 2])
        th = np.arctan2(P[:, 2], P[:, 0])
        k = TAU / n
        a = (th + k / 2) % k - k / 2
        v = np.full(len(P), 0.5)
        j = r > lo_b
        v[j] = shell(P[j, 1], r[j])
        i = (r < 0.985)
        g = np.full(len(P), 0.5)
        g[i] = field(r[i], r[i] * np.sin(a[i]), P[i, 1], a[i])
        g = np.maximum(g, r - 0.955)
        return smin(v, g, blend)

    m = extract(f, (-1.03, y0, -1.03), (1.03, y1, 1.03), step, half=False, proj=3)
    # the plain inner end of the barrel needs no marching cubes
    m, _ = split(m, (y0 + 0.02) - m.V[:, 1])
    rear = lathe([(y0 + 0.02, 0.905), (-0.34, 0.905), (-0.44, 0.955), (-0.48, 1.01), (-0.50, 1.0), (-0.47, 0.94), (-0.36, 0.875), (y0 + 0.02, 0.870)], 64, "y", 40)
    return join([m, rear])


def _arm(t, y, w, face, depth, rr=0.022, crown=0.12, taper=0.35):
    """Cross-section of a spoke of half-width `w` whose face lies at `face`."""
    d = face - y
    w = w * (1 - taper * np.clip(d / np.maximum(depth, 1e-3), 0, 1))  # drafted sides
    top = y - face + crown * w * (t / np.maximum(w, 1e-3)) ** 2
    return smax(smax(np.abs(t) - w, top, rr), (face - depth) - y, 0.03)


def _hubf(r, y, rh, yh, depth=0.45, rr=0.05):
    return smax(smax(r - rh, y - yh, rr), (yh - depth) - y, 0.02)


def rim(style):
    lin = lambda r, a, b, r0=0.18, r1=0.95: a + (b - a) * np.clip((r - r0) / (r1 - r0), 0, 1)
    cur = lambda r, a, b, p, r0=0.18, r1=0.95: a + (b - a) * np.clip((r - r0) / (r1 - r0), 0, 1) ** p
    bolts = lambda yh, n=5, br=0.125, r=0.020: [("metal_dark", _ring(lathe([(yh - 0.05, 0.0), (yh - 0.05, r), (yh + 0.006, r), (yh + 0.012, r * 0.7), (yh + 0.012, 0.0)], 8, "y", 25).moved((br, 0, 0)), n, 0.31))]

    if style == "bbs":  # cross-spoke lattice behind a polished lip
        n = 10
        k = TAU / n

        def f(r, t, y, a):
            face = cur(r, 0.27, 0.36, 1.4)
            g = _hubf(r, y, 0.215, 0.285)
            for sg in (-1, 1):
                off = sg * k * np.clip((r - 0.17) / 0.72, 0, 1.1)
                b = (a - off + k / 2) % k - k / 2
                g = smin(g, _arm(r * np.sin(b), y, lin(r, 0.052, 0.036), face, 0.13, 0.026, 0.18), 0.026)
            return g

        m = _cast(f, n, blend=0.02)
        lip, body = split(m, np.maximum(0.885 - np.hypot(m.V[:, 0], m.V[:, 2]), 0.372 - m.V[:, 1]))
        stud = lathe([(0, 0), (0, 0.010), (0.012, 0.008), (0.012, 0)], 8, "y", 30)
        return [("rim", body), ("chrome", lip), ("chrome", _ring(stud.moved((0.905, 0.385, 0)), 30))] + _cap(0.285, 0.085) + bolts(0.262, 5, 0.145)
    if style == "m_double":  # five split spokes
        def f(r, t, y, a):
            face = cur(r, 0.30, 0.445, 1.5)
            g = _hubf(r, y, 0.19, 0.315)
            for sg in (-1, 1):
                g = smin(g, _arm(t - sg * lin(r, 0.055, 0.165, 0.15), y, lin(r, 0.058, 0.044), face, 0.20), 0.03)
            return g

        return [("rim", _cast(f, 5))] + _cap(0.315, 0.09) + bolts(0.29)
    if style == "m_parallel":  # five pairs of slim parallel spokes
        def f(r, t, y, a):
            face = cur(r, 0.29, 0.435, 1.35)
            g = _hubf(r, y, 0.20, 0.300)
            for sg in (-1, 1):
                g = smin(g, _arm(t - sg * lin(r, 0.066, 0.092), y, lin(r, 0.042, 0.040), face, 0.17, 0.026, 0.10), 0.025)
            return g

        return [("rim", _cast(f, 5))] + _cap(0.300, 0.09) + bolts(0.275)
    if style == "csl":  # ten slender spokes, each forked towards the rim
        def f(r, t, y, a):
            face = cur(r, 0.25, 0.43, 1.4)
            g = _hubf(r, y, 0.20, 0.262)
            fork = 0.112 * np.clip((r - 0.42) / 0.50, 0, 1.1) ** 1.05
            for sg in (-1, 1):
                g = smin(g, _arm(t - sg * fork, y, lin(r, 0.040, 0.026), face, 0.15, 0.024, 0.14), 0.025)
            return g

        return [("rim", _cast(f, 10))] + _cap(0.262, 0.09) + bolts(0.24)
    if style == "m_v":  # forged V-spokes with a slim blade between them
        def f(r, t, y, a):
            face = cur(r, 0.24, 0.455, 1.3)
            g = _hubf(r, y, 0.18, 0.255)
            for sg in (-1, 1):
                g = smin(g, _arm(t - sg * cur(r, 0.030, 0.205, 1.05, 0.15), y, lin(r, 0.050, 0.034), face, 0.18, 0.022, 0.12), 0.028)
            k = TAU / 5
            b = np.abs(a) - k / 2
            g = smin(g, _arm(r * np.sin(b), y, lin(r, 0.030, 0.024), face - 0.035, 0.14, 0.022, 0.10), 0.028)
            return g

        return [("rim", _cast(f, 5))] + _cap(0.255, 0.085) + bolts(0.235)
    if style == "star":  # five broad spokes
        def f(r, t, y, a):
            face = cur(r, 0.31, 0.440, 1.4)
            w = 0.142 - 0.030 * np.clip((r - 0.2) / 0.45, 0, 1) + 0.070 * np.clip((r - 0.66) / 0.30, 0, 1) ** 2
            return smin(_hubf(r, y, 0.21, 0.320), _arm(t, y, w, face, 0.22, 0.035, 0.16), 0.05)

        return [("rim", _cast(f, 5))] + _cap(0.320, 0.09) + bolts(0.29, br=0.135)
    if style == "turbine":  # twenty fine spokes
        def f(r, t, y, a):
            face = cur(r, 0.34, 0.435, 1.2)
            return smin(_hubf(r, y, 0.22, 0.345), _arm(t, y, lin(r, 0.026, 0.030), face, 0.15, 0.020, 0.14, 0.2), 0.022)

        return [("rim", _cast(f, 20, blend=0.02))] + _cap(0.345, 0.10) + bolts(0.320, br=0.155)
    if style == "aero":  # broad swept blades with dark inserts, for low drag
        def f(r, t, y, a):
            s = np.clip((r - 0.16) / 0.80, 0, 1)
            k = TAU / 5
            b = (a - 0.50 * s**1.25 + k / 2) % k - k / 2
            face = cur(r, 0.38, 0.455, 1.0)
            return smin(_hubf(r, y, 0.17, 0.390), _arm(r * np.sin(b), y, lin(r, 0.075, 0.190), face, 0.09, 0.016, 0.03), 0.03)

        dish = lathe([(0.27, 0.12), (0.29, 0.5), (0.36, 0.94), (0.34, 0.94), (0.26, 0.5), (0.24, 0.12)], 72, "y", 40)
        return [("rim", _cast(f, 5)), ("gloss_black", dish)] + _cap(0.390, 0.08)
    if style == "blade":  # directional turbine blades for the i cars
        def f(r, t, y, a):
            s = np.clip((r - 0.16) / 0.80, 0, 1)
            k = TAU / 10
            b = (a - 0.40 * s + k / 2) % k - k / 2
            face = cur(r, 0.34, 0.445, 1.15) - 0.30 * np.clip(r * np.sin(b), -0.05, 0.08)
            return smin(_hubf(r, y, 0.16, 0.355), _arm(r * np.sin(b), y, lin(r, 0.032, 0.052), face, 0.12, 0.024, 0.0), 0.024)

        back = lathe([(0.22, 0.15), (0.25, 0.5), (0.31, 0.93), (0.29, 0.93), (0.20, 0.5), (0.18, 0.15)], 60, "y", 40)
        return [("rim", _cast(f, 10, blend=0.022)), ("gloss_black", back)] + _cap(0.355, 0.08)
    if style == "steel":  # painted steel disc with a chrome cap
        disc_p = [(0.10, 0.0), (0.12, 0.30), (0.235, 0.40), (0.285, 0.50), (0.275, 0.58), (0.17, 0.74), (0.14, 0.84), (0.16, 0.93), (0.12, 0.93), (0.10, 0.84), (0.13, 0.72), (0.235, 0.57), (0.245, 0.50), (0.20, 0.42), (0.08, 0.31), (0.06, 0.0)]

        def f(r, t, y, a):
            from .geom import Shape2D

            d = Shape2D(np.array(disc_p))(y, r)
            slot = np.maximum(np.abs(t) - 0.050, np.abs(r - 0.735) - 0.020)
            return smax(d, -slot, 0.012)

        cap = lathe([(0.215, 0.475), (0.235, 0.480), (0.250, 0.468), (0.270, 0.435), (0.325, 0.36), (0.365, 0.25), (0.382, 0.13), (0.386, 0.0)], 64, "y", 40)
        dark = lathe([(0.04, 0.60), (0.05, 0.90), (0.03, 0.90), (0.02, 0.60)], 40, "y", 30)
        return [("rim", _cast(f, 14, blend=0.015)), ("chrome", cap), ("void", dark)] + [(m, q.moved((0, 0.389, 0))) for m, q in roundel_flat(0.085)]
    if style == "campagnolo":  # cast disc with a ring of round-cornered openings
        disc_p = [(0.20, 0.0), (0.21, 0.32), (0.29, 0.50), (0.34, 0.70), (0.38, 0.94), (0.28, 0.94), (0.24, 0.70), (0.17, 0.50), (0.08, 0.34), (0.06, 0.0)]

        def f(r, t, y, a):
            from .geom import Shape2D

            d = Shape2D(np.array(disc_p))(y, r)
            lim = 0.40 * r - 0.055
            slot = smax(smax(np.abs(t) - lim, 0.42 - r, 0.10), r - 0.80, 0.10)
            k = TAU / 5
            b = np.abs(a) - k / 2
            rib = _arm(r * np.sin(b), y, lin(r, 0.055, 0.075), cur(r, 0.28, 0.42, 1.2), 0.12, 0.03, 0.25)
            return smin(smax(d, -slot, 0.045), rib, 0.05)

        nut = lathe([(0.20, 0.115), (0.29, 0.110), (0.33, 0.085), (0.335, 0.0)], 6, "y", 20)
        dark = lathe([(0.00, 0.40), (0.02, 0.84), (0.0, 0.84), (-0.02, 0.40)], 40, "y", 30)
        return [("rim", _cast(f, 5)), ("satin", nut), ("void", dark)] + [(m, q.moved((0, 0.338, 0))) for m, q in roundel_flat(0.060)]
    if style == "knockoff":  # perforated centre-lock disc wheel
        disc_p = [(0.18, 0.0), (0.20, 0.30), (0.285, 0.46), (0.285, 0.56), (0.20, 0.74), (0.17, 0.84), (0.19, 0.93), (0.14, 0.93), (0.12, 0.84), (0.15, 0.72), (0.235, 0.55), (0.235, 0.48), (0.14, 0.32), (0.12, 0.0)]

        def f(r, t, y, a):
            from .geom import Shape2D

            return smax(Shape2D(np.array(disc_p))(y, r), 0.050 - np.hypot(t, r - 0.715), 0.010)

        dark = lathe([(0.06, 0.60), (0.07, 0.90), (0.05, 0.90), (0.04, 0.60)], 40, "y", 30)
        cone = lathe([(0.18, 0.200), (0.24, 0.195), (0.30, 0.165), (0.38, 0.145), (0.42, 0.115), (0.435, 0.06), (0.438, 0.0)], 40, "y", 35)
        ear = _ring(rbox((0.20, 0.055, 0.060), 0.022).moved((0.125, 0.345, 0)), 2)
        return [("rim", _cast(f, 16, blend=0.015)), ("chrome", cone), ("chrome", ear), ("void", dark)]
    raise KeyError(style)


def _cap(y, r):
    """Centre cap with the roundel."""
    ring = lathe([(y - 0.03, r * 1.10), (y + 0.004, r * 1.10), (y + 0.010, r * 1.03), (y + 0.006, r * 0.96), (y + 0.006, 0.0)], 40, "y", 30)
    return [("gloss_black", ring), ("chrome", torus((0, y + 0.007, 0), (0, 1, 0), r * 0.98, 0.005, 40, 6))] + [(m, q.moved((0, y + 0.0085, 0))) for m, q in roundel_flat(r * 0.66)]


RIMS = ["bbs", "m_double", "m_parallel", "csl", "m_v", "star", "turbine", "aero", "blade", "steel", "campagnolo", "knockoff"]


def tyre(R, rim_r, w):
    """Tyre with a rim protector, moulded sidewall bands and four tread grooves (metres, axle on y)."""
    h = w / 2
    sw = R - rim_r
    band = 0.0011
    side = [
        (h * 0.84, rim_r * 0.985), (h * 0.95, rim_r + sw * 0.03), (h * 1.005, rim_r + sw * 0.09), (h * 1.010, rim_r + sw * 0.14), (h * 0.990, rim_r + sw * 0.17),
        (h * 1.000, rim_r + sw * 0.27), (h * 1.006, rim_r + sw * 0.40), (h * 1.006 + band, rim_r + sw * 0.41), (h * 1.002 + band, rim_r + sw * 0.52), (h * 1.002, rim_r + sw * 0.53),
        (h * 0.985, rim_r + sw * 0.66), (h * 0.958, rim_r + sw * 0.78), (h * 0.958 + band, rim_r + sw * 0.79), (h * 0.925 + band, rim_r + sw * 0.88), (h * 0.915, rim_r + sw * 0.89), (h * 0.872, R - sw * 0.040), (h * 0.82, R - 0.0025),
    ]
    tread = [(h * 0.76, R)]
    gw, gd = 0.0045, 0.006
    for c in (0.46, 0.16, -0.16, -0.46):
        y = h * c
        tread += [(y + gw, R + 0.0006), (y + gw * 0.7, R - gd), (y - gw * 0.7, R - gd), (y - gw, R + 0.0006)]
    prof = side + tread + [(-a, b) for a, b in reversed(side + [(h * 0.76, R)])]
    prof += [(-h * 0.6, rim_r * 0.96), (h * 0.6, rim_r * 0.96), prof[0]]
    return lathe(prof, 96, "y", 26)


def brake(rim_r, w):
    r = rim_r * 0.80
    out = [("disc", lathe([(0.012, r * 0.52), (0.013, r), (-0.013, r), (-0.012, r * 0.52), (0.012, r * 0.52)], 64, "y", 30))]
    out.append(("metal_dark", lathe([(-0.02, 0.0), (-0.02, r * 0.55), (0.030, r * 0.53), (0.045, r * 0.40), (0.045, 0.0)], 40, "y", 30)))
    d = disc((0, 0, 0), (0, 1, 0), 0.0042, 7)
    hs = [d.moved(((r * q) * np.cos(a), 0.0136, (r * q) * np.sin(a))) for i, a in enumerate(np.linspace(0, TAU, 40, endpoint=False)) for q in (((0.62, 0.80, 0.95)[i % 3]),)]
    out.append(("void", join(hs)))
    return out


def drum(rim_r, w):
    """Finned brake drum, as fitted before discs took over."""
    r = rim_r * 0.80
    prof = [(-0.055, 0.0), (-0.055, r)]
    for i in range(5):  # cooling fins around the rim of the drum
        y = -0.050 + i * 0.020
        prof += [(y, r + 0.007), (y + 0.006, r + 0.007), (y + 0.008, r), (y + 0.014, r)]
    prof += [(0.050, r * 0.97), (0.058, r * 0.60), (0.062, 0.0)]
    return lathe(prof, 56, "y", 30)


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
