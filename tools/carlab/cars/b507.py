"""BMW 507 (1956-1959). Albrecht Goertz's aluminium roadster with the 3.2 litre V8."""
from .. import details as D
from .common import arch, flare, rect

L = 2.480
KID = [(0.018, 0.420, 0.03), (0.36, 0.445, 0.05), (0.435, 0.510, 0.04), (0.36, 0.585, 0.05), (0.018, 0.600, 0.04)]

SPEC = dict(
    id="507", L=L, open=True,
    wheels=dict(rF=0.335, rR=0.335, yF=0.7225, yR=0.7125, wF=0.165, wR=0.165, rim=0.203, style="steel", brakes="drum"),
    deck=[(-0.80, 0.560), (-0.76, 0.640), (-0.62, 0.710), (-0.30, 0.785), (0.0, 0.830), (0.45, 0.885), (0.85, 0.925),
          (1.30, 0.905), (1.75, 0.885), (2.2, 0.905), (2.6, 0.900), (3.0, 0.850), (3.35, 0.765), (3.58, 0.680)],
    deck_sm=0.055, crown=[(-0.8, 0.02), (0.0, -0.005), (0.6, 0.015), (1.2, 0.05), (1.7, 0.075), (2.4, 0.03), (3.5, 0.06)],
    W=[(-0.80, 0.700), (-0.5, 0.780), (0.0, 0.822), (0.6, 0.815), (1.2, 0.795), (1.7, 0.790), (2.3, 0.815), (2.8, 0.800), (3.3, 0.725), (3.58, 0.640)],
    sec=[(0.20, -0.075), (0.30, -0.035), (0.44, -0.006), (0.58, 0.0), (0.70, -0.006), (0.80, -0.025), (0.92, -0.060)], sec_sm=0.045,
    front_z=[(0.22, -0.620), (0.30, -0.700), (0.40, -0.745), (0.52, -0.790), (0.62, -0.775), (0.70, -0.72)],
    front_y=[(0, 0), (0.25, 0.018), (0.50, 0.075), (0.62, 0.085), (0.75, 0.120), (0.85, 0.22)], front_sm=0.03,
    rear_z=[(0.28, L + 0.88), (0.38, L + 1.000), (0.52, L + 1.080), (0.66, L + 1.095), (0.76, L + 1.05)],
    rear_y=[(0, 0), (0.4, 0.030), (0.65, 0.110), (0.80, 0.22)], rear_sm=0.04,
    bottom=[(-0.8, 0.215), (0, 0.195), (2.5, 0.200), (3.5, 0.290)],
    r_shoulder=[(-0.8, 0.16), (0.5, 0.17), (1.6, 0.14), (2.4, 0.18), (3.5, 0.18)], r_front=0.15, r_rear=0.17, r_front_top=0.11, r_rear_top=0.12, r_bottom=0.07,
    flares=[flare(0, 0.34, 0.48, 0.46, amp=0.012, soft=0.35), flare(L, 0.34, 0.60, 0.56, amp=0.030, soft=0.75)],
    ridges=[dict(kind="crease", z=0.655, slope=-0.030, x0=-0.55, x1=1.55, d=0.010, w=0.030, fade=0.45)],
    roof=[(0.78, 0.860), (0.90, 0.930), (1.20, 1.215), (1.40, 1.30), (1.8, 1.32), (2.4, 1.0)], roof_sm=0.03, roof_crown=0.06, r_cant=0.05,
    gw=[(0.7, 0.655), (1.2, 0.660), (2.0, 0.65)], belt=[(0.7, 0.920), (1.3, 0.905), (2.0, 0.90)], tumble=0.22, tumble_curve=0.15, ws_wrap=0.30, rw_wrap=0.1,
    windshield=dict(x1=1.16, ztop=1.215, pillar=0.015, droop=0.06, r=0.07),
    cockpit=[(1.05, -0.62), (1.05, 0.555), (1.40, 0.615), (1.78, 0.605), (1.98, 0.48), (2.02, -0.62)], cockpit_trim="leather",
    doors=[dict(name="F", front=[(0.2, 0.95), (0.6, 0.93), (1.0, 0.99)], rear=[(0.2, 1.69), (0.6, 1.735), (1.0, 1.72)], bottom=0.290, top=1.2)],
    hood=dict(w=[(-0.8, 0.44), (0.0, 0.545), (0.8, 0.600)], x0=[(0, -0.665), (0.5, -0.615)], x1=0.800, zmin=0.60, r0=0.12, cowl_wrap=0.22),
    trunk=dict(w=[(2.6, 0.50), (3.6, 0.420)], x0=2.560, zlow=[(0, 0.560), (0.5, 0.590)], wrap=0.10, r=0.14),
    arches=[arch(0, 0.335, 0.365), arch(L, 0.335, 0.365, 0.345)],
    details=[
        dict(view="front", poly=KID, depth=0.06, flat=True, back="grille", solid=True, lim=0.2),
        dict(view="side", poly=[(0.500, 0.500), (0.830, 0.500), (0.850, 0.610), (0.530, 0.625)], r=0.03, depth=0.03, back="grille"),
    ],
    cabin=dict(x0=0.74, x1=2.02, floor=0.235, dash="retro", dash_x=1.140, dash_z=0.870, seat_x=1.63, seat_y=0.320, seats="vintage", rear=None, wheel="wood", gear="manual", belt=[(0.7, 0.92), (1.3, 0.905), (2.0, 0.90)], console=False, eye=0.86),
    engine=dict(kind="v8", x0=-0.56, x1=0.70, x=-0.20, z=0.38, floor=0.31, hw=0.54, scale=0.86, brace=False),
    boot=dict(x0=2.40, x1=3.40, floor=0.42, hw=0.55),
    extras=[
        lambda c: D.kidney(c, KID, n=16, frame="chrome", fw=0.016, fh=0.018, off=-0.012, slat="chrome", slat_w=0.0045, slat_h=0.010),
        lambda c: D.lamp(c, "front", 0.725, 0.665, 0.083, recess=0, depth=0.055, style="halogen", ring="chrome", bezel=0.009, proud=True),
        lambda c: D.lamp(c, "front", 0.760, 0.490, 0.030, recess=0, depth=0.020, style="tail", ring="chrome", emit="light_ind", lens="lens_amber", bezel=0.004, proud=True),
        lambda c: c.strip("front", [(0.0, 0.365), (0.70, 0.365), (0.98, 0.375)], "chrome", w=0.060, h=0.040, off=0.012, weld=True),
        lambda c: c.strip("rear", [(0.0, 0.470), (0.70, 0.470), (1.05, 0.475)], "chrome", w=0.060, h=0.040, off=0.012, weld=True),
        lambda c: [c.strip("side", [(0.520, z), (0.835, z - 0.004)], "chrome", w=0.010, h=0.012, off=-0.004) for z in (0.530, 0.560, 0.590)],
        lambda c: D.badge(c, "side", 0.655, 0.562, 0.036),
        lambda c: c.strip("side", [(0.86, 0.560), (1.55, 0.545)], "chrome", w=0.010, h=0.007),
        lambda c: D.lamp(c, "rear", 0.690, 0.660, 0.044, recess=0, depth=0.030, style="tail", ring="chrome", emit="light_tail", lens="lens_red", bezel=0.006, proud=True),
        lambda c: D.lamp(c, "rear", 0.690, 0.570, 0.030, recess=0, depth=0.025, style="tail", ring="chrome", emit="light_ind", lens="lens_amber", bezel=0.005, proud=True),
        lambda c: D.badge(c, "top", -0.690, 0.0, 0.036),
        lambda c: D.badge(c, "rear", 0.0, 0.715, 0.036, "trunk"),
        lambda c: D.plate(c, "rear", 0.585, h=0.10),
        lambda c: D.handle(c, 1.595, 0.735, "F", "chrome"),
        lambda c: D.mirror(c, 1.050, 0.840, "F", "chrome", 1.10, up=0.110, out=0.020),
        lambda c: [D.exhaust(c, y, 0.300, 0.022) for y in (0.36, 0.42)],
        lambda c: D.wipers(c, 0.865, 0.36, (-0.42, 0.04)),
    ],
)
