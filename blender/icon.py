"""Render the astronaut's face for the browser tab.

Run: Blender -b --python blender/icon.py
"""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from astronaut import head, palette  # noqa: E402
from kit import look_at  # noqa: E402

MIDDLE = Vector((0, 0, 1.797))


def lamp(offset, color, power, size):
    data = bpy.data.lights.new("Lamp", "AREA")
    data.color, data.energy, data.size = color, power, size
    item = bpy.data.objects.new("Lamp", data)
    bpy.context.collection.objects.link(item)
    item.location = MIDDLE + Vector(offset)
    look_at(item, MIDDLE)


def light():
    """Bright and even: the icon is seen at 16 pixels, on light and dark tabs."""
    world = bpy.context.scene.world = bpy.data.worlds.new("World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.6, 0.8, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    lamp((-1.1, -1.6, 1.6), (1, 0.96, 0.9), 75, 0.8)
    lamp((1.4, -0.9, 0.2), (0.45, 0.7, 1), 30, 0.7)


def camera():
    item = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(item)
    item.data.type, item.data.ortho_scale = "ORTHO", 0.425
    item.location = MIDDLE + Vector((0, -2, 0))
    look_at(item, MIDDLE)
    return item


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    head(palette())
    # A hair-thin aerial only shrinks the face.
    bpy.data.objects["Aerial"].hide_render = True
    light()
    scene = bpy.context.scene
    scene.camera = camera()
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.view_settings.view_transform = "Standard"
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 192
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(HERE.parent / "src" / "app" / "icon.png")
    bpy.ops.render.render(write_still=True)


main()
