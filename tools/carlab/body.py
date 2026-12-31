"""Turns a vehicle specification into panels, glass, lights and hinged nodes."""
from __future__ import annotations

import numpy as np

from .geom import (
    Curve, Mesh, Node, Part, Section, Shape2D, as_curve, border_loops, disc, extract, field_normals, flange,
    join, lathe, mirror_weld, project, refine, rbox, round_poly, round_profile, smax, smin, smoothstep, split,
    sweep, torus, tube, with_normals,
)


class Body:
    """The implicit outer surface of a car."""

    def __init__(self, S):
        self.S = S
        g = S.get
        sm = g("sm", 0.045)
        self.L = S["L"]
        self.deck = as_curve(S["deck"], g("deck_sm", sm), fair=True)
        self.crown = as_curve(g("crown", 0.03), 0.08)
        self.W = as_curve(S["W"], g("W_sm", 0.10), fair=True)
        self.sec = Section(S["sec"], g("sec_sm", 0.045))
        self.wedge = g("wedge", 0.0)
        self.front_z = as_curve(S["front_z"], g("front_sm", 0.018))
        self.front_y = as_curve(S["front_y"], 0.05)
        self.rear_z = as_curve(S["rear_z"], g("rear_sm", 0.018))
        self.rear_y = as_curve(S["rear_y"], 0.05)
        self.front_k, self.rear_k = (as_curve(g(k, 1.0), 0.05) for k in ("front_k", "rear_k"))  # how far the corners round off, by height
        self.bottom = as_curve(g("bottom", 0.16), 0.05)
        self.r_sh = as_curve(g("r_shoulder", 0.09), 0.1)
        self.r_fr = g("r_front", 0.10)
        self.r_rr = g("r_rear", 0.10)
        self.r_ft = g("r_front_top", 0.05)
        self.r_rt = g("r_rear_top", 0.05)
        self.r_b = g("r_bottom", 0.05)
        self.flares = g("flares", [])
        self.ridges = [r | ({"path": as_curve(r["path"], r.get("sm", 0.12), fair=True)} if "path" in r else {}) for r in g("ridges", [])]
        self.bumpers = g("bumpers", [])
        self.deck_ridges = [
            (as_curve(r["y"], 0.08), as_curve(r["h"], 0.10), r["w"], r.get("kind", "bump")) for r in g("deck_ridges", [])
        ]
        self.pods = [self._pod(p) for p in g("pods", [])]
        self.has_roof = "roof" in S
        if self.has_roof:
            self.roof = Curve(S["roof"], g("roof_sm", 0.05), ext="lin", fair=True)
            self.gw = as_curve(S["gw"], 0.10)
            self.zbelt = as_curve(S["belt"], 0.08)
            self.tumble = as_curve(g("tumble", 0.36), 0.1)
            self.tcurve = g("tumble_curve", 0.25)
            self.rcrown = g("roof_crown", 0.10)
            self.kf, self.kr = g("ws_wrap", 0.16), g("rw_wrap", 0.12)
            self.xm = g("roof_mid", self.L * 0.55)
            self.r_cant = g("r_cant", 0.10)
            self.r_join = g("r_join", 0.03)
            self.x_tail = max(p[1] for p in S["rear_z"])
        self.open = g("open", False)

    @staticmethod
    def _pod(p):
        return {k: as_curve(p[k], p.get("sm", 0.06)) for k in ("y", "hw", "top", "bot")} | {
            "x0": p["x0"], "x1": p["x1"], "n": p.get("n", 2.4), "r": p.get("r", 0.05), "re": p.get("re", 0.08)
        }

    # width at a point, including flares and character lines
    def half_width(self, x, z):
        w = self.W(x) + self.sec(x, z - self.wedge * x)
        for f in self.flares:
            dx, dz = x - f["x"], z - f["z"]
            n = f.get("n", 2.0)
            q = ((np.abs(dx) / f["rx"]) ** n + (np.abs(dz) / f["rz"]) ** n + 1e-9) ** (1 / n)
            a = smoothstep((1 - q) / f.get("soft", 0.35))
            if "below" in f:  # keep the flare from running into the sill
                a = a * smoothstep((z - f["below"]) / 0.08 + 0.5)
            w = w + f["amp"] * a
        for b in self.bumpers:  # raised band with crisp top and bottom edges
            e = b.get("edge", 0.014)
            w = w + b["amp"] * smoothstep((z - b["z0"]) / e + 0.5) * smoothstep((b["z1"] - z) / e + 0.5) * smoothstep((x - b["x0"]) / 0.03 + 0.5) * smoothstep((b["x1"] - x) / 0.03 + 0.5)
        for r in self.ridges:
            zc = r["path"](x) if "path" in r else r["z"] + r.get("slope", 0.0) * (x - r["x0"]) + r.get("bow", 0.0) * (x - r["x0"]) * (r["x1"] - x)
            fade = r.get("fade", 0.25)
            env = smoothstep((x - r["x0"]) / fade) * smoothstep((r["x1"] - x) / fade)
            if r["kind"] == "ledge":  # surface steps inwards above the line
                w = w - env * r["d"] * smoothstep((z - zc) / r["w"] + 0.5)
            elif r["kind"] == "fold":  # the surface changes direction along the line
                t = z - zc
                q = np.logaddexp(0, t / r["w"]) * r["w"], np.logaddexp(0, -t / r["w"]) * r["w"]
                hi, lo = r.get("reach", (0.30, 0.30))
                w = w - env * (r.get("up", 0.0) * np.minimum(q[0], hi) + r.get("down", 0.0) * smax(np.minimum(q[1], lo), 0 * t, 0.02))
            elif r["kind"] == "crease":  # sharp peak, falls away either side
                t = (z - zc) / r["w"]
                w = w + env * r["d"] * np.exp(-np.abs(np.sqrt(t * t + 0.02) - 0.14) * 1.6)
            else:  # groove
                w = w - env * r["d"] * np.exp(-(((z - zc) / r["w"]) ** 2))
        return w

    def deck_z(self, x, y):
        w = np.maximum(self.W(x), 0.2)
        z = self.deck(x) - self.crown(x) * (y / w) ** 2
        for yc, h, wd, kind in self.deck_ridges:
            t = (np.abs(y) - yc(x)) / wd
            if kind == "bump":
                z = z + h(x) * np.exp(-t * t)
            elif kind == "step":  # raised inside, e.g. a power dome
                z = z + h(x) * (1 - smoothstep(t + 0.5))
            else:  # raised outside, e.g. wing tops
                z = z + h(x) * smoothstep(t + 0.5)
        return z

    def tub(self, P):
        x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
        top = (z - self.deck_z(x, y)) / np.sqrt(1 + self.deck.d(x) ** 2)
        side = y - self.half_width(x, z)
        fz, rz = self.front_z(z), self.rear_z(z)
        kf, kr = self.front_k(z), self.rear_k(z)
        fr = (fz + kf * self.front_y(y) - x) / np.sqrt(1 + np.minimum(self.front_z.d(z) ** 2, 9) + (kf * self.front_y.d(y)) ** 2)
        rr = (x - rz + kr * self.rear_y(y)) / np.sqrt(1 + np.minimum(self.rear_z.d(z) ** 2, 9) + (kr * self.rear_y.d(y)) ** 2)
        bt = self.bottom(x) - z
        f = smax(top, side, self.r_sh(x))
        front = smax(smax(top, fr, self.r_ft), smax(side, fr, self.r_fr), 0.02)
        rear = smax(smax(top, rr, self.r_rt), smax(side, rr, self.r_rr), 0.02)
        f = np.maximum(f, np.maximum(front, rear))
        return smax(f, bt, self.r_b)

    def side_gh(self, P):
        x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
        k = self.tumble(x)
        dz = np.maximum(z - self.zbelt(x), -self.S.get("gh_low", 0.2))
        w = self.gw(x) - k * dz - self.tcurve * np.maximum(dz, 0) ** 2
        return (y - w) / np.sqrt(1 + k * k)

    def top_gh(self, P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]
        t = smoothstep((x - self.xm + 0.35) / 0.7)
        xr = x - self.kf * y * y * (1 - t) + self.kr * y * y * t
        return (z - self.roof(xr) + self.rcrown * y * y) / np.sqrt(1 + self.roof.d(xr) ** 2)

    def gh(self, P):
        f = smax(self.top_gh(P), self.side_gh(P), self.r_cant)
        f = np.maximum(f, P[:, 0] - self.x_tail + self.rear_y(np.abs(P[:, 1])) + 0.03)  # never runs out past the tail
        f = np.maximum(f, P[:, 0] - self.rear_z(P[:, 2]) + self.rear_k(P[:, 2]) * self.rear_y(np.abs(P[:, 1])) + 0.01)
        return np.maximum(f, self.zbelt(P[:, 0]) - 0.22 - P[:, 2])  # stops inside the lower body

    def wells(self, P, grow=0.035):
        """Positive inside the wheel housings; used to keep them clear of other compartments."""
        y = np.abs(P[:, 1])
        v = np.full(len(P), -1.0)
        for a in self.S["arches"]:
            r = a.get("liner", min(a["rx"], a["rz"])) + grow
            v = np.maximum(v, np.minimum(r - np.hypot(P[:, 0] - a["x"], np.maximum(P[:, 2] - a["z"], 0)), y - a.get("ymin", 0.42)))
        return v

    def pod_field(self, P, p):
        x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
        hw = np.maximum(p["hw"](x), 0.02)
        zt, zb = p["top"](x), p["bot"](x)
        hh = np.maximum((zt - zb) / 2, 0.02)
        u, v = np.abs(y - p["y"](x)) / hw, np.abs(z - (zt + zb) / 2) / hh
        q = (u ** p["n"] + v ** p["n"] + 1e-9) ** (1 / p["n"])
        f = (q - 1) * np.minimum(hw, hh)
        f = f / np.sqrt(1 + np.minimum(p["top"].d(x) ** 2, 4) * 0.5)
        return smax(f, np.maximum(p["x0"] - x, x - p["x1"]), p["re"])

    def __call__(self, P):
        f = self.tub(P)
        if self.has_roof and not self.open:
            f = smin(f, self.gh(P), self.r_join)
        for p in self.pods:
            f = smin(f, self.pod_field(P, p), p["r"])
        return f

    # ------------------------------------------------ locating points on the surface
    def _bisect(self, make, lo, hi, n=44):
        lo, hi = np.array(lo, float), np.array(hi, float)
        for _ in range(n):
            mid = (lo + hi) / 2
            inside = self(make(mid)) < 0
            lo = np.where(inside, mid, lo)
            hi = np.where(inside, hi, mid)
        return make((lo + hi) / 2)

    def on_front(self, w, z):
        w, z = np.broadcast_arrays(np.atleast_1d(np.asarray(w, float)), np.asarray(z, float))
        fx = self.front_z(z)
        return self._bisect(lambda t: np.stack([fx + np.abs(w) - t, t, z], 1), np.zeros(len(w)), np.abs(w) + 0.25)

    def on_rear(self, w, z):
        w, z = np.broadcast_arrays(np.atleast_1d(np.asarray(w, float)), np.asarray(z, float))
        rx = self.rear_z(z)
        return self._bisect(lambda t: np.stack([rx - np.abs(w) + t, t, z], 1), np.zeros(len(w)), np.abs(w) + 0.25)

    def on_side(self, x, z):
        x, z = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.asarray(z, float))
        return self._bisect(lambda t: np.stack([x, t, z], 1), np.zeros(len(x)), np.full(len(x), 1.4))

    def on_top(self, x, y):
        x, y = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.asarray(y, float))
        return self._bisect(lambda t: np.stack([x, y, t], 1), np.full(len(x), 0.4), np.full(len(x), 2.2))

    # view coordinates used by cut shapes
    def uv(self, P, view):
        x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
        if view == "front":
            return y + (x - self.front_z(z)), z
        if view == "rear":
            return y + (self.rear_z(z) - x), z
        if view == "side":
            return x, z
        return x, y

    def at(self, view, u, v):
        return {"front": self.on_front, "rear": self.on_rear, "side": self.on_side, "top": self.on_top}[view](u, v)


