"""Cabins, door cards, engine bays and luggage spaces, all fitted to the body's own surface."""
from __future__ import annotations

import numpy as np

from .geom import (
    Mesh, Shape2D, as_curve, disc, extract, extrude, field_normals, flange, join, lathe, mirror_weld, rbox,
    resample, round_poly, round_profile, smax, smin, split, sweep, torus, tube,
)
from . import parts

TAU = 2 * np.pi


def build(car):
    _wells(car)
    if car.S.get("cabin"):
        _shell(car)
        n = len(car.parts)
        _dash(car)
        _console(car)
        _trim_to_body(car, n, 0.012 if car.B.open else 0.050)
        _doors(car)
        n = len(car.parts)
        _seats(car)
        _trim_to_body(car, n, 0.050)
    n = len(car.parts)
    _bay(car)
    _trim_to_body(car, n, 0.022)
    _luggage(car)
    _lids(car)


def _trim_to_body(car, start, clear):
    """Trim fittings so nothing breaks through the bodywork, whatever the car's shape."""
    for p in car.parts[start:]:
        d = np.maximum(car.B(p.mesh.V) + clear, car.B.wells(p.mesh.V, 0.045))
        if (d > 0).any():
            p.mesh, _ = split(p.mesh, d)
    car.parts[start:] = [p for p in car.parts[start:] if len(p.mesh.F)]


def _cut(m, fields):
    for f in fields:
        if len(m.F):
            _, m = split(m, f(m.V))
    return m


def _glass(car):
    return car.fields.get("glass", [])


def _wells(car):
    """Dark liners behind the wheels."""
    B = car.B
    for a in car.S["arches"]:
        r = a.get("liner", min(a["rx"], a["rz"])) + 0.018
        yo = a["yo"] if "yo" in a else float(B.on_side(a["x"], a["z"] + a["rz"] + 0.02)[0, 1]) - 0.030
        yi = a.get("ymin", 0.42) + 0.02
        m = lathe([(yo, r), (yi + 0.03, r), (yi, r - 0.03), (yi, 0.0)], 56, "y", 50)
        m = Mesh(m.V + [a["x"], 0, a["z"]], m.F, m.N)
        cen = np.array([a["x"], yo, a["z"]])
        if ((cen - m.V) * m.N).sum(1).mean() < 0:
            m = m.flip()
        _, m = split(m, m.V[:, 2] - (B.bottom(m.V[:, 0]) + 0.02))
        car.both("body", "underbody", m)


def _shell(car):
    S, B, c = car.S, car.B, car.S["cabin"]
    t, zf = 0.056, c.get("floor", 0.21)
    x0, x1 = c["x0"], c["x1"]

    def f(P):
        v = smax(smax(B(P) + t, x0 - P[:, 0], 0.06), smax(P[:, 0] - x1, zf - P[:, 2], 0.08), 0.08)
        return smax(v, B.wells(P), 0.03)

    m = extract(f, (x0 - 0.05, 0, zf - 0.05), (x1 + 0.05, max(p[1] for p in S["W"]) + 0.02, car.zmax), 0.030)
    doors = [car.fields[d["name"]] for d in S.get("doors", [])]
    m = _cut(m, [lambda P, g=g: np.maximum(g(P) - 0.001, -0.140 - B(P)) for g in doors] + [lambda P, g=g: g(P) for g in _glass(car)])
    if "front_door" in car.fields:
        g = car.fields["front_door"]
        m = _cut(m, [lambda P: g(P)])
    if B.open:
        m = _cut(m, [car.cockpit_field()])
    car.cabin_f = f
    m = mirror_weld(m)
    fl, m = split(m, m.V[:, 2] - (zf + 0.045))
    car.add("body", "carpet", fl.flip())
    if B.has_roof and not B.open:
        top, m = split(m, (B.zbelt(m.V[:, 0]) - 0.005) - m.V[:, 2])
        car.add("body", "headliner", top.flip())
    car.add("body", "dash", m.flip())
    if B.open:  # finished rim around the cockpit
        sh = round_poly(S["cockpit"], 0.12)
        keep = sh[:, 1] > 0.001
        i = np.argmax(~keep) if (~keep).any() else 0
        p = np.roll(sh, -i, 0)
        p = p[p[:, 1] > 0.0005]
        car.strip("top", p, S.get("cockpit_trim", "leather"), "body", w=0.045, h=0.026, base=-0.008, smooth=2)


