"""Render the astronaut's helmet for the menu button.

Run: Blender -b --python blender/helmet.py
"""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from astronaut import build_astronaut  # noqa: E402
from kit import look_at  # noqa: E402


def lamp(spot, color, power, size, target):
    data = bpy.data.lights.new("Lamp", "AREA")
    data.color, data.energy, data.size = color, power, size
    item = bpy.data.objects.new("Lamp", data)
    bpy.context.collection.objects.link(item)
    item.location = spot
    look_at(item, target)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = build_astronaut()
    for name, part in parts.items():
        part.hide_render = name != "Head"
    head = parts["Head"]
    corners = [head.matrix_world @ Vector(c) for c in head.bound_box]
    middle = sum(corners, Vector()) / 8
    middle.z -= 0.01
    lamp(middle + Vector((-1.2, -1.2, 1.2)), (1, 0.93, 0.86), 45, 0.7, middle)
    lamp(middle + Vector((1.3, 0.5, 0.3)), (0.15, 0.5, 1), 90, 0.6, middle)
    lamp(middle + Vector((-1.2, 0.9, 0.2)), (1, 0.38, 0.08), 80, 0.6, middle)
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(camera)
    camera.data.type, camera.data.ortho_scale = "ORTHO", 0.44
    camera.location = middle + Vector((-0.5, -2, 0.16))
    look_at(camera, middle)
    scene = bpy.context.scene
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 256
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(HERE.parent / "public" / "space" / "helmet.webp")
    bpy.ops.render.render(write_still=True)
    print("DONE helmet")


main()
