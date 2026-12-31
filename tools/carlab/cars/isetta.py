"""BMW Isetta 250 (1955-1962). One door at the front, one cylinder at the back."""
import numpy as np

from .. import details as D
from ..geom import Shape2D, disc, lathe, rbox, round_poly, smax, torus, tube
from .common import arch, rect

L = 1.500


def door(car):
    """The whole nose is the door, hinged on the car's left."""
    B = car.B
    sh = Shape2D(round_poly([(-0.9, 0.420, 0.0), (0.42, 0.420, 0.16), (0.50, 0.80, 0.20), (0.505, 1.18, 0.10), (0.30, 1.262, 0.14), (-0.9, 1.262, 0.0)], 0.1))
    return lambda P: np.maximum(sh(np.abs(P[:, 1]), P[:, 2]), P[:, 0] - 0.34)


def pod_lamps(c):
    """Headlamps in their own teardrop shells on short stalks."""
    from .b328 import lamps

    lamps(c, x=-0.115, y=0.635, z=0.760, r=0.082, ln=0.26, stalk=(0.05, 0.53, 0.70))


def fittings(c):
    x, y = -0.60, 0
    c.both("body", "chrome", tube([(-0.36, 0.44, 0.345), (-0.40, 0.44, 0.40), (-0.40, 0.44, 0.52), (-0.36, 0.44, 0.565)], 0.013, 12))
    c.add("body", "chrome", tube([(-0.36, -0.55, 0.35), (-0.40, -0.44, 0.345), (-0.425, 0.0, 0.34), (-0.40, 0.44, 0.345), (-0.36, 0.55, 0.35)], 0.014, 12))
    P = c.B.on_front(0.36, 0.860)[0]
    c.add("front_door", "chrome", tube([P + [-0.004, -0.0, 0.0], P + [-0.034, 0.004, 0.0], P + [-0.034, -0.075, 0.0]], 0.0085, 10))


