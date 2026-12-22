"""Orbital station and drifting rocks."""

import math
import random

import bpy
from mathutils import Vector, noise

from astronaut import palette
from kit import block, limb, ring
from space import facets


def build_station():
    """A hub with a turning ring; three docked modules stand for the three chapters."""
    m = palette()
    before = set(bpy.data.objects)
    limb("Hub", (0, 0, -1.5), (0, 0, 1.5), [(0, 0.2), (0.08, 0.42), (0.3, 0.42), (0.34, 0.6), (0.66, 0.6), (0.7, 0.42), (0.92, 0.42), (1, 0.2)], m["shell"], nu=40, nv=60, smooth=0)
    for z in (-1.0, -0.42, 0.42, 1.0):
        ring("Hub band", (0, 0, z), (0, 0, 1), 0.44 if abs(z) > 0.6 else 0.6, 0.03, m["dark"])
    ring("Habitat", (0, 0, 0), (0, 0, 1), 2.5, 0.23, m["shell"])
    ring("Habitat lights", (0, 0, 0), (0, 0, 1), 2.71, 0.035, m["cyan"])
    for z in (-0.17, 0.17):
        ring("Habitat rail", (0, 0, z), (0, 0, 1), 2.6, 0.04, m["dark"])
    for i in range(6):
        a = i * math.pi / 3
        out = Vector((math.cos(a), math.sin(a), 0))
        limb("Spoke", out * 0.55, out * 2.35, [(0, 0.09), (1, 0.09)], m["dark"], nu=14, nv=2, smooth=0)
        block("Collar", out * 1.45, (0.34, 0.26, 0.26), m["orange" if i % 2 else "shell"], None, (0, 0, a), 0.03)
    for i in range(24):
        a = i * math.pi / 12 + 0.06
        block("Segment", (math.cos(a) * 2.5, math.sin(a) * 2.5, 0), (0.5, 0.05, 0.5), m["dark"], None, (0, 0, a), 0.02)
    turning = set(bpy.data.objects) - before - {o for o in bpy.data.objects if o.name.startswith("Hub")}
    for side in (-1, 1):
        limb("Boom", (0, 0, side * 1.45), (0, 0, side * 3.3), [(0, 0.06), (1, 0.05)], m["metal"], nu=12, nv=2, smooth=0)
        for wing in (-1, 1):
            block("Panel", (wing * 1.35, 0, side * 2.6), (2.3, 0.03, 0.9), m["armor"], None, (0.25, 0, 0), 0.01)
            for cell in range(6):
                block("Cell", (wing * (0.42 + cell * 0.37), -0.02, side * 2.6), (0.33, 0.03, 0.82), m["visor"], None, (0.25, 0, 0), 0.006)
    everything = set(bpy.data.objects) - before
    return {"StationRing": merge("StationRing", turning), "StationHub": merge("StationHub", everything - turning)}


def merge(name, objects):
    objects = list(objects)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    result = bpy.context.object
    result.name = result.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return result


def build_rocks(count=4):
    """Low-poly asteroids; the website scatters hundreds of copies."""
    rng, rocks = random.Random(4), {}
    mat = palette()["dark"].copy()
    mat.name = "Rock"
    for index in range(count):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1)
        rock = bpy.context.object
        for vertex in rock.data.vertices:
            spot = vertex.co.copy()
            offset = Vector((index * 5.0, 1.7, 0))
            vertex.co *= 0.86 + 0.42 * facets(spot + offset, 0.95) + 0.12 * facets(spot + offset, 2.4) + 0.05 * noise.fractal(spot * 4 + offset, 1, 2, 4)
        rock.scale = (1, rng.uniform(0.65, 0.95), rng.uniform(0.55, 0.85))
        bpy.ops.object.transform_apply(scale=True)
        rock.data.materials.append(mat)
        rock.name = rock.data.name = f"Rock{index}"
        rocks[rock.name] = rock
    return rocks
