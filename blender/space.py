"""Planet, atmosphere, star field and rocks for the space scenes."""

import math
import random

import bpy
from mathutils import Vector, noise

from kit import surface


class Graph:
    """Shorthand for building shader node trees."""

    def __init__(self, tree):
        self.nodes, self.links = tree.nodes, tree.links

    def add(self, kind, settings=None, **inputs):
        node = self.nodes.new(kind)
        for key, value in (settings or {}).items():
            setattr(node, key, value)
        for key, value in inputs.items():
            self.plug(node.inputs[int(key[1:])] if key[1:].isdigit() else node.inputs[key.replace("_", " ")], value)
        return node

    def plug(self, socket, value):
        if hasattr(value, "links"):
            self.links.new(value, socket)
        else:
            socket.default_value = value

    def math(self, operation, a, b=0.0, clamp=False):
        return self.add("ShaderNodeMath", {"operation": operation, "use_clamp": clamp}, _0=a, _1=b).outputs[0]

    def noise(self, vector, scale, detail=8.0, roughness=0.55, distortion=0.0):
        return self.add("ShaderNodeTexNoise", Vector=vector, Scale=scale, Detail=detail, Roughness=roughness, Distortion=distortion).outputs[0]

    def ramp(self, value, *stops):
        node = self.add("ShaderNodeValToRGB", _0=value)
        elements = node.color_ramp.elements
        while len(elements) < len(stops):
            elements.new(0.5)
        for element, (position, color) in zip(elements, stops):
            element.position = position
            element.color = (*color, 1) if isinstance(color, tuple) else (color, color, color, 1)
        return node.outputs[0]

    def mix(self, factor, a, b):
        node = self.add("ShaderNodeMix", {"data_type": "RGBA"})
        self.plug(node.inputs[0], factor)
        self.plug(node.inputs[6], a)
        self.plug(node.inputs[7], b)
        return node.outputs[2]


def new_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    graph = Graph(mat.node_tree)
    return mat, graph, graph.add("ShaderNodeOutputMaterial")


def sunlight(graph, sun):
    """Cosine between the surface normal and the direction of the sun."""
    normal = graph.add("ShaderNodeNewGeometry").outputs["Normal"]
    return graph.add("ShaderNodeVectorMath", {"operation": "DOT_PRODUCT"}, _0=normal, _1=tuple(sun)).outputs["Value"]


