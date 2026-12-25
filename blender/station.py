"""A simplified International Space Station, with an open hatch at the front.

Run: Blender -b --python blender/station.py
Writes public/space/station.glb.
"""

import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

import bpy
from mathutils import Vector
import kit
from kit import block, limb, ring, material, ball
kit.DETAIL = 0.6
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(3)
M = {
    "shell": material("Shell", (0.74, 0.74, 0.72), 0.0, 0.42),
    "soft": material("Soft shell", (0.55, 0.55, 0.54), 0.1, 0.5),
    "metal": material("Truss metal", (0.46, 0.47, 0.5), 0.85, 0.42),
    "dark": material("Dark", (0.03, 0.032, 0.038), 0.3, 0.5),
    "gold": material("Array", (0.30, 0.125, 0.03), 0.55, 0.36),
    "goldline": material("Array line", (0.72, 0.42, 0.14), 0.7, 0.35),
    "white": material("Radiator", (0.86, 0.86, 0.86), 0.0, 0.5),
    "lamp": material("Window", (1.0, 0.72, 0.36), glow=5),
}
def tube(name, a, b, r, mat, n=8): return limb(name, a, b, [(0, r), (1, r)], mat, nu=n, nv=1, smooth=0)
def beam(a, b, r=0.016): tube("Beam", a, b, r, M["metal"], 6)
H = 0.2
def truss(x0, x1, bays):
    step = (x1 - x0) / bays
    for y in (-H, H):
        for z in (-H, H): beam((x0, y, z), (x1, y, z), 0.024)
    for i in range(bays + 1):
        x = x0 + i * step
        for a, b in (((-H, -H), (H, -H)), ((H, -H), (H, H)), ((H, H), (-H, H)), ((-H, H), (-H, -H))): beam((x, *a), (x, *b))
        if i < bays:
            s = 1 if i % 2 else -1
            for z in (-H, H): beam((x, -s * H, z), (x + step, s * H, z))
            for y in (-H, H): beam((x, y, -s * H), (x + step, y, s * H))
            if rng.random() < 0.6: block("Box", (x + step / 2, rng.uniform(-.06, .06), rng.uniform(-.06, .06)), (step * .7, .24, .24), M[rng.choice(["shell", "soft", "white"])], bevel=.02)
truss(-5.5, 5.5, 26)
for s in (-1, 1): ring("Joint", (s * 2.75, 0, 0), (1, 0, 0), 0.27, 0.05, M["metal"])
def wing(x, side):
    out = Vector((0, side * math.cos(.42), side * math.sin(.42)))
    start = out * 0.26
    tube("Mast", (Vector((x, 0, 0)) + start), Vector((x, 0, 0)) + out * 3.75, 0.03, M["metal"])
    turn = (math.atan2(out.z, out.y), 0, 0)
    for half in (-1, 1):
        c = Vector((x + half * 0.33, 0, 0)) + out * 2.08
        block("Blanket", c, (0.55, 3.2, 0.012), M["gold"], None, turn, 0.002)
        for k in range(17):
            block("Row", Vector((x + half * 0.33, 0, 0)) + out * (0.48 + k * 0.2), (0.555, 0.012, 0.018), M["goldline"], None, turn, 0.001)
        for q in (-1, 0, 1):
            block("Col", c + Vector((q * 0.275, 0, 0)), (0.01, 3.2, 0.018), M["goldline"], None, turn, 0.001)
    for d in (0.44, 3.72): block("Bar", Vector((x, 0, 0)) + out * d, (1.24, 0.07, 0.05), M["shell"], None, turn, 0.01)
for x in (-5.15, -3.6, 3.6, 5.15):
    for side in (-1, 1): wing(x, side)
for s in (-1, 1):
    for k in range(3):
        x = s * (1.2 + k * 0.36)
        for j in range(5): block("Radiator", (x, 0.42 + j * 0.38, -0.12 - (j % 2) * 0.03), (0.32, 0.36, 0.02), M["white"], None, (0.08 * (1 if j % 2 else -1), 0, 0), 0.004)
