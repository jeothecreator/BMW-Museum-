"""BMW Turbo (E25), 1972. Paul Bracq's gull-winged research car for the Munich Olympics."""
from .. import details as D
from .common import arch, flare, rect

L = 2.400

SPEC = dict(
    id="e25-turbo", L=L, gh_low=0.06,
    wheels=dict(rF=0.302, rR=0.306, yF=0.740, yR=0.745, wF=0.205, wR=0.225, rim=0.1905, style="turbine"),
    deck=[(-0.86, 0.400), (-0.83, 0.455), (-0.72, 0.510), (-0.40, 0.605), (0.0, 0.705), (0.30, 0.760), (0.60, 0.785),
          (1.2, 0.790), (1.9, 0.830), (2.5, 0.850), (3.0, 0.830), (3.26, 0.800)],
    deck_sm=0.035, crown=[(-0.8, 0.050), (0.0, 0.0), (0.6, 0.02), (1.2, 0.03), (3.2, 0.030)],
    W=[(-0.86, 0.760), (-0.5, 0.875), (0.0, 0.915), (0.7, 0.895), (1.4, 0.895), (2.0, 0.925), (2.5, 0.935), (3.28, 0.850)],
    sec=[(0.14, -0.040), (0.24, -0.014), (0.34, 0.0), (0.48, 0.004), (0.64, -0.004), (0.78, -0.022), (0.90, -0.050)], sec_sm=0.022,
    front_z=[(0.12, -0.720), (0.18, -0.790), (0.28, -0.850), (0.36, -0.865), (0.44, -0.850), (0.52, -0.80)],
    front_y=[(0, 0), (0.3, 0.012), (0.55, 0.060), (0.75, 0.150), (0.92, 0.27)], front_sm=0.022,
    rear_z=[(0.18, L + 0.72), (0.28, L + 0.820), (0.42, L + 0.875), (0.58, L + 0.870), (0.78, L + 0.840)],
    rear_y=[(0, 0), (0.4, 0.010), (0.65, 0.045), (0.94, 0.14)], rear_sm=0.018,
    bottom=[(-0.8, 0.130), (0, 0.140), (2.4, 0.145), (3.2, 0.215)],
    r_shoulder=[(-0.8, 0.035), (0.5, 0.055), (2.0, 0.065), (3.2, 0.035)], r_front=0.085, r_rear=0.06, r_front_top=0.022, r_rear_top=0.020, r_bottom=0.04,
    flares=[flare(0, 0.30, 0.46, 0.44, amp=0.020, soft=0.35), flare(L, 0.31, 0.50, 0.48, amp=0.022, soft=0.35)],
    ridges=[dict(kind="fold", path=[(-0.9, 0.452), (1.3, 0.470), (3.3, 0.500)], x0=-0.82, x1=3.26, w=0.008, up=0.13, down=0.15, reach=(0.40, 0.30), fade=0.06)],
    roof=[(0.14, 0.640), (0.36, 0.755), (0.96, 1.015), (1.14, 1.072), (1.42, 1.100), (1.70, 1.080), (1.95, 1.020), (2.50, 0.880), (2.95, 0.80), (3.1, 0.76)],
    roof_sm=0.040, roof_crown=0.080, r_cant=0.065, r_join=0.022,
    gw=[(0.2, 0.735), (1.0, 0.770), (1.7, 0.765), (2.5, 0.700), (3.1, 0.64)], belt=[(0.2, 0.755), (1.2, 0.790), (2.2, 0.830), (3.1, 0.82)], tumble=0.52, tumble_curve=0.45, ws_wrap=0.20, rw_wrap=0.06,
    windshield=dict(x1=0.980, pillar=0.036, low=0.022), rear_window=dict(x0=1.94, pillar=0.09, zlow=0.93),
    dlo=[(0.56, 0.810, 0.02), (1.04, 0.998, 0.08), (1.48, 1.022, 0.09), (1.76, 0.960, 0.03), (1.74, 0.838, 0.03)],
    side_windows=[dict(on="F", x0=0.5, x1=2.6)],
    doors=[dict(name="F", front=[(0.2, 0.48), (0.5, 0.47), (0.85, 0.52)], rear=[(0.2, 1.660), (0.6, 1.730), (1.1, 1.790)], bottom=0.225, top=[(0.5, 0.80), (1.5, 0.84)], axis=(1.0, 0.0, 0.03), angle=74, hinge_z=0.98, hinge_y=0.42)], door_frame=0.024,
    hood=dict(w=[(-0.9, 0.50), (0.0, 0.590), (0.6, 0.600)], x0=[(0, -0.50), (0.6, -0.46)], x1=0.250, hinge="front", zmin=0.48, r0=0.05),
    trunk=dict(w=[(1.9, 0.58), (3.3, 0.660)], x0=2.180, zlow=[(0, 0.790), (0.7, 0.790)], wrap=0.02, angle=56),
    rear_window_on="body",
    arches=[arch(0, 0.302, 0.332), arch(L, 0.306, 0.346, 0.250, n=2.5, liner=0.336)],
    window_trim=dict(mat="trim_black", w=0.014, h=0.006),
    sill=dict(z=[(-1.1, 0.0), (0.36, 0.0), (0.40, 0.200), (2.00, 0.205), (2.04, 0.0), (3.6, 0.0)], mat="trim_black", sm=0.004),
    details=[
        dict(view="front", poly=rect(-0.9, 0.60, 0.200, 0.272, 0.02), depth=0.05, central=True, flat=True, back="grille", lim=0.0),
        dict(view="front", poly=rect(0.52, 0.86, 0.345, 0.400, 0.012), depth=0.020, lens="lens_amber", back="light_housing", lim=0.0),
        dict(view="rear", poly=rect(-0.9, 0.96, 0.560, 0.715, 0.03), depth=0.020, central=True, flat=True, lens="lens_smoke", back="gloss_black", wall="gloss_black", lim=2.9),
        dict(view="side", poly=[(1.93, 0.640), (2.14, 0.650), (2.12, 0.760), (1.98, 0.760)], r=0.015, depth=0.035, back="grille"),
        dict(view="top", poly=[(-0.42, 0.40), (-0.42, 0.72), (-0.18, 0.74), (-0.18, 0.42)], r=0.02, depth=0.004, back="paint", lim=0.35),
    ],
    cabin=dict(x0=0.28, x1=1.84, floor=0.185, dash="e30", dash_x=0.800, dash_z=0.770, seat_x=1.24, seat_y=0.345, seats="sport", rear=None, wheel="m_classic", gear="manual", eye=0.70, seat_z=-0.115, console_z=0.40),
    engine=dict(kind="i4t", x0=1.94, x1=3.04, x=2.12, z=0.36, floor=0.28, hw=0.60, lid="trunk", scale=0.90, mat="paint_bay"),
    extras=[
        lambda c: D.kidney(c, rect(0.007, 0.055, 0.300, 0.398), n=3, frame="chrome", fw=0.009, fh=0.014, r=0.012, off=0.004),
        lambda c: c.strip("front", [(0.0, 0.302), (0.80, 0.302), (1.25, 0.302)], "gloss_black", w=0.050, h=0.012, weld=True),
        lambda c: c.strip("rear", [(0.0, 0.420), (0.80, 0.420), (1.25, 0.420)], "gloss_black", w=0.080, h=0.014, weld=True),
        lambda c: [D.bar(c, "rear", [(a, 0.637), (b, 0.637)], m, w=0.095, h=0.006, off=-0.012) for a, b, m in ((0.44, 0.64, "light_tail"), (0.665, 0.80, "light_ind"), (0.36, 0.42, "light_rev"))],
        lambda c: D.badge(c, "top", -0.735, 0.0, 0.038),
        lambda c: D.badge(c, "rear", 0.0, 0.638, 0.040),
        lambda c: louvres(c),
        lambda c: D.handle(c, 1.560, 0.700, "F", "flap", "trim_black"),
        lambda c: [D.exhaust(c, y, 0.255, 0.032) for y in (0.36,)],
        lambda c: D.wipers(c, 0.325),
        lambda c: D.aero_kit(c, tail=L + 0.78, tail_w=0.72, skirt=(0.40, 2.02), lip_h=0.020, node_parent="body", splitter_w=1.0),
    ],
)


def louvres(c):
    import numpy as np
    from ..geom import rbox

    for x in np.linspace(2.26, 2.86, 6):
        z = float(c.B.on_top(x, 0.0)[0, 2])
        c.add("trunk", "trim_black", rbox((0.060, 0.84, 0.008), 0.003).rotated((0, 1, 0), -0.18).moved((x, 0, z + 0.013)))
