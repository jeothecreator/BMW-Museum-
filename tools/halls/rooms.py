"""The halls. Each one is a different idea about white space and light."""
import numpy as np

from .kit import TAU, A, Kit

ROOMS = {}


def room(fn):
    ROOMS[fn.__name__] = fn
    return fn


def rot(ax, a):
    ax = np.asarray(ax, float) / np.linalg.norm(ax)
    K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


@room
def studio():
    """Configurator: a seamless white cove under one great softbox."""
    k = Kit("studio", "Studio")
    R, H, c = 13.0, 7.2, 3.0
    k.disc((0, 0, 0), R - c, "floor", dens=1.5, seg=96)
    k.surf(lambda u, v: ((R - c + c * np.sin(v * np.pi / 2)) * np.cos(TAU * u), (R - c + c * np.sin(v * np.pi / 2)) * np.sin(TAU * u), c * (1 - np.cos(v * np.pi / 2))), 96, 12, "plaster", to=(0, 0, 4))
    k.cyl((0, 0, c), R, H - c, "plaster", inward=True, seg=96)
    k.disc((0, 0, H), R, "ceiling", up=False, seg=96, dens=0.6)
    for x in (-3.15, -1.05, 1.05, 3.15):  # long softboxes: they draw the highlights along the bodywork
        k.box((x, 0, H - 0.75), (1.52, 9.4, 0.20), "ceiling", skip="b", dens=0.4)
        k.skylight((x, 0, H - 0.86), 1.4, 9.2, day=420, night=26)
        k.box((x, 0, H - 0.32), (0.05, 7.0, 0.66), "graphite", skip="tb", dens=0.3)
    for s in (-1, 1):
        k.line((s * 6.6, -5.0, H - 1.0), (s * 6.6, 5.0, H - 1.0), 0.07, n=(-s * 0.35, 0, -1), night=150)
    k.line((-5.0, 6.8, H - 1.0), (5.0, 6.8, H - 1.0), 0.07, night=80)
    k.line((-5.0, -6.8, H - 1.0), (5.0, -6.8, H - 1.0), 0.07, night=80)
    k.platform(0, 0, 3.4, 0.16)
    k.meta.update(view=((-7.5, -7.0, 1.7), (0, 0, 0.9)), radius=11.0, height=6.2)
    return k


@room
def atrium():
    """Entrance: three floors of balconies around a shaft of daylight."""
    k = Kit("atrium", "The Atrium")
    R, H = 12.5, 15.0
    k.disc((0, 0, 0), R + 4.0, "floor", dens=1.3, seg=128)
    # outer wall with nine tall openings, one for every hall
    n = 9
    for i in range(n):
        a = TAU * (i + 0.5) / n - np.pi / 2
        half = TAU / n / 2
        gap = 0.128
        for s in (-1, 1):
            k.cyl((0, 0, 0), R + 4.0, 4.6, "plaster", inward=True, seg=10, a0=a + (gap if s > 0 else -half), a1=a + (half if s > 0 else -gap))
        d = A(np.cos(a), np.sin(a))
        ctr = d * (R + 4.0)
        k.door(ctr[0] * 0.985, ctr[1] * 0.985, (-d[0], -d[1]), 4.02, 4.6)
        # deep jambs
        t = A(-d[1], d[0])
        for s in (-1, 1):
            p = d * (R + 3.55) + t * s * 2.02
            k.box((p[0], p[1], 2.3), (1.0, 0.16, 4.6), "plaster", np.arctan2(d[1], d[0]), dens=0.6)
    for f, z in enumerate((4.6, 9.2)):  # balcony rings
        ri = R - 1.6 * (1 - f) - 0.0
        k.disc((0, 0, z), R + 4.0, "ceiling", r0=ri, up=False, seg=128, dens=0.8)
        k.cyl((0, 0, z), ri, 1.42, "plaster", inward=True, seg=128)
        k.disc((0, 0, z + 1.42), ri + 0.22, "plaster", r0=ri, seg=128, dens=0.4)
        k.cyl((0, 0, z + 0.4), ri + 0.22, 1.02, "plaster", seg=128, dens=0.4)
        k.disc((0, 0, z + 0.4), R + 4.0, "floor", r0=ri + 0.22, seg=128, dens=0.4)
        top = 9.2 if f == 0 else H
        k.cyl((0, 0, z + 0.4), R + 4.0, top - z - 0.4, "plaster", inward=True, seg=128, dens=0.6)
        k.tube([(np.cos(q) * (ri - 0.05), np.sin(q) * (ri - 0.05), z + 0.05) for q in np.linspace(0, TAU, 128, endpoint=False)], 0.025, "glow_night", 6, True)
        for q in range(24):
            q0 = TAU * q / 24
            k.light("area", dict(c=(np.cos(q0) * (ri + 1.9), np.sin(q0) * (ri + 1.9), z - 0.04), n=(0, 0, -1), w=2.6, h=0.10, t=(-np.sin(q0), np.cos(q0), 0)), 26, 14)
    # roof: a ring, radial beams and a lens of sky
    r0 = 7.4
    k.disc((0, 0, H), R + 4.0, "ceiling", r0=r0, up=False, seg=128, dens=0.7)
    k.cyl((0, 0, H), r0, 1.7, "ceiling", inward=True, seg=96, dens=0.6)
    k.disc((0, 0, H + 1.7), r0, "sky", up=False, seg=96, dens=0.1)
    k.light("disk", dict(c=(0, 0, H + 1.6), r=r0 * 0.98), 6400, 60, col_n=(0.72, 0.82, 1.0))
    for i in range(18):
        a = TAU * i / 18
        k.box((np.cos(a) * r0 * 0.60, np.sin(a) * r0 * 0.60, H + 0.95), (r0 * 0.80, 0.10, 1.0), "ceiling", a, skip="t", dens=0.5)
    k.cyl((0, 0, H + 0.45), r0 * 0.2, 1.0, "ceiling", inward=True, seg=48, dens=0.5)
    k.cyl((0, 0, H + 0.45), r0 * 0.21, 1.0, "ceiling", seg=48, dens=0.5)
    k.platform(0, 0, 3.6, 0.22)
    for a in (0.4, 2.6, 4.5):
        k.spot((np.cos(a) * 9.5, np.sin(a) * 9.5, 9.0), (0, 0, 0.8), 0, 900, 34)
    k.meta.update(view=((-7.0, -9.0, 1.6), (0, 0, 2.4)), radius=11.5, height=13.0)
    return k


