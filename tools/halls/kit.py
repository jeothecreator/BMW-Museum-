"""A small architecture kit: every surface is one rectangular lightmap chart, so curved walls bake without seams.

Coordinates while modelling: x right, y into the room, z up. Exported glTF is (x, z, -y).
"""
from __future__ import annotations

import numpy as np

TAU = 2 * np.pi
A = lambda *p: np.array(p, float)


class Chart:
    def __init__(self, V, N, F, UV, mat, dens=1.0):
        self.V, self.N, self.F, self.UV, self.mat, self.dens = V, N, F.astype(np.int64), UV, mat, dens
        self.UV = self.UV - self.UV.min(0)
        self.size = np.maximum(self.UV.max(0), 0.02)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Kit:
    def __init__(self, name, title):
        self.name, self.title = name, title
        self.charts: list[Chart] = []
        self.lights = []  # (kind, params, day, night)
        self.platforms = []
        self.meta = {}

    # ------------------------------------------------ surfaces
    def surf(self, fn, nu, nv, mat, to=None, dens=1.0, flip=False):
        """Parametric surface fn(u, v) -> xyz over the unit square."""
        t = np.linspace(0, 1, 65)
        run = np.linalg.norm(np.diff(np.asarray(fn(t, 0 * t)).reshape(3, 65), axis=1), axis=0).sum()
        k = int(np.ceil(run / 24.0))
        if k > 1 and nu % k == 0 or k > 1 and nu >= 64:  # long sweeps become several charts so they pack well
            k = next(q for q in range(k, nu + 1) if nu % q == 0)
            for i in range(k):
                self.surf(lambda u, v, i=i: fn((i + u) / k, v), nu // k, nv, mat, to, dens, flip)
            return
        u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing="ij")
        P = np.asarray(fn(u, v)).reshape(3, nu + 1, nv + 1).transpose(1, 2, 0)
        e = 1e-3
        du = np.asarray(fn(np.minimum(u + e, 1), v)).reshape(3, nu + 1, nv + 1).transpose(1, 2, 0) - np.asarray(fn(np.maximum(u - e, 0), v)).reshape(3, nu + 1, nv + 1).transpose(1, 2, 0)
        dv = np.asarray(fn(u, np.minimum(v + e, 1))).reshape(3, nu + 1, nv + 1).transpose(1, 2, 0) - np.asarray(fn(u, np.maximum(v - e, 0))).reshape(3, nu + 1, nv + 1).transpose(1, 2, 0)
        N = unit(np.cross(du, dv))
        lu = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1)
        lv = np.linalg.norm(np.diff(P, axis=1), axis=2).max(0)
        UV = np.stack(np.meshgrid(np.r_[0, np.cumsum(lu)], np.r_[0, np.cumsum(lv)], indexing="ij"), -1)
        i = np.arange(nu)[:, None] * (nv + 1) + np.arange(nv)[None]
        i = i.ravel()
        F = np.vstack([np.stack([i, i + nv + 1, i + nv + 2], 1), np.stack([i, i + nv + 2, i + 1], 1)])
        V, N = P.reshape(-1, 3), N.reshape(-1, 3)
        if to is not None:
            flip = ((np.asarray(to) - V) * N).sum(1).mean() < 0
        if flip:
            N, F = -N, F[:, ::-1]
        self.charts.append(Chart(V, N, F, UV.reshape(-1, 2), mat, dens))

    def rect(self, p, du, dv, mat, to=None, holes=(), dens=1.0, n=None):
        """Flat rectangle with rectangular holes (u0, v0, u1, v1) in metres."""
        p, du, dv = A(*p), A(*du), A(*dv)
        lu, lv = np.linalg.norm(du), np.linalg.norm(dv)
        us = sorted({0.0, lu, *[min(max(h[0], 0), lu) for h in holes], *[min(max(h[2], 0), lu) for h in holes]})
        vs = sorted({0.0, lv, *[min(max(h[1], 0), lv) for h in holes], *[min(max(h[3], 0), lv) for h in holes]})
        g = np.array([[a, b] for a in us for b in vs])
        V = p + g[:, :1] * du / lu + g[:, 1:] * dv / lv
        nm = unit(np.cross(du, dv))
        F = []
        m = len(vs)
        for i in range(len(us) - 1):
            for j in range(m - 1):
                c = ((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)
                if any(h[0] < c[0] < h[2] and h[1] < c[1] < h[3] for h in holes):
                    continue
                a, b, d, e = i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1
                F += [(a, b, d), (a, d, e)]
        F = np.array(F)
        if n is not None:
            flip = nm @ A(*n) < 0
        else:
            flip = to is not None and nm @ (A(*to) - (p + du / 2 + dv / 2)) < 0
        if flip:
            nm, F = -nm, F[:, ::-1]
        self.charts.append(Chart(V, np.tile(nm, (len(V), 1)), F, g, mat, dens))
        return nm

    def wall(self, p, du, dv, mat, to, holes=(), depth=0.35, reveal="plaster", dens=1.0):
        """Wall with thickness showing in its openings."""
        n = self.rect(p, du, dv, mat, to, holes, dens)
        p, u, v = A(*p), unit(A(*du)), unit(A(*dv))
        for h in holes:
            c = [p + u * a + v * b for a, b in ((h[0], h[1]), (h[2], h[1]), (h[2], h[3]), (h[0], h[3]))]
            mid = p + u * (h[0] + h[2]) / 2 + v * (h[1] + h[3]) / 2 - n * depth / 2
            for i in range(4):
                a, b = c[i], c[(i + 1) % 4]
                if i == 0 and abs(a[2]) < 1e-3 and abs(b[2]) < 1e-3:
                    continue
                self.rect(a, b - a, -n * depth, reveal, to=mid)

    def box(self, c, s, mat, rot=0.0, top=None, skip="b", dens=1.0, tilt=None):
        """Axis box centred at c; `rot` turns it about z. skip: any of b t f k l r (f = -y, k = +y)."""
        c, s = A(*c), A(*s) / 2
        R = np.array([[np.cos(rot), -np.sin(rot), 0], [np.sin(rot), np.cos(rot), 0], [0, 0, 1]])
        if tilt is not None:
            R = tilt @ R
        ax = {"t": (0, 1, 2, 1), "b": (0, 1, 2, -1), "f": (0, 2, 1, -1), "k": (0, 2, 1, 1), "l": (1, 2, 0, -1), "r": (1, 2, 0, 1)}
        for k, (a, b, n, sg) in ax.items():
            if k in skip:
                continue
            e = np.eye(3)
            p = -e[a] * s[a] - e[b] * s[b] + e[n] * s[n] * sg
            self.rect(c + R @ p, R @ (e[a] * 2 * s[a]), R @ (e[b] * 2 * s[b]), (top or mat) if k == "t" else mat, n=R @ (e[n] * sg), dens=dens)

    def cyl(self, c, r, h, mat, inward=False, seg=64, a0=0.0, a1=TAU, r2=None, dens=1.0, nv=1):
        r2 = r if r2 is None else r2
        self.surf(lambda u, v: (c[0] + (r + (r2 - r) * v) * np.cos(a0 + (a1 - a0) * u), c[1] + (r + (r2 - r) * v) * np.sin(a0 + (a1 - a0) * u), c[2] + h * v), seg, nv, mat, dens=dens, flip=inward)

    def disc(self, c, r, mat, r0=0.0, up=True, seg=72, a0=0.0, a1=TAU, dens=1.0):
        t = np.linspace(a0, a1, seg + 1)
        o = np.stack([np.cos(t), np.sin(t)], 1)
        if r0 > 0:
            q = np.vstack([o * r0, o * r])
            i = np.arange(seg)
            F = np.vstack([np.stack([i, i + seg + 1, i + seg + 2], 1), np.stack([i, i + seg + 2, i + 1], 1)])
        else:
            q = np.vstack([[0, 0], o * r])
            i = np.arange(1, seg + 1)
            F = np.stack([0 * i, i, i + 1], 1)
        V = np.column_stack([q + A(c[0], c[1]), np.full(len(q), c[2])])
        n = 1.0 if up else -1.0
        self.charts.append(Chart(V, np.tile([0, 0, n], (len(V), 1)), F if up else F[:, ::-1], q, mat, dens))

    def poly(self, pts, mat, n, dens=1.0):
        """Flat convex polygon in space."""
        P = np.array(pts, float)
        n = unit(A(*n))
        a = unit(P[1] - P[0])
        b = np.cross(n, a)
        F = np.array([[0, i, i + 1] for i in range(1, len(P) - 1)])
        if np.cross(P[1] - P[0], P[2] - P[0]) @ n < 0:
            F = F[:, ::-1]
        self.charts.append(Chart(P, np.tile(n, (len(P), 1)), F, np.stack([P @ a, P @ b], 1), mat, dens))

    def tube(self, pts, r, mat, seg=10, closed=False):
        """Round bar through points."""
        P = np.array(pts, float)
        T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0))
        up = np.where(np.abs(T[:, 2:]) > 0.9, [[1.0, 0, 0]], [[0, 0, 1.0]])
        S = unit(np.cross(T, up))
        U = np.cross(S, T)
        if closed:
            P, S, U = (np.vstack([q, q[:1]]) for q in (P, S, U))
        a = np.linspace(0, TAU, seg + 1)
        n = len(P)
        N = S[:, None] * np.cos(a)[None, :, None] + U[:, None] * np.sin(a)[None, :, None]
        V = P[:, None] + N * r
        ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        UV = np.stack(np.meshgrid(ln, a * r, indexing="ij"), -1)
        i = (np.arange(n - 1)[:, None] * (seg + 1) + np.arange(seg)[None]).ravel()
        F = np.vstack([np.stack([i, i + seg + 1, i + seg + 2], 1), np.stack([i, i + seg + 2, i + 1], 1)])
        V, N = V.reshape(-1, 3), N.reshape(-1, 3)
        fn = np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])
        if fn @ N[F[0, 0]] < 0:
            F = F[:, ::-1]
        self.charts.append(Chart(V, N, F, UV.reshape(-1, 2), mat, 0.5))

    # ------------------------------------------------ museum furniture
    def platform(self, x, y, r=3.05, h=0.20, turn=0.0, mat="platform"):
        """Round plinth that floats on a recessed, lit base."""
        z0, b = 0.055, 0.02
        self.cyl((x, y, 0), r - 0.16, z0, "glow_night", seg=96, dens=0.6)
        self.disc((x, y, z0), r, "platform", r0=r - 0.2, up=False, seg=96, dens=0.6)
        self.cyl((x, y, z0), r, h - z0 - b, mat, seg=96)
        self.surf(lambda u, v: (x + (r - b + b * np.cos(v * np.pi / 2)) * np.cos(TAU * u), y + (r - b + b * np.cos(v * np.pi / 2)) * np.sin(TAU * u), h - b + b * np.sin(v * np.pi / 2)), 96, 3, mat, dens=0.6)
        self.disc((x, y, h), r - b, mat, seg=96, dens=1.6)
        self.platforms.append(dict(x=x, y=y, r=r, h=h, turn=turn))
        self.light("ring", dict(c=(x, y, 0.03), r=r - 0.10, w=0.05), 0.0, 26.0)

    def bench(self, x, y, w=2.4, rot=0.0):
        self.box((x, y, 0.43), (w, 0.46, 0.07), "platform", rot, skip="")
        for s in (-1, 1):
            self.box((x + s * (w / 2 - 0.35) * np.cos(rot), y + s * (w / 2 - 0.35) * np.sin(rot), 0.20), (0.06, 0.40, 0.40), "graphite", rot, skip="bt")

    def door(self, x, y, face, w=3.2, h=4.4, label=True):
        """A doorway of light leading to the next hall; `face` is the direction it looks back into the room."""
        n = unit(A(*face, 0))
        t = np.array([-n[1], n[0], 0])
        c = A(x, y, 0)
        self.rect(c - t * w / 2 - n * 0.62, t * w, (0, 0, h), "portal", n=n, dens=0.3)
        self.meta.setdefault("doors", []).append(dict(x=x, y=y, face=[float(n[0]), float(n[1])], w=w, h=h))
        self.light("area", dict(c=(c - n * 0.5 + A(0, 0, h / 2)).tolist(), n=n.tolist(), w=w * 0.95, h=h * 0.95), w * h * 6.0, w * h * 3.2)

    # ------------------------------------------------ lights: day and night strengths in watts
    def light(self, kind, params, day, night, col=(1, 1, 1), col_n=None):
        self.lights.append((kind, params, day, night, col, col_n or col))

    def skylight(self, c, w, h, day=None, night=0.0, mat="sky", n=(0, 0, -1), gap=0.0):
        """Luminous ceiling panel plus the light it gives."""
        c, n = A(*c), unit(A(*n))
        t = unit(np.cross(n, [0, 1, 0])) if abs(n[1]) < 0.9 else A(1, 0, 0)
        b = np.cross(n, t)
        self.rect(c - t * w / 2 - b * h / 2, t * w, b * h, mat, n=n, dens=0.1)
        day = w * h * 22 if day is None else day
        self.light("area", dict(c=(c + n * (0.03 + gap)).tolist(), n=n.tolist(), w=w, h=h, t=t.tolist()), day, night, col_n=(0.72, 0.82, 1.0) if mat == "sky" else None)

    def line(self, p, q, w=0.06, day=0.0, night=None, n=(0, 0, -1), mat="glow_night", col=(1, 0.97, 0.93)):
        """Linear luminaire."""
        p, q, n = A(*p), A(*q), unit(A(*n))
        t = unit(q - p)
        s = np.cross(n, t)
        ln = np.linalg.norm(q - p)
        self.rect(p - s * w / 2, q - p, s * w, mat, n=n, dens=0.1)
        self.light("area", dict(c=((p + q) / 2 + n * 0.02).tolist(), n=n.tolist(), w=ln, h=w, t=t.tolist()), day, ln * 14 if night is None else night, col)

    def spot(self, p, target, day=0.0, night=260.0, angle=46, blend=0.7, size=0.12):
        self.light("spot", dict(p=p, t=target, a=angle, b=blend, s=size), day, night, (1, 0.97, 0.93))

    # ------------------------------------------------ packing
    def pack(self, res, pad=3):
        """Shelf-pack all charts at one density; returns UV per chart in 0..1."""
        S = np.array([c.size * c.dens for c in self.charts])
        rot = S[:, 1] > S[:, 0]
        Q = np.where(rot[:, None], S[:, ::-1], S)
        lo, hi = 1.0, 400.0
        order = np.argsort(-Q[:, 1])

        def place(k):
            W = np.ceil(Q * k) + 2 * pad
            if W[:, 0].max() > res:
                return None
            pos, x, y, hgt = np.zeros((len(Q), 2)), 0, 0, 0
            for i in order:
                if x + W[i, 0] > res:
                    x, y, hgt = 0, y + hgt, 0
                pos[i] = x, y
                x += W[i, 0]
                hgt = max(hgt, W[i, 1])
            return pos if y + hgt <= res else None

        for _ in range(30):
            mid = (lo * hi) ** 0.5
            lo, hi = (mid, hi) if place(mid) is not None else (lo, mid)
        pos = place(lo)
        out = []
        for i, c in enumerate(self.charts):
            uv = c.UV * c.dens * lo
            if rot[i]:
                uv = uv[:, ::-1]
            out.append((uv + pos[i] + pad + 0.5) / res)
        self.density = lo
        return out
