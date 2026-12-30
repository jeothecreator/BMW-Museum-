"""Blender back end: scene assembly, previews, ambient occlusion and GLB export."""
import math
import os

import bpy
import numpy as np

from .geom import join

MATS = {  # preview look: colour, metallic, roughness, extras
    "paint": ((0.55, 0.02, 0.025), 0.0, 0.25, {"Coat Weight": 1.0, "Coat Roughness": 0.03}),
    "glass": ((0.02, 0.025, 0.03), 0.0, 0.02, {"Alpha": 0.42}),
    "glass_in": ((0.02, 0.025, 0.03), 0.0, 0.02, {"Alpha": 0.12}),
    "glass_dark": ((0.01, 0.01, 0.012), 0.0, 0.02, {"Alpha": 0.8}),
    "lens_smoke": ((0.03, 0.03, 0.035), 0.0, 0.02, {"Alpha": 0.35}),
    "lens_clear": ((0.9, 0.95, 1.0), 0.0, 0.02, {"Alpha": 0.14}),
    "lens_red": ((0.5, 0.0, 0.005), 0.0, 0.05, {"Alpha": 0.75}),
    "lens_amber": ((0.9, 0.25, 0.0), 0.0, 0.05, {"Alpha": 0.75}),
    "chrome": ((0.85, 0.86, 0.88), 1.0, 0.08, {}),
    "satin": ((0.6, 0.61, 0.63), 1.0, 0.32, {}),
    "rim": ((0.62, 0.63, 0.65), 1.0, 0.25, {}),
    "disc": ((0.5, 0.5, 0.52), 1.0, 0.3, {}),
    "caliper": ((0.02, 0.10, 0.5), 0.0, 0.3, {}),
    "metal_dark": ((0.12, 0.12, 0.13), 0.9, 0.45, {}),
    "engine": ((0.35, 0.36, 0.38), 0.9, 0.4, {}),
    "trim_black": ((0.012, 0.012, 0.013), 0.0, 0.45, {}),
    "gloss_black": ((0.006, 0.006, 0.007), 0.0, 0.08, {}),
    "cladding": ((0.03, 0.03, 0.032), 0.0, 0.6, {}),
    "grille": ((0.008, 0.008, 0.008), 0.0, 0.5, {}),
    "rubber": ((0.01, 0.01, 0.01), 0.0, 0.7, {}),
    "tyre": ((0.014, 0.014, 0.014), 0.0, 0.8, {}),
    "frit": ((0.004, 0.004, 0.004), 0.0, 0.05, {}),
    "void": ((0.002, 0.002, 0.002), 0.0, 1.0, {}),
    "underbody": ((0.012, 0.012, 0.012), 0.0, 0.8, {}),
    "carbon": ((0.02, 0.02, 0.022), 0.2, 0.25, {"Coat Weight": 1.0}),
    "light_housing": ((0.5, 0.5, 0.52), 0.8, 0.25, {}),
    "light_head": ((1, 1, 1), 0.0, 0.1, {"emit": 2.0}),
    "light_drl": ((1, 1, 1), 0.0, 0.1, {"emit": 3.0}),
    "light_tail": ((1, 0.02, 0.01), 0.0, 0.1, {"emit": 1.0}),
    "light_ind": ((1, 0.4, 0.02), 0.0, 0.1, {"emit": 0.3}),
    "leather": ((0.05, 0.05, 0.052), 0.0, 0.5, {}),
    "leather2": ((0.16, 0.16, 0.17), 0.0, 0.55, {}),
    "dash": ((0.02, 0.02, 0.021), 0.0, 0.6, {}),
    "dash_trim": ((0.35, 0.35, 0.36), 0.9, 0.3, {}),
    "carpet": ((0.02, 0.02, 0.022), 0.0, 0.95, {}),
    "headliner": ((0.3, 0.3, 0.31), 0.0, 0.95, {}),
    "screen": ((0.01, 0.02, 0.04), 0.0, 0.1, {"emit": 0.4}),
    "gauge": ((0.01, 0.01, 0.01), 0.0, 0.2, {}),
    "ambient": ((0.1, 0.4, 1.0), 0.0, 0.3, {"emit": 1.5}),
    "stitch": ((0.4, 0.4, 0.42), 0.0, 0.7, {}),
    "badge_blue": ((0.0, 0.16, 0.55), 0.0, 0.15, {}),
    "badge_white": ((0.85, 0.85, 0.85), 0.0, 0.15, {}),
    "m_blue": ((0.12, 0.5, 0.85), 0.0, 0.3, {}),
    "m_navy": ((0.03, 0.05, 0.25), 0.0, 0.3, {}),
    "m_red": ((0.8, 0.03, 0.04), 0.0, 0.3, {}),
    "light_brake": ((1, 0.01, 0.01), 0.0, 0.1, {"emit": 0.4}),
    "light_rev": ((0.9, 0.9, 0.9), 0.0, 0.1, {"emit": 0.1}),
    "gauge_tick": ((1, 0.35, 0.05), 0.0, 0.3, {"emit": 1.0}),
    "needle": ((1, 0.1, 0.02), 0.0, 0.3, {"emit": 1.0}),
    "leather_wheel": ((0.015, 0.015, 0.016), 0.0, 0.5, {}),
    "wood": ((0.22, 0.08, 0.025), 0.0, 0.25, {"Coat Weight": 1.0}),
    "dash_paint": ((0.55, 0.02, 0.025), 0.0, 0.25, {"Coat Weight": 1.0}),
    "engine_cover": ((0.03, 0.03, 0.032), 0.1, 0.4, {}),
    "coolant": ((0.7, 0.72, 0.74), 0.0, 0.3, {}),
    "m_hv": ((1.0, 0.25, 0.0), 0.0, 0.4, {}),
    "mirror_glass": ((0.8, 0.82, 0.85), 1.0, 0.02, {}),
    "screen_wide": ((0.02, 0.05, 0.1), 0.0, 0.1, {"emit": 0.6}),
    "paint_mirror": ((0.55, 0.02, 0.025), 0.0, 0.25, {"Coat Weight": 1.0}),
    "paint_roof": ((0.55, 0.02, 0.025), 0.0, 0.25, {"Coat Weight": 1.0}),
    "paint_bay": ((0.35, 0.015, 0.018), 0.0, 0.4, {}),
    "strap": ((0.16, 0.07, 0.03), 0.0, 0.6, {}),
    "i_blue": ((0.0, 0.22, 0.75), 0.0, 0.2, {}),
    "plate": ((0.75, 0.75, 0.75), 0.0, 0.4, {}),
}
SINGLE = {"void", "headliner", "carpet"}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    col, met, rough, ex = MATS.get(name, ((0.8, 0, 0.8), 0, 0.5, {}))
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Metallic"].default_value = met
    b.inputs["Roughness"].default_value = rough
    for k, v in ex.items():
        if k == "emit":
            b.inputs["Emission Color"].default_value = (*col, 1)
            b.inputs["Emission Strength"].default_value = v
        else:
            b.inputs[k].default_value = v
    m.use_backface_culling = True
    return m