def module(a, b, r, mat="shell", bands=3):
    a, b = Vector(a), Vector(b) + Vector((0, 0, .004)); L = (b - a).length; e = min(.16, .1 / L)
    limb("Module", a, b, [(0, r * .55), (e, r), (e * 1.4, r), (1 - e * 1.4, r), (1 - e, r), (1, r * .55)], M[mat], nu=40, nv=36, smooth=0)
    for i in range(bands): ring("Band", a.lerp(b, (i + 1) / (bands + 1)), (b - a).normalized(), r * 1.005, 0.018, M["soft" if mat == "shell" else "dark"])
    axis = (b - a).normalized(); side = axis.cross(Vector((0, 0, 1))) if abs(axis.z) < .9 else Vector((1, 0, 0))
    for i in range(int(L / .3)):
        for t in (-1, 1):
            if rng.random() < .5: block("Kit", a.lerp(b, rng.uniform(.18, .82)) + (side * t * .5 + Vector((0, 0, rng.choice((-1, 1)) * .87))) * r, (.12, .1, .06), M[rng.choice(["soft", "metal", "white"])], bevel=.01)
    for i in range(2 if L > 1 else 1):
        p = a.lerp(b, .35 + i * .3) + side * r * .99
        ring("Port", p, side, .05, .014, M["metal"]); ball("Glass", p, (.042,) * 3, M["lamp"])
Z = -0.55
def gap(a, b, r=.16): b = (b[0], b[1], b[2] + .004); tube("Tunnel", a, b, r, M["dark"], 16)
module((0, -.75, Z), (0, .15, Z), .25)            # Unity
module((0, -1.75, Z), (0, -.8, Z), .25)           # Destiny
module((0, -2.5, Z), (0, -1.85, Z), .25)          # Harmony
module((.32, -2.2, Z), (1.05, -2.2, Z), .25)      # Columbus
module((-.32, -2.2, Z), (-1.6, -2.2, Z), .25)     # Kibo
block("Porch", (-1.95, -2.2, Z - .12), (.55, .5, .1), M["soft"], bevel=.02)
module((-1.0, -2.2, Z + .25), (-1.0, -2.2, Z + .68), .21, bands=1)
module((0, .25, Z), (0, 1.55, Z), .22, "soft", 4) # Zarya
module((0, 1.65, Z), (0, 2.95, Z), .24, "soft", 4) # Zvezda
module((-.3, -.3, Z), (-1.0, -.3, Z), .24)        # Tranquility
module((.3, -.3, Z), (.95, -.3, Z), .2, bands=2)  # Quest
gap((0, -2.6, Z), (0, 1.7, Z)); gap((-.4, -.3, Z), (.4, -.3, Z)); gap((-.4, -2.2, Z), (.4, -2.2, Z)); gap((0, -.3, Z), (0, 0, -.1), .1)
limb("Cupola", (-.75, -.3, Z - .2), (-.75, -.3, Z - .42), [(0, .2), (.5, .2), (1, .12)], M["shell"], nu=7, nv=4, smooth=0)
for k in range(6):
    a = k * math.pi / 3; block("Pane", (-.75 + .165 * math.cos(a), -.3 + .165 * math.sin(a), Z - .36), (.015, .11, .09), M["lamp"], None, (0, .55, a), .003)
for s in (-1, 1):
    for k in range(4): block("Small array", (s * (.45 + k * .27), 2.3, Z + .02), (.25, .42, .012), M["gold"], bevel=.002)
limb("Hatch sleeve", (0, -2.44, Z), (0, -2.6, Z + .004), [(0, .2), (.3, .2), (1, .19)], M["white"], nu=40, nv=8, smooth=0)
kit.DETAIL = 1.6  # the visitor flies through this ring
ring("Hatch", (0, -2.6, Z), (0, 1, 0), .175, .022, M["metal"])
kit.DETAIL = 0.6
objs = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.convert(target="MESH"); bpy.ops.object.join()
o = bpy.context.object; o.name = "ISS"; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o.data.set_sharp_from_angle(angle=math.radians(32))
sc = bpy.context.scene
if "cycles" not in bpy.context.preferences.addons: bpy.ops.preferences.addon_enable(module="cycles")
sc.render.engine = "CYCLES"; sc.cycles.samples = 64; sc.world = bpy.data.worlds.new("W"); sc.world.light_settings.distance = .5; sc.render.bake.target = "VERTEX_COLORS"
layer = o.data.color_attributes.new("Shade", "BYTE_COLOR", "POINT"); o.data.color_attributes.active_color = layer; o.data.color_attributes.render_color_index = 0
bpy.ops.object.bake(type="AO")
bpy.ops.export_scene.gltf(filepath=str(HERE.parent / "public" / "space" / "station.glb"), use_selection=True, export_apply=True, export_texcoords=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_animations=False)
print("TRIS", sum(len(p.vertices) - 2 for p in o.data.polygons))
