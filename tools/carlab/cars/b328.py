"""BMW 328 Roadster (1936-1940). Free-flowing wings, leather bonnet straps, tubular frame."""
from .. import details as D
from .common import arch, flare, rect

L = 2.400
KID = [(0.014, 0.430, 0.04), (0.125, 0.440, 0.04), (0.150, 0.650, 0.10), (0.120, 0.840, 0.06), (0.014, 0.875, 0.05)]

SPEC = dict(
    id="328", L=L, open=True,
    wheels=dict(rF=0.340, rR=0.340, yF=0.577, yR=0.610, wF=0.135, wR=0.135, rim=0.210, style="knockoff", brakes="drum"),
    deck=[(-0.42, 0.700), (-0.38, 0.840), (-0.28, 0.900), (0.0, 0.925), (0.4, 0.950), (0.80, 0.985), (1.0, 0.985),
          (1.30, 0.930), (1.65, 0.905), (1.95, 0.915), (2.3, 0.880), (2.7, 0.760), (3.0, 0.610), (3.20, 0.450)],
    deck_sm=0.05, crown=[(-0.4, 0.12), (0.4, 0.11), (0.9, 0.09), (1.4, 0.05), (2.0, 0.07), (3.0, 0.10)],
    W=[(-0.42, 0.250), (0.0, 0.350), (0.45, 0.450), (0.90, 0.580), (1.4, 0.645), (1.9, 0.640), (2.4, 0.560), (2.9, 0.420), (3.20, 0.300)],
    sec=[(0.28, -0.060), (0.40, -0.020), (0.55, 0.0), (0.72, 0.0), (0.86, -0.022), (0.98, -0.055)], sec_sm=0.05,
    front_z=[(0.30, -0.330), (0.45, -0.395), (0.62, -0.410), (0.78, -0.380), (0.90, -0.32)],
    front_y=[(0, 0), (0.08, 0.004), (0.16, 0.045), (0.30, 0.17)], front_sm=0.04,
    rear_z=[(0.30, L + 0.80), (0.42, L + 0.800), (0.55, L + 0.700), (0.70, L + 0.58)],
    rear_y=[(0, 0), (0.2, 0.03), (0.4, 0.13), (0.6, 0.34)], rear_sm=0.05,
    bottom=[(-0.4, 0.300), (0.4, 0.265), (2.4, 0.270), (3.2, 0.330)],
    r_shoulder=[(-0.4, 0.20), (0.5, 0.20), (1.4, 0.13), (2.4, 0.20), (3.2, 0.2)], r_front=0.10, r_rear=0.2, r_front_top=0.10, r_rear_top=0.2, r_bottom=0.06,
    pods=[
        dict(x0=-0.58, x1=1.40, n=2.5, r=0.050, re=0.16, sm=0.07, y=[(-0.58, 0.545), (0.0, 0.585), (0.7, 0.630), (1.4, 0.655)], hw=[(-0.58, 0.115), (0.0, 0.140), (0.6, 0.120), (1.4, 0.105)],
             top=[(-0.60, 0.44), (-0.46, 0.60), (-0.25, 0.715), (0.0, 0.752), (0.25, 0.725), (0.55, 0.600), (0.85, 0.440), (1.15, 0.345), (1.4, 0.318)], bot=[(-0.6, 0.33), (0.0, 0.29), (0.6, 0.27), (1.4, 0.265)]),
        dict(x0=1.45, x1=3.32, n=2.5, r=0.060, re=0.18, sm=0.07, y=[(1.45, 0.650), (2.4, 0.635), (3.3, 0.560)], hw=[(1.45, 0.100), (2.4, 0.140), (3.3, 0.110)],
             top=[(1.45, 0.320), (1.70, 0.420), (1.95, 0.610), (2.2, 0.735), (2.42, 0.765), (2.70, 0.720), (2.98, 0.590), (3.18, 0.440), (3.32, 0.36)], bot=[(1.45, 0.265), (2.4, 0.27), (3.3, 0.30)]),
    ],
    roof=[(0.86, 0.930), (0.96, 0.990), (1.10, 1.260), (1.20, 1.36), (1.6, 1.38), (2.2, 1.0)], roof_sm=0.02, roof_crown=0.03, r_cant=0.03,
    gw=[(0.7, 0.520), (1.2, 0.520), (2.0, 0.50)], belt=[(0.7, 0.970), (1.3, 0.930), (2.0, 0.91)], tumble=0.05, tumble_curve=0.0, ws_wrap=0.03, rw_wrap=0.1,
    windshield=dict(x1=1.08, ztop=1.245, pillar=0.010, droop=0.02, r=0.04),
    cockpit=[(1.02, -0.6), (1.02, 0.430), (1.25, 0.520), (1.60, 0.525), (1.90, 0.43), (1.98, -0.6)], cockpit_trim="leather",
    doors=[dict(name="F", front=[(0.2, 0.985), (0.6, 0.975), (1.0, 1.02)], rear=[(0.2, 1.52), (0.6, 1.545), (1.0, 1.53)], bottom=0.375, top=1.2)],
    hood=dict(w=[(-0.4, 0.22), (0.0, 0.29), (0.8, 0.440)], x0=[(0, -0.255), (0.3, -0.20)], x1=0.800, zmin=0.60, r0=0.05, cowl_wrap=0.05),
    trunk=dict(w=[(2.0, 0.34), (3.2, 0.260)], x0=2.180, zlow=[(0, 0.560), (0.4, 0.580)], wrap=0.05, r=0.12, angle=46),
    arches=[arch(0, 0.340, 0.362, ymin=0.470), arch(L, 0.340, 0.362, 0.335, ymin=0.480)],
    details=[
        dict(view="front", poly=KID, depth=0.05, flat=True, back="grille", solid=True, lim=0.1),
    ],
    cabin=dict(x0=0.82, x1=1.96, floor=0.310, dash="retro", dash_x=1.080, dash_z=0.930, seat_x=1.55, seat_y=0.265, seats="vintage", rear=None, wheel="wood", gear="manual", belt=[(0.7, 0.97), (1.3, 0.93), (2.0, 0.91)], console=False,
               eye=0.80, wheel_tilt=0.28, wheel_x=1.27, gauges=((-0.075, 0.052), (0.060, 0.052), (0.165, 0.028), (0.235, 0.028))),
    engine=dict(kind="i6", x0=-0.22, x1=0.72, x=-0.02, z=0.44, floor=0.38, hw=0.34, scale=0.80, brace=False),
    extras=[
        lambda c: D.kidney(c, KID, n=9, frame="chrome", fw=0.014, fh=0.024, off=-0.006, slat="chrome", slat_w=0.0045, slat_h=0.010),
        lambda c: lamps(c),
        lambda c: straps(c),
        lambda c: louvres(c),
        lambda c: D.badge(c, "top", -0.285, 0.0, 0.032),
        lambda c: rear(c),
        lambda c: D.mirror(c, 1.080, 0.860, "F", "chrome", 1.0, up=0.120, out=0.015),
        lambda c: D.wipers(c, 0.905, 0.30, (-0.36, 0.05)),
    ],
)