SPEC = dict(
    id="isetta-250", L=L, step=0.015,
    wheels=dict(rF=0.254, rR=0.254, yF=0.600, yR=0.262, wF=0.115, wR=0.115, rim=0.132, style="steel", brakes="drum"),
    deck=[(-0.46, 0.60), (-0.40, 0.70), (-0.20, 0.790), (0.2, 0.810), (0.8, 0.820), (1.2, 0.835), (1.55, 0.800), (1.80, 0.700), (1.92, 0.56)],
    deck_sm=0.06, crown=[(-0.4, 0.05), (0.8, 0.03), (1.3, 0.06), (1.9, 0.10)],
    W=[(-0.46, 0.520), (-0.2, 0.600), (0.2, 0.655), (0.7, 0.672), (1.1, 0.625), (1.5, 0.500), (1.9, 0.350)],
    sec=[(0.24, -0.10), (0.34, -0.045), (0.46, -0.012), (0.58, 0.0), (0.72, 0.0), (0.84, -0.018), (1.0, -0.06)], sec_sm=0.05,
    front_z=[(0.24, -0.220), (0.32, -0.320), (0.45, -0.395), (0.62, -0.415), (0.76, -0.390), (0.90, -0.33)],
    front_y=[(0, 0), (0.25, 0.040), (0.45, 0.145), (0.62, 0.34), (0.7, 0.45)], front_sm=0.05,
    rear_z=[(0.24, L + 0.28), (0.36, L + 0.36), (0.55, L + 0.385), (0.75, L + 0.36), (0.9, L + 0.28)],
    rear_y=[(0, 0), (0.25, 0.06), (0.45, 0.20), (0.6, 0.40)], rear_sm=0.05,
    bottom=[(-0.4, 0.250), (0, 0.235), (1.0, 0.235), (1.9, 0.300)],
    r_shoulder=[(-0.4, 0.14), (0.5, 0.10), (1.2, 0.16), (1.9, 0.20)], r_front=0.18, r_rear=0.22, r_front_top=0.10, r_rear_top=0.18, r_bottom=0.08,
    roof=[(-0.40, 0.55), (-0.335, 0.790), (-0.10, 1.130), (0.06, 1.255), (0.30, 1.325), (0.62, 1.340), (0.92, 1.300), (1.12, 1.200), (1.38, 0.930), (1.50, 0.76)],
    roof_sm=0.055, roof_crown=0.150, r_cant=0.130, r_join=0.030, roof_mid=0.55,
    gw=[(-0.5, 0.560), (0.1, 0.615), (0.7, 0.630), (1.1, 0.590), (1.5, 0.48)], belt=[(-0.5, 0.790), (0.7, 0.815), (1.5, 0.82)], tumble=0.16, tumble_curve=0.20, ws_wrap=0.42, rw_wrap=0.26,
    windshield=dict(x1=0.005, pillar=0.075, low=0.095), windshield_on="front_door",
    rear_window=dict(x0=1.085, pillar=0.070, zlow=0.935, r=0.06),
    dlo=[(0.120, 0.880, 0.06), (0.160, 1.200, 0.07), (0.62, 1.252, 0.16), (0.94, 1.200, 0.08), (1.10, 0.900, 0.06)],
    side_windows=[dict(on="body", x0=-0.5, x1=3)],
    front_door=dict(field=door, hinge=(-0.19, -0.515, 0.80), angle=82),
    trunk=dict(w=[(1.0, 0.30), (2.0, 0.300)], x0=1.380, zlow=[(0, 0.500), (0.3, 0.500)], wrap=0.0, angle=60, r=0.08),
    pods=[dict(x0=-0.330, x1=0.345, y=[(-0.35, 0.585), (0.35, 0.585)], hw=[(-0.33, 0.060), (-0.2, 0.086), (0.2, 0.086), (0.345, 0.055)],
               top=[(-0.33, 0.330), (-0.24, 0.475), (-0.10, 0.555), (0.05, 0.560), (0.20, 0.500), (0.345, 0.300)], bot=[(-0.33, 0.20), (0.35, 0.20)], n=3.2, r=0.035, re=0.05, sm=0.05)],
    arches=[arch(0, 0.245, 0.268, 0.270, ymin=0.46), dict(x=L, z=0.22, rx=0.262, rz=0.215, n=2.4, ymin=0.13, yo=0.33)],
    window_trim=dict(mat="chrome", w=0.013, h=0.008),
    details=[
        dict(view="side", poly=[(1.13, 0.640), (1.29, 0.640), (1.29, 0.745), (1.13, 0.745)], r=0.02, depth=0.03, back="grille"),
    ],
    cabin=dict(x0=-0.30, x1=1.02, floor=0.290, dash="retro", dash_on_door=True, dash_x=-0.115, dash_x0=-0.24, dash_z=0.880, dash_w=0.16, seat_x=0.56, seat_y=0.26, seats="vintage", rear=None, wheel="wood", wheel_x=0.10, wheel_z=0.820, wheel_tilt=0.62, gear="manual", console=False, eye=0.78, gauges=((0.0, 0.050),), gauges_y=0.0, belt=0.80, bench=(0.56, 1.02, 0.42)),
    engine=dict(kind="single", x0=1.12, x1=1.72, x=1.36, z=0.44, floor=0.34, hw=0.30, lid="trunk", scale=0.9, mat="paint_bay"),
    extras=[
        pod_lamps, fittings,
        lambda c: D.badge(c, "front", 0.0, 0.660, 0.036, "front_door"),
        lambda c: D.wipers(c, -0.330, 0.30, (-0.18,)),
        lambda c: c.strip("side", [(-0.02, 0.655), (0.5, 0.672), (1.05, 0.675)], "chrome", w=0.014, h=0.007),
        lambda c: [D.lamp(c, "rear", 0.330, 0.610, 0.030, recess=0, depth=0.02, style="tail", ring="chrome", emit="light_tail", lens="lens_red", bezel=0.005, proud=True)],
        lambda c: [D.lamp(c, "front", 0.470, 0.590, 0.022, recess=0, depth=0.015, style="tail", ring="chrome", emit="light_ind", lens="lens_amber", bezel=0.004, proud=True)],
        lambda c: D.plate(c, "rear", 0.400, w=0.28, h=0.16),
        lambda c: D.exhaust(c, 0.20, 0.310, 0.018, x=1.86, both=False, length=0.10),
        lambda c: D.mirror(c, 0.080, 0.815, None, "chrome", 1.0, up=0.085, out=0.100),
    ],
)
