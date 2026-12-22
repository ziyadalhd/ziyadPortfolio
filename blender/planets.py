"""Paint the planet surfaces and save them as maps for the website.

Run: Blender -b --python blender/planets.py -- <name> [width]
"""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "public" / "space"
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from space import new_material  # noqa: E402

WHITE = (0.86, 0.89, 0.93, 1)


def home(g, p):
    land = g.ramp(g.noise(p, 1.55, 14, 0.58), (0.5, 0.0), (0.515, 1.0))
    ground = g.ramp(g.noise(p, 4.5, 12, 0.62), (0.32, (0.03, 0.065, 0.02)), (0.5, (0.17, 0.13, 0.06)), (0.68, (0.36, 0.27, 0.16)))
    sea = g.ramp(g.noise(p, 3, 6), (0.3, (0.003, 0.014, 0.05)), (0.7, (0.01, 0.05, 0.12)))
    clouds = g.ramp(g.noise(p, 3.2, 15, 0.62, 0.8), (0.5, 0.0), (0.74, 1.0))
    towns = g.math("MULTIPLY", g.ramp(g.noise(p, 60, 6, 0.7), (0.54, 0.0), (0.68, 1.0)), g.ramp(g.noise(p, 8, 5, 0.6), (0.48, 0.0), (0.62, 1.0)))
    lights = g.math("MULTIPLY", g.math("MULTIPLY", towns, land), g.math("SUBTRACT", 1.0, clouds))
    return g.mix(clouds, g.mix(land, sea, ground), WHITE), g.mix(lights, (0, 0, 0, 1), (1, 0.55, 0.2, 1))


def irtiwa(g, p):
    """An ocean world: swirling currents under thin cloud."""
    currents = g.noise(p, 1.9, 13, 0.58, 2.2)
    sea = g.ramp(currents, (0.28, (0.002, 0.03, 0.09)), (0.46, (0.004, 0.14, 0.26)), (0.58, (0.015, 0.36, 0.46)), (0.72, (0.3, 0.78, 0.76)))
    foam = g.ramp(g.noise(p, 3.4, 15, 0.66, 1.6), (0.55, 0.0), (0.8, 1.0))
    return g.mix(foam, sea, WHITE), None


def wasl(g, p):
    """A settled desert world whose cities are joined by lit roads."""
    height = g.noise(p, 2.4, 14, 0.62, 0.5)
    ground = g.ramp(height, (0.3, (0.05, 0.02, 0.012)), (0.48, (0.27, 0.105, 0.04)), (0.62, (0.5, 0.26, 0.12)), (0.78, (0.72, 0.5, 0.32)))
    lines = 0.0
    for scale, width in ((3.2, 0.012), (8.5, 0.018)):
        warp = g.add("ShaderNodeVectorMath", {"operation": "ADD"}, _0=p, _1=g.add("ShaderNodeVectorMath", {"operation": "SCALE"}, _0=g.add("ShaderNodeTexNoise", Vector=p, Scale=4.0).outputs["Color"], Scale=0.12).outputs[0]).outputs[0]
        cells = g.add("ShaderNodeTexVoronoi", {"feature": "DISTANCE_TO_EDGE"}, Vector=warp, Scale=scale)
        road = g.math("SUBTRACT", 1.0, g.math("DIVIDE", cells.outputs["Distance"], width), clamp=True)
        lines = g.math("MAXIMUM", road, lines)
    broken = g.math("MULTIPLY", lines, g.ramp(g.noise(p, 26, 6, 0.7), (0.4, 0.0), (0.56, 1.0)))
    return ground, g.mix(broken, (0, 0, 0, 1), (1, 0.62, 0.22, 1))


