"""Build the models and write them to public/space as GLB files.

Run: Blender -b --python blender/export_web.py -- [astronaut] [station]
"""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "public" / "space"
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

import kit  # noqa: E402
from astronaut import build_astronaut  # noqa: E402
from station import build_rocks, build_station  # noqa: E402


def bake_shading(objects, samples=24):
    """Bake soft contact shadows into vertex colours, so the browser gets them free."""
    scene = bpy.context.scene
    if "cycles" not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module="cycles")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.world = scene.world or bpy.data.worlds.new("World")
    scene.world.light_settings.distance = 0.35
    scene.render.bake.target = "VERTEX_COLORS"
    for obj in objects:
        layer = obj.data.color_attributes.new("Shade", "BYTE_COLOR", "POINT")
        obj.data.color_attributes.active_color = layer
        obj.data.color_attributes.render_color_index = 0
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.bake(type="AO")


def export(name, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(path), use_selection=True, export_apply=True, export_texcoords=False,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_animations=False,
    )
    triangles = sum(len(p.vertices) - 2 for o in objects for p in o.data.polygons)
    print("DONE", name, triangles, "triangles", path.stat().st_size // 1024, "KB")


def main():
    kit.DETAIL = 0.5
    chosen = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    for name, build in (("astronaut", build_astronaut), ("station", build_station), ("rocks", build_rocks)):
        if chosen and name not in chosen:
            continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        objects = list(build().values())
        bake_shading(objects)
        if name == "astronaut":
            bpy.ops.wm.save_as_mainfile(filepath=str(HERE / "astronaut.blend"), compress=True)
        export(name, objects)


main()
