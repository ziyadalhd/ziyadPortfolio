"""The corridor inside the Experience Station, with its light baked into one picture.

Run: Blender -b --python blender/corridor.py -- [picture size] [samples]
Writes public/space/corridor.glb and blender/preview/corridor.png.
"""

import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402

import kit  # noqa: E402
from kit import block, hose, limb, look_at, material, ring  # noqa: E402

OUT = HERE.parent / "public" / "space"
HALF, LONG, BAY = 1.12, 8.4, 1.05
# Side, distance along the corridor, turn towards the entrance.
SCREENS = [(1, 1.75, 50), (-1, 1.75, 50), (1, 4.2, 46), (-1, 4.2, 46)]
rng = random.Random(11)


def materials():
    return {
        "wall": material("Wall", (0.62, 0.63, 0.64), 0, 0.5),
        "panel": material("Panel", (0.74, 0.75, 0.75), 0, 0.42),
        "grey": material("Grey", (0.3, 0.32, 0.35), 0.1, 0.5),
        "dark": material("Dark", (0.03, 0.035, 0.045), 0.2, 0.5),
        "shell": material("Shell", (0.62, 0.63, 0.64), 0, 0.5),
        "metal": material("Metal", (0.5, 0.52, 0.55), 0.6, 0.4),
        "blue": material("Rail", (0.02, 0.13, 0.5), 0, 0.35, coat=0.4),
        "cloth": material("Cloth", (0.72, 0.7, 0.64), 0, 0.9),
        "light": material("Light", (1, 0.95, 0.88), glow=9),
        "led": material("Led", (0.2, 0.75, 1), glow=6),
        "amber": material("Led amber", (1, 0.45, 0.1), glow=6),
        "orange": material("Tag", (0.8, 0.17, 0.03), 0, 0.45),
    }


def shell(m):
    """The outer box, seen only in the gaps between the panels."""
    middle, length = LONG / 2 - 0.6, LONG + 1.6
    for s in (-1, 1):
        block("Side", (s * (HALF + 0.15), middle, 0), (0.2, length, 1.7), m["shell"])
        block("Flat", (0, middle, s * (HALF + 0.15)), (1.7, length, 0.2), m["shell"])
        for t in (-1, 1):
            turn = (0, s * t * math.pi / 4, 0)
            block("Corner", (s * 0.99, middle, t * 0.99), (0.52, length, 0.1), m["grey"], None, turn, 0.01)


def rail(m, x, y, z, foot=True):
    ends = (y + 0.16, y + BAY - 0.16)
    limb("Rail", (x, ends[0], z), (x, ends[1], z + 0.002), [(0, 0.013), (1, 0.013)], m["blue"], nu=10, nv=1, smooth=0)
    if foot:
        for end in ends:
            block("Foot", (x + math.copysign(0.05, x), end, z), (0.1, 0.025, 0.03), m["metal"], bevel=0.004)


def wall_bay(m, i, s):
    y = i * BAY
    for z, h in ((0.5, 0.62), (-0.14, 0.6), (-0.62, 0.32)):
        skin = m[rng.choice(["panel", "panel", "wall", "cloth"])]
        block("Panel", (s * (HALF + 0.03), y + BAY / 2, z), (0.07, BAY - 0.06, h - 0.03), skin, None, (0, 0, 0), 0.02)
        for _ in range(rng.randint(2, 5)):
            w, k = rng.uniform(0.06, 0.3), rng.uniform(0.04, 0.16)
            at = (s * (HALF - 0.015), y + rng.uniform(0.2, BAY - 0.2), z + rng.uniform(-0.2, 0.2) * h / 0.6)
            block("Detail", at, (0.03, w, k), m[rng.choice(["grey", "dark", "panel", "metal", "cloth"])], bevel=0.008)
        for _ in range(2):
            at = (s * (HALF - 0.035), y + rng.uniform(0.1, 0.95), z + rng.uniform(-0.22, 0.22) * h / 0.6)
            block("Led", at, (0.012, 0.016, 0.016), m[rng.choice(["led", "led", "amber"])], bevel=0.002)
        if rng.random() < 0.5:
            at = (s * (HALF - 0.012), y + rng.uniform(0.2, 0.85), z + 0.2 * h)
            block("Tag", at, (0.02, 0.11, 0.035), m["orange"], bevel=0.003)
    for z in (-0.45,) if i in (1, 2) else (0.2, -0.45):
        rail(m, s * (HALF - 0.1), y, z)
    block("Rib", (s * HALF, y, 0), (0.08, 0.05, 1.7), m["grey"], bevel=0.01)


def bay(m, i):
    y = i * BAY
    for s in (-1, 1):
        wall_bay(m, i, s)
        skin = m["panel" if (i + (s > 0)) % 2 else "wall"]
        block("Cover", (0, y + BAY / 2, s * (HALF + 0.03)), (1.4, BAY - 0.05, 0.07), skin, bevel=0.02)
        block("Rib", (0, y, s * HALF), (1.7, 0.05, 0.08), m["grey"], bevel=0.01)
        block("Lamp", (s * 0.52, y + BAY / 2, HALF - 0.03), (0.13, BAY - 0.3, 0.03), m["light"], bevel=0.01)
    rail(m, -0.5, y, -HALF + 0.1, foot=False)


