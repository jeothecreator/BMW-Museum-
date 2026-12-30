"""python -m halls.bake <out_dir> <room...> [--res=1024] [--spp=64] [--preview] : bake one or more halls."""
import json
import math
import os
import struct
import sys
import time

import bpy
import numpy as np

from . import rooms

ALBEDO = {
    "plaster": (0.83, 0.83, 0.83), "ceiling": (0.86, 0.86, 0.86), "floor": (0.62, 0.625, 0.635), "platform": (0.80, 0.80, 0.81), "graphite": (0.06, 0.065, 0.07),
    "stone": (0.52, 0.53, 0.54), "blue": (0.0, 0.10, 0.36), "red": (0.55, 0.01, 0.02), "navy": (0.02, 0.03, 0.12), "water": (0.10, 0.13, 0.15),
}
GLOW = {"sky": (7.0, 0.05), "portal": (6.0, 3.5), "glow_night": (0.8, 9.0), "glow": (6.0, 6.0), "dusk": (2.4, 0.10)}  # (day, night) radiance


def opt(name, default):
    return type(default)(next((a.split("=")[1] for a in sys.argv if a.startswith(f"--{name}=")), default))


def mat(name, night):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if name in GLOW:
        g = GLOW[name][1 if night else 0]
        b.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
        col = (0.45, 0.62, 1.0, 1) if night and name in ("sky", "dusk") else (1, 0.985, 0.96, 1) if night else (0.97, 0.985, 1.0, 1)
        b.inputs["Emission Color"].default_value = col
        b.inputs["Emission Strength"].default_value = g
    else:
        b.inputs["Base Color"].default_value = (*ALBEDO[name], 1)
        b.inputs["Roughness"].default_value = 0.18 if name in ("floor", "water") else 0.6
    return m


def build(kit, night, uvs):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for m in list(bpy.data.materials):
        bpy.data.materials.remove(m)
    # luminous surfaces neither need a lightmap nor may they shade the sun behind them
    lit = [i for i, c in enumerate(kit.charts) if c.mat in GLOW]
    if lit:
        o = mesh("glow", [kit.charts[i] for i in lit], [uvs[i] for i in lit], night)
        o.visible_shadow = False
    rest = [i for i, c in enumerate(kit.charts) if c.mat not in GLOW]
    ob = mesh("hall", [kit.charts[i] for i in rest], [uvs[i] for i in rest], night)
    add_lights(kit, night)
    return ob