@room
def origins():
    """A vaulted gallery with a slot of daylight along its crown."""
    k = Kit("origins", "Origins and History")
    W, D, H, rise = 15.0, 34.0, 4.6, 3.6
    x = W / 2
    R = (x * x + rise * rise) / (2 * rise)
    a0 = np.arcsin(x / R)
    slot = 0.075
    k.rect((-x, -D / 2, 0), (W, 0, 0), (0, D, 0), "floor", n=(0, 0, 1), dens=1.4)
    # vault in bays between ribs
    bays = 8
    b = D / bays
    for i in range(bays):
        y0 = -D / 2 + i * b
        for s in (-1, 1):
            k.surf(lambda u, v: (s * R * np.sin(slot + (a0 - slot) * u), y0 + 0.16 + (b - 0.32) * v, H + rise - R + R * np.cos(slot + (a0 - slot) * u)), 20, 1, "ceiling", to=(0, y0, 2), dens=0.8)
            # rib: slightly proud of the vault
            r2 = R - 0.26
            for yy, w in ((y0, 0.32),) + (((D / 2, 0.32),) if i == bays - 1 else ()):
                k.surf(lambda u, v: (s * r2 * np.sin(slot + (a0 - slot) * u), yy - w / 2 + w * v, H + rise - R + r2 * np.cos(slot + (a0 - slot) * u)), 20, 1, "plaster", to=(0, yy, 2), dens=0.8)
                for e, nn in ((yy - w / 2, -1), (yy + w / 2, 1)):
                    k.surf(lambda u, v: (s * (r2 + 0.26 * v) * np.sin(slot + (a0 - slot) * u), 0 * u + e, H + rise - R + (r2 + 0.26 * v) * np.cos(slot + (a0 - slot) * u)), 20, 1, "plaster", to=(0, e + nn * 3, H + rise - R + r2 * 0.8), dens=0.5)
    zt = H + rise - R + R * np.cos(slot)
    for s in (-1, 1):
        k.rect((s * R * np.sin(slot), -D / 2, zt), (0, D, 0), (0, 0, 0.9), "ceiling", n=(-s, 0, 0), dens=0.6)
    for y, nn in ((-D / 2, 1), (D / 2, -1)):
        k.rect((-R * np.sin(slot), y, zt - 0.2), (2 * R * np.sin(slot), 0, 0), (0, 0, 1.1), "ceiling", n=(0, nn, 0), dens=0.5)
    k.skylight((0, 0, zt + 0.9), 2 * R * np.sin(slot), D, day=2600, night=26)
    # side walls: a run of tall niches, washed from above
    for s in (-1, 1):
        holes = [(i * b + 0.70, 0.0, (i + 1) * b - 0.70, 3.5) for i in range(bays)]
        k.wall((s * x, -D / 2, 0), (0, D, 0), (0, 0, H + 0.02), "plaster", (0, 0, 2), holes, 0.95)
        for h in holes:
            k.rect((s * (x + 0.95), -D / 2 + h[0], 0), (0, h[2] - h[0], 0), (0, 0, h[3]), "plaster", n=(-s, 0, 0))
            k.rect((s * x, -D / 2 + h[0], 0.0), (s * 0.95, 0, 0), (0, h[2] - h[0], 0), "floor", n=(0, 0, 1), dens=0.5)
            yc = -D / 2 + (h[0] + h[2]) / 2
            k.line((s * (x + 0.80), yc - 1.3, 3.47), (s * (x + 0.80), yc + 1.3, 3.47), 0.06, day=26, night=42)
    for s, y in ((1, D / 2), (-1, -D / 2)):  # end walls follow the vault
        t = np.linspace(-a0, a0, 41)
        top = np.stack([R * np.sin(t), H + rise - R + R * np.cos(t)], 1)
        dw = 1.7
        for sg in (-1, 1):
            p = top[(top[:, 0] * sg) >= dw - 0.2]
            p = p[np.argsort(p[:, 0] * sg)]
            pts = [(sg * dw, 0)] + [(sg * dw, np.interp(dw, top[20:, 0], top[20:, 1]))] + [tuple(q) for q in p if q[0] * sg > dw] + [(sg * x, 0)]
            k.poly([(q[0], y, q[1]) for q in pts], "plaster", (0, -s, 0))
        mid = [(q[0], y, q[1]) for q in top if abs(q[0]) <= dw]
        k.poly([(-dw, y, 4.4), (dw, y, 4.4), (dw, y, np.interp(dw, top[20:, 0], top[20:, 1]))] + mid[::-1] + [(-dw, y, np.interp(dw, top[20:, 0], top[20:, 1]))], "plaster", (0, -s, 0))
        k.door(0, y, (0, -s), 3.4, 4.4)
        for sg in (-1, 1):
            k.rect((sg * dw, y, 0), (0, s * 0.62, 0), (0, 0, 4.4), "plaster", n=(-sg, 0, 0), dens=0.5)
    k.platform(0, -4.6, 2.9, 0.20, turn=0.5)
    k.platform(0, 5.6, 2.6, 0.20, turn=-0.55)
    for y in (-4.6, 5.6):
        for a in (0.9, 2.4, 5.0):
            k.spot((np.cos(a) * 4.5, y + np.sin(a) * 4.5, 6.6), (0, y, 0.7), 0, 330, 38)
    k.bench(-5.4, 0.5, 2.2, np.pi / 2)
    k.bench(5.4, 0.5, 2.2, np.pi / 2)
    k.meta.update(view=((-3.6, -14.0, 1.7), (0.4, 0, 1.9)), box=(-6.6, 6.6, -16, 16), height=6.0)
    return k


