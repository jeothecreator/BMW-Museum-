"""python -m carlab.export <out_dir> <car|lib> ... : write raw GLBs with baked occlusion."""
import importlib
import json
import os
import struct
import sys
import time

import numpy as np

from . import parts
from .body import Car
from .geom import Node, Part, join

SEE_THROUGH = {"glass", "glass_in", "glass_dark", "lens_clear", "lens_red", "lens_amber", "lens_smoke", "mirror_glass"}
NO_AO = SEE_THROUGH | {"chrome", "gauge_tick", "needle", "ambient", "screen", "screen_wide", "void", "light_head", "light_drl", "light_tail", "light_brake", "light_ind", "light_rev", "light_fog"}


# lacquer shows every blotch: thin trim casts no baked shadow on it, and the shade is evened out
PAINT = ("paint", "carbon", "gloss_black", "cladding", "i_")
THIN = ("chrome", "satin", "trim_black", "badge", "plate", "m_", "light_", "i_", "grille")


def even(m, a, n=14):
    """Average a value over the neighbours of each corner, n times."""
    from scipy.sparse import coo_matrix

    e = np.vstack([m.F[:, [0, 1]], m.F[:, [1, 2]], m.F[:, [2, 0]]])
    k = len(m.V)
    A = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(k, k)).tocsr()
    d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    for _ in range(n):
        a = 0.35 * a + 0.65 * (A @ a) / d
    return a


def gl(V):
    return np.stack([-V[:, 1], V[:, 2], -V[:, 0]], 1)


class Occluder:
    def __init__(self, meshes, floor=True):
        from embreex import rtcore_scene as rtcs
        from embreex.mesh_construction import TriangleMesh

        m = join(meshes)
        V, F = m.V, m.F
        if floor:
            s = 20.0
            V = np.vstack([V, [[-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0]]])
            n = len(V) - 4
            F = np.vstack([F, [[n, n + 1, n + 2], [n, n + 2, n + 3]]])
        self.scene = rtcs.EmbreeScene()
        self.mesh = TriangleMesh(self.scene, V[F].astype(np.float32))

    def ao(self, P, N, rays=40, dist=0.7, seed=1):
        rng = np.random.default_rng(seed)
        out = np.zeros(len(P))
        a = np.where(np.abs(N[:, 2:3]) < 0.9, [[0, 0, 1.0]], [[1.0, 0, 0]])
        T = np.cross(N, a)
        T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
        B = np.cross(N, T)
        ga = np.pi * (3 - np.sqrt(5))
        O = (P + N * 0.0025).astype(np.float32)
        phase = rng.random(len(P)) * 2 * np.pi
        for i in range(rays):
            u = (i + 0.5) / rays
            r, h = np.sqrt(u), np.sqrt(1 - u)
            t = i * ga + phase
            D = T * (r * np.cos(t))[:, None] + B * (r * np.sin(t))[:, None] + N * h
            res = self.scene.run(O, D.astype(np.float32), dists=np.full(len(P), dist, np.float32), query="DISTANCE")
            d = np.asarray(res)
            hit = d < dist * 0.999
            out += np.where(hit, np.clip(d / dist, 0, 1) ** 0.7, 1.0)
        return out / rays