def to_bl(V):
    return np.stack([-V[:, 1], V[:, 0], V[:, 2]], 1)


def mesh_object(name, m, mat, pivot=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    V = to_bl(m.V - np.asarray(pivot))
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", V.astype(np.float32).ravel())
    F = m.F.astype(np.int32)
    me.loops.add(F.size)
    me.loops.foreach_set("vertex_index", F.ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, F.size, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate(verbose=False)
    if len(me.polygons) == len(F):
        me.normals_split_custom_set_from_vertices(to_bl(m.N).tolist())
    me.materials.append(material(mat))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def assemble(car, open_amt=0.0, hide=()):
    """Create an object per node and material, parented to hinge empties."""
    empties = {}
    for n in car.nodes.values():
        e = bpy.data.objects.new(n.name, None)
        bpy.context.scene.collection.objects.link(e)
        empties[n.name] = e
    for n in car.nodes.values():
        e = empties[n.name]
        base = np.array(n.pivot)
        if n.parent and n.parent in empties:
            e.parent = empties[n.parent]
            base = base - np.array(car.nodes[n.parent].pivot)
        e.location = to_bl(base[None])[0].tolist()
        for k, v in n.extras.items():
            if k == "axis":
                q = to_bl(np.array([v]))[0]
                v = [float(q[0]), float(q[2]), float(-q[1])]  # stored in glTF axes
            e[k] = v
        if open_amt and "angle" in n.extras and "axis" in n.extras:
            ax = to_bl(np.array([n.extras["axis"]]))[0]
            e.rotation_mode = "AXIS_ANGLE"
            e.rotation_axis_angle = [math.radians(n.extras["angle"]) * open_amt, *ax.tolist()]
    groups = {}
    for p in car.parts:
        groups.setdefault((p.node, p.mat), []).append(p.mesh)
    obs = []
    for (node, mat), ms in groups.items():
        if node in hide:
            continue
        ob = mesh_object(f"{node}__{mat}", join(ms), mat, car.nodes[node].pivot)
        ob.parent = empties[node]
        obs.append(ob)
    return empties, obs


def studio(res=(960, 540), samples=24):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 5
    sc.cycles.transparent_max_bounces = 12
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.threads_mode = "AUTO"
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.80, 0.83, 0.87, 1)
    bg.inputs[1].default_value = 0.55

    def area(loc, rot, sx, sy, e):
        l = bpy.data.lights.new("a", "AREA")
        l.shape, l.size, l.size_y, l.energy = "RECTANGLE", sx, sy, e
        o = bpy.data.objects.new("a", l)
        o.location, o.rotation_euler = loc, rot
        sc.collection.objects.link(o)

    area((0, 1.3, 4.6), (0, 0, 0), 1.6, 7, 330)
    area((-5, 0, 2.6), (0, math.radians(-68), 0), 1.2, 6, 170)
    area((5, 2, 2.6), (0, math.radians(68), 0), 1.2, 6, 170)
    me = bpy.data.meshes.new("floor")
    s = 40
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new("floor")
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0.62, 0.63, 0.65, 1)
    b.inputs["Roughness"].default_value = 0.22
    me.materials.append(m)
    sc.collection.objects.link(bpy.data.objects.new("floor", me))


def shoot(path, eye, target, lens=55, ortho=None):
    import mathutils

    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", cam)
    sc.collection.objects.link(o)
    e, t = to_bl(np.array([eye], float))[0], to_bl(np.array([target], float))[0]
    o.location = e
    o.rotation_euler = mathutils.Vector((t - e).tolist()).to_track_quat("-Z", "Y").to_euler()
    cam.lens = lens
    cam.clip_start = 0.02
    if ortho:
        cam.type, cam.ortho_scale = "ORTHO", ortho
    sc.camera = o
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def quiet(fn, *a, **k):
    """Blender prints a line per render tile; send that to /dev/null."""
    fd = os.dup(1)
    nul = os.open(os.devnull, os.O_WRONLY)
    os.dup2(nul, 1)
    try:
        return fn(*a, **k)
    finally:
        os.dup2(fd, 1)
        os.close(nul)
        os.close(fd)