def round_door(m, y):
    """A wall across the corridor with a round opening."""
    bpy.ops.mesh.primitive_cylinder_add(radius=0.86, depth=0.6, vertices=80, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
    cut = bpy.context.object
    cut.data.materials.append(m["panel"])
    wall = block("End wall", (0, y, 0), (2.7, 0.16, 2.7), m["panel"], bevel=0.01)
    wall.modifiers.clear()
    hole = wall.modifiers.new("Hole", "BOOLEAN")
    hole.object, hole.operation = cut, "DIFFERENCE"
    bpy.context.view_layer.objects.active = wall
    bpy.ops.object.modifier_apply(modifier="Hole")
    bpy.data.objects.remove(cut)
    ring("Hatch", (0, y - 0.1, 0), (0, 1, 0), 0.87, 0.06, m["metal"])
    ring("Hatch light", (0, y - 0.13, 0), (0, 1, 0), 0.95, 0.012, m["led"])


def window(m):
    round_door(m, LONG - 0.2)
    for k in range(6):
        a = k * math.pi / 3 + math.pi / 6
        at = (0.62 * math.cos(a), LONG + 0.05, 0.62 * math.sin(a))
        block("Strut", at, (0.5, 0.07, 0.045), m["grey"], None, (0, -a, 0), 0.01)
    ring("Pane ring", (0, LONG + 0.05, 0), (0, 1, 0), 0.36, 0.035, m["grey"])


def screens(m):
    """Dark frames; the page writes the words on them."""
    for s, y, turn in SCREENS:
        hub = bpy.data.objects.new("Screen", None)
        bpy.context.collection.objects.link(hub)
        hub.location = (s * (0.83 if y < 2 else 0.565), y, 0.06)
        hub.rotation_euler = (math.pi / 2, 0, -s * math.radians(turn))
        block("Case", (0, 0, -0.022), (0.89, 0.585, 0.04), m["dark"], hub, bevel=0.012)
        limb("Arm", (s * 0.82, y + 0.08, 0.06), (s * 1.14, y + 0.25, 0.06), [(0, 0.02), (1, 0.02)], m["metal"], nu=12, nv=1, smooth=0)


def lights():
    def area(at, to, size, power, color):
        lamp = bpy.data.lights.new("Area", "AREA")
        lamp.size, lamp.energy, lamp.color = size, power, color
        obj = bpy.data.objects.new("Area", lamp)
        bpy.context.collection.objects.link(obj)
        obj.location = at
        look_at(obj, to)

    area((0, LONG - 0.4, 0.1), (0, 0, 0), 1.2, 26, (0.45, 0.68, 1))
    area((0, -0.9, 0.9), (0, 3, 0), 0.8, 7, (1, 0.9, 0.78))


def join():
    """One mesh, without the faces nobody can see from inside."""
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.join()
    room = bpy.context.object
    room.name = "Corridor"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for face in room.data.polygons:
        at, out = face.center, face.normal
        reach = math.hypot(at.x, at.z)
        inwards = -(out.x * at.x + out.z * at.z) / max(reach, 0.01)
        along = LONG - 0.4 > at.y > -1
        face.select = out.y > 0.6 or (along and reach > 0.95 and inwards < -0.3)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="FACE")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0008, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    shrink_shell(room)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=0.0008, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    return room


def shrink_shell(room):
    """The hidden shell needs little room in the picture."""
    names = [slot.material.name for slot in room.material_slots]
    layer = room.data.uv_layers.active.data
    for face in room.data.polygons:
        if names[face.material_index] == "Shell":
            for loop in face.loop_indices:
                layer[loop].uv *= 0.15


def use_gpu(scene):
    if "cycles" not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module="cycles")
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "METAL"
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"


def bake(room, size, samples):
    scene = bpy.context.scene
    use_gpu(scene)
    scene.cycles.samples, scene.cycles.max_bounces = samples, 6
    scene.cycles.sample_clamp_indirect = 3
    scene.world = bpy.data.worlds.new("World")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(camera)
    camera.location = (0, -0.72, 0.1)
    look_at(camera, (0, 5, 0.03))
    scene.camera = camera
    picture = bpy.data.images.new("Corridor light", size, size, float_buffer=True)
    for slot in room.material_slots:
        nodes = slot.material.node_tree.nodes
        nodes.active = node = nodes.new("ShaderNodeTexImage")
        node.image = picture
    scene.render.bake.margin = 6
    scene.render.bake.view_from = "ACTIVE_CAMERA"
    bpy.ops.object.bake(type="COMBINED")
    view = scene.view_settings
    view.view_transform, view.look, view.exposure = "AgX", "AgX - Medium High Contrast", -0.95
    scene.render.image_settings.file_format = "PNG"
    (HERE / "preview").mkdir(exist_ok=True)
    picture.save_render(str(HERE / "preview" / "corridor.png"), scene=scene)


def main():
    size, samples = (int(v) for v in (sys.argv[-2:] if "--" in sys.argv[:-2] else (3072, 96)))
    kit.DETAIL = 0.6
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = materials()
    shell(m)
    for i in range(8):
        bay(m, i)
    for s, z in ((-1, 0.93), (1, 0.9)):
        hose("Cable", [(s * 0.93, -0.5, z), (s * 0.8, 2.5, z - 0.16), (s * 0.95, 5, z + 0.05), (s * 0.85, 7.8, z - 0.08)], 0.022, m["dark"], None, 40)
    round_door(m, -1.3)
    window(m)
    screens(m)
    lights()
    room = join()
    bake(room, size, samples)
    bpy.ops.export_scene.gltf(filepath=str(OUT / "corridor.glb"), use_selection=True, export_normals=False, export_materials="NONE", export_animations=False)
    print("DONE", sum(len(p.vertices) - 2 for p in room.data.polygons), "triangles")


main()