def box_room(k, W, D, H, doors=("k",), ceiling="ceiling", left=True, right=True, dw=3.4, dh=4.4):
    """Plain shell with a doorway at the far and near ends."""
    x, y = W / 2, D / 2
    k.rect((-x, -y, 0), (W, 0, 0), (0, D, 0), "floor", n=(0, 0, 1), dens=1.4)
    if ceiling:
        k.rect((-x, -y, H), (W, 0, 0), (0, D, 0), ceiling, n=(0, 0, -1), dens=0.7)
    for s, on in ((-1, left), (1, right)):
        if on:
            k.rect((s * x, -y, 0), (0, D, 0), (0, 0, H), "plaster", n=(-s, 0, 0))
    for s in (-1, 1):
        k.wall((-x, s * y, 0), (W, 0, 0), (0, 0, H), "plaster", (0, 0, 2), [(x - dw / 2, 0, x + dw / 2, dh)], 0.62)
        k.door(0, s * y, (0, -s), dw, dh)


@room
def classic():
    """A rotunda under a coffered dome and an open eye."""
    k = Kit("classic", "Classic BMW")
    R, H, r0 = 13.5, 5.2, 2.7
    k.disc((0, 0, 0), R + 0.8, "floor", dens=1.4, seg=128)
    n = 16
    door = {3, 11}  # far and near openings
    for i in range(n):
        a = TAU * i / n + TAU / n / 2 + np.pi / 2 - 3.5 * TAU / n
        w = 0.142
        # pier between niches
        k.cyl((0, 0, 0), R, H, "plaster", inward=True, seg=8, a0=a + w, a1=a + TAU / n - w)
        deep = 0.75
        for s in (-1, 1):
            p, q = A(np.cos(a + s * w), np.sin(a + s * w)) * R, A(np.cos(a + s * w), np.sin(a + s * w)) * (R + deep)
            k.rect((*p, 0), (*(q - p), 0), (0, 0, H - 0.8), "plaster", n=(s * np.sin(a), -s * np.cos(a), 0), dens=0.7)
        k.cyl((0, 0, H - 0.8), R, 0.8, "plaster", inward=True, seg=8, a0=a - w, a1=a + w)
        k.disc((0, 0, H - 0.8), R + deep, "plaster", r0=R, up=False, seg=8, a0=a - w, a1=a + w, dens=0.6)
        d = A(np.cos(a), np.sin(a))
        if i in door:
            c = d * (R + deep)
            k.door(c[0], c[1], (-d[0], -d[1]), 2 * (R + deep) * np.sin(w), H - 0.8)
        else:
            k.cyl((0, 0, 0), R + deep, H - 0.8, "plaster", inward=True, seg=8, a0=a - w, a1=a + w)
            t = A(-d[1], d[0])
            c = d * (R + deep - 0.12)
            k.line((*(c - t * 1.6), H - 0.84), (*(c + t * 1.6), H - 0.84), 0.06, day=20, night=44)
    # dome with rings of coffers
    ph1 = np.arccos(min(1, r0 / R))
    rise = 5.4
    k.cyl((0, 0, H), R, 0.10, "graphite", inward=True, seg=128, dens=0.3)
    z0 = H + 0.10
    prof = lambda t: (R * np.cos(t), rise * np.sin(t))
    k.surf(lambda u, v: (R * np.cos(ph1 * v) * np.cos(TAU * u), R * np.cos(ph1 * v) * np.sin(TAU * u), z0 + rise * np.sin(ph1 * v)), 128, 28, "ceiling", to=(0, 0, 4), dens=0.9)
    for j in range(1, 6):  # raised rings
        t = ph1 * j / 6.4
        r, z = prof(t)
        k.cyl((0, 0, z0 + z - 0.20), r - 0.10, 0.34, "plaster", inward=True, seg=128, dens=0.5)
        k.disc((0, 0, z0 + z - 0.20), r + 0.10, "plaster", r0=r - 0.10, up=False, seg=128, dens=0.6)
    for i in range(32):  # meridian ribs
        a = TAU * i / 32
        c, s_ = np.cos(a), np.sin(a)
        for sg in (-1, 1):
            k.surf(lambda u, v: ((R * np.cos(ph1 * (0.02 + 0.92 * u)) - 0.16 * v) * c - sg * 0.06 * s_, (R * np.cos(ph1 * (0.02 + 0.92 * u)) - 0.16 * v) * s_ + sg * 0.06 * c, z0 + rise * np.sin(ph1 * (0.02 + 0.92 * u)) - 0.16 * v), 18, 1, "plaster", to=(c * 6 - sg * 9 * s_, s_ * 6 + sg * 9 * c, z0), dens=0.35)
        k.surf(lambda u, v: ((R * np.cos(ph1 * (0.02 + 0.92 * u)) - 0.16) * c + (v - 0.5) * 0.12 * s_, (R * np.cos(ph1 * (0.02 + 0.92 * u)) - 0.16) * s_ - (v - 0.5) * 0.12 * c, z0 + rise * np.sin(ph1 * (0.02 + 0.92 * u)) - 0.16), 18, 1, "plaster", to=(0, 0, 3), dens=0.35)
    re, ze = prof(ph1)
    k.cyl((0, 0, z0 + ze - 0.1), re, 1.2, "ceiling", inward=True, seg=96, dens=0.6)
    k.disc((0, 0, z0 + ze + 1.1), re, "sky", up=False, dens=0.1)
    k.light("disk", dict(c=(0, 0, z0 + ze + 1.0), r=re), 3000, 30, col_n=(0.72, 0.82, 1.0))
    k.light("ring_up", dict(), 0, 0)
    for i, a in enumerate((np.pi / 2 + 0.0, np.pi / 2 + TAU / 3, np.pi / 2 + 2 * TAU / 3)):
        x, y = 6.7 * np.cos(a), 6.7 * np.sin(a)
        k.platform(x, y, 2.95, 0.20, turn=[0.75, 0.2, -0.45][i])
        for b in (a + 0.8, a - 0.8, a + np.pi):
            k.spot((x + 3.6 * np.cos(b), y + 3.6 * np.sin(b), 7.2), (x, y, 0.7), 0, 330, 38)
    k.meta.update(view=((-3.0, -11.6, 1.7), (0.4, 0, 2.6)), radius=12.2, height=6.2)
    return k


