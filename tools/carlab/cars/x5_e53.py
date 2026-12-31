"""BMW X5 4.6is (E53). The first Sports Activity Vehicle, launched in 1999."""
from .. import details as D
from .common import arch, flare, rect

L = 2.820
LAMP = [(0.330, 0.870, 0.02), (0.64, 0.850, 0.05), (0.96, 0.880, 0.05), (1.09, 0.965, 0.03), (0.86, 0.995, 0.05), (0.340, 0.975, 0.02)]
KID = [(0.024, 0.822), (0.170, 0.822), (0.222, 0.862), (0.214, 0.985), (0.034, 0.994)]

SPEC = dict(
    id="e53-x5", L=L, gh_low=0.06,
    wheels=dict(rF=0.369, rR=0.369, yF=0.788, yR=0.788, wF=0.265, wR=0.285, rim=0.254, style="star"),
    deck=[(-0.84, 0.850), (-0.80, 0.960), (-0.70, 1.010), (-0.45, 1.058), (0.0, 1.100), (0.45, 1.128), (0.76, 1.142),
          (1.4, 1.135), (2.4, 1.150), (3.2, 1.165), (3.65, 1.155), (3.85, 1.130)],
    deck_sm=0.045, crown=[(-0.8, 0.070), (0.0, 0.055), (0.7, 0.045), (2.5, 0.05), (3.8, 0.050)],
    deck_ridges=[dict(y=[(-0.8, 0.22), (0.7, 0.52)], h=[(-0.75, 0.0), (-0.3, 0.018), (0.6, 0.016), (0.8, 0.0)], w=0.10, kind="step")],
    W=[(-0.84, 0.760), (-0.5, 0.862), (0.0, 0.900), (0.8, 0.905), (1.8, 0.908), (2.6, 0.905), (3.2, 0.890), (3.85, 0.835)],
    sec=[(0.22, -0.055), (0.34, -0.020), (0.50, -0.010), (0.70, 0.0), (0.88, 0.003), (1.02, -0.012), (1.12, -0.042), (1.24, -0.090)], sec_sm=0.032,
    front_z=[(0.20, -0.720), (0.28, -0.800), (0.42, -0.832), (0.62, -0.836), (0.78, -0.822), (0.90, -0.800), (0.98, -0.760)],
    front_y=[(0, 0), (0.3, 0.010), (0.55, 0.050), (0.75, 0.140), (0.92, 0.25)], front_sm=0.026,
    rear_z=[(0.26, L + 0.86), (0.36, L + 0.965), (0.50, L + 1.018), (0.66, L + 1.018), (0.76, L + 0.990), (1.14, L + 0.975)],
    rear_y=[(0, 0), (0.4, 0.012), (0.65, 0.045), (0.92, 0.14)], rear_sm=0.022,
    bottom=[(-0.8, 0.235), (0, 0.240), (2.8, 0.245), (3.8, 0.310)],
    r_shoulder=[(-0.8, 0.11), (0.5, 0.11), (2.4, 0.10), (3.8, 0.08)], r_front=0.15, r_rear=0.13, r_front_top=0.08, r_rear_top=0.05, r_bottom=0.05,
    flares=[flare(0, 0.37, 0.54, 0.54, amp=0.046, soft=0.16, n=2.4), flare(L, 0.37, 0.56, 0.55, amp=0.048, soft=0.16, n=2.4)],
    ridges=[dict(kind="fold", path=[(-0.5, 0.955), (0.6, 0.990), (2.0, 1.015), (3.6, 1.030)], x0=-0.35, x1=3.72, w=0.010, up=0.20, down=0.03, fade=0.45), dict(kind="fold", path=[(0.4, 0.560), (2.4, 0.590)], x0=0.46, x1=2.36, w=0.012, up=0.06, down=0.08, reach=(0.14, 0.12), fade=0.20)],
    roof=[(0.54, 1.010), (0.74, 1.115), (1.32, 1.530), (1.54, 1.628), (1.95, 1.688), (2.60, 1.692), (3.15, 1.650), (3.36, 1.595), (3.74, 1.165), (3.84, 1.00)],
    roof_sm=0.045, roof_crown=0.070, r_cant=0.080, r_join=0.022, roof_mid=2.2,
    gw=[(0.5, 0.815), (1.3, 0.835), (2.6, 0.835), (3.8, 0.795)], belt=[(0.5, 1.120), (1.5, 1.135), (3.6, 1.16)], tumble=0.30, tumble_curve=0.16, ws_wrap=0.16, rw_wrap=0.10,
    windshield=dict(x1=1.330, pillar=0.050, low=0.030), rear_window=dict(x0=3.35, pillar=0.075, zlow=1.190, r=0.06), rear_window_on="trunk",
    dlo=[(0.96, 1.158, 0.02), (1.49, 1.530, 0.08), (2.60, 1.580, 0.20), (3.16, 1.548, 0.08), (3.44, 1.300, 0.04), (3.36, 1.188, 0.03)],
    side_windows=[dict(on="F", x0=0.5, x1=1.790), dict(on="R", x0=1.870, x1=2.640), dict(on="body", x0=2.700, x1=3.8)],
    doors=[dict(name="F", front=[(0.2, 0.62), (0.7, 0.600), (1.1, 0.66)], rear=[(0.2, 1.79), (0.9, 1.835), (1.6, 1.830)], bottom=0.400, top=1.120, hinge_z=0.8),
           dict(name="R", front=[(0.2, 1.79), (0.9, 1.835), (1.6, 1.830)], rear=[(0.2, 2.28), (0.50, 2.295), (0.75, 2.44), (0.92, 2.62), (1.15, 2.670), (1.6, 2.670)], bottom=0.400, top=1.130, angle=62, hinge_z=0.8)],
    door_frame=0.026,
    hood=dict(w=[(-0.8, 0.54), (-0.5, 0.68), (0.0, 0.760), (0.75, 0.800)], x0=[(0, -0.770), (0.35, -0.715), (0.60, -0.60), (0.80, -0.38)], x1=0.700, zmin=0.84, r0=0.05),
    trunk=dict(w=[(3.0, 0.70), (3.95, 0.700)], x0=3.270, zlow=[(0, 0.770), (0.70, 0.775)], wrap=0.02, hatch=True, ztop=1.632, hinge_z=1.60, hinge_dx=0.05, angle=78),
    roof_panel=dict(x0=1.42, x1=3.24),
    arches=[arch(0, 0.369, 0.402), arch(L, 0.369, 0.402)],
    window_trim=dict(mat="gloss_black", w=0.016, h=0.007),
    sill=dict(z=[(-1.0, 0.400), (0.40, 0.395), (0.44, 0.385), (2.36, 0.395), (2.40, 0.420), (4.0, 0.430)], mat="cladding", sm=0.004),
    seams=[dict(f=lambda c: c.shape_field("side", rect(-1.3, -0.24, -0.5, 0.800), 0.001, -1)), dict(f=lambda c: c.shape_field("side", rect(L + 0.24, L + 1.4, -0.5, 0.745), 0.001, -1))],
    details=[
        dict(view="front", poly=KID, r=0.02, depth=0.05, flat=True, back="grille", solid=True, lim=0.3),
        dict(view="front", poly=LAMP, depth=0.055, lens="lens_clear", back="light_housing", wall="gloss_black", solid=True, lim=0.6),
        dict(view="front", poly=[(-0.9, 0.440), (0.44, 0.440), (0.48, 0.52), (0.42, 0.625), (-0.9, 0.635)], r=0.04, depth=0.07, central=True, flat=True, back="grille", lim=0.3),
        dict(view="front", poly=[(0.56, 0.455), (0.88, 0.465), (0.85, 0.595), (0.58, 0.595)], r=0.05, depth=0.06, flat=True, back="grille", lim=0.3),
        dict(view="rear", poly=[(0.60, 0.810, 0.02), (0.94, 0.810, 0.03), (1.10, 0.860, 0.04), (1.09, 1.090, 0.04), (0.92, 1.115, 0.04), (0.62, 1.100, 0.03)], on=("body", "trunk"), depth=0.045, lens="lens_red", back="light_housing", wall="trim_black", lim=3.1),
        dict(view="rear", poly=rect(-0.9, 0.52, 0.400, 0.500, 0.04), depth=0.05, central=True, flat=True, back="trim_black", lim=3.2),
    ],
    cabin=dict(x0=0.52, x1=3.62, floor=0.340, dash="m2000", dash_x=1.090, dash_z=1.115, seat_x=1.68, seat_y=0.395, seats="comfort", rear=dict(x=2.56, w=1.28, h=0.58, z=0.10), wheel="m_sport", gear="auto", idrive=False, eye=0.98, seat_z=0.06, console_z=0.64),
    engine=dict(kind="v8", x0=-0.66, x1=0.54, x=-0.32, z=0.52, floor=0.40, hw=0.64),
    extras=[
        lambda c: D.kidney(c, KID, n=9, frame="chrome", fw=0.018, fh=0.022, off=-0.012),
        lambda c: [D.lamp(c, "front", u, z, r, recess=0.034, depth=0.05, style="corona", ring="satin", lens=None) for u, z, r in ((0.470, 0.916, 0.050), (0.690, 0.918, 0.058))],
        lambda c: D.bar(c, "front", [(0.93, 0.936), (1.02, 0.950)], "light_ind", w=0.060, h=0.010, off=-0.020),
        lambda c: D.slats(c, "front", [(-0.9, 0.450), (0.44, 0.450), (0.42, 0.625), (-0.9, 0.625)], 4, "trim_black", vertical=False, central=True, off=-0.030, h=0.012, r=0.02),
        lambda c: D.lamp(c, "front", 0.715, 0.528, 0.044, recess=0.020, depth=0.035, style="halogen", ring="satin", emit="light_fog"),
        lambda c: D.badge(c, "top", -0.715, 0.0, 0.041, "hood"),
        lambda c: D.badge(c, "rear", 0.0, 1.120, 0.041, "trunk"),
        lambda c: D.plate(c, "rear", 0.930, node="trunk"),
        lambda c: [D.bar(c, "rear", q, m, w=w, h=0.008, off=-0.030) for q, m, w in (([(0.72, 1.030), (1.02, 1.020)], "light_tail", 0.070), ([(0.72, 0.945), (1.03, 0.940)], "light_ind", 0.055), ([(0.72, 0.862), (1.00, 0.866)], "light_rev", 0.055))],
        lambda c: [D.handle(c, x, z, d, "bow", "paint") for x, z, d in ((1.680, 0.965, "F"), (2.480, 0.975, "R"))],
        lambda c: D.mirror(c, 0.955, 1.140, "F", "body", 1.12, up=0.085, out=0.110),
        lambda c: [D.exhaust(c, y, 0.390, 0.040) for y in (0.560,)],
        lambda c: rails(c),
        lambda c: D.wipers(c, 0.785, 0.56, (-0.62, 0.06)),
        lambda c: D.aero_kit(c, tail=None, skirt=(0.46, 2.36)),
        lambda c: hatch_spoiler(c, 3.33, 0.60),
    ],
)