def _gauge(car, node, c, r, ang, numbers=9, mat="gauge_tick"):
    """Dial with real tick marks and needle; faces the driver, tilted by `ang`."""
    n = np.array([np.cos(ang), 0, np.sin(ang)])
    up = np.array([-np.sin(ang), 0, np.cos(ang)])
    right = np.array([0, 1.0, 0])
    c = np.asarray(c, float)
    car.add(node, "gauge", disc(c, n, r, 40))
    car.add(node, "chrome", torus(c, n, r * 1.03, r * 0.035, 40, 6))
    ticks = []
    for i in range(numbers * 4 + 1):
        a = np.radians(225 - 270 * i / (numbers * 4))
        big = i % 4 == 0
        r0, r1, w = r * (0.74 if big else 0.84), r * 0.92, r * (0.022 if big else 0.011)
        d, s = right * np.cos(a) + up * np.sin(a), -right * np.sin(a) + up * np.cos(a)
        V = np.array([c + d * r0 - s * w, c + d * r1 - s * w, c + d * r1 + s * w, c + d * r0 + s * w]) + n * 0.0012
        F = np.array([[0, 1, 2], [0, 2, 3]])
        if np.cross(V[1] - V[0], V[2] - V[0]) @ n < 0:
            F = F[:, ::-1]
        ticks.append(Mesh(V, F, np.tile(n, (4, 1))))
    car.add(node, mat, join(ticks))
    a = np.radians(205)
    d, s = right * np.cos(a) + up * np.sin(a), -right * np.sin(a) + up * np.cos(a)
    V = np.array([c - d * r * 0.15 - s * r * 0.03, c + d * r * 0.86, c - d * r * 0.15 + s * r * 0.03]) + n * 0.004
    F = np.array([[0, 1, 2]])
    if np.cross(V[1] - V[0], V[2] - V[0]) @ n < 0:
        F = F[:, ::-1]
    car.add(node, "needle", Mesh(V, F, np.tile(n, (3, 1))))
    car.add(node, "gloss_black", disc(c + n * 0.005, n, r * 0.10, 18, bulge=0.003))


def _vent(car, c, w, h, rz=0.0, round_=False):
    if round_:
        for q in (torus((0, 0, 0), (1, 0, 0), h, h * 0.12, 32, 8),):
            car.add("body", "satin", q.moved(c))
        car.add("body", "void", disc(np.array(c) - [0.006, 0, 0], (1, 0, 0), h, 24))
        for k in (-0.4, 0, 0.4):
            car.add("body", "trim_black", rbox((0.006, 2 * h * np.sqrt(1 - k * k) * 0.95, 0.004), 0.0015).moved(np.array(c) + [-0.002, 0, k * h]))
        return
    G = lambda m: m.rotated((0, 0, 1), rz).moved(c)
    car.add("body", "void", G(rbox((0.004, w, h), 0.0015)))
    fr = round_poly([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], 0.008)
    P = np.stack([0 * fr[:, 0] + 0.003, fr[:, 0], fr[:, 1]], 1)
    car.add("body", "satin", G(tube(P, 0.0028, 6, True, up=(1, 0, 0))))
    k = max(3, int(h / 0.012))
    for z in np.linspace(-h / 2, h / 2, k + 2)[1:-1]:
        car.add("body", "trim_black", G(rbox((0.010, w - 0.004, 0.0030), 0.0012).moved((0.004, 0, z))))