@room
def motorsport():
    """The floor sweeps up into a banked wall, and light runs down the room in lanes."""
    k = Kit("motorsport", "BMW Motorsport")
    W, D, H, c = 19.0, 38.0, 7.4, 6.2
    x, y = W / 2, D / 2
    k.rect((-x + c, -y, 0), (W - c, 0, 0), (0, D, 0), "floor", n=(0, 0, 1), dens=1.4)
    k.surf(lambda u, v: (-x + c - c * np.sin(v * np.pi / 2 * 0.93), -y + D * u, c * (1 - np.cos(v * np.pi / 2 * 0.93))), 1, 28, "plaster", to=(4, 0, 5), dens=1.1)
    k.charts[-1].hide = (0.288 / 0.93, 0.432 / 0.93)  # the painted lanes lie on this part and shade it
    xe, ze = -x + c - c * np.sin(np.pi / 2 * 0.93), c * (1 - np.cos(np.pi / 2 * 0.93))
    k.rect((xe, -y, ze), (0, D, 0), (0, 0, H - ze), "plaster", n=(1, 0, 0), dens=0.6)
    for q, m in ((0.30, "blue"), (0.345, "navy"), (0.39, "red")):  # painted lane marks on the banking
        t0, t1 = q * np.pi / 2, (q + 0.028) * np.pi / 2
        k.surf(lambda u, v: (-x + c - (c - 0.006) * np.sin(t0 + (t1 - t0) * v), -y + D * u, c - (c - 0.006) * np.cos(t0 + (t1 - t0) * v)), 1, 2, m, to=(4, 0, 5), dens=0.5)
    k.rect((-x, -y, H), (W, 0, 0), (0, D, 0), "ceiling", n=(0, 0, -1), dens=0.7)
    k.rect((x, -y, 0), (0, D, 0), (0, 0, H), "plaster", n=(-1, 0, 0))
    # pit wall: a long low ledge with a lit slot
    k.box((x - 0.55, 0, 0.55), (1.1, D, 1.1), "plaster", skip="brfk", dens=0.8)
    k.line((x - 1.12, -y + 0.5, 0.05), (x - 1.12, y - 0.5, 0.05), 0.05, n=(-1, 0, -0.3), night=220)
    dw, dh = 3.4, 4.4
    for s in (-1, 1):  # end walls, cut to the sweep
        t = np.linspace(0, np.pi / 2 * 0.93, 24)
        cv = [(-x + c - c * np.sin(a), c * (1 - np.cos(a))) for a in t]
        k.wall((-x + c, s * y, 0), (W - c, 0, 0), (0, 0, H), "plaster", (0, 0, 2), [(x - c + 1.0 - dw / 2, 0, x - c + 1.0 + dw / 2, dh)], 0.62)
        for a, b in zip(cv[:-1], cv[1:]):
            k.poly([(a[0], s * y, a[1]), (b[0], s * y, b[1]), (b[0], s * y, H), (a[0], s * y, H)], "plaster", (0, -s, 0), dens=0.8)
        k.door(1.0, s * y, (0, -s), dw, dh)
    for i, xx in enumerate((-4.6, -1.8, 1.0, 3.8, 6.6)):  # lanes of light
        a, b = -y + 1.2 + (i % 2) * 2.2, y - 1.2 - ((i + 1) % 2) * 2.2
        for s in (-1, 1):
            k.box((xx + s * 0.36, (a + b) / 2, H - 0.22), (0.06, b - a, 0.44), "ceiling", skip="t", dens=0.4)
        k.skylight((xx, (a + b) / 2, H - 0.10), 0.62, b - a, day=560, night=0, mat="glow")
        k.light("area", dict(c=(xx, (a + b) / 2, H - 0.13), n=(0, 0, -1), w=b - a, h=0.62, t=(0, 1, 0)), 0, 26)
    for i, (px, py, tn) in enumerate(((1.6, -10.6, 0.5), (0.2, 0.0, -0.45), (1.6, 10.6, 0.55))):
        k.platform(px, py, 3.0, 0.20, turn=tn)
    k.meta.update(view=((3.6, -17.2, 1.7), (-1.2, 0, 1.9)), box=(-6.5, 7.2, -18, 18), height=5.6)
    return k


@room
def mperformance():
    """Rows of raked blades with daylight between them."""
    k = Kit("mperformance", "BMW M Performance")
    W, D, H = 18.0, 36.0, 7.0
    box_room(k, W, D, H, ceiling=None)
    x, y = W / 2, D / 2
    n = 15
    p = D / n
    for s in (-1, 1):
        for i in range(n + 1):
            yy = -y + i * p
            lean = rot((0, 1, 0), 0.0) @ rot((1, 0, 0), 0.30)
            k.box((s * (x - 0.75), yy, H / 2), (1.55, 0.20, H * 1.10), "plaster", s * 0.42, tilt=lean, skip="tb", dens=0.7)
        k.rect((s * (x - 0.01), -y, 0.02), (0, D, 0), (0, 0, H + 0.46), "dusk", n=(-s, 0, 0), dens=0.1)
        k.light("area", dict(c=(s * (x - 0.05), 0, H / 2), n=(-s, 0, 0), w=D, h=H, t=(0, 1, 0)), 1900, 34, col_n=(0.55, 0.68, 1.0))
        k.line((s * (x - 1.75), -y + 0.4, 0.04), (s * (x - 1.75), y - 0.4, 0.04), 0.05, n=(0, 0, 1), night=170)
    k.rect((-x, -y, H + 0.5), (W, 0, 0), (0, D, 0), "ceiling", n=(0, 0, -1), dens=0.5)
    m = 9
    for i in range(m):  # chevron light beams across the ceiling
        yy = -y + (i + 0.5) * D / m
        for s in (-1, 1):
            a, b = A(0, yy + 0.9, H), A(s * (x - 1.6), yy - 1.1, H)
            t = (b - a) / np.linalg.norm(b - a)
            o = A(-t[1], t[0], 0)
            for q in (-1, 1):
                k.rect(a + o * q * 0.30 - A(0, 0, 0.35), b - a, (0, 0, 0.85), "ceiling", n=o * q, dens=0.4)
                k.rect(a + o * q * 0.22 - A(0, 0, 0.35), b - a, (0, 0, 0.60), "ceiling", n=-o * q, dens=0.4)
                k.rect(a + o * (0.22 if q > 0 else -0.30) - A(0, 0, 0.35), b - a, o * 0.08, "ceiling", n=(0, 0, -1), dens=0.4)
            k.rect(a - o * 0.22 + A(0, 0, 0.2), b - a, o * 0.44, "glow", n=(0, 0, -1), dens=0.1)
            c = (a + b) / 2
            k.light("area", dict(c=(c[0], c[1], H + 0.15), n=(0, 0, -1), w=float(np.linalg.norm(b - a)), h=0.42, t=t.tolist()), 210, 10)
    for q, (m_, w) in enumerate((("blue", 0.10), ("navy", 0.10), ("red", 0.10))):  # inlaid tricolour
        k.rect((-5.6 + q * 0.13, -y, 0.004), (w, 0, 0), (0, D, 0), m_, n=(0, 0, 1), dens=0.4)
    for (px, py, tn) in ((0.9, -9.6, 0.5), (-0.6, 0.6, -0.5), (0.9, 10.6, 0.5)):
        k.platform(px, py, 3.0, 0.20, turn=tn)
    k.meta.update(view=((-3.4, -16.4, 1.7), (0.6, 0, 2.0)), box=(-6.4, 6.4, -17, 17), height=5.6)
    return k