class Car:
    """Builds every part of one vehicle."""

    STEP = 0.016

    def __init__(self, S, step=None):
        self.S, self.B = S, Body(S)
        self.step = step or S.get("step", self.STEP)
        self.parts: list[Part] = []
        self.nodes: dict[str, Node] = {"car": Node("car"), "body": Node("body", "car")}
        self.xmin = min(p[1] for p in S["front_z"]) if not np.isscalar(S["front_z"]) else S["front_z"]
        self.xmax = max(p[1] for p in S["rear_z"]) if not np.isscalar(S["rear_z"]) else S["rear_z"]
        self.zmax = max([p[1] for p in S["deck"]] + [p[1] for p in S.get("roof", [(0, 0)])])
        for p in S.get("pods", []):
            self.xmin, self.xmax = min(self.xmin, p["x0"]), max(self.xmax, p["x1"])

    # ------------------------------------------------ helpers
    def add(self, node, mat, mesh):
        if mesh is not None and len(mesh.F):
            if mesh.N is None:
                mesh = with_normals(mesh, 35)
            self.parts.append(Part(node, mat, mesh))

    def both(self, node, mat, mesh):
        """Right side plus its mirror image; '{s}' in the node name becomes R / L."""
        self.add(node.format(s="R"), mat, mesh)
        self.add(node.format(s="L"), mat, mesh.mirrored())

    def node(self, name, parent="car", pivot=(0, 0, 0), **extras):
        self.nodes[name] = Node(name, parent, tuple(float(q) for q in pivot), extras)

    def shape_field(self, view, poly, r=0.03, lim=None):
        """3D field of a 2D outline drawn in one of the four orthographic views."""
        sh = Shape2D(poly if isinstance(poly, np.ndarray) else round_poly(poly, r))
        B = self.B

        def f(P):
            u, v = B.uv(P, view)
            d = sh(u, v)
            x = P[:, 0]
            if view == "front":
                d = np.maximum(d, x - (lim if lim is not None else 0.75))
            elif view == "rear":
                d = np.maximum(d, (lim if lim is not None else B.L + 0.05) - x)
            elif view == "side":
                d = np.maximum(d, (lim if lim is not None else 0.30) - np.abs(P[:, 1]))
            elif view == "top":
                d = np.maximum(d, (lim if lim is not None else 0.5) - P[:, 2])
            return d

        return f

    def pockets(self, P, grow=0.022):
        """Positive inside the recesses behind lamps, grilles and intakes."""
        v = np.full(len(P), -1.0)
        b = self.B(P)
        for it in self.S.get("details", []):
            if it.get("back", "x"):
                sh = self.shape_field(it["view"], it["poly"], it.get("r", 0.03), it.get("lim"))(P)
                v = np.maximum(v, np.minimum(0.015 - sh, b + it.get("depth", 0.05) * 1.25 + grow))
        return v

    # ------------------------------------------------ cut fields
    def dlo_field(self):
        """Side glass outline (the whole daylight opening)."""
        return self.shape_field("side", self.S["dlo"], 0.03)

    def door_field(self, d):
        S = self.S
        dlo = self.dlo_field() if "dlo" in S else None
        frame = S.get("door_frame", 0.030)
        x0, x1 = as_curve(d["front"], 0.03), as_curve(d["rear"], 0.03)
        zb = as_curve(d.get("bottom", 0.27), 0.05)
        zt = as_curve(d.get("top", 0.9), 0.05)
        if dlo is not None:  # the door always reaches up to its own window, leaving no strip of body behind
            q = round_poly(S["dlo"], 0.03)
            gx = np.linspace(q[:, 0].min() + 0.02, q[:, 0].max() - 0.02, 60)
            low = []
            for g in gx:
                a, b = q[:, 0] - g, np.roll(q[:, 0], -1) - g
                k = np.where(a * b <= 0)[0]
                low.append(min(q[j, 1] + a[j] / (a[j] - b[j] + 1e-12) * (np.roll(q[:, 1], -1)[j] - q[j, 1]) for j in k))
            low = np.array(low) - frame + 0.012
            base = zt
            zt = lambda x: np.where((x > gx[0]) & (x < gx[-1]), np.maximum(base(x), np.interp(x, gx, low)), base(x))

        def f(P):
            x, z = P[:, 0], P[:, 2]
            v = smax(x0(z) - x, x - x1(z), 0.05)
            v = smax(v, zb(x) - z, 0.10)
            up = z - zt(x)
            if dlo is not None:
                up = np.minimum(up, dlo(P) - frame)
            v = smax(v, up, 0.03)
            return np.maximum(v, 0.30 - np.abs(P[:, 1]))

        return f

    def hood_field(self):
        h = self.S["hood"]
        hw, x1 = as_curve(h["w"], 0.05), h["x1"]
        x0 = as_curve(h["x0"], 0.05)
        k = h.get("cowl_wrap", 0.16)
        zmin = h.get("zmin", 0.5)

        def f(P):
            x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
            v = smax(y - hw(x), x0(y) - x, h.get("r0", 0.10))
            v = smax(v, x - (x1 + k * y * y), h.get("r1", 0.06))
            return np.maximum(v, zmin - z)

        return f

    def trunk_field(self):
        t = self.S["trunk"]
        hw = as_curve(t["w"], 0.05)
        zlo = as_curve(t["zlow"], 0.04)
        k = t.get("wrap", 0.10)
        hatch = t.get("hatch", False)

        def f(P):
            x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
            v = smax(y - hw(z if t.get("by_z") else x), zlo(y) - z, t.get("r", 0.06))
            v = smax(v, (t["x0"] - k * y * y) - x, 0.05)
            if hatch:
                v = smax(v, z - t["ztop"], 0.03)
            return v

        return f

    def windshield_field(self):
        S, B = self.S, self.B
        w = S["windshield"]
        a, x1 = w.get("pillar", 0.075), w["x1"]
        low = w.get("low", 0.02)

        def f(P):
            x, y = P[:, 0], np.abs(P[:, 1])
            v = smax(B.side_gh(P) + a, x - (x1 + B.kf * y * y * 0.9), 0.06)
            return smax(v, B.deck_z(x, y) + low - P[:, 2], 0.05)

        return f

    def rear_window_field(self):
        S, B = self.S, self.B
        w = S["rear_window"]
        a, x0 = w.get("pillar", 0.10), w["x0"]
        low = w.get("low", 0.02)

        def f(P):
            x, y = P[:, 0], np.abs(P[:, 1])
            v = smax(B.side_gh(P) + a, (x0 - B.kr * y * y * 0.9) - x, w.get("r", 0.10))
            floor = w["zlow"] if "zlow" in w else B.deck_z(x, y) + low
            return smax(v, floor - P[:, 2], w.get("r", 0.05))

        return f

    def arch_field(self):
        S = self.S
        arches = S["arches"]

        def f(P):
            x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
            v = np.full(len(P), 1.0)
            for a in arches:
                n = a.get("n", 2.0)
                q = ((np.abs(x - a["x"]) / a["rx"]) ** n + (np.maximum(z - a["z"], 0) / a["rz"]) ** n + 1e-9) ** (1 / n)
                v = np.minimum(v, np.maximum((q - 1) * min(a["rx"], a["rz"]), a.get("ymin", 0.42) - y))
            return v

        return f

    # ------------------------------------------------ surface finishing
    def trim_loop(self, mesh, mat, node, w=0.012, h=0.006, base=-0.001, smooth=1.2, select=None, both=True, step=0.012, closed_only=False):
        out = []
        for idx, closed in border_loops(mesh, 0.15, skip_seam=False):
            if closed_only and not closed:
                continue
            P, N = mesh.V[idx], mesh.N[idx]
            if select is not None and not select(P):
                continue
            out.append(sweep(P, N, closed, round_profile(w, h, 3, base), step=step, smooth=smooth))
        m = join(out)
        if both:
            self.both(node, mat, m)
        else:
            self.add(node, mat, m)

    def strip(self, view, pts, mat, node="body", w=0.012, h=0.006, base=-0.001, closed=False, both=True, off=0.0, step=0.012, smooth=1.0, weld=False):
        """A moulding laid along the surface through points given in a view."""
        p = np.asarray(pts, float)
        seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([p, p[:1]]) if closed else p, axis=0), axis=1))]
        q = np.vstack([p, p[:1]]) if closed else p
        n = max(6, int(seg[-1] / step))
        t = np.linspace(0, seg[-1], n, endpoint=not closed)
        u, v = np.interp(t, seg, q[:, 0]), np.interp(t, seg, q[:, 1])
        P = self.B.at(view, u, v)
        N = field_normals(self.B, P)
        P = P + N * off
        if weld:  # strip crosses the centre line: mirror the path, sweep once
            P = np.vstack([P[::-1] * [1, -1, 1], P[1:]])
            N = np.vstack([N[::-1] * [1, -1, 1], N[1:]])
            both = False
        panels = [(d["name"], "door_" + d["name"] + "{s}") for d in self.S.get("doors", [])] if view == "side" else [("trunk", "trunk")] if view == "rear" and "trunk" in self.S else []
        if panels and node == "body" and both and not closed and getattr(self, "fields", None):
            own = np.full(len(P), -1)
            for i, (key, _) in enumerate(panels):
                f = self.fields[key](P)
                own[f < -0.003] = i
                own[np.abs(f) <= 0.003] = -2
            brk = np.r_[0, np.where(np.diff(own))[0] + 1, len(P)]
            if len(brk) > 2:
                for a, b in zip(brk[:-1], brk[1:]):
                    if own[a] != -2 and b - a > 2:
                        n2 = "body" if own[a] == -1 else panels[own[a]][1]
                        self.both(n2, mat, sweep(P[a:b], N[a:b], False, round_profile(w, h, 3, base), smooth=smooth))
                return
            if own[0] >= 0:
                node = panels[own[0]][1]
        m = sweep(P, N, closed, round_profile(w, h, 3, base), smooth=smooth)
        if both and view != "none":
            self.both(node, mat, m)
        else:
            self.add(node, mat, m)
        return m

    def inset(self, src, region, *, node="body", depth=0.05, lens=None, lens_off=0.002, wall="trim_black", back="trim_black", frame=None, central=False, push=None, flat=False, level=0.0):
        """Cut a region out of `src`, sink a pocket behind it and optionally glaze it."""
        B_mid = self.B.L / 2
        inside, rest = split(src, region(src.V) - level, self.B)
        if len(inside.F) == 0:
            return rest, inside
        whole = mirror_weld(inside) if central else inside
        emit = (lambda m, mm: self.add(node, mm, m)) if central else (lambda m, mm: self.both(node, mm, m))
        if back:
            if push is None and flat:
                push = (1, 0, 0) if whole.V[:, 0].mean() < B_mid else (-1, 0, 0)
            d = whole.N * depth if push is None else np.tile(-np.asarray(push, float) * depth, (len(whole.V), 1))
            walls, inner = [], Mesh(whole.V - d, whole.F, whole.N)
            for idx, closed in border_loops(whole, 0.05):
                P, N = whole.V[idx], whole.N[idx]
                T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
                O = np.cross(T, N)
                O /= np.maximum(np.linalg.norm(O, axis=1, keepdims=True), 1e-9)
                n = len(P)
                V = np.vstack([P, P - d[idx]])
                i = np.arange(n if closed else n - 1)
                j = (i + 1) % n
                F = np.vstack([np.stack([i, j, n + j], 1), np.stack([i, n + j, n + i], 1)])
                fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
                if (fn * -O[F[:, 0] % n]).sum() < 0:
                    F = F[:, ::-1]
                walls.append(Mesh(V, F, np.vstack([-O, -O])))
            emit(join(walls), wall)
            emit(inner, back)
        if lens:
            emit(Mesh(whole.V - whole.N * lens_off, whole.F, whole.N), lens)
        if frame:
            for idx, closed in border_loops(whole, 0.08):
                fr = frame if isinstance(frame, dict) else {}
                emit(
                    sweep(whole.V[idx], whole.N[idx], closed, round_profile(fr.get("w", 0.014), fr.get("h", 0.010), 4, fr.get("base", -0.004)), step=fr.get("step", 0.010), smooth=fr.get("smooth", 0.8)),
                    fr.get("mat", "chrome"),
                )
        return rest, inside

    # ------------------------------------------------ main build
    def build(self):
        S, B = self.S, self.B
        lo = (self.xmin - 0.06, 0, B.bottom.v.min() - 0.05)
        hi = (self.xmax + 0.08, max(p[1] for p in S["W"]) + 0.16, self.zmax + 0.08)
        M = refine(extract(B, lo, hi, self.step), B)
        self.half = M

        # underside
        zb = B.bottom
        under, M = split(M, M.V[:, 2] - (zb(M.V[:, 0]) + 0.012), B)
        # wheel openings with a rolled lip
        arch = self.arch_field()
        _, under = split(under, arch(under.V))
        self.add("body", "underbody", mirror_weld(under))
        _, M = split(M, arch(M.V), B)
        lip = lambda P: np.abs(arch(P)).mean() < 0.01
        roll = flange(M, 0.022, 0.003, skip_seam=True, select=lip)
        _, roll = split(roll, roll.V[:, 2] - (zb(roll.V[:, 0]) + 0.045))
        self.both("body", S.get("arch_mat", "paint"), roll)

        if B.open:
            f = self.cockpit_field()
            _, M = split(M, f(M.V), B)
            self._windscreen()
        self.fields = {}
        panels = []
        if "hood" in S:
            self.fields["hood"] = self.hood_field()
            panels.append(("hood", "hood", True))
        if "trunk" in S:
            self.fields["trunk"] = self.trunk_field()
            panels.append(("trunk", "trunk", True))
        for d in S.get("doors", []):
            self.fields[d["name"]] = self.door_field(d)
            panels.append((d["name"], "door_" + d["name"] + "{s}", False))
        if "front_door" in S:
            self.fields["front_door"] = S["front_door"]["field"](self)
            panels.insert(0, ("front_door", "front_door", True))

        self._hinges()
        gap = S.get("gap", 0.0042) / 2
        keep = [self.shape_field(it["view"], it["poly"], it.get("r", 0.03), it.get("lim")) for it in S.get("details", []) if it.get("solid")]
        for key in ("hood", "trunk"):  # shut lines run around these, not through them
            if key in self.fields and keep:
                self.fields[key] = lambda P, f=self.fields[key]: np.maximum(f(P), np.max([0.006 - g(P) for g in keep], axis=0))
        for key, node, central in panels:
            f = self.fields[key]
            g = gap * 1.45 if key == "trunk" else gap  # seen edge-on, so a little wider
            inside, rest = split(M, f(M.V) + g, B)
            _, M = split(rest, f(rest.V) - g, B)
            edge = flange(inside, S.get("panel_depth", {}).get(key, 0.05 if not central else 0.022), 0.0022, skip_seam=True)
            if central:
                self.add(node, "paint", mirror_weld(edge))
            else:
                self.both(node, "paint", edge)
            self._decorate(inside, node, central, key)
        fields = [self.fields[k] for k, _, _ in panels]

        def near_panel(P):
            return any(np.abs(f(P)).mean() < 0.012 for f in fields)

        self.both("body", "paint", flange(M, 0.05, 0.0022, skip_seam=True, select=near_panel))
        for sm in S.get("seams", []):
            f = sm["f"](self)
            a, r = split(M, f(M.V) + 0.0014, B)
            _, b = split(r, f(r.V) - 0.0014, B)
            self.both("body", "paint", join([flange(q, 0.010, 0.001, skip_seam=True, select=lambda P: np.abs(f(P)).mean() < 0.004) for q in (a, b)]))
            M = join([a, b])
        self._decorate(M, "body", True, "body")
        self._backing()
        self._cabin()
        self._seals()
        self._running_gear()
        for extra in S.get("extras", []):
            extra(self)
        return self

    def _running_gear(self):
        """Tyres, discs and calipers. Rims are attached by the viewer so they can be swapped."""
        from . import parts

        w = self.S["wheels"]
        for ax, x in (("F", 0.0), ("R", self.B.L)):
            R, y, wd = w["r" + ax], w["y" + ax], w["w" + ax]
            rim = w.get("rim" + ax, w.get("rim"))
            ty = parts.tyre(R, rim, wd)
            drums = w.get("brakes") == "drum"
            br = [] if drums else parts.brake(rim, wd)
            cal = parts.drum(rim, wd) if drums else parts.caliper(rim)
            # solid wheels hide the brake: it sits further inboard
            dy = -wd * 0.30 if w["style"] in ("steel", "knockoff", "campagnolo") else wd * 0.0
            for s, sg in (("R", 1), ("L", -1)):
                c = (x, sg * y, R)
                self.node(f"hub_{ax}{s}", "car", c, kind="hub", side=s, axle=ax)
                self.node(f"wheel_{ax}{s}", f"hub_{ax}{s}", c, kind="wheel", radius=R, width=wd, rim=rim, side=s, axle=ax, style=w["style"])
                flip = (lambda m: m) if sg > 0 else (lambda m: m.mirrored())
                at = lambda m: flip(m).moved(c)
                self.add(f"wheel_{ax}{s}", "tyre", at(ty))
                for mat, m in br:
                    self.add(f"wheel_{ax}{s}", mat, at(m.moved((0, dy, 0))))
                self.add(f"hub_{ax}{s}", "caliper", at(cal.rotated((0, 1, 0), 0.0 if drums or ax == "R" else np.pi).moved((0, dy, 0))))

    def preview_props(self, bl):
        """Fit rims, seats and steering wheel for Blender renders."""
        from . import parts

        cache = {}
        for n in list(self.nodes.values()):
            k = n.extras.get("kind")
            if k == "wheel":
                st = n.extras["style"]
                q = cache.setdefault(st, parts.rim(st))
                rr, wd = n.extras["rim"], n.extras["width"]
                ms = [(m, g.scaled((rr, wd, rr)) if n.extras["side"] == "R" else g.scaled((rr, wd, rr)).mirrored()) for m, g in q]
            elif k == "seat":
                ms = [(m, g.scaled((1, 1, n.extras.get("scale", 1)))) for m, g in cache.setdefault("s" + n.extras["style"], parts.seat(n.extras["style"]))]
            elif k == "steering":
                ms = [(m, g.rotated((0, 1, 0), -n.extras["tilt"])) for m, g in parts.steering(n.extras["style"])]
            else:
                continue
            for m, g in ms:
                o = bl.mesh_object("prop", g, m)
                o.parent = bl.bpy.data.objects[n.name]

    # ------------------------------------------------ hinges
    def _hinges(self):
        S, B = self.S, self.B
        for d in S.get("doors", []):
            z = d.get("hinge_z", 0.6)
            rear = d.get("rear_hinged", False)
            c = as_curve(d["rear" if rear else "front"], 0.03)
            x = float(c(z)) + (-0.02 if rear else 0.02)
            y = d.get("hinge_y") or float(B.on_side(x, z)[0, 1]) - 0.035
            for s, sg in (("R", 1), ("L", -1)):
                ax = np.array(d.get("axis", (0, 0, 1)), float) * [1, sg, 1]
                self.node(f"door_{d['name']}{s}", "car", (x, sg * y, z), kind="door", axis=ax.tolist(), angle=sg * d.get("angle", 66) * (-1 if rear else 1), side=s)
        if "front_door" in S:
            q = S["front_door"]
            self.node("front_door", "car", q["hinge"], kind="door", axis=[0, 0, 1], angle=q.get("angle", 75), side="F")
        if "hood" in S:
            h = S["hood"]
            front = h.get("hinge", "rear") == "front"
            x = h["x0"][0][1] + 0.04 if front else h["x1"] + 0.03
            z = float(B.on_top(x, 0.0)[0, 2]) - 0.05
            self.node("hood", "car", (x, 0, z), kind="hood", axis=[0, 1, 0], angle=(-1 if front else 1) * h.get("angle", 52))
        if "trunk" in S:
            t = S["trunk"]
            if t.get("engine"):
                pass
            z = t.get("hinge_z") or float(B.on_top(t["x0"], 0.0)[0, 2]) - 0.05
            self.node("trunk", "car", (t["x0"] + t.get("hinge_dx", -0.02), 0, z), kind="trunk", axis=[0, 1, 0], angle=-t.get("angle", 62))

    # ------------------------------------------------ surface features on a panel
    def _decorate(self, M, node, central, key):
        """Split a panel into its finishes: glazing, lamps, grilles, cladding, paint."""
        S, B = self.S, self.B
        put = (lambda mat, m: self.add(node, mat, mirror_weld(m))) if central else (lambda mat, m: self.both(node, mat, m))
        for it in S.get("details", []):
            on = it.get("on", "body")
            if key != on and not (isinstance(on, (tuple, list)) and key in on):
                continue
            k = dict(it)
            view, poly = k.pop("view"), k.pop("poly")
            for q in ("on", "r", "name", "solid"):
                k.pop(q, None)
            lim = k.pop("lim", None)
            M, _ = self.inset(M, self.shape_field(view, poly, it.get("r", 0.03), lim), node=node, **k)
        wins = []
        if B.has_roof and not B.open:
            if key == S.get("windshield_on", "body") and "windshield" in S:
                wins.append(("windshield", self.windshield_field(), True))
            if key == S.get("rear_window_on", "body") and "rear_window" in S:
                wins.append(("rear_window", self.rear_window_field(), True))
        if "dlo" in S and not B.open:
            dlo = self.dlo_field()
            for w in S["side_windows"]:
                if w["on"] == key:
                    x0, x1 = as_curve(w["x0"], 0.02), as_curve(w["x1"], 0.02)

                    def fw(P, x0=x0, x1=x1):
                        z = P[:, 2]
                        return smax(dlo(P), smax(x0(z) - P[:, 0], P[:, 0] - x1(z), 0.01), 0.02)

                    wins.append(("side", fw, False))
        for name, f, mid in wins:
            glass, M = split(M, f(M.V), B)
            if len(glass.F) == 0:
                continue
            self.fields.setdefault("glass", []).append(f)
            whole = mirror_weld(glass) if mid else glass
            emit = (lambda mat, m: self.add(node, mat, m)) if mid else (lambda mat, m: self.both(node, mat, m))
            emit("rubber", flange(whole, 0.012, 0.0, min_len=0.1))
            # dark ceramic border, then clear glass
            edge = 0.022 if name != "side" else 0.010
            dv = f(whole.V)
            clear, frit = split(Mesh(whole.V - whole.N * 0.004, whole.F, whole.N), dv + edge)
            emit("frit", frit)
            emit(S.get("glass_mat", {}).get(name, "glass"), clear)
            emit("glass_in", Mesh(clear.V - clear.N * 0.004, clear.F, clear.N).flip())
            tr = S.get("window_trim", {"mat": "chrome", "w": 0.012, "h": 0.007})
            if name == "side" and tr:
                pass  # drawn once around the whole opening below
            else:
                for idx, closed in border_loops(whole, 0.2):
                    emit("rubber", sweep(whole.V[idx], whole.N[idx], closed, round_profile(0.012, 0.005, 2, -0.002), step=0.020, smooth=0.7))
        if "sill" in S:  # dark lower edge, given as a height along the car
            for q in S["sill"] if isinstance(S["sill"], list) else [S["sill"]]:
                zc = as_curve(q["z"], q.get("sm", 0.03))
                a, M = split(M, M.V[:, 2] - zc(M.V[:, 0]), B)
                put(q.get("mat", "cladding"), a)
        if "arch_trim" in S:
            a, M = split(M, self.arch_field()(M.V) - S["arch_trim"].get("w", 0.05), B)
            put(S["arch_trim"].get("mat", "cladding"), a)
        if "cladding" in S:
            for c in S["cladding"]:
                a, M = split(M, c["f"](self)(M.V), B)
                put(c.get("mat", "cladding"), a)
        if key == "body" and "roof_panel" in S and B.has_roof and not B.open:
            r = S["roof_panel"]

            def fr(P):
                x, y = P[:, 0], np.abs(P[:, 1])
                return smax(smax(B.side_gh(P) + r.get("rail", 0.055), (r["x0"] + B.kf * y * y) - x, 0.05), x - (r["x1"] - B.kr * y * y), 0.05)

            a, M = split(M, np.maximum(fr(M.V), B.zbelt(M.V[:, 0]) + 0.1 - M.V[:, 2]) + 0.0016, B)
            put("paint_roof", a)
            _, M = split(M, np.maximum(fr(M.V), B.zbelt(M.V[:, 0]) + 0.1 - M.V[:, 2]) - 0.0016, B)
        put("paint", M)
        if key == "body" and "dlo" in S and S.get("window_trim", True) and not B.open:
            tr = S.get("window_trim") or {}
            if tr:
                self._dlo_trim(tr)

    def _dlo_trim(self, tr):
        """Bright strip around the side glass, split where it crosses a door edge."""
        p = round_poly(self.S["dlo"], 0.03)
        q = np.vstack([p, p[:1]])
        seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        n = int(seg[-1] / 0.010)
        t = np.linspace(0, seg[-1], n, endpoint=False)
        u, v = np.interp(t, seg, q[:, 0]), np.interp(t, seg, q[:, 1])
        c = np.array([u.mean(), v.mean()])
        d = np.stack([np.gradient(v), -np.gradient(u)], 1)
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        if (d * (np.stack([u, v], 1) - c)).sum() < 0:
            d = -d
        off = tr.get("w", 0.012) * 0.55
        P = self.B.on_side(u + d[:, 0] * off, v + d[:, 1] * off)
        N = field_normals(self.B, P)
        owner = np.full(n, -1)
        for i, dr in enumerate(self.S.get("doors", [])):
            f = self.fields[dr["name"]](P)
            owner[f < -0.004] = i
            owner[(np.abs(f) <= 0.004)] = -2
        prof = round_profile(tr.get("w", 0.012), tr.get("h", 0.007), 3, -0.001)
        # walk the loop in runs of equal ownership
        brk = np.where(owner != np.roll(owner, 1))[0]
        if len(brk) == 0:
            self.both("body" if owner[0] < 0 else "door_" + self.S["doors"][owner[0]]["name"] + "{s}", tr.get("mat", "chrome"), sweep(P, N, True, prof, smooth=1))
            return
        for a, b in zip(brk, np.r_[brk[1:], brk[0] + n]):
            idx = np.arange(a, b) % n
            o = owner[idx[0]]
            if o == -2 or len(idx) < 4:
                continue
            node = "body" if o == -1 else "door_" + self.S["doors"][o]["name"] + "{s}"
            self.both(node, tr.get("mat", "chrome"), sweep(P[idx], N[idx], False, prof, smooth=1))

    # ------------------------------------------------ dark inner shell seen through panel gaps
    def _backing(self):
        B, S = self.B, self.S
        lv = -0.030
        lo = (self.xmin, 0, B.bottom.v.min())
        hi = (self.xmax, max(p[1] for p in S["W"]) + 0.12, self.zmax)
        m = extract(B, lo, hi, 0.045, level=lv, proj=2)
        for k, f in self.fields.items():
            for g in f if isinstance(f, list) else [f]:
                _, m = split(m, g(m.V) + (0.012 if k != "glass" else -0.004))
        _, m = split(m, self.arch_field()(m.V))
        for it in S.get("details", []):
            if it.get("back", "x") and len(m.F):
                _, m = split(m, self.shape_field(it["view"], it["poly"], it.get("r", 0.03), it.get("lim"))(m.V) - 0.004)
        if B.open:
            _, m = split(m, self.cockpit_field()(m.V))
        self.add("body", "void", mirror_weld(m))

    def _seals(self):
        """Strips that close the view through shut lines, and the scuttle between bonnet and cabin."""
        B, S = self.B, self.S
        lo = (self.xmin, 0, B.bottom.v.min())
        hi = (self.xmax, max(p[1] for p in S["W"]) + 0.12, self.zmax)
        doors = [d["name"] for d in S.get("doors", [])]
        if doors:
            sk = extract(B, lo, hi, 0.030, level=-0.050, proj=2)
            belt = (lambda x: np.minimum(B.zbelt(x), 0.85)) if hasattr(B, "zbelt") else (lambda x: 0 * x + 0.75)
            sk, _ = split(sk, sk.V[:, 2] - (belt(sk.V[:, 0]) - 0.13))
            sk, _ = split(sk, B.wells(sk.V) + 0.01)
            for n in doors:
                f = self.fields[n]
                ring, _ = split(sk, np.abs(f(sk.V)) - 0.034)
                if len(ring.F):
                    self.both("body", "rubber", join([ring, ring.flip()]))
        if "front_door" in self.fields:
            f = self.fields["front_door"]
            sk = extract(B, lo, hi, 0.024, level=-0.030, proj=2)
            sk, _ = split(sk, np.abs(f(sk.V)) - 0.045)
            _, sk = split(sk, self.dlo_field()(sk.V) - 0.012)
            if len(sk.F):
                sk = mirror_weld(sk)
                self.add("body", "rubber", join([sk, sk.flip()]))
        e = S.get("engine")
        if e and e.get("lid", "hood") == "hood" and "hood" in self.fields:
            c = extract(B, lo, hi, 0.030, level=-0.036, proj=2)
            c, _ = split(c, self.fields["hood"](c.V) - 0.016)
            _, c = split(c, c.V[:, 0] - (e["x1"] - 0.012))
            if len(c.F):
                self.add("body", "underbody", mirror_weld(c))
            # firewall behind the engine, facing forwards
            hw, zf = e.get("hw", 0.60), e.get("floor", 0.30)
            y, z = np.linspace(-hw - 0.05, hw + 0.05, 41), np.linspace(zf, self.zmax, 40)
            Y, Z = np.meshgrid(y, z, indexing="ij")
            V = np.stack([0 * Y.ravel() + e["x1"] - 0.004, Y.ravel(), Z.ravel()], 1)
            i = (np.arange(40)[:, None] * 40 + np.arange(39)[None]).ravel()
            F = np.vstack([np.stack([i, i + 1, i + 40], 1), np.stack([i + 1, i + 41, i + 40], 1)])
            w = Mesh(V, F, np.tile([-1.0, 0, 0], (len(V), 1)))
            a, b, c3 = V[F[0]]
            if np.cross(b - a, c3 - a)[0] > 0:
                w = Mesh(V, F[:, ::-1], w.N)
            w, _ = split(w, B(w.V) + 0.034)
            if len(w.F):
                self.add("body", "trim_black", w)

    def _windscreen(self):
        """Raked screen of an open car, cut from the shape its hood would have."""
        S, B = self.S, self.B
        w = S.get("windshield")
        if not w:
            return
        x0 = S["roof"][0][0]
        m = extract(B.gh, (x0 - 0.05, 0, B.zbelt(x0) - 0.15), (w["x1"] + 0.35, 1.0, w["ztop"] + 0.06), 0.022)
        a = w.get("pillar", 0.03)

        def f(P):
            x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]
            v = smax(B.side_gh(P) + a, z - (w["ztop"] - w.get("droop", 0.05) * y * y), w.get("r", 0.05))
            v = np.maximum(v, x - (w["x1"] + B.kf * y * y + 0.20))
            return smax(v, B.deck_z(x, y) + 0.004 - z, 0.01)

        g, _ = split(m, f(m.V), B.gh)
        g = mirror_weld(g)
        self.add("body", "glass", g)
        self.add("body", "glass", Mesh(g.V - g.N * 0.005, g.F, g.N).flip())
        for idx, closed in border_loops(g, 0.3):
            self.add("body", w.get("frame", "chrome"), sweep(g.V[idx], g.N[idx], closed, round_profile(0.020, 0.022, 4, -0.013), step=0.016, smooth=1.0))

    def cockpit_field(self):
        """Opening in the deck of an open car."""
        sh = Shape2D(round_poly(self.S["cockpit"], 0.12))
        return lambda P: np.maximum(sh(P[:, 0], np.abs(P[:, 1])), 0.55 - P[:, 2])

    # ------------------------------------------------ cabin, engine bay, luggage space
    def _cabin(self):
        from . import interior

        interior.build(self)
