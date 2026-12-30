"""BMW i8 (I12), 2014-2020. Plug-in hybrid with dihedral doors and layered aerodynamics."""
from .. import details as D
from .common import arch, flare, rect

L = 2.800
KID = [(0.024, 0.445, 0.02), (0.235, 0.438, 0.04), (0.315, 0.480, 0.03), (0.290, 0.535, 0.03), (0.040, 0.550, 0.02)]
LAMP = [(0.500, 0.545, 0.02), (0.80, 0.530, 0.05), (1.10, 0.600, 0.04), (1.22, 0.680, 0.02), (0.95, 0.668, 0.06), (0.520, 0.600, 0.02)]
TAIL = [(0.42, 0.715, 0.02), (0.80, 0.680, 0.04), (1.10, 0.690, 0.03), (1.20, 0.775, 0.02), (0.90, 0.790, 0.05), (0.44, 0.770, 0.02)]

SPEC = dict(
    id="i12-i8", L=L,
    wheels=dict(rF=0.351, rR=0.352, yF=0.822, yR=0.860, wF=0.205, wR=0.235, rim=0.254, style="blade"),
    deck=[(-0.95, 0.470), (-0.92, 0.545), (-0.78, 0.605), (-0.45, 0.700), (0.0, 0.795), (0.40, 0.860), (0.70, 0.895),
          (1.3, 0.880), (2.0, 0.895), (2.6, 0.930), (3.1, 0.940), (3.50, 0.925), (3.72, 0.905)],
    deck_sm=0.045, crown=[(-0.9, 0.05), (0.0, -0.02), (0.6, 0.02), (1.3, 0.04), (2.6, 0.0), (3.7, 0.030)],
    deck_ridges=[dict(y=[(-0.9, 0.20), (0.6, 0.46)], h=[(-0.85, 0.0), (-0.4, -0.022), (0.4, -0.022), (0.65, 0.0)], w=0.10, kind="step"),
                 dict(y=[(2.0, 0.735), (3.2, 0.660), (3.7, 0.62)], h=[(2.0, 0.0), (2.5, -0.075), (3.3, -0.075), (3.65, -0.02)], w=0.075, kind="bump")],
    W=[(-0.95, 0.790), (-0.5, 0.905), (0.0, 0.940), (0.7, 0.915), (1.4, 0.905), (2.1, 0.930), (2.8, 0.958), (3.4, 0.900), (3.74, 0.800)],
    sec=[(0.10, -0.050), (0.18, -0.018), (0.30, -0.020), (0.44, -0.012), (0.58, 0.0), (0.70, 0.0), (0.82, -0.025), (0.95, -0.07)], sec_sm=0.030,
    front_z=[(0.10, -0.840), (0.16, -0.915), (0.28, -0.930), (0.44, -0.930), (0.54, -0.900), (0.62, -0.83)],
    front_y=[(0, 0), (0.25, 0.012), (0.50, 0.065), (0.75, 0.180), (0.93, 0.32)], front_sm=0.028,
    rear_z=[(0.16, L + 0.76), (0.26, L + 0.880), (0.42, L + 0.930), (0.60, L + 0.935), (0.72, L + 0.915), (0.92, L + 0.945)],
    rear_y=[(0, 0), (0.4, 0.018), (0.65, 0.075), (0.95, 0.21)], rear_sm=0.026,
    bottom=[(-0.9, 0.110), (0, 0.125), (2.8, 0.130), (3.7, 0.205)],
    r_shoulder=[(-0.9, 0.09), (0.5, 0.11), (2.0, 0.10), (2.8, 0.12), (3.7, 0.07)], r_front=0.16, r_rear=0.14, r_front_top=0.07, r_rear_top=0.030, r_bottom=0.04,
    flares=[flare(0, 0.36, 0.52, 0.50, amp=0.024, soft=0.40), flare(L, 0.36, 0.62, 0.58, amp=0.026, soft=0.70)],
    ridges=[dict(kind="ledge", z=0.690, slope=0.060, x0=0.30, x1=2.30, d=0.018, w=0.024, fade=0.45), dict(kind="groove", z=0.345, slope=0.075, x0=0.48, x1=2.30, d=0.030, w=0.055, fade=0.35)],
    roof=[(0.30, 0.740), (0.50, 0.850), (1.25, 1.200), (1.45, 1.262), (1.75, 1.293), (2.10, 1.265), (2.45, 1.190), (3.05, 1.010), (3.45, 0.890), (3.6, 0.83)],
    roof_sm=0.055, roof_crown=0.110, r_cant=0.085, r_join=0.030,
    gw=[(0.4, 0.770), (1.3, 0.800), (2.0, 0.770), (2.8, 0.660), (3.5, 0.570)], belt=[(0.4, 0.880), (1.4, 0.900), (2.6, 0.93), (3.4, 0.90)], tumble=0.50, tumble_curve=0.38, ws_wrap=0.20, rw_wrap=0.08,
    windshield=dict(x1=1.240, pillar=0.045, low=0.026), rear_window=dict(x0=2.300, pillar=0.085, zlow=0.975), rear_window_on="trunk",
    dlo=[(0.86, 0.935, 0.02), (1.40, 1.185, 0.12), (1.86, 1.195, 0.12), (2.50, 1.030, 0.05), (2.36, 0.965, 0.04)],
    side_windows=[dict(on="F", x0=0.5, x1=1.800), dict(on="body", x0=1.850, x1=3.0)],
    doors=[dict(name="F", front=[(0.2, 0.62), (0.6, 0.565), (0.95, 0.70)], rear=[(0.2, 1.72), (0.6, 1.84), (1.2, 1.825)], bottom=0.235, top=0.900, axis=(-0.72, -0.18, 0.62), angle=64, hinge_z=0.62)], door_frame=0.018,
    hood=dict(w=[(-0.9, 0.34), (-0.4, 0.50), (0.0, 0.585), (0.5, 0.640)], x0=[(0, -0.640), (0.4, -0.58), (0.6, -0.40)], x1=0.420, zmin=0.58, r0=0.08, cowl_wrap=0.20),
    trunk=dict(w=[(2.1, 0.60), (2.8, 0.555), (3.4, 0.480)], x0=2.180, zlow=[(0, 0.880), (0.6, 0.880)], wrap=0.02, angle=48),
    roof_panel=dict(x0=1.33, x1=2.22, rail=0.05),
    arches=[arch(0, 0.351, 0.378), arch(L, 0.352, 0.380)],
    window_trim=dict(mat="gloss_black", w=0.014, h=0.006),
    cladding=[dict(mat="gloss_black", f=lambda c: (lambda P: __import__("numpy").maximum(c.hood_field()(P) - 0.001, c.shape_field("top", [(-0.70, -0.9), (-0.55, 0.22), (0.05, 0.40), (0.60, 0.60), (0.60, -0.9)], 0.06)(P)))),
              dict(mat="gloss_black", f=lambda c: c.trunk_field()), dict(mat="cladding", f=lambda c: (lambda P: P[:, 2] - 0.185))],
    details=[
        dict(view="front", poly=KID, depth=0.014, back="gloss_black", wall="gloss_black", solid=True, lim=0.2),
        dict(view="front", poly=LAMP, depth=0.045, lens="lens_clear", back="gloss_black", wall="gloss_black", solid=True, lim=0.6),
        dict(view="front", poly=[(0.46, 0.205), (0.92, 0.250), (1.06, 0.400), (0.92, 0.430), (0.62, 0.330)], r=0.04, depth=0.06, flat=True, back="gloss_black", wall="gloss_black", lim=0.4),
        dict(view="front", poly=[(-0.9, 0.165), (0.36, 0.165), (0.42, 0.24), (0.34, 0.310), (-0.9, 0.320)], r=0.04, depth=0.05, central=True, flat=True, back="grille", lim=0.2),
        dict(view="rear", poly=TAIL, depth=0.035, lens="lens_red", back="gloss_black", wall="gloss_black", lim=3.0),
        dict(view="rear", poly=[(-0.9, 0.205), (0.58, 0.205), (0.86, 0.330), (0.70, 0.430), (-0.9, 0.440)], r=0.05, depth=0.045, central=True, flat=True, back="gloss_black", wall="gloss_black", lim=3.0),
    ],
    cabin=dict(x0=0.46, x1=2.30, floor=0.200, dash="modern", dash_x=1.060, dash_z=0.885, seat_x=1.55, seat_y=0.375, seats="modern", rear=None, wheel="m_modern", gear="ev", idrive=True, eye=0.80, seat_z=-0.08, ambient=True, console_z=0.44),
    engine=dict(kind="i3t", x0=2.24, x1=3.44, x=2.72, z=0.44, floor=0.30, hw=0.52, lid="trunk", scale=0.85, mat="trim_black"),
    extras=[
        lambda c: D.kidney(c, KID, n=0, frame="i_blue", fw=0.012, fh=0.012),
        lambda c: D.bar(c, "front", [(0.545, 0.592), (0.540, 0.562), (0.80, 0.550), (1.05, 0.606)], "light_drl", w=0.010, h=0.012, off=-0.012),
        lambda c: D.bar(c, "front", [(0.600, 0.612), (0.94, 0.645), (1.17, 0.672)], "light_drl", w=0.010, h=0.012, off=-0.012),
        lambda c: [D.lamp(c, "front", u, z, r, recess=0.028, depth=0.03, style="projector", ring=None, lens=None) for u, z, r in ((0.680, 0.585, 0.020), (0.820, 0.594, 0.020))],
        lambda c: D.bar(c, "rear", [(0.46, 0.752), (0.90, 0.768), (1.14, 0.756), (1.06, 0.708), (0.82, 0.702), (0.52, 0.728)], "light_tail", w=0.013, h=0.012, off=-0.012),
        lambda c: D.bar(c, "rear", [(0.70, 0.736), (0.98, 0.734)], "light_ind", w=0.012, h=0.008, off=-0.014),
        lambda c: D.badge(c, "top", -0.800, 0.0, 0.041),
        lambda c: D.badge(c, "rear", 0.0, 0.845, 0.041),
        lambda c: D.plate(c, "rear", 0.560, h=0.11),
        lambda c: D.handle(c, 1.660, 0.700, "F", "flush", "gloss_black"),
        lambda c: D.mirror(c, 0.830, 0.915, "F", "m", 0.92, up=0.085, out=0.105),
        lambda c: c.strip("side", [(0.50, 0.285), (1.40, 0.345), (2.26, 0.440)], "i_blue", w=0.012, h=0.006),
        lambda c: D.wipers(c, 0.545, 0.58, (-0.60, 0.04)),
        lambda c: D.aero_kit(c, tail=L + 0.90, tail_w=0.56, skirt=(0.44, 2.34), node_parent="body", lip_h=0.018, wing_z=1.22),
    ],
)