@room
def sports():
    """A glass pavilion beside still water. The sun does the lighting."""
    k = Kit("sports", "BMW Sports Cars")
    W, D, H = 18.0, 36.0, 5.6
    x, y = W / 2, D / 2
    k.rect((-x, -y, 0), (W, 0, 0), (0, D, 0), "floor", n=(0, 0, 1), dens=1.5)
    k.rect((x, -y, 0), (0, D, 0), (0, 0, H - 0.5), "plaster", n=(-1, 0, 0))
    k.rect((x, -y, H - 0.5), (0.9, 0, 0), (0, D, 0), "ceiling", n=(0, 0, 1), dens=0.4)
    k.rect((x + 0.9, -y, H - 0.5), (0, D, 0), (0, 0, 1.4), "ceiling", n=(-1, 0, 0), dens=0.4)
    for s in (-1, 1):
        k.wall((-x, s * y, 0), (W + 0.9, 0, 0), (0, 0, H + 0.9), "plaster", (0, 0, 2), [(x - 1.7 + 1.0, 0, x + 1.7 + 1.0, 4.4)], 0.62)
        k.door(1.0, s * y, (0, -s), 3.4, 4.4)
    # floating roof plate
    k.rect((-x - 3.0, -y, H), (W + 3.0 - 0.6, 0, 0), (0, D, 0), "ceiling", n=(0, 0, -1), dens=0.8)
    k.rect((x - 0.6, -y, H), (0, D, 0), (0, 0, 0.35), "ceiling", n=(1, 0, 0), dens=0.4)
    k.rect((-x - 3.0, -y, H + 0.35), (W + 3.0 - 0.6, 0, 0), (0, D, 0), "ceiling", n=(0, 0, 1), dens=0.1)
    k.rect((-x - 3.0, -y, H), (0, D, 0), (0, 0, 0.35), "ceiling", n=(-1, 0, 0), dens=0.3)
    k.skylight((x + 0.10, 0, H + 0.88), 1.55, D, day=900, night=8)
    m = 12
    for i in range(m + 1):  # mullions and round columns
        yy = -y + i * D / m
        k.box((-x, yy, H / 2), (0.16, 0.05, H), "graphite", skip="tb", dens=0.4)
        if i % 3 == 0 and 0 < i < m:
            k.cyl((-x + 1.5, yy, 0), 0.19, H, "plaster", seg=28, dens=0.8)
    k.box((-x, 0, 0.03), (0.16, D, 0.06), "graphite", skip="b", dens=0.3)
    # terrace, water, horizon
    k.rect((-x - 3.2, -y - 6, -0.02), (3.2, 0, 0), (0, D + 12, 0), "stone", n=(0, 0, 1), dens=0.8)
    k.rect((-90, -90, -0.22), (90 - x - 3.2, 0, 0), (0, 180, 0), "water", n=(0, 0, 1), dens=0.03)
    k.rect((-x - 3.2, -y - 6, -0.22), (0, D + 12, 0), (0, 0, 0.2), "stone", n=(-1, 0, 0), dens=0.4)
    k.cyl((0, 0, -0.3), 88, 60, "dusk", inward=True, seg=48, a0=np.pi * 0.42, a1=np.pi * 1.58, dens=0.02)
    k.light("sun", dict(d=(0.80, 0.42, -0.44), a=1.4), 9.0, 0.0, (1, 0.965, 0.91))
    k.light("sun", dict(d=(0.86, -0.2, -0.30), a=8), 0.0, 0.05, col_n=(0.45, 0.6, 1.0))
    k.meta["world"] = ((0.86, 0.93, 1.0), 1.15, (0.20, 0.32, 0.62), 0.035)
    for yy in np.linspace(-y + 3, y - 3, 7):
        k.line((-6.8, yy, H - 0.01), (7.4, yy, H - 0.01), 0.05, night=100)
    for (px, py, tn) in ((0.6, -10.2, 0.55), (-0.6, 0.2, -0.5), (0.6, 10.4, 0.5)):
        k.platform(px, py, 3.0, 0.20, turn=tn)
    k.meta.update(view=((4.6, -16.6, 1.7), (-2.2, 0, 1.5)), box=(-7.0, 7.4, -17, 17), height=4.8)
    return k