def _dash(car):
    S, B, c = car.S, car.B, car.S["cabin"]
    st = c["dash"]
    xd, zt = c["dash_x"], c["dash_z"]
    xb = c.get("dash_x0", c["x0"] + 0.02)
    hw = c.get("dash_w", float(B.on_side(xd - 0.12, zt - 0.12)[0, 1]) - 0.062)
    yd = -c["seat_y"]
    A = lambda mat, m: car.add("body", mat, m)
    front = "front_door" if c.get("dash_on_door") else "body"
    if front != "body":
        A = lambda mat, m: car.add(front, mat, m)

    def beam(pts, mat, w=hw, r=0.02, bev=0.012):
        A(mat, extrude(round_poly([(xd + p[0], zt + p[1]) + tuple(p[2:]) for p in pts], r), 2 * w, "y", 0.0, bev, seg=0.07))

    if st in ("e30", "e39"):
        beam([(xb - xd, -0.03), (-0.10, 0.0), (-0.02, -0.008), (0.005, -0.045), (-0.030, -0.115), (-0.045, -0.20), (0.005, -0.235), (-0.02, -0.33), (xb - xd, -0.35)], "dash")
        # binnacle
        A("dash", extrude(round_poly([(xd - 0.20, zt - 0.02), (xd - 0.08, zt + 0.042), (xd + 0.055, zt + 0.030), (xd + 0.048, zt + 0.012), (xd - 0.02, zt - 0.02)], 0.012), 0.40, "y", yd, 0.012))
        A("void", rbox((0.02, 0.36, 0.115), 0.01, (xd - 0.022, yd, zt - 0.042)).rotated((0, 1, 0), -0.18, (xd, 0, zt)))
        for y, r in ((-0.075, 0.050), (0.075, 0.050), (-0.155, 0.026), (0.155, 0.026)):
            _gauge(car, front, (xd - 0.004, yd + y, zt - 0.040), r, 0.18, 8)
        # centre stack, turned towards the driver
        G = lambda m: m.rotated((0, 0, 1), 0.16, (xd, 0, 0))
        A("dash", G(rbox((0.16, 0.29, 0.30), 0.02, (xd - 0.070, 0.0, zt - 0.165))))
        for y in (-0.066, 0.066):
            _vent(car, (xd + 0.013 - y * 0.16, y, zt - 0.062), 0.112, 0.050, 0.16)
        if st == "e39":
            A("screen", G(rbox((0.004, 0.150, 0.075), 0.002, (xd + 0.0115, 0.0, zt - 0.142))))
            A("dash_trim", G(rbox((0.006, 0.285, 0.016), 0.002, (xd + 0.0115, 0.0, zt - 0.206))))
        else:
            A("gloss_black", G(rbox((0.006, 0.190, 0.052), 0.002, (xd + 0.0115, 0.0, zt - 0.205))))
            for y in (-0.082, 0.082):
                A("trim_black", G(lathe([(0, 0), (0, 0.010), (0.014, 0.009), (0.014, 0)], 20, "x", 30).moved((xd + 0.014, y, zt - 0.205))))
            for y in (-0.075, 0.0, 0.075):
                A("trim_black", G(lathe([(0, 0), (0, 0.021), (0.018, 0.018), (0.018, 0)], 24, "x", 30).moved((xd + 0.010, y, zt - 0.140))))
                A("gauge_tick", G(rbox((0.002, 0.002, 0.014), 0.0005).moved((xd + 0.030, y, zt - 0.134))))
        for k in range(6):
            A("trim_black", G(rbox((0.008, 0.030, 0.014), 0.002, (xd + 0.012, -0.095 + k * 0.038, zt - 0.258))))
        A("dash_trim", extrude(round_poly([(xd - 0.030, zt - 0.128), (xd - 0.008, zt - 0.080), (xd - 0.002, zt - 0.083), (xd - 0.024, zt - 0.131)], 0.002), hw - 0.18, "y", (hw + 0.16) / 2 + 0.01, 0.001))
        _vent(car, (xd - 0.004, hw - 0.075, zt - 0.055), 0.100, 0.045)
        _vent(car, (xd - 0.004, -hw + 0.060, zt - 0.055), 0.085, 0.045)
        A("trim_black", rbox((0.012, 0.075, 0.018), 0.004, (xd + 0.002, hw * 0.55, zt - 0.222)))
    elif st == "retro":  # painted dash, round dials
        beam([(xb - xd, -0.03), (-0.13, 0.0), (-0.03, -0.004), (0.0, -0.03), (-0.004, -0.20), (-0.03, -0.235), (xb - xd, -0.24)], "dash_paint", r=0.03)
        beam([(xb - xd, -0.022), (-0.13, 0.010), (-0.02, 0.006), (0.016, -0.022), (0.004, -0.032), (-0.03, -0.012), (xb - xd, -0.035)], "leather", r=0.012, bev=0.006)
        gy = c.get("gauges_y", yd)
        for y, r in c.get("gauges", ((-0.085, 0.060), (0.085, 0.060), (0.215, 0.034), (0.300, 0.034))):
            _gauge(car, front, (xd + 0.004, gy + y, zt - 0.105), r, 0.02, 9)
        A("chrome", rbox((0.006, 2 * hw - 0.05, 0.006), 0.002, (xd + 0.0, 0, zt - 0.185)))
        A("gloss_black", rbox((0.006, 0.17, 0.045), 0.002, (xd + 0.001, 0.14, zt - 0.152)))
        for y in (0.05, 0.23):
            A("chrome", lathe([(0, 0), (0, 0.010), (0.014, 0.009), (0.014, 0)], 20, "x", 30).moved((xd + 0.002, y, zt - 0.152)))
        for y in (-hw + 0.055, hw - 0.055):
            _vent(car, (xd + 0.003, y, zt - 0.085), 0, 0.030, round_=True)
    elif st in ("m2000",):  # E46 / E53 era: cowled binnacle, slim vents, screen in the stack
        beam([(xb - xd, -0.03), (-0.14, 0.004), (-0.03, -0.006), (0.004, -0.045), (-0.020, -0.120), (-0.03, -0.19), (0.004, -0.225), (-0.02, -0.33), (xb - xd, -0.35)], "dash", r=0.03)
        A("dash", extrude(round_poly([(xd - 0.22, zt - 0.02), (xd - 0.09, zt + 0.050), (xd + 0.045, zt + 0.036), (xd + 0.040, zt + 0.018), (xd - 0.02, zt - 0.02)], 0.016), 0.38, "y", yd, 0.016))
        A("void", rbox((0.02, 0.34, 0.115), 0.01, (xd - 0.020, yd, zt - 0.040)).rotated((0, 1, 0), -0.18, (xd, 0, zt)))
        for y, r in ((-0.080, 0.054), (0.080, 0.054), (0.0, 0.026)):
            _gauge(car, front, (xd - 0.002, yd + y, zt - 0.038 - (0.026 if r < 0.03 else 0)), r, 0.18, 8)
        G = lambda m: m.rotated((0, 0, 1), 0.10, (xd, 0, 0))
        A("dash", G(rbox((0.15, 0.27, 0.31), 0.026, (xd - 0.066, 0.0, zt - 0.170))))
        A("screen", G(rbox((0.004, 0.160, 0.082), 0.002, (xd + 0.0105, 0.0, zt - 0.118))))
        for y in (-0.062, 0.062):
            _vent(car, (xd + 0.011 - y * 0.1, y, zt - 0.048), 0.105, 0.038, 0.10)
        for y in (-0.075, 0.075):
            A("satin", G(lathe([(0, 0), (0, 0.016), (0.014, 0.014), (0.014, 0)], 24, "x", 30).moved((xd + 0.010, y, zt - 0.195))))
        for k in range(6):
            A("satin", G(rbox((0.007, 0.030, 0.012), 0.002, (xd + 0.0105, -0.095 + k * 0.038, zt - 0.235))))
        for sg, w in ((1, hw - 0.19),):
            A("dash_trim", extrude(round_poly([(xd - 0.022, zt - 0.118), (xd + 0.003, zt - 0.078), (xd + 0.007, zt - 0.081), (xd - 0.016, zt - 0.121)], 0.002), w, "y", (hw + 0.15) / 2 + 0.01, 0.001))
        _vent(car, (xd + 0.001, hw - 0.075, zt - 0.052), 0.095, 0.040)
        _vent(car, (xd + 0.001, -hw + 0.058, zt - 0.052), 0.080, 0.040)
    elif st in ("modern", "ev"):  # curved display, layered dash
        beam([(xb - xd, -0.03), (-0.16, 0.0), (-0.05, -0.012), (-0.010, -0.050), (-0.04, -0.095), (xb - xd, -0.12)], "dash", r=0.03)
        beam([(xb - xd, -0.10), (-0.045, -0.095), (-0.012, -0.105), (-0.014, -0.140), (-0.05, -0.150), (xb - xd, -0.16)], "dash_trim", r=0.012, bev=0.004)
        beam([(xb - xd, -0.14), (-0.05, -0.146), (0.004, -0.165), (-0.010, -0.26), (-0.05, -0.32), (xb - xd, -0.33)], "leather", r=0.03)
        t = np.linspace(-1, 1, 24)
        y = yd + 0.255 + t * 0.44
        x = xd + 0.030 + 0.030 * t**2 * (t > 0) + 0.020 * t**2 * (t <= 0)
        for mat, off, z0, z1 in (("gloss_black", 0.0, zt - 0.082, zt + 0.078), ("screen", 0.0030, zt - 0.074, zt + 0.070)):
            q = 0.985 if mat == "screen" else 1.0
            yy = yd + 0.255 + (y - yd - 0.255) * q
            fr = np.stack([x + off, yy, 0 * y + z0], 1)
            top = np.stack([x + off - 0.030, yy, 0 * y + z1], 1)
            V = np.vstack([fr, top])
            i = np.arange(23)
            F = np.vstack([np.stack([i, i + 1, i + 25], 1), np.stack([i, i + 25, i + 24], 1)])
            m = Mesh(V, F, np.tile([0.97, 0, 0.2], (48, 1)))
            if np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])[0] < 0:
                m.F = F[:, ::-1]
            A(mat, m)
            if mat == "gloss_black":
                A(mat, Mesh(V - [0.012, 0, 0], m.F[:, ::-1], -m.N))
                loop = np.vstack([fr, top[::-1]])
                A("satin", tube(loop - [0.004, 0, 0], 0.0042, 8, True, up=(1, 0, 0)))
        yy = np.linspace(-hw + 0.03, hw - 0.03, 30)
        A("ambient", tube(np.stack([0 * yy + xd - 0.004, yy, 0 * yy + zt - 0.152], 1), 0.0028, 8))
        for y in (-0.095, 0.095):
            _vent(car, (xd + 0.000, y + 0.0, zt - 0.122), 0.165, 0.022)
        _vent(car, (xd + 0.0, hw - 0.10, zt - 0.122), 0.12, 0.022)
        _vent(car, (xd + 0.0, -hw + 0.09, zt - 0.122), 0.10, 0.022)
    elif st == "nk":  # pillar-to-pillar projection, floating centre screen
        beam([(xb - xd, -0.03), (-0.14, 0.006), (-0.03, -0.004), (0.0, -0.040), (-0.03, -0.12), (xb - xd, -0.14)], "leather2", r=0.03)
        beam([(xb - xd, -0.12), (-0.03, -0.115), (-0.015, -0.16), (-0.06, -0.22), (xb - xd, -0.24)], "dash", r=0.03)
        yy = np.linspace(-hw * 0.93, hw * 0.93, 40)
        xs = xd - 0.17 - 0.05 * (yy / hw) ** 2
        V = np.vstack([np.stack([xs, yy, 0 * yy + zt + 0.004], 1), np.stack([xs - 0.045, yy, 0 * yy + zt + 0.072], 1)])
        i = np.arange(39)
        F = np.vstack([np.stack([i, i + 1, i + 41], 1), np.stack([i, i + 41, i + 40], 1)])
        if np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])[0] < 0:
            F = F[:, ::-1]
        A("screen_wide", Mesh(V, F, np.tile([0.83, 0, 0.55], (80, 1))))
        p = round_poly([(-0.20, -0.105), (0.17, -0.105), (0.23, 0.105), (-0.14, 0.105)], 0.02)
        A("gloss_black", extrude(p + [0.02, zt - 0.045], 0.012, "x", xd + 0.055, 0.004).rotated((0, 1, 0), -0.12, (xd, 0, zt)))
        A("screen", extrude(p * 0.965 + [0.02, zt - 0.045], 0.002, "x", xd + 0.0625, 0).rotated((0, 1, 0), -0.12, (xd, 0, zt)))
        A("ambient", tube(np.stack([0 * yy + xd - 0.022, yy, 0 * yy + zt - 0.128], 1), 0.0028, 8))
        for y in (-hw + 0.09, hw - 0.09):
            _vent(car, (xd - 0.018, y, zt - 0.082), 0.11, 0.018)
    # steering column anchor
    sx, sz, tilt = c.get("wheel_x", xd + 0.185), c.get("wheel_z", zt - 0.085), c.get("wheel_tilt", 0.40)
    car.node("steering", front, (sx, yd, sz), kind="steering", tilt=tilt, style=c.get("wheel", "m_sport"))
    col = np.array([[sx, yd, sz], [sx - 0.30 * np.cos(tilt), yd, sz - 0.30 * np.sin(tilt)]])
    A("trim_black", tube(col, 0.030, 14))
    for sg in (-1, 1):
        p0 = np.array([sx - 0.075 * np.cos(tilt), yd + sg * 0.035, sz - 0.075 * np.sin(tilt)])
        A("trim_black", tube([p0, p0 + [0.004, sg * 0.060, 0.006], p0 + [0.012, sg * 0.125, 0.012]], [0.008, 0.0075, 0.006], 10))
    # pedals
    zf = c.get("floor", 0.21)
    px = c["x0"] + 0.14
    for y, w, h in ((-0.095, 0.055, 0.065), (0.0, 0.060, 0.060), (0.10, 0.045, 0.115)) if c.get("gear", "manual") == "manual" else ((-0.03, 0.11, 0.060), (0.10, 0.045, 0.115)):
        car.add("body", "satin", rbox((0.010, w, h), 0.004, (0, 0, 0)).rotated((0, 1, 0), 0.5).moved((px, yd + y, zf + 0.13)))
        car.add("body", "trim_black", tube([(px - 0.01, yd + y, zf + 0.15), (px - 0.07, yd + y, zf + 0.30)], 0.007, 8))


