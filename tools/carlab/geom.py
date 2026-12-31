"""Geometry core for the museum's vehicle reconstructions.

Everything here is plain numpy. Bodies are implicit surfaces: a scalar field that is
negative inside the car. Meshes are extracted from the field, then projected back onto
it, and normals come from the field's gradient, so reflections stay clean no matter how
the mesh is cut into panels.

Generator axes: x runs rearwards from the front axle, y to the car's right, z up (metres).
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from scipy.interpolate import Akima1DInterpolator, PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from skimage.measure import marching_cubes

EPS = 1e-9


# ---------------------------------------------------------------- curves
class Curve:
    """Shape-preserving spline through (t, v) points, softened by a Gaussian of `sm` metres."""

    DT = 0.001

    def __init__(self, pts, sm=0.03, ext="hold", fair=False):
        p = np.asarray(sorted(pts, key=lambda q: q[0]), float)
        if len(p) == 1:
            p = np.vstack([p, p + [1.0, 0.0]])
        pad = 0.6 if ext == "hold" else 3.0
        self.t = np.arange(p[0, 0] - pad, p[-1, 0] + pad, self.DT)
        fair = fair and len(p) > 3
        interp = Akima1DInterpolator(p[:, 0], p[:, 1], method="makima") if fair else PchipInterpolator(p[:, 0], p[:, 1])
        t = np.clip(self.t, p[0, 0], p[-1, 0])
        v = interp(t)
        if ext == "lin":
            s0 = (p[1, 1] - p[0, 1]) / (p[1, 0] - p[0, 0])
            s1 = (p[-1, 1] - p[-2, 1]) / (p[-1, 0] - p[-2, 0])
            v = v + np.where(self.t < p[0, 0], (self.t - p[0, 0]) * s0, 0)
            v = v + np.where(self.t > p[-1, 0], (self.t - p[-1, 0]) * s1, 0)
        if sm > 0:
            v = gaussian_filter1d(v, sm / self.DT, mode="nearest")
        self.v = v
        self.g = np.gradient(v, self.DT)

    def __call__(self, t):
        return np.interp(t, self.t, self.v)

    def d(self, t):
        return np.interp(t, self.t, self.g)


def as_curve(c, sm=0.03, ext="hold", fair=False):
    if isinstance(c, Curve):
        return c
    if np.isscalar(c):
        return Curve([(0, c), (1, c)], sm=0)
    return Curve(c, sm=sm, ext=ext, fair=fair)


class Section:
    """Side profile over height. It may change along the car: [(x, [(z, offset), ...]), ...]."""

    def __init__(self, s, sm=0.045):
        many = isinstance(s[0][1], (list, tuple))
        self.x = [q[0] for q in s] if many else [0.0]
        self.c = [Curve(q, sm=sm, fair=True) for q in ([q[1] for q in s] if many else [s])]

    def __call__(self, x, z):
        v = self.c[0](z)
        last = v
        for i in range(1, len(self.c)):
            q = self.c[i](z)
            v = v + smoothstep((x - self.x[i - 1]) / (self.x[i] - self.x[i - 1])) * (q - last)
            last = q
        return v


# ---------------------------------------------------------------- blends
def smax(a, b, r):
    h = np.maximum(r - np.abs(a - b), 0) / np.maximum(r, EPS)
    return np.maximum(a, b) + h * h * h * r / 6


def smin(a, b, r):
    return -smax(-a, -b, r)


def smoothstep(t):
    t = np.clip(t, 0, 1)
    return t * t * t * (t * (6 * t - 15) + 10)


# ---------------------------------------------------------------- 2D shapes
def round_poly(pts, r=0.03, n=7):
    """Polygon with per-corner fillets. pts: (u, v[, radius])."""
    P = [(p[0], p[1], p[2] if len(p) > 2 else r) for p in pts]
    out = []
    m = len(P)
    for i in range(m):
        a, b, c = (np.array(P[(i + k) % m][:2], float) for k in (-1, 0, 1))
        rad = P[i][2]
        la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b)
        d = min(rad, la * 0.49, lc * 0.49)
        if d < 1e-4:
            out.append(b)
            continue
        p0, p2 = b + (a - b) / la * d, b + (c - b) / lc * d
        for t in np.linspace(0, 1, n):
            out.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p2)
    return np.array(out)


def ellipse(cu, cv, ru, rv=None, n=48, power=2.0):
    rv = ru if rv is None else rv
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    return np.stack(
        [cu + ru * np.sign(c) * np.abs(c) ** (2 / power), cv + rv * np.sign(s) * np.abs(s) ** (2 / power)], 1
    )


class Shape2D:
    """Signed distance to a closed 2D polygon (negative inside)."""

    def __init__(self, poly):
        self.p = np.asarray(poly, float)
        self.lo, self.hi = self.p.min(0), self.p.max(0)

    def __call__(self, u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
        shp = u.shape
        q = np.stack([u.ravel(), v.ravel()], 1)
        dx = np.maximum(np.maximum(self.lo[0] - q[:, 0], q[:, 0] - self.hi[0]), 0)
        dy = np.maximum(np.maximum(self.lo[1] - q[:, 1], q[:, 1] - self.hi[1]), 0)
        far = np.hypot(dx, dy)
        out = far + 0.05
        near = np.where(far < 0.08)[0]
        if len(near):
            Q = q[near]
            a = self.p
            b = np.roll(self.p, -1, 0)
            e = b - a
            L2 = np.maximum((e**2).sum(1), 1e-14)
            best = np.full(len(Q), 1e9)
            inside = np.zeros(len(Q), bool)
            for i in range(len(a)):
                w = Q - a[i]
                t = np.clip((w @ e[i]) / L2[i], 0, 1)
                d = w - t[:, None] * e[i]
                best = np.minimum(best, (d**2).sum(1))
                c = (a[i, 1] > Q[:, 1]) != (b[i, 1] > Q[:, 1])
                if c.any():
                    xi = a[i, 0] + (Q[:, 1] - a[i, 1]) / (b[i, 1] - a[i, 1] + EPS) * e[i, 0]
                    inside ^= c & (Q[:, 0] < xi)
            best = np.sqrt(best)
            out[near] = np.where(inside, -best, best)
        return out.reshape(shp)


# ---------------------------------------------------------------- mesh container
@dataclass
class Mesh:
    V: np.ndarray
    F: np.ndarray
    N: np.ndarray | None = None

    def copy(self):
        return Mesh(self.V.copy(), self.F.copy(), None if self.N is None else self.N.copy())

    def compact(self):
        if len(self.F) == 0:
            return Mesh(np.zeros((0, 3)), np.zeros((0, 3), int), np.zeros((0, 3)))
        used, inv = np.unique(self.F, return_inverse=True)
        return Mesh(self.V[used], inv.reshape(-1, 3), None if self.N is None else self.N[used])

    def flip(self):
        return Mesh(self.V.copy(), self.F[:, ::-1].copy(), None if self.N is None else -self.N)

    def mirrored(self):
        s = np.array([1, -1, 1.0])
        return Mesh(self.V * s, self.F[:, ::-1].copy(), None if self.N is None else self.N * s)

    def moved(self, d):
        return Mesh(self.V + np.asarray(d, float), self.F.copy(), None if self.N is None else self.N.copy())

    def scaled(self, s):
        s = np.broadcast_to(np.asarray(s, float), 3)
        N = None
        if self.N is not None:
            N = self.N / s
            N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), EPS)
        F = self.F if np.prod(s) > 0 else self.F[:, ::-1]
        return Mesh(self.V * s, F.copy(), N)

    def rotated(self, axis, ang, about=(0, 0, 0)):
        R = rot(axis, ang)
        a = np.asarray(about, float)
        return Mesh((self.V - a) @ R.T + a, self.F.copy(), None if self.N is None else self.N @ R.T)


def rot(axis, ang):
    axis = np.asarray(axis, float)
    axis = axis / np.linalg.norm(axis)
    K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K


def join(meshes):
    meshes = [m for m in meshes if m is not None and len(m.F)]
    if not meshes:
        return Mesh(np.zeros((0, 3)), np.zeros((0, 3), int), np.zeros((0, 3)))
    V, F, N, o = [], [], [], 0
    for m in meshes:
        if m.N is None:
            m = with_normals(m)
        V.append(m.V)
        F.append(m.F + o)
        N.append(m.N)
        o += len(m.V)
    return Mesh(np.vstack(V), np.vstack(F), np.vstack(N))


def with_normals(m: Mesh, crease=None):
    """Area-weighted smooth normals; with `crease` (degrees) hard edges are split first."""
    a, b, c = (m.V[m.F[:, i]] for i in range(3))
    fn = np.cross(b - a, c - a)
    if crease is None:
        N = np.zeros_like(m.V)
        for i in range(3):
            np.add.at(N, m.F[:, i], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), EPS)
        return Mesh(m.V, m.F, N)
    un = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), EPS)
    key = np.round(m.V, 5)
    _, pid = np.unique(key, axis=0, return_inverse=True)
    pid = pid.ravel()
    corners = pid[m.F].ravel()
    faces = np.repeat(np.arange(len(m.F)), 3)
    order = np.argsort(corners, kind="stable")
    cs, fs = corners[order], faces[order]
    starts = np.r_[0, np.where(np.diff(cs))[0] + 1, len(cs)]
    CN = np.zeros((len(corners), 3))
    cosc = np.cos(np.radians(crease))
    for s, e in zip(starts[:-1], starts[1:]):
        f = fs[s:e]
        w = (un[f] @ un[f].T) > cosc
        CN[order[s:e]] = w.astype(float) @ fn[f]
    CN /= np.maximum(np.linalg.norm(CN, axis=1, keepdims=True), EPS)
    V = m.V[m.F].reshape(-1, 3)
    data = np.round(np.hstack([V, CN]), 4)
    _, idx, inv = np.unique(data, axis=0, return_index=True, return_inverse=True)
    return Mesh(V[idx], inv.reshape(-1, 3), CN[idx])


# ---------------------------------------------------------------- implicit surfaces
def gradient(f, V, h=0.003):
    G = np.zeros_like(V)
    for i in range(3):
        d = np.zeros(3)
        d[i] = h
        G[:, i] = (f(V + d) - f(V - d)) / (2 * h)
    return G


def project(f, V, it=2, level=0.0, limit=0.02):
    for _ in range(it):
        g = gradient(f, V)
        step = ((f(V) - level) / np.maximum((g**2).sum(1), 1e-3))[:, None] * g
        ln = np.linalg.norm(step, axis=1, keepdims=True)
        V = V - step * np.minimum(1, limit / np.maximum(ln, EPS))
    return V


def field_normals(f, V):
    g = gradient(f, V)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), EPS)


def extract(f, lo, hi, step, level=0.0, half=True, proj=2):
    """Marching cubes over a box. With half=True the box starts exactly on y=0."""
    lo, hi = np.array(lo, float), np.array(hi, float)
    if half:
        lo[1] = 0.0
    n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]
    X, Y, Z = np.meshgrid(*ax, indexing="ij")
    P = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
    vals = np.concatenate([f(c) for c in np.array_split(P, max(1, len(P) // 400000))]).reshape(n)
    V, F, _, _ = marching_cubes(vals, level=level, spacing=(step,) * 3)
    V = V + lo
    seam = V[:, 1] < 1e-6 if half else np.zeros(len(V), bool)
    V = project(f, V, proj, level)
    V[seam, 1] = 0
    N = field_normals(f, V)
    if half:
        N[seam, 1] = 0
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), EPS)
    a, b, c = (V[F[:, i]] for i in range(3))
    fn = np.cross(b - a, c - a)
    if ((fn * N[F[:, 0]]).sum(1)).mean() < 0:
        F = F[:, ::-1]
    keep = np.linalg.norm(fn, axis=1) > 1e-10
    keep &= (np.abs(f(V) - level) < 0.012)[F].all(1)  # drop points that never settled on the surface
    return Mesh(V, F[keep], N)


def refine(m: Mesh, f, angle=3.0, shortest=0.0045, passes=2):
    """Divide the triangles where the surface turns quickly, so creases and fillets shade cleanly."""
    c = np.cos(np.radians(angle))
    for _ in range(passes):
        F, V, N = m.F, m.V, m.N
        e = np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1)
        ue, inv = np.unique(e, axis=0, return_inverse=True)
        inv = inv.ravel().reshape(3, -1).T
        a, b = ue[:, 0], ue[:, 1]
        cut = ((N[a] * N[b]).sum(1) < c) & (np.linalg.norm(V[a] - V[b], axis=1) > shortest)
        if not cut.any():
            break
        new = np.full(len(ue), -1)
        new[cut] = len(V) + np.arange(cut.sum())
        nv = (V[a[cut]] + V[b[cut]]) / 2
        seam = np.abs(nv[:, 1]) < 1e-7
        nv = project(f, nv, 2, 0.0, 0.01)
        nv[seam, 1] = 0
        nn = field_normals(f, nv)
        nn[seam, 1] = 0
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), EPS)
        M = new[inv]  # midpoint on edges 01, 12, 20 of every triangle, or -1
        k = (M >= 0).sum(1)
        out = [F[k == 0]]
        T, q = F[k == 3], M[k == 3]
        out += [np.stack([T[:, 0], q[:, 0], q[:, 2]], 1), np.stack([q[:, 0], T[:, 1], q[:, 1]], 1), np.stack([q[:, 2], q[:, 1], T[:, 2]], 1), q]
        for want, pick in ((1, lambda h: h.argmax(1)), (2, lambda h: (~h).argmax(1))):
            i = np.where(k == want)[0]
            if not len(i):
                continue
            j = pick(M[i] >= 0)  # the edge that differs from the other two comes first
            A, B, C = (F[i, (j + d) % 3] for d in range(3))
            ab, bc, ca = (M[i, (j + d) % 3] for d in range(3))
            if want == 1:
                out += [np.stack([A, ab, C], 1), np.stack([ab, B, C], 1)]
            else:
                out += [np.stack([bc, C, ca], 1), np.stack([A, B, bc], 1), np.stack([A, bc, ca], 1)]
        m = Mesh(np.vstack([V, nv]), np.vstack(out), np.vstack([N, nn]))
    return m


def split(m: Mesh, s, f=None, level=0.0):
    """Split a mesh along s=0. Returns (inside s<0, outside s>0); both share the cut line."""
    s = np.where(np.abs(s) < 1e-6, 1e-6, s)
    F, neg = m.F, s < 0
    cnt = neg[F].sum(1)
    inF, outF = [F[cnt == 3]], [F[cnt == 0]]
    mix = F[(cnt == 1) | (cnt == 2)]
    if len(mix) == 0:
        return Mesh(m.V, inF[0], m.N).compact(), Mesh(m.V, outF[0], m.N).compact()
    one_in = neg[mix].sum(1) == 1
    odd = np.where(one_in[:, None], neg[mix], ~neg[mix])
    k = odd.argmax(1)
    r = np.arange(len(mix))
    A, B, C = mix[r, k], mix[r, (k + 1) % 3], mix[r, (k + 2) % 3]
    e = np.sort(np.vstack([np.stack([A, B], 1), np.stack([A, C], 1)]), 1)
    ue, inv = np.unique(e, axis=0, return_inverse=True)
    inv = inv.ravel()
    t = s[ue[:, 0]] / (s[ue[:, 0]] - s[ue[:, 1]])
    nv = m.V[ue[:, 0]] + t[:, None] * (m.V[ue[:, 1]] - m.V[ue[:, 0]])
    nn = None
    if m.N is not None:
        nn = m.N[ue[:, 0]] + t[:, None] * (m.N[ue[:, 1]] - m.N[ue[:, 0]])
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), EPS)
    if f is not None:
        seam = np.abs(nv[:, 1]) < 1e-7
        nv = project(f, nv, 1, level, 0.004)
        nv[seam, 1] = 0
        nn = field_normals(f, nv)
        nn[seam, 1] = 0
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), EPS)
    base = len(m.V)
    AB, AC = base + inv[: len(mix)], base + inv[len(mix):]
    tip = np.stack([A, AB, AC], 1)
    q1, q2 = np.stack([AB, B, C], 1), np.stack([AB, C, AC], 1)
    inF += [tip[one_in], q1[~one_in], q2[~one_in]]
    outF += [tip[~one_in], q1[one_in], q2[one_in]]
    V = np.vstack([m.V, nv])
    N = None if m.N is None else np.vstack([m.N, nn])
    return Mesh(V, np.vstack(inF), N).compact(), Mesh(V, np.vstack(outF), N).compact()


def mirror_weld(m: Mesh):
    """Complete a y>=0 half mesh into a watertight whole across y=0."""
    seam = np.abs(m.V[:, 1]) < 1e-6
    n = len(m.V)
    idx = np.empty(n, int)
    idx[seam] = np.where(seam)[0]
    idx[~seam] = n + np.arange((~seam).sum())
    s = np.array([1, -1, 1.0])
    return Mesh(
        np.vstack([m.V, m.V[~seam] * s]),
        np.vstack([m.F, idx[m.F][:, ::-1]]),
        None if m.N is None else np.vstack([m.N, m.N[~seam] * s]),
    )


# ---------------------------------------------------------------- borders
def border_edges(F, V=None):
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    k = np.sort(e, 1)
    _, inv, cnt = np.unique(k, axis=0, return_inverse=True, return_counts=True)
    return e[cnt[inv.ravel()] == 1]


def border_loops(m: Mesh, min_len=0.05, skip_seam=False):
    e = border_edges(m.F)
    if skip_seam:
        e = e[~((np.abs(m.V[e[:, 0], 1]) < 1e-6) & (np.abs(m.V[e[:, 1], 1]) < 1e-6))]
    nxt = {}
    for a, b in e:
        nxt.setdefault(a, []).append(b)
    has_in = set(e[:, 1].tolist())
    loops = []
    starts = [a for a in nxt if a not in has_in] + list(nxt)
    for st in starts:
        while nxt.get(st):
            path = [st]
            cur = st
            while nxt.get(cur):
                cur = nxt[cur].pop()
                path.append(cur)
                if cur == st:
                    break
            closed = path[0] == path[-1]
            idx = np.array(path[:-1] if closed else path)
            if len(idx) < 3:
                continue
            ln = np.linalg.norm(np.diff(m.V[idx], axis=0), axis=1).sum()
            if ln >= min_len:
                loops.append((idx, closed))
    return loops


def _loop_frame(P, N, closed):
    if closed:
        T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    else:
        T = np.gradient(P, axis=0)
    T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), EPS)
    O = np.cross(T, N)
    O /= np.maximum(np.linalg.norm(O, axis=1, keepdims=True), EPS)
    return T, O


def resample(P, N, closed, step):
    Q = np.vstack([P, P[:1]]) if closed else P
    M = np.vstack([N, N[:1]]) if closed else N
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    keep = np.r_[True, np.diff(d) > 1e-7]
    d, Q, M = d[keep], Q[keep], M[keep]
    n = max(4, int(round(d[-1] / step)))
    t = np.linspace(0, d[-1], n, endpoint=not closed)
    P2 = np.stack([np.interp(t, d, Q[:, i]) for i in range(3)], 1)
    N2 = np.stack([np.interp(t, d, M[:, i]) for i in range(3)], 1)
    N2 /= np.maximum(np.linalg.norm(N2, axis=1, keepdims=True), EPS)
    return P2, N2


def flange(m: Mesh, depth=0.012, bevel=0.002, min_len=0.05, skip_seam=False, select=None):
    """Give a cut panel its folded edge: a small rolled bevel, then a wall going inwards."""
    parts = []
    for idx, closed in border_loops(m, min_len, skip_seam):
        P, N = m.V[idx], m.N[idx]
        if select is not None and not select(P):
            continue
        T, O = _loop_frame(P, N, closed)
        rows = [
            (P, N),
            (P + O * bevel * 0.7 - N * bevel * 0.3, (N + O) / np.sqrt(2)),
            (P + O * bevel - N * bevel, O),
            (P + O * bevel - N * depth, O),
        ]
        parts.append(grid(rows, closed, flip=False))
    return join(parts)


def grid(rows, closed, flip=False, cap=False):
    """Stitch rows of (points, normals) into a strip mesh."""
    n = len(rows[0][0])
    V = np.vstack([r[0] for r in rows])
    N = np.vstack([r[1] for r in rows])
    F = []
    m = n if closed else n - 1
    i = np.arange(m)
    j = (i + 1) % n
    for r in range(len(rows) - 1):
        a, b, c, d = r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i
        F += [np.stack([a, d, c], 1), np.stack([a, c, b], 1)]
    F = np.vstack(F)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (fn * N[F].mean(1)).sum() < 0:
        F = F[:, ::-1]
    if flip:
        F, N = F[:, ::-1], -N
    return Mesh(V, F, N)


def sweep(P, N, closed, profile, step=None, smooth=0):
    """Sweep a closed 2D profile [(across, up), ...] along a path lying on a surface."""
    if step:
        P, N = resample(P, N, closed, step)
    if smooth:
        mode = "wrap" if closed else "nearest"
        P = gaussian_filter1d(P, smooth, axis=0, mode=mode)
        N = gaussian_filter1d(N, smooth, axis=0, mode=mode)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), EPS)
    T, O = _loop_frame(P, N, closed)
    prof = np.asarray(profile, float)
    d = np.roll(prof, -1, 0) - np.roll(prof, 1, 0)
    pn = np.stack([d[:, 1], -d[:, 0]], 1)
    pn /= np.maximum(np.linalg.norm(pn, axis=1, keepdims=True), EPS)
    c = prof - prof.mean(0)
    if (pn * c).sum() < 0:
        pn = -pn
    rows = [(P + O * a + N * b, O * u + N * v) for (a, b), (u, v) in zip(prof, pn)]
    rows.append(rows[0])
    out = grid(rows, closed)
    if not closed:
        caps = []
        for e, sgn in ((0, -1), (-1, 1)):
            ring = np.stack([r[0][e] for r in rows[:-1]])
            cen = ring.mean(0)
            V = np.vstack([ring, cen])
            k = len(ring)
            F = np.stack([np.arange(k), (np.arange(k) + 1) % k, np.full(k, k)], 1)
            nn = T[e] * sgn
            fn = np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])
            if fn @ nn < 0:
                F = F[:, ::-1]
            caps.append(Mesh(V, F, np.tile(nn, (k + 1, 1))))
        out = join([out] + caps)
    return out


def round_profile(w, h, n=3, base=0.0):
    """Rounded rectangle profile, `w` across, from base to base+h."""
    r = min(w, h) * 0.45
    pts = []
    for cx, cy, a0 in ((w / 2 - r, base + h - r, 0), (-w / 2 + r, base + h - r, 90), (-w / 2 + r, base + r, 180), (w / 2 - r, base + r, 270)):
        for a in np.radians(np.linspace(a0, a0 + 90, n)):
            pts.append((cx + r * np.cos(a), cy + r * np.sin(a)))
    return pts


# ---------------------------------------------------------------- primitives
def tube(path, r, n=10, closed=False, up=(0, 0, 1)):
    """Round tube along a 3D polyline using parallel transport."""
    P = np.asarray(path, float)
    R = np.broadcast_to(np.asarray(r, float), len(P)).copy()
    T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)
    T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), EPS)
    u = np.asarray(up, float)
    if abs(u @ T[0]) > 0.95:
        u = np.array([1.0, 0, 0]) if abs(T[0][0]) < 0.9 else np.array([0, 1.0, 0])
    U = np.zeros_like(P)
    u = u - T[0] * (u @ T[0])
    U[0] = u / np.linalg.norm(u)
    for i in range(1, len(P)):
        u = U[i - 1] - T[i] * (U[i - 1] @ T[i])
        U[i] = u / max(np.linalg.norm(u), EPS)
    W = np.cross(T, U)
    rows = []
    for a in np.linspace(0, 2 * np.pi, n + 1):
        d = np.cos(a) * U + np.sin(a) * W
        rows.append((P + d * R[:, None], d))
    out = grid(rows, closed)
    if closed:
        return out
    caps = []
    for e, sgn in ((0, -1), (-1, 1)):
        ring = np.stack([q[0][e] for q in rows[:-1]])
        V = np.vstack([ring, P[e]])
        F = np.stack([np.arange(n), (np.arange(n) + 1) % n, np.full(n, n)], 1)
        nn = T[e] * sgn
        if np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]) @ nn < 0:
            F = F[:, ::-1]
        caps.append(Mesh(V, F, np.tile(nn, (n + 1, 1))))
    return join([out] + caps)


def lathe(profile, n=48, axis="y", crease=35):
    """Revolve (axial, radius) points. Axis 'x', 'y' or 'z'."""
    prof = np.asarray(profile, float)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    k = len(prof)
    c, s = np.cos(a), np.sin(a)
    ax = np.repeat(prof[:, 0], n)
    u = (prof[:, 1][:, None] * c).ravel()
    v = (prof[:, 1][:, None] * s).ravel()
    V = {"x": np.stack([ax, u, v], 1), "y": np.stack([u, ax, v], 1), "z": np.stack([u, v, ax], 1)}[axis]
    i = np.arange(n)
    j = (i + 1) % n
    F = []
    for r in range(k - 1):
        A, B, C, D = r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i
        F += [np.stack([A, B, C], 1), np.stack([A, C, D], 1)]
    F = np.vstack(F)
    ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1)
    m = Mesh(V, F[ar > 1e-12])
    # orient outwards using the profile's own winding
    cen = np.array([0.0, 0, 0])
    cen["xyz".index(axis)] = prof[:, 0].mean()
    m2 = with_normals(m, crease)
    vol = np.einsum("ij,ij->i", m.V[m.F[:, 0]] - cen, np.cross(m.V[m.F[:, 1]] - cen, m.V[m.F[:, 2]] - cen)).sum()
    if vol < 0:
        m2 = m2.flip()
    return m2


def rbox(size, r=0.01, center=(0, 0, 0), n=3):
    """Rounded box."""
    sx, sy, sz = (max(q / 2 - r, 1e-4) for q in size)
    k = n * 2 + 2
    V, F = [], []
    # cube-sphere, pushed out to the box's core corners
    t = np.linspace(-1, 1, k)
    t = np.sign(t) * np.maximum(np.abs(t), 1e-3)
    o = 0
    for ax in range(3):
        for sg in (-1, 1):
            a, b = np.meshgrid(np.tan(t * np.pi / 4), np.tan(t * np.pi / 4), indexing="ij")
            p = np.zeros((k * k, 3))
            p[:, ax] = sg
            p[:, (ax + 1) % 3] = a.ravel()
            p[:, (ax + 2) % 3] = b.ravel()
            V.append(p)
            i, j = np.meshgrid(np.arange(k - 1), np.arange(k - 1), indexing="ij")
            A = (i * k + j).ravel()
            q = np.stack([A, A + k, A + k + 1, A + 1], 1) + o
            if sg < 0:
                q = q[:, ::-1]
            F += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
            o += k * k
    V, F = np.vstack(V), np.vstack(F)
    d = V / np.linalg.norm(V, axis=1, keepdims=True)
    core = np.sign(V) * [sx, sy, sz]
    m = Mesh(core + d * r + np.asarray(center, float), F, d)
    return m


def disc(center, normal, r, n=32, r0=0.0, bulge=0.0):
    normal = np.asarray(normal, float)
    normal = normal / np.linalg.norm(normal)
    u = np.cross(normal, [0, 0, 1.0])
    if np.linalg.norm(u) < 1e-3:
        u = np.array([1.0, 0, 0])
    u /= np.linalg.norm(u)
    v = np.cross(normal, u)
    rings = np.linspace(r0 if r0 > 0 else 1e-4, r, 5 if bulge else 2)
    rows = []
    for q in rings:
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        d = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
        h = bulge * (1 - (q / r) ** 2)
        nn = normal + d * (2 * bulge * q / r**2)
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        rows.append((np.asarray(center) + d * q + normal * h, nn))
    return grid(rows, True)


def torus(center, normal, R, r, n=48, k=10):
    normal = np.asarray(normal, float)
    normal /= np.linalg.norm(normal)
    u = np.cross(normal, [0, 0, 1.0])
    if np.linalg.norm(u) < 1e-3:
        u = np.array([1.0, 0, 0])
    u /= np.linalg.norm(u)
    v = np.cross(normal, u)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    P = np.asarray(center) + (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v) * R
    return tube(P, r, k, closed=True, up=normal)


def extrude(poly, thickness, axis="y", center=0.0, bevel=0.0, seg=None):
    """Extrude a 2D polygon. axis 'y': poly in (x,z); 'x': (y,z); 'z': (x,y)."""
    p = np.asarray(poly, float)
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    if area < 0:
        p = p[::-1]
    tri = triangulate(p)
    n = len(p)
    h = thickness / 2

    def lift(q, w):
        w = np.full(len(q), w)
        return {"y": np.stack([q[:, 0], w, q[:, 1]], 1), "x": np.stack([w, q[:, 0], q[:, 1]], 1), "z": np.stack([q[:, 0], q[:, 1], w], 1)}[axis]

    if bevel > 0:
        e0 = p - np.roll(p, 1, 0)
        e1 = np.roll(p, -1, 0) - p
        n0 = np.stack([e0[:, 1], -e0[:, 0]], 1) / np.maximum(np.linalg.norm(e0, axis=1, keepdims=True), EPS)
        n1 = np.stack([e1[:, 1], -e1[:, 0]], 1) / np.maximum(np.linalg.norm(e1, axis=1, keepdims=True), EPS)
        b = n0 + n1
        b /= np.maximum((b * n0).sum(1, keepdims=True), 0.35)
        inner = p - b * bevel
        rings = [(inner, center - h), (p, center - h + bevel), (p, center + h - bevel), (inner, center + h)]
    else:
        rings = [(p, center - h), (p, center + h)]
    if seg:  # extra rings so long beams can be trimmed to a curved body
        k = len(rings) // 2
        a, b = rings[k - 1][1], rings[k][1]
        m = max(1, int((b - a) / seg))
        rings = rings[:k] + [(p, a + (b - a) * i / m) for i in range(1, m)] + rings[k:]
    V = np.vstack([lift(q, w) for q, w in rings])
    F = []
    i = np.arange(n)
    j = (i + 1) % n
    for r in range(len(rings) - 1):
        F += [np.stack([r * n + i, r * n + j, (r + 1) * n + j], 1), np.stack([r * n + i, (r + 1) * n + j, (r + 1) * n + i], 1)]
    F += [tri[:, ::-1], tri + (len(rings) - 1) * n]
    F = np.vstack(F)
    c = V.mean(0)
    vol = np.einsum("ij,ij->i", V[F[:, 0]] - c, np.cross(V[F[:, 1]] - c, V[F[:, 2]] - c)).sum()
    if vol < 0:
        F = F[:, ::-1]
    return with_normals(Mesh(V, F), 32)


def triangulate(p):
    """Ear clipping for simple counter-clockwise polygons."""
    idx = list(range(len(p)))
    out = []

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    guard = 0
    while len(idx) > 3 and guard < 20000:
        guard += 1
        best = None
        for k in range(len(idx)):
            a, b, c = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            ar = cross(p[a], p[b], p[c])
            if ar <= 1e-14:
                continue
            q = p[[i for i in idx if i not in (a, b, c)]]
            if len(q):
                d1 = (p[b][0] - p[a][0]) * (q[:, 1] - p[a][1]) - (p[b][1] - p[a][1]) * (q[:, 0] - p[a][0])
                d2 = (p[c][0] - p[b][0]) * (q[:, 1] - p[b][1]) - (p[c][1] - p[b][1]) * (q[:, 0] - p[b][0])
                d3 = (p[a][0] - p[c][0]) * (q[:, 1] - p[c][1]) - (p[a][1] - p[c][1]) * (q[:, 0] - p[c][0])
                if ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)).any():
                    continue
            best = k
            break
        if best is None:
            best = 0
        out.append((idx[best - 1], idx[best], idx[(best + 1) % len(idx)]))
        idx.pop(best)
    out.append(tuple(idx))
    return np.array(out)


@dataclass
class Part:
    """A mesh with a material, attached to a named node."""

    node: str
    mat: str
    mesh: Mesh


@dataclass
class Node:
    name: str
    parent: str | None = None
    pivot: tuple = (0.0, 0.0, 0.0)
    extras: dict = field(default_factory=dict)