@room
def sav():
    """Terraces of stone climbing to a wall of light, under a deep grid."""
    k = Kit("sav", "BMW SUVs and SAVs")
    W, D, H = 21.0, 30.0, 8.2
    x, y = W / 2, D / 2
    k.rect((-x, -y, 0), (W, 0, 0), (0, D, 0), "floor", n=(0, 0, 1), dens=1.4)
    k.rect((-x, -y, 0), (0, D, 0), (0, 0, H), "plaster", n=(1, 0, 0))
    k.rect((x, -y, 0), (0, D, 0), (0, 0, H), "plaster", n=(-1, 0, 0), dens=0.8)
    for s in (-1, 1):
        k.wall((-x, s * y, 0), (W, 0, 0), (0, 0, H), "plaster", (0, 0, 2), [(x - 3.0 - 1.7, 0, x - 3.0 + 1.7, 4.4)], 0.62)
        k.door(-3.0, s * y, (0, -s), 3.4, 4.4)
    for i in range(5):  # terraces
        x0, z = 4.4 + i * 1.22, 0.42 * (i + 1)
        w = x - x0
        y0, y1 = -y + 1.5 * (4 - i) * 0.9, y - 1.2 * i
        k.rect((x0, y0, z), (w, 0, 0), (0, y1 - y0, 0), "stone", n=(0, 0, 1), dens=0.8)
        k.rect((x0, y0, z - 0.42), (0, y1 - y0, 0), (0, 0, 0.42), "stone", n=(-1, 0, 0), dens=0.8)
        for yy, nn in ((y0, -1), (y1, 1)):
            k.rect((x0, yy, z - 0.42), (w, 0, 0), (0, 0, 0.42), "stone", n=(0, nn, 0), dens=0.6)
        k.line((x0 - 0.015, y0 + 0.1, z - 0.05), (x0 - 0.015, y1 - 0.1, z - 0.05), 0.04, n=(-1, 0, -0.6), night=60)
    # ceiling grid
    nx, ny, dp = 6, 8, 1.25
    k.rect((-x, -y, H + 0.0), (W, 0, 0), (0, D, 0), "sky", n=(0, 0, -1), dens=0.05)
    k.light("area", dict(c=(0, 0, H - 0.03), n=(0, 0, -1), w=W, h=D, t=(1, 0, 0)), 7800, 90, col_n=(0.6, 0.72, 1.0))
    for i in range(nx + 1):
        k.box((-x + i * W / nx, 0, H - dp / 2), (0.16, D, dp), "ceiling", skip="tfk", dens=0.5)
    for j in range(ny + 1):
        k.box((0, -y + j * D / ny, H - dp / 2), (W, 0.16, dp), "ceiling", skip="tlr", dens=0.5)
    for i in range(nx):
        for j in range(ny):
            if (i + j) % 2 == 0:
                k.light("area", dict(c=(-x + (i + 0.5) * W / nx, -y + (j + 0.5) * D / ny, H - 0.3), n=(0, 0, -1), w=0.4, h=0.4, t=(1, 0, 0)), 0, 30)
    for (px, py, tn) in ((-3.0, -6.2, 0.55), (-3.0, 5.8, -0.5)):
        k.platform(px, py, 3.25, 0.20, turn=tn)
        for a in (0.6, 2.2, 4.4):
            k.spot((px + 3.6 * np.cos(a), py + 3.6 * np.sin(a), 6.7), (px, py, 0.8), 0, 340, 40)
    k.meta.update(view=((-8.6, -13.4, 1.7), (0.6, 0, 1.9)), box=(-9.2, 3.6, -14, 14), height=6.2)
    return k


@room
def electric():
    """No corners at all: three halos hang in a white curve."""
    k = Kit("electric", "BMW Electric Vehicles")
    R, H, c = 14.0, 7.6, 3.4
    k.disc((0, 0, 0), R - c, "floor", dens=1.5, seg=128)
    a_d = 0.125
    segs = [(np.pi / 2 + a_d, 1.5 * np.pi - a_d), (1.5 * np.pi + a_d, 2.5 * np.pi - a_d)]
    for a0, a1 in segs:
        k.surf(lambda u, v: ((R - c + c * np.sin(v * np.pi / 2)) * np.cos(a0 + (a1 - a0) * u), (R - c + c * np.sin(v * np.pi / 2)) * np.sin(a0 + (a1 - a0) * u), c * (1 - np.cos(v * np.pi / 2))), 64, 14, "plaster", to=(0, 0, 4))
        k.cyl((0, 0, c), R, H - c - 2.4, "plaster", inward=True, seg=64, a0=a0, a1=a1)
    z1 = H - 2.4
    k.surf(lambda u, v: ((R - 2.4 + 2.4 * np.cos(v * np.pi / 2)) * np.cos(TAU * u), (R - 2.4 + 2.4 * np.cos(v * np.pi / 2)) * np.sin(TAU * u), z1 + 2.4 * np.sin(v * np.pi / 2)), 128, 12, "ceiling", to=(0, 0, 3), dens=0.8)
    k.disc((0, 0, H), R - 2.4, "ceiling", up=False, seg=128, dens=0.7)
    for s in (1, -1):  # tunnels through the curve
        wd, hd = 2 * (R - c) * np.sin(a_d) * 1.02, 4.3
        yo, yi = s * (R + 0.1), s * (R - c - 0.35)
        for sg in (-1, 1):
            k.rect((sg * wd / 2, yi, 0), (0, yo - yi, 0), (0, 0, hd), "plaster", n=(-sg, 0, 0), dens=0.7)
            k.rect((sg * wd / 2, yi, 0), (sg * 0.45, 0, 0), (0, 0, hd), "plaster", n=(0, -s, 0), dens=0.6)
            k.rect((sg * (wd / 2 + 0.45), yi, 0), (0, yo - yi, 0), (0, 0, hd + 0.45), "plaster", n=(sg, 0, 0), dens=0.5)
        k.rect((-wd / 2 - 0.45, yi, hd + 0.45), (wd + 0.9, 0, 0), (0, yo - yi, 0), "plaster", n=(0, 0, 1), dens=0.4)
        k.rect((-wd / 2, yi, hd), (wd, 0, 0), (0, yo - yi, 0), "plaster", n=(0, 0, -1), dens=0.5)
        k.rect((-wd / 2, yi, 0.0), (wd, 0, 0), (0, yo - yi, 0), "floor", n=(0, 0, 1), dens=0.6)
        k.rect((-wd / 2 - 0.45, yi, hd), (wd + 0.9, 0, 0), (0, 0, 0.45), "plaster", n=(0, -s, 0), dens=0.5)
        k.cyl((0, 0, hd), R, H - 2.4 - hd, "plaster", inward=True, seg=12, a0=s * np.pi / 2 - a_d, a1=s * np.pi / 2 + a_d)
        k.door(0, yo - s * 0.5, (0, -s), wd, hd)
    for i, (a, r, z) in enumerate(((np.pi / 2, 2.7, 4.7), (np.pi / 2 + TAU / 3, 2.9, 5.1), (np.pi / 2 + 2 * TAU / 3, 2.5, 4.4))):
        x, y = 6.2 * np.cos(a), 6.2 * np.sin(a)
        ring = [(x + r * np.cos(q), y + r * np.sin(q), z) for q in np.linspace(0, TAU, 96, endpoint=False)]
        k.tube(ring, 0.055, "glow", 10, True)
        k.disc((x, y, H), 0.16, "graphite", up=False, seg=20, dens=0.3)
        for q in range(3):
            b = TAU * q / 3
            k.tube([(x + r * np.cos(b), y + r * np.sin(b), z), (x, y, H)], 0.006, "graphite", 5)
        for q in range(20):
            b = TAU * q / 20
            k.light("area", dict(c=(x + r * np.cos(b), y + r * np.sin(b), z - 0.07), n=(0, 0, -1), w=TAU * r / 20, h=0.1, t=(-np.sin(b), np.cos(b), 0)), 26, 8, col_n=(0.82, 0.90, 1.0))
        k.platform(x, y, 2.95, 0.20, turn=[0.75, 0.25, -0.5][i])
    k.light("area", dict(c=(0, 0, H - 0.05), n=(0, 0, -1), w=15, h=15, t=(1, 0, 0)), 2600, 0)
    k.meta.update(view=((-2.6, -10.2, 1.7), (0.3, 0, 2.2)), radius=11.6, height=5.6)
    return k