def _console(car):
    c = car.S["cabin"]
    if not c.get("console", True):
        return
    xd, zt, zf = c["dash_x"], c["dash_z"], c.get("floor", 0.21)
    x1 = c.get("console_x1", c["seat_x"] + 0.32)
    zc = c.get("console_z", zf + 0.24)
    hw = c.get("console_w", 0.095)
    A = lambda mat, m: car.add("body", mat, m)
    p = round_poly([(xd - 0.12, zf), (xd - 0.10, zt - 0.28), (xd + 0.05, zc + 0.02), (x1 - 0.26, zc - 0.005), (x1 - 0.24, zc + 0.055), (x1, zc + 0.050), (x1 + 0.01, zf)], 0.03)
    A("dash", extrude(p, 2 * hw, "y", 0.0, 0.014))
    A("leather", rbox((0.24, 2 * hw - 0.012, 0.030), 0.012, (x1 - 0.12, 0, zc + 0.058)))
    xs = xd + 0.155
    A("dash_trim", rbox((0.27, 2 * hw - 0.030, 0.008), 0.003, (xs + 0.03, 0, zc + 0.012)).rotated((0, 1, 0), 0.03, (xs, 0, zc)))
    g = c.get("gear", "manual")
    z0 = zc + 0.014
    if g == "manual":
        cone = lathe([(0, 0.052), (0.02, 0.045), (0.055, 0.020), (0.07, 0.010)], 28, "z", 60)
        A("leather", cone.moved((xs, 0, z0)))
        A("satin", tube([(xs, 0, z0 + 0.05), (xs + 0.008, -0.004, z0 + 0.115)], 0.006, 10))
        A("leather", lathe([(0, 0.0), (0.0, 0.012), (0.02, 0.021), (0.045, 0.023), (0.058, 0.015), (0.062, 0)], 28, "z", 60).moved((xs + 0.008, -0.004, z0 + 0.105)))
    else:
        A("gloss_black", rbox((0.085, 0.050, 0.012), 0.005, (xs - 0.02, -0.012, z0 + 0.006)))
        A("satin" if g == "auto" else "chrome", rbox((0.060, 0.036, 0.062), 0.014, (xs - 0.02, -0.012, z0 + 0.044)).rotated((0, 1, 0), -0.22, (xs, 0, z0)))
    if c.get("idrive", g != "manual"):
        A("satin", lathe([(0, 0.0), (0, 0.026), (0.022, 0.024), (0.026, 0.019), (0.026, 0.0)], 32, "z", 32).moved((xs + 0.095, -0.012, z0)))
        A("gloss_black", disc((xs + 0.095, -0.012, z0 + 0.0265), (0, 0, 1), 0.018, 24))
        for k in range(4):
            A("satin", rbox((0.012, 0.024, 0.006), 0.002, (xs + 0.060 + k * 0.022, 0.040, z0 + 0.003)))
    if c.get("handbrake", g == "manual"):
        A("leather", tube([(xs + 0.13, 0.036, z0 + 0.012), (xs + 0.22, 0.036, z0 + 0.030), (xs + 0.31, 0.036, z0 + 0.052)], [0.010, 0.013, 0.013], 12))
    if c.get("ambient"):
        for sg in (-1, 1):
            A("ambient", tube([(xd + 0.02, sg * (hw + 0.002), zc + 0.002), (x1 - 0.28, sg * (hw + 0.002), zc - 0.018)], 0.0024, 6))


