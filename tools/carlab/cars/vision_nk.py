"""BMW Vision Neue Klasse (2023). The show car that announced the new design language."""
from .. import details as D
from .common import arch, flare, rect

L = 2.850
FACE = [(0.0, 0.610, 0.0), (0.60, 0.605, 0.04), (0.95, 0.615, 0.04), (1.06, 0.670, 0.03), (0.98, 0.752, 0.03), (0.60, 0.768, 0.05), (0.0, 0.775, 0.0)]
FACE_C = [(-0.9, 0.610, 0.0)] + FACE[1:-1] + [(-0.9, 0.775, 0.0)]
REAR_C = [(-0.9, 0.745, 0.0), (0.60, 0.745, 0.04), (1.02, 0.755, 0.04), (1.10, 0.815, 0.03), (1.00, 0.880, 0.03), (0.60, 0.890, 0.05), (-0.9, 0.890, 0.0)]

SPEC = dict(
    id="vision-neue-klasse", L=L,
    wheels=dict(rF=0.362, rR=0.362, yF=0.800, yR=0.805, wF=0.245, wR=0.255, rim=0.2667, style="aero"),
    deck=[(-0.80, 0.680), (-0.76, 0.785), (-0.66, 0.830), (-0.30, 0.875), (0.0, 0.910), (0.45, 0.945), (0.75, 0.955),
          (1.4, 0.940), (2.4, 0.955), (3.0, 0.965), (3.45, 0.955), (3.62, 0.935)],
    deck_sm=0.040, crown=[(-0.8, 0.020), (0.0, 0.015), (0.7, 0.02), (2.5, 0.035), (3.6, 0.025)],
    W=[(-0.80, 0.800), (-0.5, 0.880), (0.0, 0.915), (0.8, 0.915), (1.8, 0.915), (2.6, 0.925), (3.1, 0.910), (3.62, 0.850)],
    sec=[(0.14, -0.045), (0.24, -0.016), (0.38, -0.012), (0.55, 0.0), (0.72, 0.0), (0.84, -0.014), (0.96, -0.050), (1.05, -0.08)], sec_sm=0.030,
    front_z=[(0.14, -0.700), (0.22, -0.770), (0.40, -0.790), (0.60, -0.800), (0.72, -0.805), (0.82, -0.78)],
    front_y=[(0, 0), (0.3, 0.008), (0.55, 0.036), (0.75, 0.100), (0.92, 0.20)], front_sm=0.020,
    rear_z=[(0.20, L + 0.70), (0.30, L + 0.775), (0.50, L + 0.800), (0.70, L + 0.810), (0.88, L + 0.810)],
    rear_y=[(0, 0), (0.4, 0.010), (0.65, 0.044), (0.94, 0.15)], rear_sm=0.018,
    bottom=[(-0.8, 0.145), (0, 0.155), (2.8, 0.160), (3.6, 0.225)],
    r_shoulder=[(-0.8, 0.05), (0.5, 0.07), (2.4, 0.07), (3.6, 0.05)], r_front=0.11, r_rear=0.11, r_front_top=0.035, r_rear_top=0.030, r_bottom=0.04,
    flares=[flare(0, 0.36, 0.50, 0.48, amp=0.024, soft=0.18, n=2.4), flare(L, 0.36, 0.52, 0.50, amp=0.028, soft=0.18, n=2.4)],
    ridges=[dict(kind="ledge", z=0.780, slope=0.0, x0=0.40, x1=2.60, d=0.010, w=0.020, fade=0.50)],
    roof=[(0.36, 0.820), (0.58, 0.945), (1.28, 1.320), (1.52, 1.402), (1.95, 1.430), (2.45, 1.390), (2.90, 1.200), (3.32, 0.955), (3.42, 0.86)],
    roof_sm=0.050, roof_crown=0.080, r_cant=0.060, r_join=0.014,
    gw=[(0.4, 0.830), (1.3, 0.845), (2.4, 0.830), (3.4, 0.760)], belt=[(0.4, 0.935), (1.5, 0.945), (3.4, 0.965)], tumble=0.36, tumble_curve=0.18, ws_wrap=0.16, rw_wrap=0.10,
    windshield=dict(x1=1.270, pillar=0.036, low=0.024), rear_window=dict(x0=2.60, pillar=0.070, low=0.026),
    dlo=[(0.82, 0.968, 0.02), (1.44, 1.310, 0.10), (1.95, 1.345, 0.20), (2.44, 1.300, 0.12), (2.78, 1.115, 0.05), (2.74, 0.985, 0.03)],
    side_windows=[dict(on="F", x0=0.5, x1=1.790), dict(on="R", x0=1.835, x1=3.4)],
    doors=[dict(name="F", front=[(0.2, 0.56), (0.7, 0.540), (1.0, 0.62)], rear=[(0.2, 1.77), (0.9, 1.812), (1.4, 1.812)], bottom=0.265, top=0.925),
           dict(name="R", front=[(0.2, 1.77), (0.9, 1.812), (1.4, 1.812)], rear=[(0.2, 2.30), (0.50, 2.330), (0.75, 2.48), (0.92, 2.66), (1.0, 2.84), (1.4, 2.84)], bottom=0.265, top=0.945, angle=62)],
    door_frame=0.020,
    hood=dict(w=[(-0.8, 0.70), (-0.3, 0.790), (0.0, 0.810), (0.7, 0.815)], x0=[(0, -0.725), (0.4, -0.690), (0.72, -0.55), (0.85, -0.30)], x1=0.560, zmin=0.80, r0=0.04),
    trunk=dict(w=[(2.8, 0.72), (3.7, 0.720)], x0=3.110, zlow=[(0, 0.915), (0.8, 0.915)], wrap=0.02, angle=56, r=0.03),
    roof_panel=dict(x0=1.36, x1=2.54, rail=0.035),
    arches=[arch(0, 0.362, 0.386), arch(L, 0.362, 0.386)],
    window_trim=False,
    cladding=[dict(mat="cladding", f=lambda c: (lambda P: P[:, 2] - 0.235))],
    details=[
        dict(view="front", poly=FACE_C, depth=0.022, central=True, lens="lens_clear", back="gloss_black", wall="gloss_black", solid=True, lim=0.5),
        dict(view="front", poly=[(-0.9, 0.240), (0.70, 0.240), (0.86, 0.30), (0.74, 0.370), (-0.9, 0.370)], r=0.04, depth=0.05, central=True, flat=True, back="grille", wall="gloss_black", lim=0.3),
        dict(view="rear", poly=REAR_C, depth=0.022, central=True, lens="lens_smoke", back="gloss_black", wall="gloss_black", lim=3.0),
        dict(view="rear", poly=rect(-0.9, 0.80, 0.250, 0.390, 0.05), depth=0.04, central=True, flat=True, back="grille", wall="gloss_black", lim=3.1),
    ],
    cabin=dict(x0=0.38, x1=2.98, floor=0.255, dash="nk", dash_x=1.010, dash_z=0.925, seat_x=1.62, seat_y=0.395, seats="modern", rear=dict(x=2.36, w=1.30, h=0.50, z=0.02), wheel="yoke", gear="ev", idrive=False, eye=0.86, seat_z=-0.05, console=False, ambient=True),
    engine=dict(kind="ev", x0=-0.60, x1=0.40, x=-0.34, z=0.46, floor=0.40, hw=0.60, brace=False, mat="trim_black"),
    boot=dict(x0=3.10, x1=3.56, floor=0.50, hw=0.60),
    extras=[
        lambda c: [D.bar(c, "front", q, "light_drl", w=0.012, h=0.010, off=-0.010) for q in [[(0.045 + k * 0.022, 0.632), (0.045 + k * 0.022, 0.752)] for k in range(5)]],
        lambda c: [D.bar(c, "front", [(0.62 + k * 0.060, 0.634), (0.67 + k * 0.060, 0.744)], "light_head" if k < 3 else "light_drl", w=0.018, h=0.010, off=-0.010) for k in range(6)],
        lambda c: [D.bar(c, "rear", [(0.36 + k * 0.040, 0.768 + 0.002 * k), (0.33 + k * 0.040, 0.868 - 0.002 * k)], "light_tail", w=0.012, h=0.010, off=-0.010) for k in range(16)],
        lambda c: D.bar(c, "rear", [(0.76, 0.780), (1.02, 0.785)], "light_ind", w=0.008, h=0.008, off=-0.008),
        lambda c: D.badge(c, "front", 0.0, 0.692, 0.044),
        lambda c: D.badge(c, "rear", 0.0, 0.818, 0.044),
        lambda c: [D.handle(c, x, z, d, "flush", "paint") for x, z, d in ((1.650, 0.845, "F"), (2.500, 0.860, "R"))],
        lambda c: D.mirror(c, 0.860, 0.965, "F", "camera", 0.92, up=0.080, out=0.110),
        lambda c: D.aero_kit(c, tail=L + 0.77, tail_w=0.78, skirt=(0.44, 2.40), lip_h=0.016),
    ],
)