@room
def concept():
    """A shell pierced by round windows, each one a different size."""
    k = Kit("concept", "BMW Concept Cars")
    a_, b_, H = 13.0, 17.0, 7.6
    n = 2.5
    ce = lambda t: np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / n)
    se = lambda t: np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / n)
    k.surf(lambda u, v: (a_ * ce(TAU * u) * (v * 0.999 + 0.001), b_ * se(TAU * u) * (v * 0.999 + 0.001), 0 * u), 128, 1, "floor", to=(0, 0, 3), dens=1.4)
    c = k.charts[-1]  # planar chart reads better than a polar one
    c.UV = c.V[:, :2] - c.V[:, :2].min(0)
    c.size = c.UV.max(0)
    ex = 0.42
    hgt = lambda s: H * np.maximum(1 - s ** 2.6, 0) ** ex
    holes = [(-4.2, -8.4, 1.5), (3.6, -5.2, 1.0), (-1.4, -3.2, 0.7), (4.9, 1.2, 1.6), (-4.9, 1.9, 1.15), (0.6, 3.6, 0.95), (-2.6, 7.6, 1.5), (3.5, 8.2, 1.1), (0.4, -9.9, 0.7), (6.7, -2.0, 0.6), (-7.2, -2.6, 0.7), (0.9, 0.2, 0.55), (6.4, 5.6, 0.6)]
    k.surf(lambda u, v: (a_ * ce(TAU * u) * (v * 0.9995 + 0.0005), b_ * se(TAU * u) * (v * 0.9995 + 0.0005), hgt(v * 0.9995 + 0.0005)), 160, 64, "ceiling", to=(0, 0, 1), dens=1.0)
    c = k.charts[-1]
    V = c.V.reshape(161, 65, 3)
    vv = np.linspace(0, 1, 65) ** 0.8  # more rows near the floor where it turns down
    s = 1 - (1 - vv)
    u = np.linspace(0, 1, 161)[:, None]
    V[..., 0], V[..., 1], V[..., 2] = a_ * ce(TAU * u) * s, b_ * se(TAU * u) * s, hgt(s)[None]
    P = V
    g = np.gradient(P, axis=0), np.gradient(P, axis=1)
    N = np.cross(*g)
    N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    N[:, 0] = (0, 0, -1)
    N *= np.where((N * (np.array([0, 0, 1.0]) - P)).sum(2, keepdims=True) < 0, -1, 1)
    c.V, c.N = P.reshape(-1, 3), N.reshape(-1, 3)
    # flat map for the crown, arc length for the walls: scale each ring by its own height
    ln = np.cumsum(np.r_[0, np.linalg.norm(np.diff(P.mean(0) * 0 + P[20], axis=0), axis=1)])
    r_ = ln / ln[-1]
    c.UV = (np.stack([ce(TAU * u) * r_ * 17.5, se(TAU * u) * r_ * 21.0], -1)).reshape(-1, 2)
    c.UV -= c.UV.min(0)
    c.size = c.UV.max(0)
    rad = lambda x, y: ((np.abs(x) / a_) ** n + (np.abs(y) / b_) ** n) ** (1 / n)
    for x, y, r in holes:
        z = float(hgt(rad(x, y)))
        e = 0.01
        g = A((hgt(rad(x + e, y)) - z) / e, (hgt(rad(x, y + e)) - z) / e)
        nn = A(g[0], g[1], -1.0)
        nn /= np.linalg.norm(nn)
        t = np.cross(nn, (0, 1, 0))
        t /= np.linalg.norm(t)
        b = np.cross(nn, t)
        q = np.linspace(0, TAU, 49)
        o = A(x, y, z)
        # a short collar and the bright disc inside it
        k.surf(lambda u, v: tuple((o[i] + nn[i] * 0.22 + (r + 0.10 * v) * (np.cos(TAU * u) * t[i] + np.sin(TAU * u) * b[i]) - nn[i] * 0.10 * v) for i in range(3)), 48, 1, "ceiling", to=(x, y, 0), dens=0.7)
        k.surf(lambda u, v: tuple((o[i] + nn[i] * (0.22 - 0.16 * v) + r * (np.cos(TAU * u) * t[i] + np.sin(TAU * u) * b[i])) for i in range(3)), 48, 1, "ceiling", to=tuple(o + nn * 0.2), dens=0.5)
        k.surf(lambda u, v: tuple((o[i] + nn[i] * (0.12 - 0.62 * v) + (r + 0.10) * (np.cos(TAU * u) * t[i] + np.sin(TAU * u) * b[i])) for i in range(3)), 48, 1, "ceiling", flip=False, to=tuple(o + nn * 5 + t * 50), dens=0.3)
        V = o + nn * 0.06 + r * (np.cos(q)[:, None] * t + np.sin(q)[:, None] * b)
        k.poly(V[:-1], "sky", nn, dens=0.1)
        k.light("disk", dict(c=(o + nn * 0.10).tolist(), r=r * 0.98, n=nn.tolist()), 125 * r * r * 3.1, 4.0 * r * r * 3.1, col_n=(0.62, 0.74, 1.0))
    for s in (-1, 1):  # portals set into the shell
        w, h = 3.4, 4.0
        yo, yi = s * (b_ + 0.2), s * (b_ - 2.5)
        for sg in (-1, 1):
            k.rect((sg * w / 2, yi, 0), (0, yo - yi, 0), (0, 0, h), "plaster", n=(-sg, 0, 0), dens=0.7)
            k.rect((sg * w / 2, yi, 0), (sg * 0.25, 0, 0), (0, 0, h + 0.25), "plaster", n=(0, -s, 0), dens=0.7)
            k.rect((sg * (w / 2 + 0.25), yi, 0), (0, yo - yi, 0), (0, 0, h + 0.25), "plaster", n=(sg, 0, 0), dens=0.6)
        k.rect((-w / 2 - 0.25, yi, h + 0.25), (w + 0.5, 0, 0), (0, yo - yi, 0), "plaster", n=(0, 0, 1), dens=0.6)
        k.rect((-w / 2, yi, h), (w, 0, 0), (0, yo - yi, 0), "plaster", n=(0, 0, -1), dens=0.5)
        k.rect((-w / 2, yi, h), (w, 0, 0), (0, 0, 0.25), "plaster", n=(0, -s, 0), dens=0.5)
        k.rect((-w / 2, min(yi, yo), 0.004), (w, 0, 0), (0, abs(yo - yi), 0), "floor", n=(0, 0, 1), dens=0.5)
        k.door(0, yo - s * 1.6, (0, -s), w, h)
    for (px, py, tn) in ((0.4, -5.0, 0.55), (-0.4, 5.4, -0.5)):
        k.platform(px, py, 3.1, 0.20, turn=tn)
        for a in (0.6, 2.7, 4.7):
            k.spot((px + 3.2 * np.cos(a), py + 3.2 * np.sin(a), 6.2), (px, py, 0.7), 0, 330, 42)
    k.meta.update(view=((-4.2, -12.4, 1.7), (0.6, 0, 2.2)), radius=10.6, height=5.4)
    return k