def _doors(car):
    S, B, c = car.S, car.B, car.S["cabin"]
    if not S.get("doors"):
        return
    lo, hi = (car.xmin, 0, 0.1), (car.xmax, max(p[1] for p in S["W"]) + 0.12, car.zmax)
    x0 = min(as_curve(d["front"])(0.6) for d in S["doors"]) - 0.2
    x1 = max(as_curve(d["rear"])(0.6) for d in S["doors"]) + 0.2
    m = extract(B, (x0, 0, lo[2]), (x1, hi[1], hi[2]), 0.022, level=-0.052)
    belt = B.zbelt if B.has_roof else as_curve(c["belt"])
    for i, d in enumerate(S["doors"]):
        f = car.fields[d["name"]]
        node = "door_" + d["name"] + "{s}"
        q, _ = split(m, f(m.V) + 0.004)
        if B.open:
            q = _cut(q, [car.cockpit_field()])
        q = _cut(q, _glass(car))
        up, card = split(q, (belt(q.V[:, 0]) + 0.006) - q.V[:, 2])
        if S.get("door_frame", 0.030) > 0.020:  # frameless doors carry nothing above the sill
            car.both(node, "trim_black", up.flip())
        zb = float(belt(0.5 * (d["front"][0][1] + d["rear"][0][1])))
        xa, xb = float(as_curve(d["front"])(0.6)) + 0.06, float(as_curve(d["rear"])(0.6)) - 0.05
        z0 = d.get("bottom", 0.27)
        z0 = z0 if np.isscalar(z0) else max(p[1] for p in z0)
        ins = Shape2D(round_poly([(xa + 0.06, zb - 0.30), (xb - 0.02, zb - 0.27), (xb - 0.01, zb - 0.12), (xa + 0.02, zb - 0.11)], 0.04))
        strip = Shape2D(round_poly([(xa, zb - 0.105), (xb, zb - 0.112), (xb, zb - 0.088), (xa, zb - 0.075)], 0.006))
        spk = Shape2D(round_poly([(xa + 0.05, z0 + 0.06), (xa + 0.24, z0 + 0.06), (xa + 0.24, z0 + 0.20), (xa + 0.05, z0 + 0.20)], 0.06))
        a, card = split(card, ins(card.V[:, 0], card.V[:, 2]))
        car.both(node, "leather2", a.flip())
        a, card = split(card, strip(card.V[:, 0], card.V[:, 2]))
        car.both(node, "dash_trim", a.flip())
        a, card = split(card, spk(card.V[:, 0], card.V[:, 2]))
        car.both(node, "grille", a.flip())
        car.both(node, "leather", card.flip())
        # arm rest, pull, release, ambient light line

        def on(x, z, off=0.0):
            P = B._bisect(lambda t: np.stack([np.atleast_1d(x), t, np.atleast_1d(z)], 1), np.zeros(np.size(x)), np.full(np.size(x), 1.4))
            N = np.tile([0, 1.0, 0], (len(P), 1))  # straight inwards, so shoulder lines don't tilt the trim
            return P - N * (0.060 + off), -N

        xs = np.linspace(xa + 0.12, xb - 0.04, 16)
        P, N = on(xs, np.full(16, zb - 0.225))
        car.both(node, "leather", tube(P + N * 0.012, np.interp(np.linspace(0, 1, 16), [0, 0.12, 0.88, 1], [0.016, 0.034, 0.034, 0.018]), 14))
        P, N = on(np.linspace(xa + 0.05, xa + 0.16, 6), np.full(6, zb - 0.145), 0.004)
        car.both(node, "satin", tube(P, 0.007, 8))
        if c.get("ambient"):
            xs = np.linspace(xa, xb, 24)
            P, N = on(xs, np.interp(xs, [xa, xb], [zb - 0.113, zb - 0.120]), 0.001)
            car.both(node, "ambient", tube(P, 0.0026, 6))