def write_glb(path, nodes, parts_, extras=None, colors=None):
    """Minimal GLB writer: one mesh per node, one primitive per material."""
    mats, mat_ix = [], {}
    blob, views, acc, meshes = bytearray(), [], [], []

    def push(arr, target, ctype, typ, mm=False):
        b = arr.tobytes()
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(b), "target": target})
        blob.extend(b)
        a = {"bufferView": len(views) - 1, "componentType": ctype, "count": len(arr), "type": typ}
        if typ == "SCALAR":
            a["count"] = arr.size
        if mm:
            a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
        acc.append(a)
        return len(acc) - 1

    by_node = {}
    for i, p in enumerate(parts_):
        by_node.setdefault(p.node, {}).setdefault(p.mat, []).append(i)
    jn, index = [], {}
    names = list(nodes)
    for k, nm in enumerate(names):
        index[nm] = k
    for nm in names:
        n = nodes[nm]
        piv = np.array(n.pivot)
        base = piv - (np.array(nodes[n.parent].pivot) if n.parent else 0)
        e = dict(n.extras)
        if "axis" in e:
            e["axis"] = gl(np.array([e["axis"]], float))[0].round(5).tolist()
        d = {"name": nm, "translation": gl(base[None])[0].round(6).tolist()}
        if e:
            d["extras"] = e
        ch = [index[c] for c in names if nodes[c].parent == nm]
        if ch:
            d["children"] = ch
        if nm in by_node:
            prims = []
            for mat, ids in by_node[nm].items():
                m = join([parts_[i].mesh for i in ids])
                V = gl(m.V - piv).astype(np.float32)
                N = gl(m.N)
                N = (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)).astype(np.float32)
                if mat not in mat_ix:
                    mat_ix[mat] = len(mats)
                    mats.append({"name": mat, "pbrMetallicRoughness": {"baseColorFactor": [0.8, 0.8, 0.8, 1]}})
                at = {"POSITION": push(V, 34962, 5126, "VEC3", True), "NORMAL": push(N, 34962, 5126, "VEC3")}
                if colors is not None:
                    c = np.concatenate([colors[i] for i in ids])
                    C = np.repeat((np.clip(c, 0, 1) * 255).astype(np.uint8)[:, None], 4, 1)
                    C[:, 3] = 255
                    k = push(C, 34962, 5121, "VEC4")
                    acc[k]["normalized"] = True
                    at["COLOR_0"] = k
                prims.append({"attributes": at, "indices": push(m.F.astype(np.uint32).ravel(), 34963, 5125, "SCALAR"), "material": mat_ix[mat]})
            meshes.append({"name": nm, "primitives": prims})
            d["mesh"] = len(meshes) - 1
        jn.append(d)
    roots = [index[n] for n in names if nodes[n].parent is None]
    J = {"asset": {"version": "2.0", "generator": "BMW Museum carlab", "extras": extras or {}}, "scene": 0, "scenes": [{"nodes": roots}], "nodes": jn, "meshes": meshes, "materials": mats, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    js = json.dumps(J, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    blob += b"\0" * (-len(blob) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(blob)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))


def shadow(occ, S, path, res=0.02, pad=0.7):
    """Contact shadow seen by the floor, saved as an alpha image covering the car plus `pad`."""
    from PIL import Image
    from scipy.ndimage import gaussian_filter

    x0, x1, hw = S["bounds"][0] - pad, S["bounds"][1] + pad, S["bounds"][2] + pad
    xs, ys = np.arange(x0, x1, res), np.arange(-hw, hw, res)
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    P = np.stack([X.ravel(), Y.ravel(), 0 * X.ravel()], 1)
    a = occ.ao(P, np.tile([0, 0, 1.0], (len(P), 1)), 64, 1.6).reshape(X.shape)
    d = gaussian_filter(1 - a, 1.2)
    e = np.minimum(np.minimum(xs - x0, x1 - xs)[:, None], np.minimum(ys + hw, hw - ys)[None]) / (pad * 0.8)
    d = np.clip(d * 1.08 - 0.02, 0, 1) * np.clip(e, 0, 1) ** 0.6
    img = (np.clip(d, 0, 1) * 255).astype(np.uint8)  # rows: front to rear, columns: right (-y) to left
    Image.fromarray(img[:, ::-1], "L").save(path, quality=82, method=6)
    return [round(float(v), 3) for v in (x0, x1, hw)]


def props(car):
    """Occluders for the parts the viewer adds at run time."""
    c2 = []
    for n in car.nodes.values():
        if n.extras.get("kind") == "seat":
            c2 += [m.scaled((1, 1, n.extras.get("scale", 1))).moved(n.pivot) for _, m in parts.seat(n.extras["style"])[:4]]
    return c2


def export_car(name, out):
    t = time.time()
    S = importlib.import_module(f"carlab.cars.{name}").SPEC
    car = Car(S).build()
    solid = [p.mesh for p in car.parts if p.mat not in SEE_THROUGH and not (car.nodes[p.node].extras.get("kind") == "option")]
    wh = car.S["wheels"]
    for ax, x in (("F", 0.0), ("R", car.B.L)):  # closed wheel discs stand in for rims
        for sg in (-1, 1):
            solid.append(parts.disc((x, sg * wh["y" + ax], wh["r" + ax]), (0, sg, 0), wh.get("rim" + ax, wh.get("rim")), 24))
    occ = Occluder(solid + props(car))
    bare = Occluder([p.mesh for p in car.parts if p.mat not in SEE_THROUGH and not p.mat.startswith(THIN) and car.nodes[p.node].extras.get("kind") != "option"] + solid[-4:] + props(car))
    cols = []
    for p in car.parts:
        if p.mat in NO_AO:
            cols.append(np.ones(len(p.mesh.V)))
            continue
        k = car.nodes[p.node].extras.get("kind")
        lac = p.mat.startswith(PAINT)
        a = (bare if lac else occ).ao(p.mesh.V, p.mesh.N, 40 if lac else 28, 0.55)
        if lac:
            a = even(p.mesh, a)
        lo = 0.30 if k in ("door", "hood", "trunk") else 0.12
        cols.append(lo + (1 - lo) * np.clip(a, 0, 1) ** 1.15)
    b = join([p.mesh for p in car.parts if p.node.startswith(("body", "door", "hood", "trunk", "front"))]).V
    S["bounds"] = (float(b[:, 0].min()), float(b[:, 0].max()), float(np.abs(b[:, 1]).max()))
    sb = shadow(occ, S, f"{out}/{S['id']}.shadow.webp")
    c = S.get("cabin", {})
    ex = {
        "id": S["id"], "wheelbase": S["L"], "bounds": [round(v, 4) for v in S["bounds"]], "height": round(float(b[:, 2].max()), 4), "shadow": sb,
        "license": "Original geometry made for this museum; not manufacturer data",
    }
    if c:
        eye = [c["seat_x"] + 0.10, -c["seat_y"], c.get("floor", 0.21) + c.get("eye", 0.90)]
        ex["eye"] = gl(np.array([eye]))[0].round(4).tolist()
        ex["eye_r"] = gl(np.array([[c["seat_x"] + 0.10, c["seat_y"], eye[2]]]))[0].round(4).tolist()
        ex["dash"] = gl(np.array([[c["dash_x"], -c["seat_y"] * 0.4, c["dash_z"] - 0.10]]))[0].round(4).tolist()
    write_glb(f"{out}/{S['id']}.raw.glb", car.nodes, car.parts, ex, cols)
    print(f"{S['id']}: {sum(len(p.mesh.F) for p in car.parts)} tris, {time.time()-t:.1f}s", flush=True)


def export_lib(kind, out):
    make = {"rims": (parts.RIMS, parts.rim), "seats": (list(parts.SEATS), parts.seat), "steering": (parts.STEERING, parts.steering)}[kind]
    nodes, ps, cols = {}, [], []
    for st in make[0]:
        nodes[st] = Node(st)
        ms = make[1](st)
        occ = Occluder([m for _, m in ms], False)
        for mat, m in ms:
            ps.append(Part(st, mat, m))
            cols.append(np.ones(len(m.V)) if mat in NO_AO else 0.25 + 0.75 * occ.ao(m.V, m.N, 24, 0.35 if kind == "rims" else 0.2))
    write_glb(f"{out}/{kind}.raw.glb", nodes, ps, {"library": kind}, cols)
    print(f"{kind}: {sum(len(p.mesh.F) for p in ps)} tris", flush=True)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:]:
        (export_lib if n in ("rims", "seats", "steering") else export_car)(n, out)
