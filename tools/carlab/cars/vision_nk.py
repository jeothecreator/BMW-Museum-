"""BMW Vision Neue Klasse (2023). The show car that announced the new design language."""
from .. import details as D
from .common import arch, flare, rect

L = 2.850
FACE = [(0.0, 0.640, 0.0), (0.60, 0.640, 0.03), (0.95, 0.650, 0.03), (1.10, 0.705, 0.02), (1.06, 0.812, 0.02), (0.60, 0.830, 0.04), (0.0, 0.832, 0.0)]
FACE_C = [(-0.9, 0.640, 0.0)] + FACE[1:-1] + [(-0.9, 0.832, 0.0)]
REAR_C = [(-0.9, 0.770, 0.0), (0.60, 0.770, 0.03), (1.02, 0.780, 0.03), (1.14, 0.840, 0.02), (1.06, 0.925, 0.02), (0.60, 0.935, 0.04), (-0.9, 0.935, 0.0)]

SPEC = dict(
    id="vision-neue-klasse", L=L, gh_low=0.05,
    wheels=dict(rF=0.362, rR=0.362, yF=0.800, yR=0.805, wF=0.245, wR=0.255, rim=0.2667, style="aero"),
    deck=[(-0.82, 0.760), (-0.79, 0.870), (-0.70, 0.905), (-0.30, 0.935), (0.0, 0.955), (0.45, 0.975), (0.75, 0.980),
          (1.4, 0.970), (2.4, 0.985), (3.0, 1.000), (3.45, 1.005), (3.66, 1.000)],
    deck_sm=0.040, crown=[(-0.8, 0.012), (0.0, 0.010), (0.7, 0.015), (2.5, 0.025), (3.6, 0.018)],
    W=[(-0.82, 0.830), (-0.5, 0.895), (0.0, 0.908), (0.8, 0.900), (1.8, 0.900), (2.6, 0.910), (3.1, 0.910), (3.66, 0.875)],
    sec=[(0.14, -0.055), (0.26, -0.018), (0.42, -0.010), (0.62, 0.0), (0.80, 0.002), (0.92, -0.010), (1.00, -0.028), (1.08, -0.05)], sec_sm=0.030,
    front_z=[(0.14, -0.690), (0.22, -0.755), (0.40, -0.775), (0.62, -0.795), (0.80, -0.822), (0.90, -0.80)],
    front_y=[(0, 0), (0.35, 0.004), (0.62, 0.024), (0.80, 0.066), (0.92, 0.12)], front_sm=0.020,
    rear_z=[(0.20, L + 0.72), (0.30, L + 0.785), (0.52, L + 0.805), (0.78, L + 0.830), (0.98, L + 0.842)],
    rear_y=[(0, 0), (0.45, 0.005), (0.70, 0.026), (0.94, 0.09)], rear_sm=0.018,
    bottom=[(-0.8, 0.145), (0, 0.155), (2.8, 0.160), (3.6, 0.225)],
    r_shoulder=[(-0.8, 0.030), (0.5, 0.040), (2.4, 0.040), (3.6, 0.028)], r_front=0.075, r_rear=0.070, r_front_top=0.022, r_rear_top=0.018, r_bottom=0.04,
    flares=[flare(0, 0.36, 0.52, 0.50, amp=0.034, soft=0.12, n=2.8), flare(L, 0.36, 0.55, 0.53, amp=0.040, soft=0.12, n=2.8)],
    ridges=[dict(kind="fold", path=[(-0.6, 0.845), (1.5, 0.858), (3.6, 0.870)], x0=-0.60, x1=3.62, w=0.007, up=0.22, down=0.02, fade=0.25), dict(kind="ledge", z=0.330, slope=0.0, x0=0.42, x1=2.42, d=-0.018, w=0.030, fade=0.06)],
    roof=[(0.20, 0.840), (0.42, 0.975), (1.16, 1.335), (1.42, 1.420), (1.90, 1.452), (2.42, 1.418), (2.92, 1.240), (3.34, 1.010), (3.44, 0.91)],
    roof_sm=0.050, roof_crown=0.060, r_cant=0.045, r_join=0.014,
    gw=[(0.3, 0.830), (1.3, 0.842), (2.4, 0.832), (3.4, 0.775)], belt=[(0.3, 0.965), (1.5, 0.972), (3.4, 0.995)], tumble=0.34, tumble_curve=0.12, ws_wrap=0.16, rw_wrap=0.10,
    windshield=dict(x1=1.150, pillar=0.036, low=0.024), rear_window=dict(x0=2.56, pillar=0.055, low=0.026, r=0.05),
    dlo=[(0.64, 0.994, 0.015), (1.30, 1.330, 0.08), (1.86, 1.374, 0.20), (2.42, 1.335, 0.10), (2.92, 1.130, 0.03), (2.78, 1.012, 0.02)],
    side_windows=[dict(on="F", x0=0.5, x1=1.790), dict(on="R", x0=1.835, x1=3.4)],
    doors=[dict(name="F", front=[(0.2, 0.56), (0.7, 0.540), (1.0, 0.62)], rear=[(0.2, 1.77), (0.9, 1.812), (1.4, 1.812)], bottom=0.320, top=0.955),
           dict(name="R", front=[(0.2, 1.77), (0.9, 1.812), (1.4, 1.812)], rear=[(0.2, 2.30), (0.50, 2.330), (0.75, 2.48), (0.92, 2.66), (1.0, 2.84), (1.4, 2.84)], bottom=0.320, top=0.965, angle=62)],
    door_frame=0.020,
    hood=dict(w=[(-0.8, 0.76), (-0.3, 0.815), (0.0, 0.825), (0.7, 0.825)], x0=[(0, -0.760), (0.5, -0.745), (0.76, -0.68), (0.85, -0.50)], x1=0.420, zmin=0.86, r0=0.04),
    trunk=dict(w=[(2.8, 0.72), (3.7, 0.720)], x0=3.180, zlow=[(0, 0.955), (0.8, 0.955)], wrap=0.02, angle=56, r=0.03),
    roof_panel=dict(x0=1.24, x1=2.50, rail=0.035),
    arches=[arch(0, 0.362, 0.386), arch(L, 0.362, 0.386)],
    window_trim=False,
    sill=dict(z=[(-1.0, 0.255), (0.40, 0.255), (0.44, 0.305), (2.42, 0.305), (2.46, 0.270), (3.8, 0.290)], mat="cladding", sm=0.004),
    details=[
        dict(view="front", poly=FACE_C, depth=0.022, central=True, lens="lens_clear", back="gloss_black", wall="gloss_black", solid=True, lim=0.5),
        dict(view="front", poly=[(-0.9, 0.270), (0.78, 0.270), (0.92, 0.33), (0.80, 0.410), (-0.9, 0.410)], r=0.04, depth=0.05, central=True, flat=True, back="grille", wall="gloss_black", lim=0.3),
        dict(view="rear", poly=REAR_C, depth=0.022, central=True, lens="lens_smoke", back="gloss_black", wall="gloss_black", lim=3.0),
        dict(view="rear", poly=rect(-0.9, 0.84, 0.290, 0.430, 0.04), depth=0.04, central=True, flat=True, back="grille", wall="gloss_black", lim=3.1),
    ],
    cabin=dict(x0=0.38, x1=2.98, floor=0.255, dash="nk", dash_x=0.900, dash_z=0.945, seat_x=1.62, seat_y=0.395, seats="modern", rear=dict(x=2.36, w=1.30, h=0.50, z=0.02), wheel="yoke", gear="ev", idrive=False, eye=0.86, seat_z=-0.05, console=False, ambient=True),
    engine=dict(kind="ev", x0=-0.60, x1=0.40, x=-0.34, z=0.46, floor=0.40, hw=0.60, brace=False, mat="trim_black"),
    boot=dict(x0=3.10, x1=3.56, floor=0.50, hw=0.60),
    extras=[
        lambda c: [D.bar(c, "front", q, "light_drl", w=0.012, h=0.010, off=-0.010) for q in [[(0.075 + k * 0.030, 0.662), (0.075 + k * 0.030, 0.808)] for k in range(5)]],
        lambda c: [D.bar(c, "front", [(0.62 + k * 0.066, 0.668), (0.67 + k * 0.066, 0.802)], "light_head" if k < 3 else "light_drl", w=0.018, h=0.010, off=-0.010) for k in range(6)],
        lambda c: [D.bar(c, "rear", [(0.38 + k * 0.040, 0.795 + 0.002 * k), (0.35 + k * 0.040, 0.912 - 0.002 * k)], "light_tail", w=0.012, h=0.010, off=-0.010) for k in range(16)],
        lambda c: D.bar(c, "rear", [(0.76, 0.805), (1.02, 0.810)], "light_ind", w=0.008, h=0.008, off=-0.008),
        lambda c: D.badge(c, "front", 0.0, 0.735, 0.044),
        lambda c: D.badge(c, "rear", 0.0, 0.852, 0.044),
        lambda c: [D.handle(c, x, z, d, "flush", "paint") for x, z, d in ((1.650, 0.895, "F"), (2.520, 0.905, "R"))],
        lambda c: D.mirror(c, 0.720, 0.990, "F", "camera", 0.92, up=0.080, out=0.110),
        lambda c: D.aero_kit(c, tail=L + 0.77, tail_w=0.78, skirt=(0.44, 2.40), lip_h=0.016),
    ],
)