def _seats(car):
    c = car.S["cabin"]
    zf = c.get("floor", 0.21) + 0.012
    if c.get("bench"):  # a single bench instead of two seats
        x, w, h = c["bench"]
        for mat, m in parts.bench(w, h, 0.30, 0):
            car.add("body", mat, m.moved((x, 0, zf + c.get("seat_z", 0.0))))
        return
    # low roofs: sink the seat a little, then shorten it, until the headrest clears the lining
    pts = np.vstack([m.V for _, m in parts.seat(c["seats"])])
    pts = pts[pts[:, 2] > 0.35]
    pan = float(car.B.bottom(np.array([c["seat_x"]]))[0]) + 0.012 - zf  # the runners stay above the floor pan
    dz, k = max(c.get("seat_z", 0.0), pan), 1.0
    if not car.B.open:
        clear = lambda: car.B(pts * [1, 1, k] + [c["seat_x"], c["seat_y"], zf + dz]).max()
        while clear() > -0.028 and k > 0.74:
            if dz - 0.01 > max(-0.10, pan):
                dz -= 0.01
            else:
                k -= 0.01
    for s, sg in (("L", -1), ("R", 1)):
        car.node(f"seat_F{s}", "body", (c["seat_x"], sg * c["seat_y"], zf + dz), kind="seat", style=c["seats"], side=s, scale=round(k, 3))
    if c.get("rear"):
        r = c["rear"]
        if r.get("w"):
            for mat, m in parts.bench(r["w"], r.get("h", 0.52), r.get("a", 0.42), r.get("rests", True)):
                car.add("body", mat, m.moved((r["x"], 0, zf + r.get("z", 0.02))))


