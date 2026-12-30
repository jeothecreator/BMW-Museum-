"""BMW M3 (E30), 1986-1991. Blistered arches, raised boot lid, shallow rear glass."""
import numpy as np

from ..geom import ellipse, round_poly
from .. import details as D
from .common import arch, flare, rect

L = 2.562

SPEC = dict(
    id="e30-m3", L=L, open=False,
    wheels=dict(rF=0.303, rR=0.303, yF=0.706, yR=0.712, wF=0.205, wR=0.205, rim=0.200, style="bbs"),
    deck=[(-0.80, 0.655), (-0.765, 0.700), (-0.70, 0.722), (-0.40, 0.768), (0.0, 0.820), (0.40, 0.868), (0.66, 0.905),
          (1.2, 0.925), (2.0, 0.945), (2.60, 0.985), (2.90, 1.000), (3.30, 1.002), (3.50, 0.996), (3.56, 0.975)],
    deck_sm=0.035, crown=[(-0.7, 0.045), (0.6, 0.045), (1.0, 0.02), (2.5, 0.03), (3.5, 0.045)],
    W=[(-0.80, 0.752), (-0.5, 0.782), (0.0, 0.800), (0.8, 0.808), (1.6, 0.808), (2.4, 0.806), (3.0, 0.790), (3.55, 0.750)],
    sec=[(0.15, -0.050), (0.24, -0.022), (0.36, -0.006), (0.50, 0.0), (0.66, 0.002), (0.78, -0.006), (0.90, -0.026), (1.02, -0.055)],
    front_z=[(0.14, -0.700), (0.20, -0.775), (0.27, -0.800), (0.36, -0.805), (0.405, -0.835), (0.50, -0.835), (0.525, -0.765), (0.60, -0.758), (0.72, -0.768)],
    front_y=[(0, 0), (0.3, 0.004), (0.55, 0.022), (0.75, 0.065), (0.85, 0.10)],
    rear_z=[(0.18, L + 0.80), (0.26, L + 0.885), (0.36, L + 0.930), (0.405, L + 0.985), (0.50, L + 0.985), (0.525, L + 0.930), (0.75, L + 0.925), (0.98, L + 0.905)],
    rear_y=[(0, 0), (0.4, 0.010), (0.65, 0.035), (0.80, 0.075)],
    bottom=[(-0.8, 0.150), (0, 0.160), (2.6, 0.165), (3.5, 0.215)],
    r_shoulder=[(-0.8, 0.05), (0.5, 0.065), (2.4, 0.06), (3.5, 0.045)],
    r_front=0.09, r_rear=0.10, r_front_top=0.035, r_rear_top=0.035, r_bottom=0.05,
    flares=[
        flare(0, 0.31, 0.50, 0.485, amp=0.040, soft=0.17, n=2.5),
        flare(L, 0.31, 0.53, 0.500, amp=0.046, soft=0.17, n=2.5),
    ],
    ridges=[
        dict(kind="groove", z=0.752, slope=0.012, x0=-0.66, x1=3.42, d=0.006, w=0.011, fade=0.12),
        dict(kind="ledge", z=0.44, slope=0.0, x0=0.42, x1=2.10, d=0.007, w=0.016, fade=0.05),
    ],
    bumpers=[dict(x0=-1.2, x1=-0.36, z0=0.39, z1=0.525, amp=0.018), dict(x0=L + 0.40, x1=L + 1.2, z0=0.39, z1=0.525, amp=0.026)],
    # greenhouse
    roof=[(0.52, 0.850), (0.66, 0.925), (1.255, 1.310), (1.38, 1.350), (1.62, 1.370), (1.95, 1.360), (2.18, 1.325), (2.80, 0.995), (2.95, 0.90)],
    roof_sm=0.034, roof_crown=0.080, r_cant=0.058, r_join=0.018,
    gw=[(0.5, 0.735), (1.2, 0.755), (2.0, 0.752), (2.9, 0.715)], belt=[(0.5, 0.905), (1.4, 0.930), (2.8, 0.965)],
    tumble=0.36, tumble_curve=0.20, ws_wrap=0.14, rw_wrap=0.10,
    windshield=dict(x1=1.235, pillar=0.042, low=0.026),
    rear_window=dict(x0=2.215, pillar=0.105, low=0.030),
    dlo=[(0.80, 0.948, 0.02), (1.335, 1.283, 0.07), (1.97, 1.285, 0.09), (2.375, 1.085, 0.035), (2.285, 0.985, 0.018)],
    side_windows=[dict(on="F", x0=0.5, x1=1.785), dict(on="body", x0=1.835, x1=2.8)],
    doors=[dict(name="F", front=[(0.2, 0.555), (0.6, 0.535), (0.95, 0.57)], rear=[(0.2, 1.80), (0.9, 1.815), (1.3, 1.81)], bottom=0.262, top=0.905)],
    door_frame=0.024,
    hood=dict(w=[(-0.8, 0.70), (0.7, 0.735)], x0=[(0, -0.752), (0.5, -0.742), (0.75, -0.70)], x1=0.60, hinge="front", zmin=0.690, r0=0.02),
    trunk=dict(w=[(2.7, 0.66), (3.6, 0.655)], x0=2.80, zlow=[(0, 0.585), (0.62, 0.585)], wrap=0.05),
    arches=[arch(0, 0.303, 0.352, 0.352), arch(L, 0.303, 0.352, 0.350)],
    window_trim=dict(mat="trim_black", w=0.016, h=0.007),
    seams=[
        dict(f=lambda c: c.shape_field("side", rect(-1.2, -0.27, -0.5, 0.531), 0.001)),
    ],
    details=[
        # full width black grille panel, quad round lamps
        dict(view="front", poly=rect(-0.9, 0.742, 0.548, 0.688, 0.02), depth=0.055, central=True, wall="trim_black", back="grille", flat=True, lim=0.0),
        dict(view="front", poly=rect(-0.9, 0.34, 0.205, 0.330, 0.03), depth=0.07, central=True, back="grille", flat=True, lim=0.0),
        dict(view="front", poly=rect(0.40, 0.70, 0.215, 0.325, 0.03), depth=0.06, back="grille", flat=True, lim=0.0),
        # wrap-round rear lamps
        dict(view="rear", poly=rect(0.44, 0.86, 0.622, 0.775, 0.018), depth=0.04, on=("body", "trunk"), lens="lens_red", back="light_housing", wall="trim_black", lim=3.2),
        dict(view="rear", poly=rect(-0.9, 0.42, 0.615, 0.775, 0.02), depth=0.012, on="trunk", central=True, back="trim_black", lim=3.2),
        dict(view="front", poly=rect(0.47, 0.70, 0.428, 0.472, 0.012), depth=0.03, lens="lens_amber", back="light_housing", lim=0.0),
    ],
    roof_panel=dict(x0=1.30, x1=2.16),
    cabin=dict(x0=0.44, x1=2.62, floor=0.215, dash="e30", dash_x=0.925, dash_z=0.925, seat_x=1.52, seat_y=0.345, seats="sport",
               rear=dict(x=2.22, w=1.10, h=0.50, z=0.05), wheel="m_classic", gear="manual"),
    engine=dict(kind="i4", x0=-0.66, x1=0.42, x=-0.30, z=0.40, floor=0.27, hw=0.58),
    boot=dict(x0=2.66, x1=3.44, floor=0.44),
    extras=[
        lambda c: [D.lamp(c, "front", u, 0.619, 0.064, recess=0.030, depth=0.045, style="halogen", ring="trim_black") for u in (0.400, 0.572)],
        lambda c: D.kidney(c, rect(0.012, 0.100, 0.552, 0.692), n=7, frame="chrome", fw=0.013, fh=0.022, r=0.022, off=-0.008, plane=True),
        lambda c: D.slats(c, "front", rect(0.110, 0.325, 0.556, 0.682), 5, "trim_black", vertical=False, r=0.005, off=-0.020, h=0.012),
        lambda c: D.slats(c, "front", rect(-0.9, 0.335, 0.215, 0.322), 4, "trim_black", vertical=False, central=True, r=0.005, off=-0.020, h=0.012),
        lambda c: D.lamp(c, "front", 0.545, 0.270, 0.042, recess=0.016, depth=0.035, style="halogen", ring="trim_black", emit="light_fog"),
        lambda c: D.badge(c, "top", -0.690, 0.0, 0.040, "hood"),
        lambda c: D.badge(c, "rear", 0.0, 0.875, 0.036, "trunk"),
        lambda c: D.plate(c, "rear", 0.695, node="trunk"),
        lambda c: D.plate(c, "front", 0.452),
        lambda c: [D.bar(c, "rear", [(a, 0.698), (b, 0.698)], m, w=0.125, h=0.006, off=-0.028) for a, b, m in ((0.470, 0.575, "light_rev"), (0.600, 0.700, "light_tail"), (0.725, 0.835, "light_ind"))],
        lambda c: c.strip("side", [(0.42, 0.470), (2.10, 0.470)], "trim_black", w=0.030, h=0.010) if False else None,
        lambda c: D.handle(c, 1.665, 0.815, "F", "flap", "trim_black"),
        lambda c: D.mirror(c, 0.775, 0.930, "F", "flag", 0.92),
        lambda c: D.exhaust(c, -0.435, 0.262, 0.030, both=False),
        lambda c: D.exhaust(c, -0.515, 0.262, 0.030, both=False),
        lambda c: D.wipers(c, 0.690),
        lambda c: D.aero_kit(c, stock_spoiler="wing", tail=L + 0.86, tail_w=0.62, wing_z=1.085, wing_x=L + 0.76, wing_span=1.26, skirt=(0.40, 2.14), wing_post=0.50, wing_plates=False, wing_mat="paint", wing_chord=0.18),
    ],
)