def rails(c, x0=1.45, x1=3.10, inset=0.060, mat="satin"):
    """Roof rails on short feet."""
    import numpy as np
    from ..geom import tube

    x = np.linspace(x0, x1, 40)
    y = []
    for xx in x:
        yy = np.linspace(0.3, 0.9, 200)
        P = np.stack([np.full(200, xx), yy, np.full(200, float(c.B.roof(xx)) - 0.055)], 1)
        y.append(yy[np.argmax(c.B.side_gh(P) > -inset)])
    P = c.B.on_top(x, np.array(y))
    lift = 0.040 * np.minimum(1, np.minimum((x - x0) / 0.10, (x1 - x) / 0.10)) ** 0.6
    P[:, 2] += lift - 0.004
    c.both("body", mat, tube(P, 0.016, 12))


def hatch_spoiler(c, x, w, mat="paint"):
    import numpy as np
    from ..geom import Mesh, grid, with_normals

    y = np.linspace(-w, w, 40)
    P = c.B.on_top(np.full(40, x) - 0.06 * (y / w) ** 2, np.abs(y))
    P[:, 1] = y
    rows = []
    for a, b in ((-0.10, 0.004), (0.0, 0.012), (0.075, -0.004), (0.082, -0.014), (0.06, -0.022), (-0.02, -0.03)):
        q = P + [a, 0, 0]
        q[:, 2] = P[:, 2] + b - max(a, 0) * 0.10
        rows.append((q, np.tile([0, 0, 1.0], (40, 1))))
    m = grid(rows, False)
    c.add("trunk", mat, with_normals(Mesh(m.V, m.F), 40))