def lamps(c, x=-0.395, y=0.330, z=0.700, r=0.098, ln=0.28, stalk=None):
    """Headlamps faired in between the radiator and the wings."""
    import numpy as np
    from ..geom import lathe, torus, disc

    p = np.array([x, y, z])
    k = r / 0.098
    if stalk:
        from ..geom import tube

        c.both("body", "paint", tube([p + [ln * 0.4, 0, 0], np.array(stalk)], [0.026, 0.034], 16))
    shell = lathe([(0.0, r), (ln * 0.18, r * 1.02), (ln * 0.46, r * 0.88), (ln * 0.78, r * 0.53), (ln, 0.0)], 40, "x", 60)
    c.both("body", "paint", shell.moved(p))
    c.both("body", "chrome", torus(p, (-1, 0, 0), r, 0.009 * k, 48, 10))
    bowl = lathe([(0.0, r * 0.96), (0.03, r * 0.84), (0.055, r * 0.46), (0.06, 0.0)], 40, "x", 60)
    c.both("body", "light_housing", bowl.flip().moved(p))
    c.both("body", "light_head", disc(p + [0.040, 0, 0], (-1, 0, 0), 0.036 * k, 24, bulge=0.010))
    c.both("body", "lens_clear", disc(p, (-1, 0, 0), r * 0.96, 40, bulge=0.018))
    if stalk:
        return
    c.both("body", "chrome", lathe([(0, 0), (0, 0.022), (0.05, 0.016), (0.06, 0)], 20, "x", 50).moved([-0.30, 0.585, 0.735]))


def straps(c):
    """Leather straps over the bonnet."""
    import numpy as np
    from ..geom import field_normals, round_profile, sweep

    for x in (0.02, 0.56):
        y = np.linspace(-0.98, 0.98, 60)
        w = float(c.B.W(x))
        t = np.clip(np.abs(y), 0, 1)
        P = c.B.on_top(np.full(60, x), np.minimum(t * w * 1.02, w - 0.035))
        P[:, 1] *= np.sign(y)
        N = field_normals(c.B, np.abs(P) * [np.sign(x) if x else 1, 1, 1]) if False else field_normals(c.B, P)
        c.add("body", "strap", sweep(P, N, False, round_profile(0.034, 0.006, 3, 0.001), smooth=1))
        c.both("body", "chrome", sweep(P[-5:], N[-5:], False, round_profile(0.044, 0.010, 3, 0.002)))


def louvres(c):
    """Cooling louvres along the bonnet sides."""
    import numpy as np

    for x in np.linspace(0.14, 0.72, 13):
        c.strip("side", [(x, 0.785), (x + 0.02, 0.875)], "paint", w=0.018, h=0.010, off=0.0)


def rear(c):
    from ..geom import disc, lathe, torus
    import numpy as np

    for z, m, l in ((0.500, "light_tail", "lens_red"),):
        p = np.array([3.235, 0.565, z - 0.06])
        c.both("body", "chrome", lathe([(-0.07, 0.0), (-0.05, 0.022), (0.0, 0.030), (0.004, 0.028)], 28, "x", 50).moved(p))
        c.both("body", m, disc(p + [0.001, 0, 0], (1, 0, 0), 0.026, 24, bulge=0.004))
        c.both("body", l, disc(p + [0.004, 0, 0], (1, 0, 0), 0.028, 24, bulge=0.010))
    # spare wheel recess on the tail
    q = c.B.on_top(2.62, 0.0)[0]
    from ..geom import field_normals

    n = field_normals(c.B, q[None])[0]
    c.add("body" if False else "trunk", "chrome", torus(q + n * 0.004, n, 0.235, 0.006, 64, 8))
    c.add("trunk", "chrome", disc(q + n * 0.012, n, 0.050, 32, bulge=0.012))
