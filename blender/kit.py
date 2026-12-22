"""Small modelling and material helpers shared by the Blender scenes."""

import math

import bpy
from mathutils import Matrix, Vector


# Rounded parts use this share of their full resolution; web exports lower it.
DETAIL = 1.0


def segments(count):
    return max(8, round(count * DETAIL))


def surface(name, fn, nu, nv, material, parent=None, closed=False, thickness=0.0, bevel=0.0, smooth=1):
    """Build a grid mesh from fn(u, v) -> point, with u and v in 0..1."""
    cols = nu if closed else nu + 1
    verts = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(cols)]
    faces = []
    for j in range(nv):
        for i in range(nu):
            a, b = j * cols + i, j * cols + (i + 1) % cols
            faces.append((a, b, b + cols, a + cols))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    mesh.shade_smooth()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    obj.parent = parent
    if thickness:
        mod = obj.modifiers.new("Thickness", "SOLIDIFY")
        mod.thickness, mod.offset, mod.use_even_offset = thickness, 1, False
    if bevel:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method, mod.angle_limit = bevel, 3 if DETAIL == 1 else 1, "ANGLE", math.radians(40)
        mod.harden_normals = True
    elif smooth:
        obj.modifiers.new("Smooth", "SUBSURF").render_levels = smooth
    return obj


def bone_frame(start, end, front=(0, -1, 0)):
    """Return axis, front and side vectors for a limb running start -> end."""
    axis = (Vector(end) - Vector(start)).normalized()
    ahead = Vector(front) - axis * axis.dot(Vector(front))
    ahead.normalize()
    return axis, ahead, axis.cross(ahead)


def profile(keys, t):
    """Smoothly interpolate a list of (position, value) keys."""
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            k = max(0.0, (t - t0) / (t1 - t0))
            return a + (b - a) * k * k * (3 - 2 * k)
    return keys[-1][1]


def limb(name, start, end, radii, material, parent=None, arc=None, flat=1.0, grow=0.0, ridge=0.0, wrap=None, **options):
    """Loft a limb, or a plate covering `arc` degrees of it, around a bone.

    `wrap` narrows or widens the plate along its length.
    """
    start, end = Vector(start), Vector(end)
    _, ahead, side = bone_frame(start, end)
    first, last = arc or (0, 360)

    def point(u, v):
        angle = math.radians(first + (last - first) * u)
        if wrap:
            middle = math.radians((first + last) / 2)
            angle = middle + (angle - middle) * profile(wrap, v)
        radius = profile(radii, v) + grow
        radius *= 1 + ridge * max(0.0, math.cos(angle)) ** 8
        return start.lerp(end, v) + ahead * math.cos(angle) * radius + side * math.sin(angle) * radius * flat

    return surface(name, point, options.pop("nu", 32), options.pop("nv", 16), material, parent, arc is None, **options)


def hose(name, points, radius, material, parent, ribs=26):
    """Ribbed tube along a cubic Bezier given by four points."""
    p0, p1, p2, p3 = map(Vector, points)

    def point(u, v):
        s = 1 - v
        center = p0 * s**3 + p1 * 3 * s * s * v + p2 * 3 * s * v * v + p3 * v**3
        axis = ((p1 - p0) * s * s + (p2 - p1) * 2 * s * v + (p3 - p2) * v * v).normalized()
        ahead = axis.orthogonal().normalized() if abs(axis.x) > 0.95 else axis.cross(Vector((1, 0, 0))).normalized()
        r = radius * (1 + 0.13 * math.sin(2 * math.pi * ribs * v))
        a = 2 * math.pi * u
        return center + (ahead * math.cos(a) + axis.cross(ahead) * math.sin(a)) * r

    return surface(name, point, segments(20), ribs * (6 if DETAIL == 1 else 4), material, parent, closed=True, smooth=0)


def ball(name, center, scale, material, parent=None, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments(40), ring_count=segments(24), location=center, rotation=rotation)
    obj = bpy.context.object
    obj.name, obj.scale, obj.parent = name, scale, parent
    obj.data.materials.append(material)
    obj.data.shade_smooth()
    return obj


def block(name, center, size, material, parent=None, rotation=(0, 0, 0), bevel=0.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, rotation=rotation)
    obj = bpy.context.object
    obj.name, obj.parent, obj.scale = name, parent, size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width, mod.segments = bevel, 3 if DETAIL == 1 else 2
    obj.data.shade_smooth()
    return obj


def ring(name, center, axis, major, minor, material, parent=None):
    turn = Vector((0, 0, 1)).rotation_difference(Vector(axis)).to_euler()
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major, minor_radius=minor, major_segments=segments(48), minor_segments=segments(12), location=center, rotation=turn
    )
    obj = bpy.context.object
    obj.name, obj.parent = name, parent
    obj.data.materials.append(material)
    obj.data.shade_smooth()
    return obj


def material(name, color, metallic=0.0, roughness=0.5, wear=None, bump=0.0, bump_scale=200.0, glow=0.0, coat=0.0):
    """Principled material with optional worn edges, fine bump and glow."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Coat Weight"].default_value = coat
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    if wear:
        add_wear(nodes, links, shader, color, wear, roughness)
    if bump:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 6
        relief = nodes.new("ShaderNodeBump")
        relief.inputs["Strength"].default_value = bump
        relief.inputs["Distance"].default_value = 0.01
        coords = nodes.new("ShaderNodeTexCoord")
        links.new(coords.outputs["Object"], noise.inputs["Vector"])
        links.new(noise.outputs[0], relief.inputs["Height"])
        links.new(relief.outputs[0], shader.inputs["Normal"])
    return mat


def add_wear(nodes, links, shader, color, wear, roughness):
    """Brighten exposed edges and vary the finish with large soft noise."""
    edges = nodes.new("ShaderNodeNewGeometry")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18
    noise.inputs["Detail"].default_value = 9
    coords = nodes.new("ShaderNodeTexCoord")
    links.new(coords.outputs["Object"], noise.inputs["Vector"])
    combined = nodes.new("ShaderNodeMath")
    combined.operation = "MULTIPLY_ADD"
    links.new(noise.outputs[0], combined.inputs[0])
    combined.inputs[1].default_value = 0.16
    links.new(edges.outputs["Pointiness"], combined.inputs[2])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.67
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[0].color = (*color, 1)
    ramp.color_ramp.elements[1].color = (*wear, 1)
    links.new(combined.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], shader.inputs["Base Color"])
    finish = nodes.new("ShaderNodeMapRange")
    finish.inputs["From Min"].default_value, finish.inputs["From Max"].default_value = 0.35, 0.65
    finish.inputs["To Min"].default_value, finish.inputs["To Max"].default_value = roughness - 0.1, roughness + 0.14
    links.new(noise.outputs[0], finish.inputs["Value"])
    links.new(finish.outputs[0], shader.inputs["Roughness"])


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def turned(point, angle, pivot=(0, 0, 0)):
    return Matrix.Rotation(angle, 4, "Z") @ (Vector(point) - Vector(pivot)) + Vector(pivot)
