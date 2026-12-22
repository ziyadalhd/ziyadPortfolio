"""Opening scene: the warrior on an outcrop at sunrise over the home planet.

Run: Blender -b --python blender/opening.py -- [--samples 48] [--scale 50] [--save] [--out file.png]
"""

import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from kit import look_at  # noqa: E402
from space import build_debris, build_ground, build_planet, build_stars, build_sun  # noqa: E402
from warrior import build_warrior  # noqa: E402

SUN = Vector((0.315, 1.0, 0.128)).normalized()
RADIUS, DISTANCE, LIMB = 60.0, 88.0, 6.5


def area_light(name, spot, target, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.size, data.color = energy, size, color
    obj = bpy.data.objects.new(name, data)
    obj.location = spot
    bpy.context.collection.objects.link(obj)
    look_at(obj, target)


def light_scene():
    data = bpy.data.lights.new("Sun", "SUN")
    data.energy, data.angle, data.color = 9.0, math.radians(0.6), (1.0, 0.8, 0.6)
    sun = bpy.data.objects.new("Sun", data)
    sun.rotation_euler = SUN.to_track_quat("Z", "Y").to_euler()
    bpy.context.collection.objects.link(sun)
    area_light("Sunrise rim", (3.2, 2.6, 2.4), (0, 0, 1.2), 620, 0.9, (1.0, 0.68, 0.42))
    area_light("Planet bounce", (-3.6, 2.4, 0.6), (0, 0, 1.1), 330, 2.0, (0.3, 0.55, 1.0))
    area_light("Soft key", (-3.2, -4.2, 3.4), (0, 0, 1.3), 200, 1.6, (0.78, 0.85, 1.0))
    area_light("Cape light", (2.6, -2.4, 0.9), (0.7, 0.5, 0.7), 60, 1.2, (1.0, 0.75, 0.6))
    blade = bpy.data.objects.new("Blade light", bpy.data.lights.new("Blade light", "POINT"))
    blade.data.energy, blade.data.color, blade.data.shadow_soft_size = 14, (1.0, 0.42, 0.12), 0.12
    blade.location = (-0.42, -0.42, 2.2)
    bpy.context.collection.objects.link(blade)


def place_camera():
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(camera)
    camera.location = (-1.02, -6.4, 0.62)
    look_at(camera, (-1.02, 0, 1.2))
    camera.data.lens = 43
    bpy.context.scene.camera = camera
    return camera


def add_bloom():
    """Soft glow around the light sources."""
    scene = bpy.context.scene
    tree = bpy.data.node_groups.new("Bloom", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    scene.compositing_node_group = tree
    layers, glare, out = (tree.nodes.new(kind) for kind in ("CompositorNodeRLayers", "CompositorNodeGlare", "NodeGroupOutput"))
    glare.inputs["Type"].default_value = "Bloom"
    glare.inputs["Threshold"].default_value = 1.2
    glare.inputs["Strength"].default_value = 0.42
    glare.inputs["Size"].default_value = 0.62
    tree.links.new(layers.outputs["Image"], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], out.inputs[0])


def use_cycles(samples):
    scene = bpy.context.scene
    if "cycles" not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module="cycles")
    settings = bpy.context.preferences.addons["cycles"].preferences
    settings.compute_device_type = "METAL"
    settings.get_devices()
    for device in settings.devices:
        device.use = True
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces = samples, True, 6
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_warrior().rotation_euler.z = math.radians(-14)
    build_ground()
    build_stars()
    camera = place_camera()
    build_debris(camera.location, clear=[(-0.36, 0.36)])
    down = math.asin(RADIUS / DISTANCE) - math.radians(LIMB)
    center = camera.location + DISTANCE * Vector((0.16, math.cos(down), -math.sin(down)))
    build_planet(center, RADIUS, SUN)
    build_sun(camera.location, SUN)
    light_scene()
    add_bloom()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", type=int, default=48)
    parser.add_argument("--scale", type=int, default=50)
    parser.add_argument("--save", action="store_true")
    parser.add_argument("--out", required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    build()
    use_cycles(args.samples)
    render = bpy.context.scene.render
    render.resolution_x, render.resolution_y, render.resolution_percentage = 2560, 1440, args.scale
    if args.save:
        bpy.ops.wm.save_as_mainfile(filepath=str(HERE / "opening.blend"), compress=True)
    render.filepath = args.out
    bpy.ops.render.render(write_still=True)
    print("DONE", args.out)


main()