def mesh(name, charts, uvs, night):
    names = sorted({c.mat for c in charts})
    V = np.vstack([c.V for c in charts])
    off = np.cumsum([0] + [len(c.V) for c in charts])
    F = np.vstack([c.F + off[i] for i, c in enumerate(charts)])
    N = np.vstack([c.N for c in charts])
    U = np.vstack(uvs)
    mi = np.concatenate([np.full(len(c.F), names.index(c.mat)) for c in charts])
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", V.astype(np.float32).ravel())
    me.loops.add(F.size)
    me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, F.size, 3, dtype=np.int32))
    for n in names:
        me.materials.append(mat(n, night))
    me.polygons.foreach_set("material_index", mi.astype(np.int32))
    me.update(calc_edges=True)
    lay = me.uv_layers.new(name="lm")
    lay.data.foreach_set("uv", U[F.ravel()].astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(N.tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def add_lights(kit, night):
    import mathutils

    for kind, p, day, nig, col, col_n in kit.lights:
        e = nig if night else day
        if e <= 0:
            continue
        c = col_n if night else col
        if kind == "ring":  # approximated by short area lights around the base, facing outwards
            k = 12
            for i in range(k):
                a = 2 * math.pi * i / k
                l = bpy.data.lights.new("r", "AREA")
                l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", 2 * math.pi * p["r"] / k, p["w"], e / k, c
                o = bpy.data.objects.new("r", l)
                d = mathutils.Vector((math.cos(a), math.sin(a), -0.25))
                o.location = (p["c"][0] + p["r"] * math.cos(a), p["c"][1] + p["r"] * math.sin(a), p["c"][2])
                o.rotation_euler = d.to_track_quat("-Z", "Z").to_euler()
                o.visible_camera = o.visible_glossy = False
                bpy.context.scene.collection.objects.link(o)
            continue
        if kind == "area":
            l = bpy.data.lights.new("a", "AREA")
            l.shape, l.size, l.size_y = "RECTANGLE", p["w"], p["h"]
            n = np.array(p["n"], float)
            t = np.array(p.get("t") or (np.cross(n, (0, 0, 1)) if abs(n[2]) < 0.9 else (1, 0, 0)), float)
            t = t / np.linalg.norm(t)
            y = np.cross(-n, t)  # light looks down -Z, X is the long side
            R = mathutils.Matrix((t.tolist(), y.tolist(), (-n).tolist())).transposed()
            o = bpy.data.objects.new("a", l)
            o.matrix_world = mathutils.Matrix.Translation(p["c"]) @ R.to_4x4()
        elif kind == "disk":
            l = bpy.data.lights.new("d", "AREA")
            l.shape, l.size = "DISK", 2 * p["r"]
            o = bpy.data.objects.new("d", l)
            o.location = p["c"]
            o.rotation_euler = mathutils.Vector(p.get("n", (0, 0, -1))).to_track_quat("-Z", "Y").to_euler()
        elif kind == "spot":
            l = bpy.data.lights.new("s", "SPOT")
            l.spot_size, l.spot_blend, l.shadow_soft_size = math.radians(p["a"]), p["b"], p["s"]
            o = bpy.data.objects.new("s", l)
            o.location = p["p"]
            o.rotation_euler = (mathutils.Vector(p["t"]) - mathutils.Vector(p["p"])).to_track_quat("-Z", "Y").to_euler()
        elif kind == "sun":
            l = bpy.data.lights.new("sun", "SUN")
            l.angle = math.radians(p.get("a", 1.2))
            o = bpy.data.objects.new("sun", l)
            o.rotation_euler = mathutils.Vector(p["d"]).to_track_quat("-Z", "Y").to_euler()
        l.energy, l.color = e, c
        o.visible_camera = o.visible_glossy = False
        bpy.context.scene.collection.objects.link(o)
    w = bpy.data.worlds.get("w") or bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    wd = kit.meta.get("world", ((1, 1, 1), 0.0, (1, 1, 1), 0.0))
    bg.inputs[0].default_value = (*(wd[2] if night else wd[0]), 1)
    bg.inputs[1].default_value = wd[3] if night else wd[1]


def cycles(spp):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.samples, c.max_bounces, c.diffuse_bounces, c.glossy_bounces = spp, 5, 5, 1
    c.use_adaptive_sampling = False
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    sc.render.threads_mode = "FIXED"
    sc.render.threads = opt("threads", 4)
    sc.render.use_persistent_data = False
    return sc


def lightmap(ob, res, spp):
    sc = cycles(spp)
    im = bpy.data.images.new("lm", res, res, float_buffer=True)
    im.colorspace_settings.name = "Linear Rec.709"
    for m in ob.data.materials:
        n = m.node_tree.nodes.new("ShaderNodeTexImage")
        n.image = im
        m.node_tree.nodes.active = n
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    sc.cycles.bake_type = "DIFFUSE"
    b = sc.render.bake
    b.use_pass_direct, b.use_pass_indirect, b.use_pass_color, b.margin, b.margin_type = True, True, False, 4, "EXTEND"
    bpy.ops.object.bake(type="DIFFUSE")
    a = np.empty(res * res * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(res, res, 4)[::-1, :, :3]


def denoise(a, res):
    """Run the baked image through Cycles' own denoiser by filming it as a glowing plane."""
    keep = {o: o.hide_render for o in bpy.data.objects}
    for o in keep:
        o.hide_render = True
    sc = bpy.context.scene
    world, sc.world = sc.world, None
    im = bpy.data.images.new("src", res, res, float_buffer=True)
    im.colorspace_settings.name = "Linear Rec.709"
    px = np.ones((res, res, 4), np.float32)
    px[..., :3] = a[::-1]
    im.pixels.foreach_set(px.ravel())
    im.update()
    m = bpy.data.materials.new("film")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    t, e, out = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeOutputMaterial")
    t.image, t.interpolation = im, "Closest"
    nt.links.new(t.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], out.inputs[0])
    me = bpy.data.meshes.new("film")
    me.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new().data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    me.materials.append(m)
    pl = bpy.data.objects.new("film", me)
    cam = bpy.data.cameras.new("film")
    cam.type, cam.ortho_scale = "ORTHO", 1.0
    co = bpy.data.objects.new("filmcam", cam)
    co.location = (0.5, 0.5, 1)
    for o in (pl, co):
        sc.collection.objects.link(o)
    sc.camera = co
    sc.cycles.samples, sc.cycles.use_denoising = 1, True
    sc.cycles.denoiser, sc.cycles.denoising_input_passes, sc.cycles.denoising_prefilter = "OPENIMAGEDENOISE", "RGB", "NONE"
    sc.cycles.pixel_filter_type = "BOX"
    sc.render.resolution_x = sc.render.resolution_y = res
    out = film(sc, res, res)
    sc.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
    for o in (pl, co):
        bpy.data.objects.remove(o)
    bpy.data.images.remove(im)
    for o, h in keep.items():
        o.hide_render = h
    sc.world = world
    return out


def film(sc, w, h):
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "32"
    f = f"/tmp/film_{os.getpid()}.exr"
    sc.render.filepath = f
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f)
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    os.remove(f)
    return a.reshape(h, w, 4)[::-1, :, :3].copy()


def pano(kit, w, spp, at):
    sc = cycles(spp)
    sc.cycles.use_denoising = True
    cam = bpy.data.cameras.new("p")
    cam.type = "PANO"
    cam.panorama_type = "EQUIRECTANGULAR"
    cam.clip_start = 0.02
    o = bpy.data.objects.new("p", cam)
    sc.collection.objects.link(o)
    o.location = at
    o.rotation_euler = (math.pi / 2, 0, 0)  # centre of the image looks along +y (glTF -z)
    sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y = w, w // 2
    return film(sc, w, w // 2)


def preview(kit, path, spp=12):
    import mathutils

    sc = cycles(spp)
    sc.cycles.use_denoising = True
    cam = bpy.data.cameras.new("v")
    cam.lens = 22
    o = bpy.data.objects.new("v", cam)
    sc.collection.objects.link(o)
    e, t = kit.meta["view"]
    o.location = e
    o.rotation_euler = (mathutils.Vector(t) - mathutils.Vector(e)).to_track_quat("-Z", "Y").to_euler()
    sc.camera = o
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.render.resolution_x, sc.render.resolution_y = opt("w", 480), opt("w", 480) * 9 // 16
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.exposure = opt("ev", 0.0)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def glb(kit, uvs, path):
    blob, views, acc, prims, mats = bytearray(), [], [], [], []
    gl = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1).astype(np.float32)

    def push(a, target, ct, ty, mm=False):
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": a.nbytes, "target": target})
        blob.extend(a.tobytes())
        d = {"bufferView": len(views) - 1, "componentType": ct, "count": a.size if ty == "SCALAR" else len(a), "type": ty}
        if mm:
            d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d)
        return len(acc) - 1

    for name in sorted({c.mat for c in kit.charts}):
        ids = [i for i, c in enumerate(kit.charts) if c.mat == name]
        off = np.cumsum([0] + [len(kit.charts[i].V) for i in ids])
        V = np.vstack([kit.charts[i].V for i in ids])
        N = np.vstack([kit.charts[i].N for i in ids])
        U = np.vstack([uvs[i] for i in ids]).copy()
        U[:, 1] = 1 - U[:, 1]
        F = np.vstack([kit.charts[i].F + off[k] for k, i in enumerate(ids)])
        mats.append({"name": name, "pbrMetallicRoughness": {"baseColorFactor": [0.8, 0.8, 0.8, 1]}})
        prims.append({"attributes": {"POSITION": push(gl(V), 34962, 5126, "VEC3", True), "NORMAL": push(gl(N), 34962, 5126, "VEC3"), "TEXCOORD_0": push(U.astype(np.float32), 34962, 5126, "VEC2")}, "indices": push(F.astype(np.uint32).ravel(), 34963, 5125, "SCALAR"), "material": len(mats) - 1})
    # one node per finish, so the viewer can swap materials by name
    nodes = [{"name": "hall", "children": list(range(1, len(prims) + 1))}] + [{"name": mats[i]["name"], "mesh": i} for i in range(len(prims))]
    J = {"asset": {"version": "2.0", "generator": "BMW Museum halls"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": nodes, "meshes": [{"name": mats[i]["name"], "primitives": [p]} for i, p in enumerate(prims)], "materials": mats, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    js = json.dumps(J, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    blob += b"\0" * (-len(blob) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(blob)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))


def srgb(x):
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - 0.055)


def main():
    from PIL import Image

    from carlab.bl import quiet

    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    res, spp = opt("res", 1024), opt("spp", 32)
    for name in [a for a in sys.argv[2:] if not a.startswith("--")]:
        t = time.time()
        kit = rooms.ROOMS[name]()
        uvs = kit.pack(res)
        print(f"{name}: {sum(len(c.F) for c in kit.charts)} tris, {kit.density:.1f} px/m", flush=True)
        if "--preview" in sys.argv:
            for night in (0, 1):
                quiet(build, kit, night, uvs)
                quiet(preview, kit, f"{out}/{name}_{'night' if night else 'day'}.png")
            print(f"  preview {time.time()-t:.1f}s", flush=True)
            continue
        info = {"id": name, "title": kit.title, "platforms": kit.platforms, **{k: v for k, v in kit.meta.items() if k not in ("world",)}}
        rng = np.random.default_rng(1)
        for night in (0, 1):
            tag = "night" if night else "day"
            ob = quiet(build, kit, night, uvs)
            lm = quiet(lightmap, ob, res, spp)
            mask = lm.max(-1) > 0
            lm = quiet(denoise, lm, res)
            used = lm[mask]
            np.save(f"{out}/{name}.{tag}.npy", lm.astype(np.float16))
            if not night:
                ref = float(np.percentile(used.mean(-1), 80))  # day exposure anchors both
            top = float(np.percentile(used.max(-1), 99.7)) * 1.05
            q = srgb(np.clip(lm / top, 0, 1)) * 255 + rng.uniform(-0.5, 0.5, lm.shape)
            Image.fromarray(np.clip(q + 0.5, 0, 255).astype(np.uint8)).save(f"{out}/{name}.{tag}.webp", quality=97, method=6)
            info[f"scale_{tag}"], info[f"top_{tag}"] = round(top / ref, 4), round(top, 5)
            p0 = kit.meta.get("probe") or (kit.platforms[0]["x"], kit.platforms[0]["y"], 1.15)
            env = quiet(pano, kit, opt("env", 1024), 24, p0) / ref
            enc = np.clip(env / 24.0, 0, 1) ** (1 / 3)
            Image.fromarray((enc * 255 + 0.5).astype(np.uint8)).save(f"{out}/{name}.{tag}.env.webp", quality=96, method=6)
            print(f"  {tag} {time.time()-t:.1f}s  top {top:.2f} ref {ref:.2f}", flush=True)
        glb(kit, uvs, f"{out}/{name}.raw.glb")
        json.dump(info, open(f"{out}/{name}.json", "w"))


if __name__ == "__main__":
    main()