def tahani(g, p):
    """Rose and gold marble lit by drifting lanterns."""
    swirl = g.noise(p, 1.4, 12, 0.55, 3.4)
    color = g.ramp(swirl, (0.28, (0.045, 0.006, 0.04)), (0.44, (0.26, 0.025, 0.12)), (0.55, (0.62, 0.13, 0.2)), (0.66, (0.86, 0.46, 0.26)), (0.8, (0.98, 0.82, 0.6)))
    cells = g.add("ShaderNodeTexVoronoi", Vector=p, Scale=34.0)
    lantern = g.math("SUBTRACT", 1.0, g.math("DIVIDE", cells.outputs["Distance"], 0.2), clamp=True)
    chosen = g.ramp(g.noise(p, 5, 4), (0.5, 0.0), (0.6, 1.0))
    return color, g.mix(g.math("MULTIPLY", lantern, chosen), (0, 0, 0, 1), (1, 0.6, 0.25, 1))


def bayn(g, p):
    """A banded giant in ink, violet and parchment."""
    axis = g.add("ShaderNodeSeparateXYZ", _0=p).outputs[2]
    drift = g.math("MULTIPLY", g.math("SUBTRACT", g.noise(p, 2.6, 12, 0.6, 1.2), 0.5), 0.34)
    band = g.add("ShaderNodeTexNoise", {"noise_dimensions": "1D"}, W=g.math("ADD", g.math("MULTIPLY", axis, 1.0), drift), Scale=5.5, Detail=5.0).outputs[0]
    color = g.ramp(band, (0.3, (0.02, 0.012, 0.055)), (0.42, (0.11, 0.055, 0.2)), (0.52, (0.36, 0.2, 0.36)), (0.62, (0.72, 0.5, 0.4)), (0.75, (0.93, 0.82, 0.64)))
    return color, None


def nebula(g, p):
    """Backdrop: very dark dust, blue on one side and ember on the other."""
    veil = g.ramp(g.noise(p, 1.25, 12, 0.62, 0.9), (0.44, 0.0), (0.78, 1.0))
    fine = g.ramp(g.noise(p, 3.6, 12, 0.66, 0.7), (0.38, 0.12), (0.7, 1.0))
    hue = g.ramp(g.noise(p, 0.8, 3), (0.36, (0.012, 0.05, 0.16)), (0.52, (0.05, 0.035, 0.14)), (0.66, (0.16, 0.05, 0.05)))
    return g.mix(g.math("MULTIPLY", veil, fine), (0.0012, 0.0018, 0.0045, 1), hue), None


def bake(name, kind, socket, width):
    """Bake one colour output of the planet onto an equirectangular map."""
    image = bpy.data.images.new(f"{name}-{kind}", width, width // 2)
    tree = bpy.context.object.active_material.node_tree
    target = tree.nodes.new("ShaderNodeTexImage")
    target.image = image
    tree.nodes.active = target
    emission = next(n for n in tree.nodes if n.type == "EMISSION")
    tree.links.new(socket, emission.inputs["Color"])
    bpy.ops.object.bake(type="EMIT", margin=2)
    settings = bpy.context.scene.render.image_settings
    settings.file_format, settings.quality = "WEBP", 84
    settings.color_mode = "RGB"
    path = OUT / f"{name}-{kind}.webp"
    bpy.context.scene.view_settings.view_transform = "Standard"
    image.save_render(str(path))
    print("DONE", path.name, path.stat().st_size // 1024, "KB")


def main():
    name, width = sys.argv[sys.argv.index("--") + 1], int(sys.argv[-1]) if sys.argv[-1].isdigit() else 2048
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "cycles" not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module="cycles")
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.samples = "CYCLES", 3
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, calc_uvs=True)
    mat, g, out = new_material(name)
    bpy.context.object.data.materials.append(mat)
    bpy.context.object.data.shade_smooth()
    g.links.new(g.add("ShaderNodeEmission").outputs[0], out.inputs[0])
    color, glow = globals()[name](g, g.add("ShaderNodeTexCoord").outputs["Object"])
    OUT.mkdir(parents=True, exist_ok=True)
    bake(name, "surface", color, width)
    if glow:
        bake(name, "glow", glow, width // 2 * 2)


main()
