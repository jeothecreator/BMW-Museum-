"""BMW 2002 turbo, 1973-1975. Europe's first turbocharged production car."""
from .. import details as D
from .common import arch, flare, rect

L = 2.500

SPEC = dict(
    id="2002-turbo", L=L, gh_low=0.06,
    wheels=dict(rF=0.295, rR=0.295, yF=0.690, yR=0.690, wF=0.185, wR=0.185, rim=0.172, style="steel"),
    deck=[(-0.72, 0.680), (-0.69, 0.765), (-0.62, 0.790), (-0.3, 0.835), (0.0, 0.862), (0.40, 0.892), (0.72, 0.918),
          (1.4, 0.915), (2.2, 0.920), (2.75, 0.925), (3.1, 0.915), (3.35, 0.890), (3.46, 0.860)],
    deck_sm=0.035, crown=[(-0.7, 0.035), (0.6, 0.040), (1.2, 0.03), (3.4, 0.045)],
    W=[(-0.72, 0.735), (-0.4, 0.762), (0.0, 0.774), (0.8, 0.780), (1.6, 0.780), (2.4, 0.775), (3.0, 0.752), (3.46, 0.705)],
    sec=[(0.20, -0.060), (0.30, -0.028), (0.44, -0.008), (0.58, 0.0), (0.72, 0.0), (0.800, -0.004), (0.90, -0.040), (1.0, -0.07)], sec_sm=0.022,
    front_z=[(0.18, -0.650), (0.24, -0.720), (0.40, -0.725), (0.54, -0.690), (0.66, -0.700), (0.78, -0.735), (0.82, -0.72)],
    front_y=[(0, 0), (0.3, 0.004), (0.55, 0.020), (0.72, 0.060), (0.82, 0.11)], front_sm=0.020,
    rear_z=[(0.26, L + 0.80), (0.36, L + 0.880), (0.50, L + 0.920), (0.70, L + 0.945), (0.84, L + 0.930), (0.92, L + 0.90)],
    rear_y=[(0, 0), (0.4, 0.008), (0.62, 0.035), (0.78, 0.09)], rear_sm=0.024,
    bottom=[(-0.7, 0.195), (0, 0.205), (2.5, 0.210), (3.4, 0.280)],
    r_shoulder=[(-0.7, 0.035), (0.5, 0.042), (2.4, 0.050), (3.4, 0.045)], r_front=0.075, r_rear=0.09, r_front_top=0.035, r_rear_top=0.055, r_bottom=0.05,
    flares=[flare(0, 0.295, 0.41, 0.395, amp=0.056, soft=0.085, n=2.2), flare(L, 0.295, 0.41, 0.395, amp=0.056, soft=0.085, n=2.2)],
    ridges=[dict(kind="ledge", z=0.800, slope=-0.004, x0=-0.72, x1=3.45, d=0.016, w=0.012, fade=0.08)],
    roof=[(0.58, 0.835), (0.72, 0.915), (1.15, 1.302), (1.29, 1.372), (1.62, 1.410), (2.00, 1.399), (2.23, 1.348), (2.67, 0.955), (2.79, 0.86)],
    roof_sm=0.034, roof_crown=0.070, r_cant=0.046, r_join=0.012,
    gw=[(0.6, 0.690), (1.3, 0.700), (2.1, 0.695), (2.9, 0.660)], belt=[(0.6, 0.908), (1.5, 0.915), (2.9, 0.920)], tumble=0.27, tumble_curve=0.12, ws_wrap=0.15, rw_wrap=0.12,
    windshield=dict(x1=1.140, pillar=0.036, low=0.026), rear_window=dict(x0=2.250, pillar=0.075, low=0.026, r=0.06),
    dlo=[(0.84, 0.935, 0.015), (1.222, 1.312, 0.040), (2.020, 1.322, 0.055), (2.250, 1.125, 0.040), (2.165, 0.942, 0.022)],
    side_windows=[dict(on="F", x0=0.5, x1=1.680), dict(on="body", x0=1.722, x1=2.8)],
    doors=[dict(name="F", front=[(0.2, 0.60), (0.6, 0.600), (0.94, 0.62)], rear=[(0.2, 1.690), (0.9, 1.700), (1.35, 1.700)], bottom=0.290, top=0.900)], door_frame=0.020,
    hood=dict(w=[(-0.72, 0.72), (0.0, 0.738), (0.75, 0.735)], x0=[(0, -0.712), (0.5, -0.700), (0.72, -0.665)], x1=0.655, hinge="front", zmin=0.752, r0=0.02),
    trunk=dict(w=[(2.7, 0.60), (3.5, 0.600)], x0=2.830, zlow=[(0, 0.560), (0.60, 0.560)], wrap=0.05),
    arches=[arch(0, 0.295, 0.332), arch(L, 0.295, 0.332, 0.322)],
    window_trim=dict(mat="chrome", w=0.014, h=0.008),
    details=[
        dict(view="front", poly=rect(-0.9, 0.705, 0.578, 0.752, 0.02), depth=0.045, central=True, flat=True, back="grille", solid=True, lim=0.0),
        dict(view="front", poly=rect(-0.9, 0.44, 0.255, 0.400, 0.03), depth=0.06, central=True, flat=True, back="grille", lim=0.0),
        dict(view="rear", poly=rect(0.415, 0.735, 0.615, 0.745, 0.022), on=("body", "trunk"), depth=0.035, lens="lens_red", back="light_housing", lim=3.2),
    ],
    cabin=dict(x0=0.50, x1=2.52, floor=0.245, dash="e30", dash_x=0.955, dash_z=0.915, seat_x=1.53, seat_y=0.325, seats="classic", rear=dict(x=2.14, w=1.04, h=0.46, z=0.03, rests=False), wheel="m_classic", gear="manual"),
    engine=dict(kind="i4t", x0=-0.60, x1=0.48, x=-0.26, z=0.36, floor=0.31, hw=0.55, scale=0.92),
    boot=dict(x0=2.60, x1=3.36, floor=0.45),
    extras=[
        lambda c: D.lamp(c, "front", 0.600, 0.665, 0.078, recess=0.006, depth=0.055, style="halogen", ring="chrome", bezel=0.007),
        lambda c: D.kidney(c, rect(0.012, 0.082, 0.585, 0.752), n=5, frame="chrome", fw=0.012, fh=0.024, r=0.020, off=-0.004, plane=True),
        lambda c: D.slats(c, "front", rect(0.095, 0.505, 0.592, 0.740), 9, "satin", vertical=False, r=0.005, off=-0.016, h=0.008, w=0.004),
        lambda c: c.strip("rear", [(0.0, 0.485), (0.70, 0.485), (1.00, 0.485), (1.28, 0.485)], "chrome", w=0.085, h=0.032, weld=True),
        lambda c: c.strip("rear", [(0.0, 0.485), (0.70, 0.485), (1.00, 0.485), (1.26, 0.485)], "trim_black", w=0.026, h=0.012, base=0.028, weld=True),
        lambda c: D.bar(c, "front", [(0.785, 0.655), (0.855, 0.655)], "lens_amber", w=0.070, h=0.016, off=0.004),
        lambda c: [D.bar(c, "rear", [(a, 0.680), (b, 0.680)], m, w=0.095, h=0.006, off=-0.024) for a, b, m in ((0.440, 0.515, "light_rev"), (0.540, 0.625, "light_tail"), (0.650, 0.710, "light_ind"))],
        lambda c: D.badge(c, "front", 0.0, 0.778, 0.030, "hood"),
        lambda c: D.badge(c, "rear", 0.0, 0.850, 0.034, "trunk"),
        lambda c: D.plate(c, "rear", 0.670, w=0.52, node="trunk"),
        lambda c: D.plate(c, "front", 0.500, h=0.10),
        lambda c: D.handle(c, 1.570, 0.775, "F", "chrome"),
        lambda c: D.mirror(c, 0.790, 0.915, "F", "chrome", 1.10, up=0.070, out=0.070),
        lambda c: D.exhaust(c, -0.40, 0.300, 0.026, both=False),
        lambda c: D.wipers(c, 0.745),
        lambda c: m_stripes(c, 0.470),
        lambda c: c.strip("side", [(-0.55, 0.802), (3.30, 0.788)], "chrome", w=0.013, h=0.008),
        lambda c: D.aero_kit(c, stock_spoiler="lip", tail=L + 0.86, tail_w=0.54, wing_z=1.10, wing_span=1.30, wing_x=L + 0.70, skirt=(0.38, 2.12), lip_h=0.034, wing_mat="trim_black", splitter_w=0.85),
    ],
)


def m_stripes(c, z):
    """The factory's motorsport stripes along the sills."""
    for i, m in enumerate(("m_blue", "m_navy", "m_red")):
        c.strip("side", [(0.455, z + 0.020 - i * 0.020), (2.055, z + 0.020 - i * 0.020)], m, w=0.018, h=0.0016, base=0.0003)
