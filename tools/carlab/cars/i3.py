"""BMW i3 (I01), 2013-2022. Carbon passenger cell, opposing coach doors, rear motor."""
from .. import details as D
from .common import arch, flare, rect

L = 2.570
LAMP = [(0.420, 0.735, 0.03), (0.70, 0.695, 0.06), (0.94, 0.730, 0.05), (1.04, 0.875, 0.04), (0.84, 0.905, 0.06), (0.45, 0.835, 0.04)]
KID = [(0.026, 0.640, 0.03), (0.235, 0.640, 0.05), (0.315, 0.695, 0.05), (0.290, 0.775, 0.04), (0.042, 0.782, 0.03)]


def black_frame(c):
    """The roof frame of carbon fibre stays black, from the screen pillars to the tailgate."""
    return lambda P: c.B.zbelt(P[:, 0]) + 0.060 - P[:, 2]


SPEC = dict(
    id="i01-i3", L=L, gh_low=0.05,
    wheels=dict(rF=0.350, rR=0.350, yF=0.785, yR=0.788, wF=0.160, wR=0.175, rim=0.2415, style="blade"),
    deck=[(-0.72, 0.700), (-0.69, 0.815), (-0.60, 0.890), (-0.36, 0.965), (0.0, 1.040), (0.25, 1.080), (0.50, 1.095),
          (1.2, 1.050), (1.9, 1.020), (2.5, 1.040), (3.0, 1.050), (3.28, 1.030)],
    deck_sm=0.050, crown=[(-0.7, 0.07), (0.0, 0.06), (0.7, 0.045), (3.2, 0.05)],
    W=[(-0.72, 0.690), (-0.45, 0.790), (0.0, 0.850), (0.7, 0.862), (1.5, 0.862), (2.3, 0.866), (2.9, 0.845), (3.28, 0.775)],
    sec=[(0.16, -0.065), (0.26, -0.030), (0.40, -0.010), (0.58, 0.0), (0.76, 0.0), (0.90, -0.014), (1.02, -0.045), (1.12, -0.075)], sec_sm=0.040,
    front_z=[(0.16, -0.610), (0.24, -0.680), (0.40, -0.702), (0.62, -0.704), (0.78, -0.690), (0.88, -0.630)],
    front_y=[(0, 0), (0.3, 0.018), (0.55, 0.080), (0.75, 0.185), (0.90, 0.31)], front_sm=0.030,
    rear_z=[(0.20, L + 0.56), (0.30, L + 0.655), (0.46, L + 0.700), (0.70, L + 0.705), (1.00, L + 0.675)],
    rear_y=[(0, 0), (0.4, 0.018), (0.65, 0.070), (0.88, 0.19)], rear_sm=0.030,
    bottom=[(-0.7, 0.155), (0, 0.165), (2.5, 0.170), (3.2, 0.240)],
    r_shoulder=[(-0.7, 0.13), (0.5, 0.12), (2.4, 0.12), (3.2, 0.10)], r_front=0.17, r_rear=0.17, r_front_top=0.10, r_rear_top=0.08, r_bottom=0.05,
    flares=[flare(0, 0.35, 0.50, 0.50, amp=0.030, soft=0.22), flare(L, 0.35, 0.53, 0.53, amp=0.032, soft=0.24)],
    ridges=[dict(kind="fold", path=[(0.3, 0.420), (1.2, 0.400), (2.3, 0.560)], x0=0.44, x1=2.20, w=0.022, up=0.10, down=0.16, reach=(0.18, 0.16), fade=0.25), dict(kind="fold", path=[(-0.4, 0.860), (0.8, 0.905), (1.9, 0.850), (3.0, 0.930)], x0=-0.10, x1=2.65, w=0.022, up=0.16, down=0.03, fade=0.60)],
    roof=[(-0.04, 0.930), (0.18, 1.065), (0.86, 1.450), (1.06, 1.530), (1.55, 1.578), (2.20, 1.566), (2.70, 1.515), (2.88, 1.445), (3.14, 1.060), (3.22, 0.92)],
    roof_sm=0.050, roof_crown=0.080, r_cant=0.090, r_join=0.024, roof_mid=1.8,
    gw=[(0.1, 0.760), (0.9, 0.790), (2.2, 0.785), (3.2, 0.740)], belt=[(0.1, 1.045), (0.8, 1.045), (1.4, 1.015), (2.0, 1.000), (3.1, 1.03)], tumble=0.30, tumble_curve=0.18, ws_wrap=0.18, rw_wrap=0.12,
    windshield=dict(x1=0.850, pillar=0.050, low=0.028), rear_window=dict(x0=2.87, pillar=0.060, zlow=1.070, r=0.06), rear_window_on="trunk",
    dlo=[(0.44, 1.105, 0.02), (0.97, 1.432, 0.08), (1.60, 1.478, 0.20), (2.48, 1.465, 0.10), (2.80, 1.240, 0.04), (2.66, 1.085, 0.05), (2.24, 0.985, 0.10), (1.80, 0.975, 0.08), (1.40, 1.075, 0.10)],
    side_windows=[dict(on="F", x0=0.3, x1=1.640), dict(on="R", x0=1.690, x1=3.0)],
    doors=[dict(name="F", front=[(0.2, 0.52), (0.6, 0.490), (1.05, 0.55)], rear=[(0.2, 1.62), (0.9, 1.665), (1.5, 1.665)], bottom=0.300, top=[(0.5, 1.030), (1.2, 1.030), (1.7, 0.960)], angle=70),
           dict(name="R", front=[(0.2, 1.62), (0.9, 1.665), (1.5, 1.665)], rear=[(0.2, 2.16), (0.55, 2.20), (0.80, 2.33), (1.0, 2.52), (1.1, 2.60), (1.5, 2.60)], bottom=0.300, top=[(1.6, 0.960), (2.6, 1.050)], rear_hinged=True, angle=78, hinge_z=0.72)],
    door_frame=0.024,
    hood=dict(w=[(-0.7, 0.44), (-0.4, 0.60), (0.0, 0.680), (0.4, 0.700)], x0=[(0, -0.630), (0.35, -0.580), (0.60, -0.44), (0.72, -0.2)], x1=0.140, zmin=0.83, r0=0.08),
    trunk=dict(w=[(2.5, 0.68), (3.4, 0.680)], x0=2.780, zlow=[(0, 0.560), (0.68, 0.600)], wrap=0.02, hatch=True, ztop=1.490, hinge_z=1.46, hinge_dx=0.05, angle=76, r=0.10),
    roof_panel=dict(x0=1.02, x1=2.74, rail=0.045),
    arches=[arch(0, 0.350, 0.378), arch(L, 0.350, 0.378)],
    window_trim=dict(mat="gloss_black", w=0.016, h=0.006),
    sill=dict(z=[(-0.9, 0.285), (0.38, 0.285), (0.42, 0.300), (2.15, 0.300), (2.19, 0.300), (3.5, 0.330)], mat="cladding", sm=0.004),
    cladding=[dict(mat="gloss_black", f=lambda c: (lambda P: __import__("numpy").minimum(c.hood_field()(P) - 0.001, c.trunk_field()(P) - 0.001))), dict(mat="gloss_black", f=black_frame)],
    details=[
        dict(view="front", poly=KID, r=0.03, depth=0.012, back="gloss_black", wall="gloss_black", solid=True, lim=0.2),
        dict(view="front", poly=LAMP, depth=0.045, lens="lens_clear", back="gloss_black", wall="gloss_black", solid=True, lim=0.5),
        dict(view="front", poly=[(-0.9, 0.300), (0.62, 0.300), (0.80, 0.385), (0.52, 0.440), (0.38, 0.490), (-0.9, 0.495)], r=0.04, depth=0.04, central=True, flat=True, back="gloss_black", lim=0.2),
        dict(view="rear", poly=[(0.40, 0.740), (0.69, 0.725), (0.695, 0.830), (0.69, 0.965), (0.43, 0.960)], r=0.04, on="trunk", depth=0.030, lens="lens_red", back="gloss_black", lim=2.8),
    ],
    cabin=dict(x0=0.20, x1=3.02, floor=0.282, dash="ev", dash_x=0.740, dash_z=1.045, seat_x=1.38, seat_y=0.365, seats="modern", rear=dict(x=2.18, w=1.02, h=0.54, z=0.10), wheel="yoke", gear="ev", idrive=True, eye=0.96, seat_z=0.05, console=False, ambient=True),
    engine=dict(kind="ev", x0=-0.52, x1=0.16, x=-0.42, z=0.44, floor=0.42, hw=0.50, brace=False, scale=0.85, mat="trim_black"),
    extras=[
        lambda c: D.kidney(c, KID, n=0, frame="i_blue", fw=0.012, fh=0.012, r=0.03),
        lambda c: D.lamp(c, "front", 0.700, 0.800, 0.046, recess=0.026, depth=0.035, style="projector", ring="satin", lens=None),
        lambda c: D.bar(c, "front", [(0.470, 0.815), (0.460, 0.755), (0.70, 0.722), (0.915, 0.752), (0.995, 0.868)], "light_drl", w=0.014, h=0.012, off=-0.014),
        lambda c: D.bar(c, "rear", [(0.665, 0.752), (0.450, 0.768), (0.465, 0.935), (0.668, 0.938)], "light_tail", w=0.016, h=0.012, off=-0.012, node="trunk"),
        lambda c: D.bar(c, "rear", [(0.51, 0.850), (0.66, 0.846)], "light_ind", w=0.024, h=0.008, off=-0.014, node="trunk"),
        lambda c: D.badge(c, "top", -0.565, 0.0, 0.041, "hood"),
        lambda c: D.badge(c, "rear", 0.0, 0.985, 0.041, "trunk"),
        lambda c: D.plate(c, "rear", 0.440, h=0.11),
        lambda c: D.handle(c, 1.480, 0.830, "F", "bow", "paint"),
        lambda c: D.mirror(c, 0.500, 1.105, "F", "body", 0.98, up=0.085, out=0.110),
        lambda c: D.wipers(c, 0.235, 0.56, (-0.60, 0.04)),
        lambda c: D.aero_kit(c, tail=None, skirt=(0.42, 2.14), split=True, diff=True, diff_w=0.40),
        lambda c: _hs(c, 2.80, 0.56, "gloss_black"),
    ],
)


def _hs(c, x, w, mat):
    from .x5_e53 import hatch_spoiler

    hatch_spoiler(c, x, w, mat)
