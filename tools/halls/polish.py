"""Clean baked lightmaps: smooth flat walls, repair chart edges, and write the final images.

    python -m halls.polish <bake dir> <public dir> <room...> [--res=1280]
"""
import json
import os
import shutil
import sys

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import binary_erosion, distance_transform_edt, uniform_filter, uniform_filter1d

from . import rooms


def lin(v):
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)


def box(a, r):
    return uniform_filter(a, 2 * r + 1, mode="constant")


def guided(I, w, r, eps):
    """Self-guided filter over the valid texels: flattens noise, keeps contact shadows and light edges."""
    n = np.maximum(box(w, r), 1e-6)
    m = box(I * w, r) / n
    v = np.maximum(box(I * I * w, r) / n - m * m, 0)
    a = v / (v + (eps * np.maximum(m, 1e-3)) ** 2)
    b = m - a * m
    return (box(a * w, r) / n) * I + box(b * w, r) / n


def closed(c):
    u = c.UV[:, 0]
    a, b = c.V[u < 1e-4], c.V[u > u.max() - 1e-4]
    return len(a) == len(b) and np.abs(a - b).max() < 1e-3


def strips(L, kit, uvs, res):
    """One flat wall cut into many narrow charts: smooth the light across the cuts, in room coordinates."""
    lit, L = L.max(-1) > 0, L.copy()
    groups = {}
    for c, uv in zip(kit.charts, uvs):
        if len(c.V) == 4 and np.ptp(c.N, axis=0).max() < 1e-6 and np.sort(np.ptp(c.V, axis=0))[1] < 0.75:
            groups.setdefault((c.mat, *np.round(c.N[0], 3), round(float(c.N[0] @ c.V[0]), 3)), []).append((c, uv))
    for g in groups.values():
        if len(g) < 8:
            continue
        pts, val, own = [], [], []
        for c, uv in g:
            t = uv * res
            M, *_ = np.linalg.lstsq(np.column_stack([t, np.ones(4)]), c.V, rcond=None)
            X0, Y0 = np.floor(t.min(0)).astype(int) - 3
            X1, Y1 = np.ceil(t.max(0)).astype(int) + 3
            yy, xx = np.mgrid[Y0:Y1, X0:X1]
            f = np.stack([xx + 0.5, yy + 0.5], -1).reshape(-1, 2)
            ok = lit[yy, xx].ravel() & (f > t.min(0) + 0.5).all(1) & (f < t.max(0) - 0.5).all(1)
            P = np.column_stack([f, np.ones(len(f))]) @ M
            pts.append(P[ok])
            val.append(L[yy, xx].reshape(-1, 3)[ok])
            own.append((yy, xx, P))
        if sum(map(len, pts)) < 60:
            continue
        tree, val = cKDTree(np.vstack(pts)), np.vstack(val)
        for yy, xx, P in own:
            d, j = tree.query(P, k=min(400, len(val)))
            w = np.exp(-((d / 0.42) ** 2))[..., None] + 1e-9
            q = val[j]
            m = np.median(q, axis=1, keepdims=True)
            w = w * np.exp(-(((q - m) / (0.35 * m + 1e-4)) ** 2).max(-1, keepdims=True))
            L[yy, xx] = ((q * w).sum(1) / w.sum(1)).reshape(*yy.shape, 3)
    return L