def _box(car, x0, x1, hw, zf, t, cut, mat, floor_mat=None, step=0.032):
    """An open-topped compartment that follows the body from inside."""
    B = car.B
    f = lambda P: smax(smax(smax(B(P) + t, np.maximum(x0 - P[:, 0], P[:, 0] - x1), 0.04), smax(np.abs(P[:, 1]) - hw, zf - P[:, 2], 0.05), 0.05), np.maximum(B.wells(P), car.pockets(P)), 0.02)
    m = extract(f, (x0 - 0.05, 0, zf - 0.04), (x1 + 0.05, hw + 0.03, car.zmax), step)
    m = _cut(m, [lambda P: np.maximum(cut(P) + 0.006, -0.070 - B(P))])  # open only right under the lid
    m = mirror_weld(m)
    if floor_mat:
        fl, m = split(m, m.V[:, 2] - (zf + 0.03))
        car.add("body", floor_mat, fl.flip())
    car.add("body", mat, m.flip())


def _bay(car):
    S, B = car.S, car.B
    e = S.get("engine")
    if not e:
        return
    lid = e.get("lid", "hood")
    cut = car.fields[lid]
    x0, x1, zf = e["x0"], e["x1"], e.get("floor", 0.30)
    _box(car, x0, x1, e.get("hw", 0.60), zf, 0.024, cut, e.get("mat", "paint_bay"))
    ex, ez = e["x"], e["z"]
    ms = [(mat, m.scaled(e.get("scale", 1.0)).moved((ex, e.get("y", 0.0), ez))) for mat, m in parts.engine(e["kind"])]
    pts = np.vstack([m.V for _, m in ms])
    if lid == "hood":
        lim = B.on_top(pts[:, 0], np.abs(pts[:, 1]))[:, 2]
    else:
        lim = B.on_top(pts[:, 0], np.abs(pts[:, 1]))[:, 2]
    drop = max(0.0, float(np.max(pts[:, 2] - lim)) + 0.040)
    for mat, m in ms:
        car.add("body", mat, m.moved((0, 0, -drop)))
    A = lambda mat, m: car.add("body", mat, m)
    if lid == "hood":
        top = lambda x, y: float(B.on_top(x, y)[0, 2])
        zr = top(x0 + 0.04, 0.0) - 0.075
        A("trim_black", rbox((0.045, 2 * e.get("hw", 0.60) - 0.20, zr - zf - 0.02), 0.012, (x0 + 0.05, 0, (zr + zf) / 2)))
        A("metal_dark", rbox((0.050, 2 * e.get("hw", 0.60) - 0.16, 0.035), 0.012, (x0 + 0.05, 0, zr)))
        A("chrome", lathe([(0, 0), (0, 0.024), (0.014, 0.022), (0.014, 0)], 20, "z", 30).moved((x0 + 0.05, 0.30, zr + 0.014)))
        for y in (0.475,):  # strut towers
            z = top(0.0, y) - 0.085
            for sg in (-1, 1):
                A("paint_bay", lathe([(-0.25, 0.115), (-0.02, 0.100), (0.0, 0.080), (0.0, 0.0)], 36, "z", 40).moved((0.0, sg * y, z)))
                A("metal_dark", lathe([(0, 0), (0, 0.034), (0.014, 0.030), (0.014, 0)], 24, "z", 30).moved((0.0, sg * y, z)))
                for k in range(3):
                    a = TAU * k / 3
                    A("satin", lathe([(0, 0), (0, 0.009), (0.012, 0.009), (0.012, 0)], 6, "z", 30).moved((0.058 * np.cos(a), sg * y + 0.058 * np.sin(a), z)))
            if e.get("brace", True):
                A("satin", tube([(0.0, -y + 0.05, z + 0.014), (0.02, -y * 0.5, z + 0.030), (0.02, y * 0.5, z + 0.030), (0.0, y - 0.05, z + 0.014)], 0.011, 12))
        xb = x1 - 0.13
        zb = top(xb, 0.42) - 0.09
        A("trim_black", rbox((0.17, 0.20, 0.17), 0.012, (xb, 0.44, zb - 0.085)))  # battery
        A("m_red", rbox((0.022, 0.022, 0.014), 0.004, (xb - 0.05, 0.40, zb + 0.004)))
        A("coolant", rbox((0.16, 0.13, 0.13), 0.035, (xb - 0.04, -0.45, zb - 0.075)))
        A("gloss_black", lathe([(0, 0), (0, 0.024), (0.018, 0.022), (0.018, 0)], 20, "z", 30).moved((xb - 0.04, -0.45, zb - 0.006)))
        xa = x0 + 0.24
        za = top(xa, 0.42) - 0.075
        A("trim_black", rbox((0.23, 0.21, 0.16), 0.025, (xa, 0.44, za - 0.08)))  # air box
        for k in range(5):
            A("trim_black", rbox((0.19, 0.006, 0.006), 0.002, (xa, 0.37 + k * 0.035, za + 0.002)))


