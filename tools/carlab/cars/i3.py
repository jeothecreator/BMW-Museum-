"""BMW i3 (I01), 2013-2022. Carbon passenger cell, opposing coach doors, rear motor."""
from .. import details as D
from .common import arch, flare, rect

L = 2.570
LAMP = [(0.400, 0.735, 0.03), (0.66, 0.705, 0.05), (0.90, 0.735, 0.05), (0.98, 0.835, 0.04), (0.80, 0.870, 0.05), (0.43, 0.815, 0.04)]
KID = [(0.030, 0.660), (0.225, 0.660), (0.290, 0.705), (0.270, 0.765), (0.045, 0.770)]

SPEC = dict(
    id="i01-i3", L=L,
    wheels=dict(rF=0.350, rR=0.350, yF=0.785, yR=0.788, wF=0.160, wR=0.175, rim=0.2415, style="blade"),
    deck=[(-0.72, 0.660), (-0.68, 0.760), (-0.58, 0.830), (-0.35, 0.915), (0.0, 1.000), (0.25, 1.045), (0.50, 1.060),
          (1.2, 1.030), (1.9, 1.010), (2.5, 1.030), (3.0, 1.040), (3.28, 1.020)],
    deck_sm=0.050, crown=[(-0.7, 0.07), (0.0, 0.06), (0.7, 0.045), (3.2, 0.05)],
    W=[(-0.72, 0.690), (-0.45, 0.790), (0.0, 0.850), (0.7, 0.862), (1.5, 0.862), (2.3, 0.866), (2.9, 0.845), (3.28, 0.775)],
    sec=[(0.16, -0.065), (0.26, -0.030), (0.40, -0.010), (0.58, 0.0), (0.76, 0.0), (0.90, -0.014), (1.02, -0.045), (1.12, -0.075)], sec_sm=0.040,
    front_z=[(0.16, -0.600), (0.24, -0.665), (0.40, -0.690), (0.60, -0.688), (0.74, -0.668), (0.84, -0.610)],
    front_y=[(0, 0), (0.3, 0.018), (0.55, 0.080), (0.75, 0.185), (0.90, 0.31)], front_sm=0.030,
    rear_z=[(0.20, L + 0.56), (0.30, L + 0.655), (0.46, L + 0.700), (0.70, L + 0.705), (1.00, L + 0.675)],
    rear_y=[(0, 0), (0.4, 0.018), (0.65, 0.070), (0.88, 0.19)], rear_sm=0.030,
    bottom=[(-0.7, 0.155), (0, 0.165), (2.5, 0.170), (3.2, 0.240)],
    r_shoulder=[(-0.7, 0.13), (0.5, 0.12), (2.4, 0.12), (3.2, 0.10)], r_front=0.17, r_rear=0.17, r_front_top=0.10, r_rear_top=0.08, r_bottom=0.05,
    flares=[flare(0, 0.35, 0.48, 0.48, amp=0.022, soft=0.30), flare(L, 0.35, 0.50, 0.50, amp=0.022, soft=0.30)],
    ridges=[dict(kind="groove", z=0.360, slope=0.030, x0=0.45, x1=2.15, d=0.014, w=0.040, fade=0.25), dict(kind="ledge", z=0.900, slope=-0.030, x0=0.10, x1=1.90, d=0.010, w=0.024, fade=0.40)],
    roof=[(0.08, 0.930), (0.28, 1.050), (0.92, 1.440), (1.12, 1.525), (1.60, 1.575), (2.20, 1.560), (2.68, 1.505), (2.86, 1.430), (3.12, 1.060), (3.20, 0.92)],
    roof_sm=0.050, roof_crown=0.080, r_cant=0.090, r_join=0.024, roof_mid=1.8,
    gw=[(0.1, 0.760), (0.9, 0.790), (2.2, 0.785), (3.2, 0.740)], belt=[(0.1, 1.045), (0.8, 1.045), (1.4, 1.015), (2.0, 1.000), (3.1, 1.03)], tumble=0.30, tumble_curve=0.18, ws_wrap=0.18, rw_wrap=0.12,
    windshield=dict(x1=0.920, pillar=0.050, low=0.028), rear_window=dict(x0=2.86, pillar=0.080, zlow=1.060), rear_window_on="trunk",
    dlo=[(0.52, 1.078, 0.02), (1.02, 1.430, 0.10), (1.60, 1.470, 0.20), (2.46, 1.455, 0.12), (2.74, 1.220, 0.05), (2.64, 1.080, 0.05), (2.20, 0.990, 0.10), (1.80, 0.985, 0.08), (1.42, 1.060, 0.10)],
    side_windows=[dict(on="F", x0=0.3, x1=1.640), dict(on="R", x0=1.690, x1=3.0)],
    doors=[dict(name="F", front=[(0.2, 0.52), (0.6, 0.490), (1.05, 0.55)], rear=[(0.2, 1.62), (0.9, 1.665), (1.5, 1.665)], bottom=0.300, top=[(0.5, 1.030), (1.2, 1.030), (1.7, 0.960)], angle=70),
           dict(name="R", front=[(0.2, 1.62), (0.9, 1.665), (1.5, 1.665)], rear=[(0.2, 2.16), (0.55, 2.20), (0.80, 2.33), (1.0, 2.52), (1.1, 2.60), (1.5, 2.60)], bottom=0.300, top=[(1.6, 0.960), (2.6, 1.050)], rear_hinged=True, angle=78, hinge_z=0.72)],
    door_frame=0.024,
    hood=dict(w=[(-0.7, 0.44), (-0.4, 0.60), (0.0, 0.680), (0.4, 0.700)], x0=[(0, -0.605), (0.35, -0.555), (0.60, -0.42), (0.72, -0.2)], x1=0.235, zmin=0.77, r0=0.08),
    trunk=dict(w=[(2.5, 0.68), (3.4, 0.680)], x0=2.780, zlow=[(0, 0.560), (0.68, 0.600)], wrap=0.02, hatch=True, ztop=1.490, hinge_z=1.46, hinge_dx=0.05, angle=76, r=0.10),
    roof_panel=dict(x0=1.02, x1=2.74, rail=0.045),
    arches=[arch(0, 0.350, 0.378), arch(L, 0.350, 0.378)],
    window_trim=dict(mat="gloss_black", w=0.016, h=0.006),
    cladding=[dict(mat="gloss_black", f=lambda c: (lambda P: __import__("numpy").minimum(c.hood_field()(P) - 0.001, c.trunk_field()(P) - 0.001))), dict(mat="cladding", f=lambda c: (lambda P: P[:, 2] - 0.270))],
    details=[
        dict(view="front", poly=KID, r=0.03, depth=0.012, back="gloss_black", wall="gloss_black", solid=True, lim=0.2),
        dict(view="front", poly=LAMP, depth=0.045, lens="lens_clear", back="gloss_black", wall="gloss_black", solid=True, lim=0.5),
        dict(view="front", poly=[(-0.9, 0.290), (0.40, 0.290), (0.46, 0.36), (0.38, 0.450), (-0.9, 0.455)], r=0.04, depth=0.04, central=True, flat=True, back="gloss_black", lim=0.2),
        dict(view="rear", poly=[(0.43, 0.760), (0.74, 0.745), (0.80, 0.830), (0.74, 0.940), (0.46, 0.940)], r=0.04, on="trunk", depth=0.030, lens="lens_red", back="gloss_black", lim=2.8),
    ],
    cabin=dict(x0=0.20, x1=3.02, floor=0.300, dash="ev", dash_x=0.790, dash_z=1.030, seat_x=1.38, seat_y=0.365, seats="modern", rear=dict(x=2.18, w=1.02, h=0.54, z=0.10), wheel="yoke", gear="ev", idrive=True, eye=0.96, seat_z=0.05, console=False, ambient=True),
    engine=dict(kind="ev", x0=-0.52, x1=0.16, x=-0.42, z=0.44, floor=0.42, hw=0.50, brace=False, scale=0.85, mat="trim_black"),
    extras=[
        lambda c: D.kidney(c, KID, n=0, frame="i_blue", fw=0.012, fh=0.012, r=0.03),
        lambda c: D.lamp(c, "front", 0.660, 0.785, 0.044, recess=0.026, depth=0.035, style="projector", ring="satin", lens=None),
        lambda c: D.bar(c, "front", [(0.445, 0.800), (0.440, 0.755), (0.66, 0.725), (0.88, 0.752), (0.945, 0.828)], "light_drl", w=0.014, h=0.012, off=-0.014),
        lambda c: D.bar(c, "rear", [(0.700, 0.770), (0.480, 0.785), (0.490, 0.915), (0.710, 0.915)], "light_tail", w=0.016, h=0.012, off=-0.012, node="trunk"),
        lambda c: D.bar(c, "rear", [(0.53, 0.850), (0.70, 0.846)], "light_ind", w=0.024, h=0.008, off=-0.014, node="trunk"),
        lambda c: D.badge(c, "top", -0.565, 0.0, 0.041, "hood"),
        lambda c: D.badge(c, "rear", 0.0, 0.985, 0.041, "trunk"),
        lambda c: D.plate(c, "rear", 0.440, h=0.11),
        lambda c: D.handle(c, 1.480, 0.830, "F", "bow", "paint"),
        lambda c: D.mirror(c, 0.560, 1.085, "F", "body", 0.98, up=0.085, out=0.110),
        lambda c: D.wipers(c, 0.330, 0.56, (-0.60, 0.04)),
        lambda c: D.aero_kit(c, tail=None, skirt=(0.42, 2.14), split=True, diff=True, diff_w=0.40),
        lambda c: _hs(c, 2.80, 0.56, "gloss_black"),
    ],
)


def _hs(c, x, w, mat):
    from .x5_e53 import hatch_spoiler

    hatch_spoiler(c, x, w, mat)