def polish(L, kit, uvs, res):
    out = np.zeros_like(L)
    L = strips(L, kit, uvs, res)
    lit = L.max(-1) > 0
    for c, uv in zip(kit.charts, uvs):
        x0, x1 = uv[:, 0].min() * res, uv[:, 0].max() * res
        y0, y1 = uv[:, 1].min() * res, uv[:, 1].max() * res
        m = 3  # margin written around every chart
        X0, X1, Y0, Y1 = (int(max(v, 0)) for v in (np.floor(x0) - m, np.ceil(x1) + m, np.floor(y0) - m, np.ceil(y1) + m))
        T = L[Y0:Y1, X0:X1]
        if not T.size:
            continue
        yy, xx = np.mgrid[Y0 : Y0 + T.shape[0], X0 : X0 + T.shape[1]] + 0.5
        g = 1.0 if min(x1 - x0, y1 - y0) < 4 else 0.0  # hairline charts cover no texel centre of their own
        inside = lit[Y0:Y1, X0:X1] & (xx > x0 - g) & (xx < x1 + g) & (yy > y0 - g) & (yy < y1 + g)
        thin = min(x1 - x0, y1 - y0)
        k = 4 if thin > 40 else 2 if thin > 16 else 1 if thin > 5 else 0
        hide = getattr(c, "hide", None)
        if hide:  # bridge a covered band of the surface from one side to the other
            v = (yy - y0) / (y1 - y0) if y1 - y0 < x1 - x0 else (xx - x0) / (x1 - x0)
            A = T if y1 - y0 < x1 - x0 else T.transpose(1, 0, 2)
            q = v[:, 0] if y1 - y0 < x1 - x0 else v[0]
            a, b = np.searchsorted(q, hide[0]) - 1, np.searchsorted(q, hide[1])
            lo, hi = (uniform_filter1d(A[j], 25, axis=0, mode="nearest") for j in (a, b))
            for j in range(a + 1, b):
                t = (j - a) / (b - a)
                A[j] = lo * (1 - t) + hi * t
        core = binary_erosion(inside, iterations=k) if k else inside
        if core.sum() < 4:
            core = inside
        if not core.any():
            continue
        i = distance_transform_edt(~core, return_distances=False, return_indices=True)
        T = T[i[0], i[1]]
        if thin <= 24:  # rims and edges: even them out along their length only
            ax = int(x1 - x0 > y1 - y0)
            T = uniform_filter1d(T, 41, axis=ax, mode="nearest")
            if max(x1 - x0, y1 - y0) > 60 and closed(c):  # a ring: carry the light across the place where it is cut
                a, b = (int(np.ceil(x0)) - X0 + 1, int(x1) - X0 - 1) if ax else (int(np.ceil(y0)) - Y0 + 1, int(y1) - Y0 - 1)
                R = np.moveaxis(T, ax, 0)
                R[a:b] = uniform_filter1d(R[a:b], 61, axis=0, mode="wrap")
                R[:a], R[b:] = (R[a] + R[b - 1]) / 2, (R[a] + R[b - 1]) / 2
        else:
            w = core.astype(float)
            for r, eps in ((5, 0.05), (14, 0.035)):
                T = np.stack([guided(T[..., q], w, r, eps) for q in range(3)], -1)
                T = T[i[0], i[1]]
        out[Y0:Y1, X0:X1] = np.where((lit[Y0:Y1, X0:X1] | (out[Y0:Y1, X0:X1].max(-1) == 0))[..., None], T, out[Y0:Y1, X0:X1])
    return out


def main():
    src, dst = sys.argv[1:3]
    for name in [a for a in sys.argv[3:] if not a.startswith("--")]:
        info = json.load(open(f"{src}/{name}.json"))
        kit = uvs = None
        for tag in ("day", "night"):
            s = info[f"scale_{tag}"]
            f = f"{src}/{name}.{tag}.npy"
            im = np.asarray(Image.open(f"{src}/{name}.{tag}.webp").convert("RGB"), np.float64) / 255
            res = im.shape[0]
            if kit is None:
                kit = rooms.ROOMS[name]()
                uvs = kit.pack(res)
            L = lin(im)
            if os.path.exists(f) and f"top_{tag}" in info:  # full precision, when the bake kept it
                L = np.clip(np.load(f).astype(np.float64) / info[f"top_{tag}"], 0, 1)
            L = polish(L[::-1], kit, uvs, res)[::-1]  # charts are packed from the bottom row up
            cap = min(s, 2.4)  # anything brighter is white on screen; spend the 8 bits below that
            info[f"scale_{tag}"] = round(cap, 4)
            q = srgb(L * s / cap) * 255
            Image.fromarray(np.clip(np.round(q), 0, 255).astype(np.uint8)).save(f"{dst}/{name}.{tag}.webp", lossless=True, quality=90, method=6)
            shutil.copy(f"{src}/{name}.{tag}.env.webp", dst)
        json.dump(info, open(f"{dst}/{name}.json", "w"))
        print(name, "polished", {t: os.path.getsize(f"{dst}/{name}.{t}.webp") // 1024 for t in ("day", "night")}, "KB")


if __name__ == "__main__":
    main()