def _luggage(car):
    t = car.S.get("boot")
    if t:
        _box(car, t["x0"], t["x1"], t.get("hw", 0.62), t["floor"], 0.030, car.fields[t.get("lid", "trunk")], "carpet", "carpet")
        if t.get("lid", "trunk") == "trunk" and not car.S.get("trunk", {}).get("hatch"):
            _lining(car, t["x0"] - 0.40, t["floor"], "carpet")
    e = car.S.get("engine")
    if e and e.get("lid") == "trunk":
        _lining(car, e["x0"] + 0.02, e["floor"], e.get("mat", "paint_bay"))


def _lining(car, x0, floor, mat):
    """Closes the space behind the rear wings and lamps, which is seen when the lid is up."""
    B = car.B
    m = extract(B, (x0, 0, floor - 0.02), (car.xmax + 0.02, max(p[1] for p in car.S["W"]) + 0.12, car.zmax), 0.024, level=-0.049)
    _, m = split(m, car.fields["trunk"](m.V) + 0.020)
    m, _ = split(m, B.wells(m.V, -0.090))
    m = _cut(m, [lambda P, g=g: g(P) for g in _glass(car)])
    if len(m.F):
        car.add("body", mat, mirror_weld(m).flip())


def _lids(car):
    """Inner skins, so an open hood or trunk shows structure instead of the back of the paint."""
    B, S = car.B, car.S
    for key in ("hood", "trunk"):
        if key not in car.fields:
            continue
        f = car.fields[key]
        if key == "hood":
            lo, hi = (S["hood"]["x0"][0][1] - 0.05, 0, S["hood"].get("zmin", 0.5) - 0.05), (S["hood"]["x1"] + 0.15, 0.95, car.zmax)
        else:
            z0 = min(p[1] for p in S["trunk"]["zlow"]) if not np.isscalar(S["trunk"]["zlow"]) else S["trunk"]["zlow"]
            lo, hi = (S["trunk"]["x0"] - 0.15, 0, z0 - 0.05), (car.xmax + 0.02, 0.95, car.zmax)
        m = extract(B, lo, hi, 0.024, level=-0.019)
        m, _ = split(m, f(m.V) + 0.003)
        m = _cut(m, [lambda P, g=g: g(P) for g in _glass(car)])
        if len(m.F) == 0:
            continue
        y = np.abs(m.V[:, 1])
        rim, mid = split(m, -(f(m.V) + 0.075))
        car.add(key, "paint", mirror_weld(rim).flip())
        car.add(key, "trim_black", mirror_weld(mid).flip())
    if "front_door" in car.fields:  # the door is the front of the car: its inside is painted sheet
        f = car.fields["front_door"]
        m = extract(B, (car.xmin - 0.02, 0, 0.10), (0.6, 0.95, car.zmax), 0.024, level=-0.022)
        m, _ = split(m, f(m.V) + 0.004)
        m = _cut(m, [lambda P, g=g: g(P) for g in _glass(car)])
        if len(m.F):
            car.add("front_door", "paint", mirror_weld(m).flip())
