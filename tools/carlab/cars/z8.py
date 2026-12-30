"""BMW Z8 (E52), 2000-2003. Henrik Fisker's tribute to the 507, with the M5's V8."""
from .. import details as D
from .common import arch, flare, rect

L = 2.505
KID = [(0.018, 0.452, 0.03), (0.33, 0.462, 0.05), (0.405, 0.515, 0.04), (0.35, 0.585, 0.05), (0.018, 0.600, 0.04)]
LAMP = [(0.560, 0.590, 0.05), (0.80, 0.585, 0.08), (1.05, 0.680, 0.05), (1.00, 0.760, 0.06), (0.74, 0.725, 0.08), (0.565, 0.650, 0.05)]

SPEC = dict(
    id="e52-z8", L=L, open=True,
    wheels=dict(rF=0.339, rR=0.339, yF=0.776, yR=0.785, wF=0.245, wR=0.275, rim=0.229, style="star"),
    deck=[(-0.90, 0.560), (-0.86, 0.640), (-0.70, 0.725), (-0.35, 0.820), (0.0, 0.880), (0.45, 0.935), (0.85, 0.965),
          (1.30, 0.950), (1.75, 0.935), (2.2, 0.965), (2.6, 0.975), (3.0, 0.935), (3.35, 0.860), (3.54, 0.785)],
    deck_sm=0.055, crown=[(-0.8, 0.05), (0.0, 0.02), (0.6, 0.03), (1.2, 0.06), (1.7, 0.085), (2.4, 0.04), (3.5, 0.07)],
    W=[(-0.90, 0.760), (-0.5, 0.870), (0.0, 0.905), (0.6, 0.895), (1.2, 0.880), (1.7, 0.880), (2.3, 0.905), (2.8, 0.895), (3.3, 0.815), (3.54, 0.725)],
    sec=[(0.14, -0.060), (0.24, -0.030), (0.38, -0.008), (0.54, 0.0), (0.68, 0.0), (0.80, -0.020), (0.95, -0.065)], sec_sm=0.045,
    front_z=[(0.14, -0.740), (0.22, -0.820), (0.36, -0.850), (0.50, -0.862), (0.62, -0.830), (0.70, -0.77)],
    front_y=[(0, 0), (0.25, 0.015), (0.50, 0.060), (0.75, 0.165), (0.90, 0.30)], front_sm=0.03,
    rear_z=[(0.22, L + 0.88), (0.32, L + 0.985), (0.48, L + 1.030), (0.66, L + 1.030), (0.82, L + 0.99)],
    rear_y=[(0, 0), (0.4, 0.022), (0.65, 0.085), (0.90, 0.24)], rear_sm=0.035,
    bottom=[(-0.9, 0.140), (0, 0.150), (2.5, 0.155), (3.5, 0.215)],
    r_shoulder=[(-0.8, 0.16), (0.5, 0.16), (1.6, 0.13), (2.4, 0.17), (3.5, 0.16)], r_front=0.17, r_rear=0.17, r_front_top=0.10, r_rear_top=0.09, r_bottom=0.05,
    flares=[flare(0, 0.34, 0.54, 0.52, amp=0.018, soft=0.55), flare(L, 0.34, 0.66, 0.62, amp=0.030, soft=0.80)],
    ridges=[dict(kind="crease", z=0.660, slope=-0.012, x0=0.40, x1=2.15, d=0.008, w=0.028, fade=0.35)],
    roof=[(0.76, 0.890), (0.90, 0.970), (1.28, 1.275), (1.50, 1.37), (1.9, 1.38), (2.5, 1.05)], roof_sm=0.03, roof_crown=0.07, r_cant=0.05,
    gw=[(0.7, 0.735), (1.2, 0.740), (2.0, 0.73)], belt=[(0.7, 0.960), (1.3, 0.950), (2.0, 0.945)], tumble=0.30, tumble_curve=0.20, ws_wrap=0.22, rw_wrap=0.1,
    windshield=dict(x1=1.22, ztop=1.275, pillar=0.015, droop=0.06, r=0.08, frame="gloss_black"),
    cockpit=[(1.05, -0.7), (1.05, 0.620), (1.40, 0.690), (1.80, 0.680), (2.06, 0.55), (2.10, -0.7)], cockpit_trim="leather",
    doors=[dict(name="F", front=[(0.2, 0.80), (0.6, 0.78), (1.0, 0.86)], rear=[(0.2, 1.74), (0.6, 1.800), (1.0, 1.79)], bottom=0.265, top=1.2)],
    hood=dict(w=[(-0.9, 0.44), (0.0, 0.640), (0.8, 0.690)], x0=[(0, -0.745), (0.5, -0.66), (0.7, -0.48)], x1=0.760, zmin=0.60, r0=0.10, cowl_wrap=0.20),
    trunk=dict(w=[(2.6, 0.58), (3.6, 0.520)], x0=2.720, zlow=[(0, 0.600), (0.6, 0.640)], wrap=0.10, r=0.12),
    arches=[arch(0, 0.339, 0.368), arch(L, 0.339, 0.368)],
    details=[
        dict(view="front", poly=KID, depth=0.06, flat=True, back="grille", solid=True, lim=0.2),
        dict(view="front", poly=LAMP, depth=0.055, lens="lens_clear", back="light_housing", wall="satin", solid=True, lim=0.6),
        dict(view="front", poly=[(-0.9, 0.215), (0.40, 0.215), (0.45, 0.29), (0.40, 0.345), (-0.9, 0.355)], r=0.04, depth=0.06, central=True, flat=True, back="grille", lim=0.2),
        dict(view="front", poly=[(0.56, 0.235), (0.84, 0.250), (0.84, 0.340), (0.58, 0.340)], r=0.03, depth=0.05, flat=True, back="grille", lim=0.3),
        dict(view="side", poly=[(0.455, 0.560), (0.740, 0.575), (0.745, 0.660), (0.480, 0.680)], r=0.02, depth=0.03, back="grille"),
        dict(view="rear", poly=[(0.44, 0.735), (1.02, 0.722), (1.02, 0.752), (0.44, 0.768)], r=0.012, on=("body", "trunk"), depth=0.02, lens="lens_red", back="gloss_black", lim=2.9),
    ],
    cabin=dict(x0=0.70, x1=2.14, floor=0.215, dash="retro", dash_x=1.180, dash_z=0.915, seat_x=1.72, seat_y=0.375, seats="modern", rear=None, wheel="m_classic", gear="manual", belt=[(0.7, 0.96), (1.3, 0.95), (2.0, 0.945)],
               gauges_y=0.0, gauges=((-0.115, 0.036), (0.0, 0.050), (0.115, 0.050), (0.215, 0.036)), eye=0.84, console_z=0.44, seat_z=-0.10),
    engine=dict(kind="v8", x0=-0.70, x1=0.66, x=-0.18, z=0.38, floor=0.28, hw=0.60, scale=0.92),
    boot=dict(x0=2.50, x1=3.42, floor=0.46, hw=0.60),
    extras=[
        lambda c: D.kidney(c, KID, n=14, frame="chrome", fw=0.016, fh=0.018, off=-0.012, slat="satin", slat_w=0.005, slat_h=0.012),
        lambda c: [D.lamp(c, "front", u, z, r, recess=0.028, depth=0.045, style="projector", ring="chrome", lens=None) for u, z, r in ((0.665, 0.648, 0.038), (0.825, 0.672, 0.042))],
        lambda c: D.bar(c, "front", [(0.94, 0.690), (1.00, 0.715)], "light_ind", w=0.035, h=0.010, off=-0.020),
        lambda c: D.bar(c, "rear", [(0.46, 0.751), (1.00, 0.737)], "light_tail", w=0.012, h=0.010, off=-0.008),
        lambda c: [c.strip("side", [(0.480, z), (1.20 if i == 1 else 0.738, z - 0.004)], "chrome", w=0.011, h=0.012, off=-0.003) for i, z in enumerate((0.594, 0.622, 0.650))],
        lambda c: D.badge(c, "side", 0.590, 0.621, 0.034),
        lambda c: D.badge(c, "top", -0.785, 0.0, 0.040),
        lambda c: D.badge(c, "rear", 0.0, 0.700, 0.040, "trunk"),
        lambda c: D.plate(c, "rear", 0.500, h=0.11),
        lambda c: D.handle(c, 1.650, 0.780, "F", "flush"),
        lambda c: D.mirror(c, 0.960, 0.905, "F", "body", 0.95, up=0.095, out=0.050),
        lambda c: [D.exhaust(c, y, 0.290, 0.040) for y in (0.46,)],
        lambda c: D.wipers(c, 0.870, 0.42, (-0.50, 0.04)),
    ],
)
