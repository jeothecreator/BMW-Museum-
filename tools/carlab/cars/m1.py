"""BMW M1 (E26), 1978-1981. Mid-engined wedge by Giugiaro, M88 straight six behind the seats."""
from .. import details as D
from .common import arch, flare, rect

L = 2.560

SPEC = dict(
    id="e26-m1", L=L, gh_low=0.06,
    wheels=dict(rF=0.310, rR=0.318, yF=0.775, yR=0.788, wF=0.205, wR=0.225, rim=0.203, style="campagnolo"),
    deck=[(-0.92, 0.440), (-0.88, 0.492), (-0.70, 0.545), (-0.35, 0.640), (0.0, 0.715), (0.35, 0.775), (0.62, 0.815),
          (1.2, 0.830), (1.9, 0.850), (2.4, 0.865), (2.9, 0.880), (3.25, 0.885), (3.38, 0.865)],
    deck_sm=0.040, crown=[(-0.8, 0.035), (0.0, -0.010), (0.6, 0.015), (1.2, 0.02), (3.3, 0.030)],
    W=[(-0.90, 0.780), (-0.5, 0.855), (0.0, 0.885), (0.7, 0.885), (1.4, 0.888), (2.2, 0.905), (2.8, 0.900), (3.38, 0.850)],
    sec=[(0.12, -0.030), (0.22, -0.012), (0.34, 0.0), (0.50, 0.004), (0.66, 0.0), (0.78, -0.014), (0.90, -0.040)], sec_sm=0.022,
    front_z=[(0.12, -0.780), (0.18, -0.850), (0.28, -0.905), (0.38, -0.920), (0.46, -0.915), (0.54, -0.870)],
    front_y=[(0, 0), (0.3, 0.006), (0.55, 0.028), (0.75, 0.075), (0.88, 0.14)], front_sm=0.020,
    rear_z=[(0.20, L + 0.74), (0.30, L + 0.830), (0.44, L + 0.870), (0.60, L + 0.870), (0.80, L + 0.845), (0.90, L + 0.830)],
    rear_y=[(0, 0), (0.4, 0.008), (0.65, 0.030), (0.90, 0.09)], rear_sm=0.018,
    bottom=[(-0.9, 0.125), (0, 0.135), (2.5, 0.140), (3.4, 0.225)],
    r_shoulder=[(-0.8, 0.035), (0.5, 0.045), (2.4, 0.050), (3.3, 0.035)], r_front=0.055, r_rear=0.055, r_front_top=0.020, r_rear_top=0.020, r_bottom=0.04,
    flares=[flare(0, 0.31, 0.45, 0.43, amp=0.022, soft=0.14, n=2.4), flare(L, 0.32, 0.47, 0.45, amp=0.026, soft=0.14, n=2.4)],
    ridges=[dict(kind="fold", path=[(-0.9, 0.492), (1.3, 0.500), (3.4, 0.500)], x0=-0.86, x1=3.37, w=0.008, up=0.13, down=0.13, reach=(0.40, 0.30), fade=0.06)],
    roof=[(0.20, 0.680), (0.40, 0.780), (1.05, 1.060), (1.22, 1.115), (1.50, 1.140), (1.78, 1.125), (2.02, 1.075), (2.55, 0.930), (3.05, 0.86), (3.2, 0.82)],
    roof_sm=0.040, roof_crown=0.070, r_cant=0.060, r_join=0.020,
    gw=[(0.3, 0.730), (1.0, 0.768), (1.8, 0.770), (2.6, 0.720), (3.2, 0.68)], belt=[(0.3, 0.775), (1.2, 0.825), (2.2, 0.850), (3.2, 0.87)], tumble=0.52, tumble_curve=0.40, ws_wrap=0.18, rw_wrap=0.05,
    windshield=dict(x1=1.060, pillar=0.040, low=0.024), rear_window=dict(x0=2.03, pillar=0.09, zlow=0.99),
    dlo=[(0.60, 0.842, 0.02), (1.12, 1.040, 0.08), (1.60, 1.058, 0.09), (1.905, 0.985, 0.03), (1.885, 0.862, 0.03)],
    side_windows=[dict(on="F", x0=0.5, x1=1.640), dict(on="body", x0=1.690, x1=2.8)],
    doors=[dict(name="F", front=[(0.2, 0.46), (0.5, 0.45), (0.85, 0.52)], rear=[(0.2, 1.600), (0.6, 1.665), (1.1, 1.665)], bottom=0.235, top=0.815)], door_frame=0.020,
    hood=dict(w=[(-0.9, 0.56), (0.0, 0.590), (0.6, 0.600)], x0=[(0, -0.52), (0.6, -0.50)], x1=0.330, hinge="front", zmin=0.50, r0=0.04),
    trunk=dict(w=[(2.0, 0.60), (3.4, 0.700)], x0=2.300, zlow=[(0, 0.800), (0.7, 0.800)], wrap=0.02, angle=58),
    rear_window_on="body",
    arches=[arch(0, 0.310, 0.345), arch(L, 0.318, 0.352)],
    window_trim=dict(mat="trim_black", w=0.014, h=0.006),
    sill=dict(z=[(-1.1, 0.190), (0.36, 0.190), (0.40, 0.175), (2.16, 0.175), (2.20, 0.0), (3.6, 0.0)], mat="trim_black", sm=0.004),
    details=[
        dict(view="front", poly=rect(0.120, 0.560, 0.395, 0.466, 0.012), depth=0.035, lens="lens_clear", back="trim_black", lim=0.0),
        dict(view="front", poly=rect(0.600, 0.800, 0.395, 0.462, 0.012), depth=0.03, lens="lens_amber", back="light_housing", lim=0.0),
        dict(view="top", poly=[(-0.02, 0.10), (-0.02, 0.50), (0.17, 0.50), (0.17, 0.10)], on="hood", r=0.02, depth=0.03, back="grille", lim=0.5),
        dict(view="front", poly=rect(-0.9, 0.62, 0.205, 0.285, 0.02), depth=0.06, central=True, flat=True, back="grille", lim=0.0),
        dict(view="rear", poly=rect(0.45, 0.82, 0.560, 0.720, 0.018), flat=True, depth=0.035, lens="lens_red", back="light_housing", lim=3.2),
        dict(view="rear", poly=rect(-0.9, 0.435, 0.545, 0.735, 0.02), depth=0.010, central=True, flat=True, back="trim_black", lim=3.2),
        dict(view="top", poly=[(0.05 - 0.28, 0.42), (0.05 - 0.28, 0.72), (0.05 - 0.50, 0.70), (0.05 - 0.50, 0.44)], r=0.02, depth=0.004, back="paint", lim=0.4),
        dict(view="side", poly=[(1.78, 0.600), (1.93, 0.600), (1.95, 0.770), (1.80, 0.770)], r=0.015, depth=0.035, back="grille"),
    ],
    cabin=dict(x0=0.30, x1=1.88, floor=0.190, dash="e30", dash_x=0.835, dash_z=0.795, seat_x=1.30, seat_y=0.350, seats="sport", rear=None, wheel="m_classic", gear="manual", eye=0.72, seat_z=-0.07, console_z=0.41),
    engine=dict(kind="i6", x0=1.98, x1=3.16, x=2.06, z=0.36, floor=0.28, hw=0.64, lid="trunk", scale=0.90, mat="paint_bay"),
    extras=[
        lambda c: D.kidney(c, rect(0.008, 0.062, 0.385, 0.472), n=4, frame="gloss_black", fw=0.010, fh=0.016, r=0.012, off=-0.002),
        lambda c: louvres(c),
        lambda c: [D.lamp(c, "front", u, 0.431, 0.027, recess=0.022, depth=0.02, style="projector", ring="satin", lens=None, emit="light_fog") for u in (0.36, 0.45)],
        lambda c: c.strip("side", [(0.40, 0.500), (2.10, 0.500)], "trim_black", w=0.022, h=0.007),
        lambda c: c.strip("front", [(0.0, 0.330), (0.85, 0.330), (1.25, 0.330)], "trim_black", w=0.075, h=0.016, weld=True),
        lambda c: c.strip("rear", [(0.0, 0.430), (0.85, 0.430), (1.20, 0.430)], "trim_black", w=0.110, h=0.018, weld=True),
        lambda c: [D.bar(c, "rear", [(a, 0.640), (b, 0.640)], m, w=0.125, h=0.006, off=-0.024) for a, b, m in ((0.475, 0.560, "light_rev"), (0.585, 0.690, "light_tail"), (0.715, 0.800, "light_ind"))],
        lambda c: D.badge(c, "top", -0.775, 0.0, 0.036),
        lambda c: D.badge(c, "rear", 0.63, 0.785, 0.036),
        lambda c: D.plate(c, "rear", 0.640, h=0.11),
        lambda c: D.handle(c, 1.540, 0.715, "F", "flap", "trim_black"),
        lambda c: D.mirror(c, 0.640, 0.830, "F", "flag", 0.92, up=0.070, out=0.080),
        lambda c: [D.exhaust(c, y, 0.275, 0.034) for y in (0.42,)],
        lambda c: D.wipers(c, 0.385),
        lambda c: D.aero_kit(c, tail=L + 0.79, tail_w=0.70, wing_z=1.10, wing_span=1.60, wing_x=L + 0.60, skirt=(0.40, 2.16), lip_h=0.024, node_parent="body", splitter_w=1.0),
    ],
)


def louvres(c):
    """Black slats over the engine lid."""
    import numpy as np
    from ..geom import rbox

    for x in np.linspace(2.40, 3.02, 7):
        z = float(c.B.on_top(x, 0.0)[0, 2])
        c.add("trunk", "trim_black", rbox((0.055, 0.92, 0.008), 0.003).rotated((0, 1, 0), -0.20).moved((x, 0, z + 0.014)))