def sphere(name, center, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=radius, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.data.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def build_planet(center, radius, sun):
    """A home world with oceans, land, clouds, city lights and a thin blue sky."""
    sun = Vector(sun).normalized()
    mat, g, out = new_material("Home planet")
    unit = g.add("ShaderNodeVectorMath", {"operation": "SCALE"}, _0=g.add("ShaderNodeTexCoord").outputs["Object"], Scale=1 / radius).outputs[0]
    land = g.ramp(g.noise(unit, 3.1, 14, 0.6), (0.5, 0.0), (0.52, 1.0))
    ground = g.ramp(g.noise(unit, 9, 10, 0.6), (0.35, (0.035, 0.06, 0.022)), (0.52, (0.16, 0.11, 0.055)), (0.7, (0.3, 0.22, 0.13)))
    clouds = g.ramp(g.noise(unit, 7, 14, 0.62, 0.7), (0.5, 0.0), (0.72, 1.0))
    color = g.mix(clouds, g.mix(land, (0.006, 0.02, 0.055, 1), ground), (0.8, 0.83, 0.88, 1))
    towns = g.math("MULTIPLY", g.ramp(g.noise(unit, 120, 6, 0.7), (0.56, 0.0), (0.7, 1.0)), g.ramp(g.noise(unit, 16, 5, 0.6), (0.46, 0.0), (0.62, 1.0)))
    night = g.ramp(sunlight(g, sun), (0.0, 1.0), (0.06, 0.0))
    dim = g.math("SUBTRACT", 1.0, clouds)
    glow = g.math("MULTIPLY", g.math("MULTIPLY", towns, land), g.math("MULTIPLY", night, dim))
    moonlit = g.mix(clouds, (0.0008, 0.0016, 0.004, 1), (0.014, 0.024, 0.045, 1))
    light = g.mix(g.math("MULTIPLY", glow, 1.0, clamp=True), moonlit, (2.6, 1.3, 0.48, 1))
    shader = g.add("ShaderNodeBsdfPrincipled", Base_Color=color, Roughness=0.6, Emission_Color=light, Emission_Strength=1.0)
    g.links.new(shader.outputs[0], out.inputs[0])
    sphere("Home planet", center, radius, mat)
    build_sky(center, radius, sun)


def build_sky(center, radius, sun, lift=1.014):
    """Glowing shell, brightest at the planet's edge on the sunlit side."""
    mat, g, out = new_material("Atmosphere")
    facing = g.math("SUBTRACT", 1.0, g.add("ShaderNodeLayerWeight", Blend=0.5).outputs["Facing"])
    edge = math.sqrt(1 - 1 / lift**2)
    band = g.ramp(facing, (0.0, 0.0), (edge * 0.45, 0.12), (edge * 0.97, 1.0), (edge * 1.35, 0.2), (edge * 2.1, 0.05), (min(0.9, edge * 4.5), 0.012))
    incoming = g.add("ShaderNodeNewGeometry").outputs["Incoming"]
    toward = g.add("ShaderNodeVectorMath", {"operation": "DOT_PRODUCT"}, _0=incoming, _1=tuple(-sun)).outputs["Value"]
    dawn = g.math("POWER", g.math("MAXIMUM", toward, 0.0), 26.0)
    flare = g.math("POWER", g.math("MAXIMUM", toward, 0.0), 420.0)
    lit = g.math("ADD", 0.02, g.math("ADD", g.math("MULTIPLY", dawn, 0.55), g.math("MULTIPLY", flare, 1.6)))
    blue = g.ramp(facing, (0.0, (0.05, 0.16, 0.6)), (edge, (0.2, 0.48, 1.0)))
    tint = g.mix(g.math("MULTIPLY", flare, 0.85, clamp=True), blue, (1.0, 0.5, 0.22, 1))
    emission = g.add("ShaderNodeEmission", Color=tint, Strength=g.math("MULTIPLY", g.math("MULTIPLY", band, lit), 5.0))
    both = g.add("ShaderNodeAddShader", _0=g.add("ShaderNodeBsdfTransparent").outputs[0], _1=emission.outputs[0])
    front = g.add("ShaderNodeMixShader", _0=g.add("ShaderNodeNewGeometry").outputs["Backfacing"], _1=both.outputs[0], _2=g.add("ShaderNodeBsdfTransparent").outputs[0])
    g.links.new(front.outputs[0], out.inputs[0])
    shell = sphere("Atmosphere", center, radius * lift, mat)
    shell.visible_shadow = shell.visible_diffuse = shell.visible_glossy = False


def build_sun(origin, direction, distance=400.0, size=0.55):
    """Visible solar disc, `size` degrees wide, for the bloom to catch."""
    mat, g, out = new_material("Sun disc")
    g.links.new(g.add("ShaderNodeEmission", Color=(1, 0.82, 0.6, 1), Strength=260.0).outputs[0], out.inputs[0])
    disc = sphere("Sun disc", Vector(origin) + Vector(direction) * distance, distance * math.radians(size), mat)
    disc.visible_diffuse = disc.visible_shadow = False


def build_stars(strength=1.0):
    """World shader: three sizes of star over a very faint band of dust."""
    world = bpy.data.worlds.new("Deep space")
    world.use_nodes = True
    world.node_tree.nodes.clear()
    bpy.context.scene.world = world
    g = Graph(world.node_tree)
    view = g.add("ShaderNodeTexCoord").outputs["Generated"]
    total = 0.0
    for scale, size, power in ((230, 0.1, 0.45), (110, 0.06, 1.2), (42, 0.026, 5.0)):
        cells = g.add("ShaderNodeTexVoronoi", Vector=view, Scale=float(scale))
        spot = g.math("SUBTRACT", 1.0, g.math("DIVIDE", cells.outputs["Distance"], size), clamp=True)
        value = g.add("ShaderNodeSeparateColor", _0=cells.outputs["Color"]).outputs[0]
        chosen = g.math("POWER", value, 3.0)
        total = g.math("ADD", g.math("MULTIPLY", g.math("MULTIPLY", spot, chosen), power), total)
    dust = g.ramp(g.noise(view, 2.4, 9, 0.6, 0.6), (0.46, (0.0, 0.0, 0.0)), (0.62, (0.004, 0.008, 0.02)), (0.8, (0.03, 0.02, 0.035)))
    white = g.add("ShaderNodeCombineColor", _0=total, _1=total, _2=total).outputs[0]
    sky = g.add("ShaderNodeMix", {"data_type": "RGBA", "blend_type": "ADD"})
    for index, value in ((0, 1.0), (6, white), (7, dust)):
        g.plug(sky.inputs[index], value)
    background = g.add("ShaderNodeBackground", Color=sky.outputs[2], Strength=strength)
    g.links.new(background.outputs[0], g.add("ShaderNodeOutputWorld").inputs[0])


def rock_material():
    mat, g, out = new_material("Asteroid rock")
    spot = g.add("ShaderNodeTexCoord").outputs["Object"]
    fine = g.noise(spot, 9, 14, 0.65)
    color = g.ramp(fine, (0.3, (0.01, 0.011, 0.014)), (0.7, (0.05, 0.049, 0.05)))
    relief = g.add("ShaderNodeBump", Strength=0.7, Distance=0.05, Height=fine)
    shader = g.add("ShaderNodeBsdfPrincipled", Base_Color=color, Roughness=0.88, Normal=relief.outputs[0])
    g.links.new(shader.outputs[0], out.inputs[0])
    return mat


def facets(spot, scale):
    """Height of randomly tilted slabs, which reads as broken rock."""
    spot = Vector(spot) * scale
    middle = noise.voronoi(spot)[1][0]
    tilt = noise.cell_vector(middle * 11.3)
    return (tilt.z - 0.5) + (spot - middle).dot(tilt - Vector((0.5, 0.5, 0.5))) * 1.6


def build_ground():
    """A rough outcrop that is flat under the figure and falls away around it."""
    noise.seed_set(11)  # noise_vector is otherwise seeded from the clock

    def height(x, y):
        away = math.hypot(x * 0.55, y * 0.9)
        rough = min(1.0, max(0.0, (math.hypot(x, y) - 0.35) / 1.3))
        warp = noise.noise_vector((x * 1.1, y * 1.1, 2.0)) * 0.25
        spot = Vector((x, y, 0)) + warp
        slabs = 0.3 * facets(spot, 0.95) + 0.12 * facets(spot, 2.7) + 0.035 * facets(spot, 7.5)
        grain = noise.fractal((x * 5, y * 5, 9.4), 0.9, 2.2, 5)
        return rough * slabs - 0.045 * away**1.75 + 0.012 * grain

    def point(u, v):
        x, y = -7 + 14 * u, -4 + 9 * v
        return Vector((x, y, height(x, y) - 0.012))

    surface("Outcrop", point, 420, 270, rock_material(), smooth=0)


def build_debris(viewpoint, clear, count=60, seed=21):
    """Drifting rocks that give the scene depth.

    `clear` lists (left, right) slopes from the viewpoint to keep empty, so no
    rock sits behind the name or touches the figure.
    """
    rng, mat = random.Random(seed), rock_material()
    for index in range(count):
        depth = rng.uniform(4, 26)
        spot = Vector((rng.uniform(-0.42, 0.42) * (depth + 6) * 1.3, depth, rng.uniform(-0.12, 0.42) * (depth + 6)))
        slope = (spot.x - viewpoint.x) / (spot.y - viewpoint.y)
        if any(left < slope < right for left, right in clear):
            continue
        size = rng.uniform(0.02, 0.09) * (1 + depth * 0.09) * (3 if rng.random() > 0.9 else 1)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=spot, rotation=[rng.uniform(0, 6) for _ in range(3)])
        rock = bpy.context.object
        rock.name = f"Debris {index:02}"
        for vertex in rock.data.vertices:
            vertex.co *= 0.9 + 0.42 * facets(vertex.co + Vector((index * 5.0, 0, 0)), 1.15) + 0.07 * facets(vertex.co, 4)
        rock.scale = (size, size * rng.uniform(0.6, 1), size * rng.uniform(0.5, 0.9))
        rock.data.shade_smooth()
        rock.data.materials.append(mat)