@room
def future():
    """Portal frames, each turned a little further than the last."""
    k = Kit("future", "BMW Future and Innovation")
    W, D, H = 17.0, 36.0, 9.0
    x, y = W / 2, D / 2
    box_room(k, W, D, H)
    k.light("area", dict(c=(0, 0, H - 0.05), n=(0, 0, -1), w=W * 0.9, h=D * 0.95, t=(1, 0, 0)), 900, 0)
    m = 9
    for i in range(m):
        yy = -y + 3.0 + i * (D - 6.0) / (m - 1)
        s_ = (i - (m - 1) / 2) / ((m - 1) / 2)
        a = s_ * 0.16
        w, h, t, d = 12.6, 6.7, 0.42, 0.62
        cz = 3.1
        P = lambda q, z: (q * np.cos(a) - (z - cz) * np.sin(a), cz + q * np.sin(a) + (z - cz) * np.cos(a))
        out = [(-w / 2, -0.6), (w / 2, -0.6), (w / 2, h), (-w / 2, h)]
        inn = [(-w / 2 + t, -0.6), (w / 2 - t, -0.6), (w / 2 - t, h - t), (-w / 2 + t, h - t)]
        sides = [((0, 3), "l"), ((3, 2), "t"), ((2, 1), "r")]
        for (p0, p1), _ in sides:
            o0, o1, i0, i1 = P(*out[p0]), P(*out[p1]), P(*inn[p0]), P(*inn[p1])
            mid = ((o0[0] + o1[0]) / 2, (o0[1] + o1[1]) / 2)
            for yk, nn in ((yy - d / 2, -1), (yy + d / 2, 1)):
                k.poly([(o0[0], yk, o0[1]), (o1[0], yk, o1[1]), (i1[0], yk, i1[1]), (i0[0], yk, i0[1])], "plaster", (0, nn, 0), dens=0.7)
            to_c = A(0 - mid[0], 0, cz - mid[1])
            for (e0, e1), nn in (((i0, i1), to_c), ((o0, o1), -to_c)):
                dv = A(e1[0] - e0[0], 0, e1[1] - e0[1])
                nrm = np.cross(dv, (0, 1, 0))
                nrm = nrm * np.sign(nrm @ nn)
                k.rect((e0[0], yy - d / 2, e0[1]), dv, (0, d, 0), "plaster", n=nrm, dens=0.7)
            # light line along the inner face
            dv = A(i1[0] - i0[0], 0, i1[1] - i0[1])
            nrm = np.cross(dv, (0, 1, 0))
            nrm = nrm * np.sign(nrm @ to_c) / np.linalg.norm(nrm)
            p, q = A(i0[0], yy, i0[1]) + nrm * 0.008, A(i1[0], yy, i1[1]) + nrm * 0.008
            k.line(p, q, 0.07, day=np.linalg.norm(q - p) * 55, night=np.linalg.norm(q - p) * 4.5, n=nrm, mat="glow", col=(0.93, 0.965, 1.0))
    for (px, py, tn) in ((0.0, -6.4, 0.5), (0.0, 6.6, -0.5)):
        k.platform(px, py, 3.15, 0.20, turn=tn)
    k.meta.update(view=((-3.2, -15.4, 1.7), (0.3, 0, 2.4)), box=(-5.2, 5.2, -16.5, 16.5), height=5.0)
    return k
