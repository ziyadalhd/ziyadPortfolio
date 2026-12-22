"""The combat astronaut: pressure suit, armour plates, mirrored visor and a palm hologram emitter.

Parts are grouped so the website can move the head, arms and legs separately.
"""

import math

import bpy
from mathutils import Euler, Matrix, Vector

from kit import ball, block, hose, limb, material, profile, ring, surface

PIVOTS = {
    "Body": (0, 0, 1.0),
    "Head": (0, 0.01, 1.6),
    "ArmLeft": (0.21, 0.01, 1.48),
    "ArmRight": (-0.21, 0.01, 1.48),
    "LegLeft": (0.1, 0.01, 0.95),
    "LegRight": (-0.1, 0.01, 0.95),
}


def palette():
    return {
        "fabric": material("Suit fabric", (0.5, 0.5, 0.49), roughness=0.85),
        "shell": material("White shell", (0.72, 0.72, 0.7), 0.0, 0.34, coat=0.3),
        "dark": material("Graphite", (0.028, 0.03, 0.036), 0.35, 0.46),
        "armor": material("Slate armour", (0.085, 0.095, 0.115), 0.45, 0.4),
        "orange": material("Orange mark", (0.82, 0.16, 0.02), 0.0, 0.42),
        "metal": material("Bare metal", (0.42, 0.43, 0.46), 1.0, 0.3),
        "visor": material("Visor", (0.2, 0.13, 0.075), 1.0, 0.05),
        "cyan": material("Cyan light", (0.12, 0.72, 1.0), glow=6),
        "amber": material("Amber light", (1.0, 0.42, 0.08), glow=6),
    }


class Group:
    """Collects every object created inside the block under one part name."""

    parts = {}

    def __init__(self, name):
        self.name = name

    def __enter__(self):
        self.before = set(bpy.data.objects)

    def __exit__(self, *_):
        self.parts.setdefault(self.name, []).extend(set(bpy.data.objects) - self.before)


def sleeve(name, points, radii, mat, folds=0.045, width=0.16, count=9, nv=84):
    """A padded sleeve bent through three joints, pleated around the middle one."""
    a, b, c = map(Vector, points)

    def center(v):
        """Straight segments with a rounded bend at the middle joint."""
        soft = 0.14
        if abs(v - 0.5) < soft:
            k = (v - 0.5 + soft) / (2 * soft)
            p, q = a.lerp(b, 1 - 2 * soft), b.lerp(c, 2 * soft)
            return p * (1 - k) ** 2 + b * 2 * k * (1 - k) + q * k**2
        return a.lerp(b, v * 2) if v < 0.5 else b.lerp(c, v * 2 - 1)

    def point(u, v):
        axis = (center(min(1, v + 0.01)) - center(max(0, v - 0.01))).normalized()
        side = axis.cross(Vector((0, -1, 0.001))).normalized()
        ahead = side.cross(axis)
        near = math.exp(-(((v - 0.5) / width) ** 2))
        pleat = abs(math.sin(math.pi * count * (v - 0.5) / (width * 2))) ** 0.7 - 0.5
        slack = 0.02 * math.sin(7 * v + 4 * math.pi * u) * (1 - near)
        r = profile(radii, v) * (1 + folds * 2 * pleat * near + slack)
        t = 2 * math.pi * u
        return center(v) + (side * math.cos(t) + ahead * math.sin(t)) * r

    return surface(name, point, 28, nv, mat, None, closed=True, smooth=0)


def build_astronaut():
    """Create the figure and return {part name: joined object}."""
    Group.parts = {}
    m = palette()
    head(m)
    body(m)
    for side in (-1, 1):
        arm(m, side)
        leg(m, side)
    return {name: join(name, objects) for name, objects in Group.parts.items()}


def join(name, objects):
    """Apply modifiers, merge a part into one mesh and move its origin to the joint."""
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    result = bpy.context.object
    result.name = result.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.scene.cursor.location = PIVOTS[name]
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return result


def head(m):
    center = Vector((0, -0.005, 1.79))

    def dome(yaw, pitch, grow=0.0):
        a, b = math.radians(yaw), math.radians(pitch)
        return center + Vector((
            (0.172 + grow) * math.sin(a) * math.cos(b),
            -(0.185 + grow) * math.cos(a) * math.cos(b),
            (0.178 + grow) * math.sin(b),
        ))

    def opening(t):
        """Outline of the visor in yaw and pitch: wide, with a slight chin."""
        x, y = math.cos(t), math.sin(t)
        return 74 * math.copysign(abs(x) ** 0.72, x), 2 + (40 if y > 0 else 38) * math.copysign(abs(y) ** 0.78, y)

    def visor(u, v):
        yaw, pitch = opening(2 * math.pi * u)
        return dome(yaw * v, 2 + (pitch - 2) * v, 0.004 + 0.012 * (1 - v * v))

    def shell(u, v):
        """Back of the helmet: from the visor's outline round to the nape."""
        yaw, pitch = opening(2 * math.pi * u)
        rim = (dome(yaw, pitch, 0.004) - center)
        back = Vector((0, 1, 0.0))
        length = rim.length
        direction = rim.normalized().slerp(back, v * 0.999)
        point = center + direction * (length + (0.188 - length) * min(1, v * 3) + 0.012 * min(1, v * 14))
        return point

    def rim(u, v):
        yaw, pitch = opening(2 * math.pi * u)
        t = 2 * math.pi * v
        base = dome(yaw, pitch, 0.013)
        out = (base - center).normalized()
        ny, np = opening(2 * math.pi * u + 0.02)
        along = (dome(ny, np, 0.013) - base).normalized()
        return base + out * math.cos(t) * 0.011 + along.cross(out) * math.sin(t) * 0.013

    with Group("Head"):
        surface("Visor", visor, 72, 18, m["visor"], smooth=0, closed=True)
        surface("Helmet shell", shell, 72, 26, m["shell"], smooth=0, closed=True)
        surface("Visor rim", rim, 72, 10, m["dark"], smooth=0, closed=True)
        for side in (-1, 1):
            spot = Vector((side * 0.182, 0.035, 1.79))
            limb("Ear hub", spot - Vector((side * 0.02, 0, 0)), spot + Vector((side * 0.018, 0, 0)),
                 [(0, 0.05), (0.8, 0.046), (1, 0.03)], m["dark"], None, nu=28, nv=5, smooth=0)
            ball("Ear cap", spot + Vector((side * 0.016, 0, 0)), (0.008, 0.03, 0.03), m["orange"])
            block("Lamp", (side * 0.142, -0.075, 1.925), (0.045, 0.075, 0.032), m["dark"], None, (0.35, side * 0.55, side * 0.32), 0.01)
            block("Lamp glass", (side * 0.153, -0.11, 1.914), (0.032, 0.012, 0.018), m["amber"], None, (0.35, side * 0.55, side * 0.32), 0.004)
        block("Helmet stripe", (0, 0.06, 1.973), (0.05, 0.2, 0.014), m["orange"], None, (-0.32, 0, 0), 0.006)
        limb("Aerial", (-0.182, 0.06, 1.8), (-0.19, 0.13, 2.08), [(0, 0.005), (1, 0.002)], m["dark"], None, nu=8, nv=2, smooth=0)


def body(m):
    with Group("Body"):
        ring("Neck ring", (0, 0, 1.635), (0, 0, 1), 0.142, 0.02, m["metal"])
        ring("Neck seal", (0, 0, 1.608), (0, 0, 1), 0.15, 0.018, m["dark"])

        def trunk(u, v):
            t = 2 * math.pi * u
            z = 0.93 + 0.68 * v
            wide = profile([(0, 0.155), (0.12, 0.17), (0.32, 0.158), (0.62, 0.205), (0.85, 0.2), (1, 0.13)], v)
            deep = profile([(0, 0.13), (0.12, 0.145), (0.32, 0.13), (0.62, 0.155), (0.85, 0.14), (1, 0.12)], v)
            waist = math.exp(-(((v - 0.3) / 0.1) ** 2))
            pleat = 1 + 0.05 * waist * (abs(math.sin(v * 46)) - 0.5)
            return Vector((math.cos(t) * wide * pleat, 0.01 + math.sin(t) * deep * pleat, z))

        surface("Trunk", trunk, 48, 70, m["fabric"], closed=True, smooth=0)

        def plate(front, u, v):
            """Hard upper torso: one moulded shell in front, one behind."""
            angle = math.radians((-1 if front else 1) * 90 + (u - 0.5) * 150)
            z = 1.24 + 0.3 * v + (0.035 * abs(u - 0.5) * 2 if front else 0) * (1 - v)
            puff = math.sin(math.pi * min(1, 0.18 + 0.75 * v)) ** 0.6
            return Vector((math.cos(angle) * (0.172 + 0.05 * puff), 0.01 + math.sin(angle) * (0.122 + 0.055 * puff), z))

        for front in (True, False):
            surface("Torso shell", lambda u, v, f=front: plate(f, u, v), 36, 18, m["shell"], thickness=0.012, bevel=0.005)
        ball("Hips", (0, 0.02, 0.955), (0.17, 0.142, 0.1), m["fabric"])
        for side in (-1, 1):
            block("Chest armour", (side * 0.118, -0.158, 1.47), (0.12, 0.03, 0.085), m["armor"], None, (-0.28, 0, side * 0.42), 0.012)
            block("Rib armour", (side * 0.165, -0.128, 1.32), (0.1, 0.03, 0.09), m["armor"], None, (0.05, 0, side * 0.75), 0.012)
        block("Control unit", (0, -0.185, 1.375), (0.17, 0.06, 0.125), m["dark"], bevel=0.014)
        block("Control screen", (-0.03, -0.217, 1.395), (0.085, 0.004, 0.05), m["cyan"], bevel=0.003)
        for i in range(3):
            block("Switch", (0.045, -0.217, 1.415 - i * 0.022), (0.03, 0.006, 0.011), m["amber" if i == 0 else "metal"], bevel=0.003)
        ring("Dial", (-0.05, -0.217, 1.342), (0, 1, 0), 0.012, 0.004, m["metal"])
        block("Unit stripe", (0.025, -0.217, 1.342), (0.075, 0.004, 0.01), m["orange"], bevel=0.002)
        for side in (-1, 1):
            hose("Life hose", ((side * 0.07, -0.205, 1.33), (side * 0.13, -0.3, 1.22), (side * 0.25, -0.12, 1.14), (side * 0.16, 0.16, 1.24)),
                 0.0145, m["dark"], None, ribs=30)
            block("Shoulder strap", (side * 0.125, -0.02, 1.572), (0.05, 0.25, 0.018), m["orange"], None, (0, side * 0.42, 0), 0.006)

        def belt(u, v):
            t = 2 * math.pi * u
            return Vector((math.cos(t) * 0.176, 0.01 + math.sin(t) * 0.151, 0.985 + 0.055 * v))

        surface("Belt", belt, 48, 2, m["dark"], closed=True, thickness=0.012, bevel=0.004)
        block("Buckle", (0, -0.158, 1.013), (0.07, 0.022, 0.05), m["metal"], bevel=0.008)
        for side in (-1, 1):
            block("Pouch", (side * 0.12, -0.128, 0.99), (0.066, 0.05, 0.085), m["fabric"], None, (0, 0, side * 0.68), 0.014)
            block("Pouch flap", (side * 0.121, -0.133, 1.022), (0.07, 0.054, 0.03), m["dark"], None, (0, 0, side * 0.68), 0.008)
        backpack(m)


def backpack(m):
    block("Pack", (0, 0.245, 1.38), (0.34, 0.17, 0.46), m["shell"], bevel=0.04)
    block("Pack base", (0, 0.245, 1.14), (0.3, 0.15, 0.08), m["dark"], bevel=0.02)
    block("Pack panel", (0, 0.334, 1.42), (0.2, 0.012, 0.26), m["dark"], bevel=0.008)
    block("Pack light", (0, 0.342, 1.5), (0.12, 0.006, 0.014), m["cyan"], bevel=0.002)
    block("Pack stripe", (0, 0.342, 1.35), (0.14, 0.006, 0.02), m["orange"], bevel=0.002)
    for side in (-1, 1):
        x = side * 0.205
        limb("Tank", (x, 0.26, 1.6), (x, 0.26, 1.18), [(0, 0.02), (0.1, 0.05), (0.9, 0.05), (1, 0.02)], m["orange" if side > 0 else "metal"], None, nu=24, nv=14, smooth=0)
        for z in (1.5, 1.28):
            ring("Tank band", (x, 0.26, z), (0, 0, 1), 0.051, 0.006, m["dark"])
        limb("Nozzle", (side * 0.1, 0.25, 1.12), (side * 0.1, 0.25, 1.03), [(0, 0.024), (1, 0.045)], m["metal"], None, nu=24, nv=6, smooth=0, thickness=0.004)


def arm(m, side):
    left = side == 1
    shoulder = Vector((side * 0.215, 0.01, 1.485))
    elbow = Vector((0.35, 0.0, 1.21)) if left else Vector((-0.4, 0.02, 1.25))
    wrist = Vector((0.27, -0.27, 1.19)) if left else Vector((-0.53, -0.11, 1.05))
    axis = (wrist - elbow).normalized()
    with Group("ArmLeft" if left else "ArmRight"):
        sleeve("Sleeve", (shoulder, elbow, wrist), [(0, 0.092), (0.25, 0.082), (0.5, 0.068), (0.72, 0.068), (1, 0.05)], m["fabric"])
        ball("Shoulder joint", shoulder, (0.098, 0.1, 0.1), m["fabric"])
        for layer, (mat, grow) in enumerate((("dark", 0.0), ("armor", 0.012))):

            def pad(u, v, layer=layer, grow=grow):
                yaw = math.radians(side * (90 - 95 + 190 * u))
                low = -28 + 26 * layer + 12 * math.sin(math.pi * u)
                pitch = math.radians(low + (86 - low) * v)
                r = 0.118 + grow
                return shoulder + Vector((side * 0.02 + r * math.sin(yaw) * math.cos(pitch), -r * math.cos(yaw) * math.cos(pitch), -0.018 + r * math.sin(pitch)))

            surface("Shoulder pad", pad, 32, 14, m[mat], thickness=0.011 * side, bevel=0.004)
        upper = shoulder.lerp(elbow, 0.56)
        limb("Arm stripe", upper, shoulder.lerp(elbow, 0.68), [(0, 0.0835), (1, 0.08)], m["orange"], None, nu=28, nv=2, smooth=0, thickness=0.003)
        limb("Forearm guard", elbow.lerp(wrist, 0.32), elbow.lerp(wrist, 0.86), [(0, 0.07), (0.4, 0.074), (1, 0.06)], m["armor"], None,
             arc=(60, 300), wrap=[(0, 0.7), (0.3, 1), (1, 0.85)], nu=28, nv=12, thickness=0.01, bevel=0.004)
        ring("Wrist ring", elbow.lerp(wrist, 0.94), axis, 0.052, 0.012, m["metal"])
        limb("Cuff", elbow.lerp(wrist, 0.95), wrist + axis * 0.03, [(0, 0.05), (1, 0.046)], m["dark"], None, nu=24, nv=3, smooth=0)
        if left:
            glove(m, wrist + axis * 0.05, axis, Vector((0, 0, 1)), side, 0.35)
            emitter = wrist + axis * 0.09 + Vector((0, 0, 0.04))
            limb("Emitter", emitter, emitter + Vector((0, 0, 0.016)), [(0, 0.04), (1, 0.034)], m["metal"], None, nu=32, nv=2, smooth=0)
            ring("Emitter light", emitter + Vector((0, 0, 0.017)), (0, 0, 1), 0.024, 0.0045, m["cyan"])
        else:
            glove(m, wrist + axis * 0.05, axis, Vector((0.75, -0.5, 0.2)), side, 0.9)


def glove(m, base, axis, palm_up, side, curl):
    """Padded glove: palm, four fingers in three segments, and a thumb."""
    up = (palm_up - axis * palm_up.dot(axis)).normalized()
    across = axis.cross(up)
    turn = Matrix((across, axis, up)).transposed().to_euler()
    block("Palm", base + axis * 0.028, (0.088, 0.09, 0.04), m["dark"], None, turn, 0.018)
    block("Knuckle guard", base + axis * 0.03 - up * 0.022, (0.076, 0.064, 0.014), m["shell"], None, turn, 0.006)
    for i in range(4):
        start = base + axis * 0.066 + across * (i - 1.5) * 0.0215
        heading, spot = axis.copy(), start
        for joint, length in enumerate((0.032, 0.025, 0.02)):
            angle = curl * (0.55 + 0.35 * joint) + 0.08 * i
            heading = (heading * math.cos(angle) + up * math.sin(angle)).normalized()
            end = spot + heading * length
            limb("Finger", spot - heading * 0.004, end, [(0, 0.0122), (0.8, 0.0115), (1, 0.008 if joint == 2 else 0.0112)], m["dark"], None, nu=10, nv=4, smooth=0)
            ball("Joint", spot, (0.0122,) * 3, m["dark"])
            spot = end
        ball("Tip", spot, (0.0085,) * 3, m["dark"])
    thumb = base + across * 0.045 * -side
    middle = thumb + (axis * 0.7 - across * side * 0.6 + up * 0.35).normalized() * 0.04
    limb("Thumb", thumb, middle, [(0, 0.016), (1, 0.0135)], m["dark"], None, nu=10, nv=4, smooth=0)
    limb("Thumb tip", middle, middle + (axis + up * 0.5).normalized() * 0.032, [(0, 0.0135), (0.7, 0.012), (1, 0.005)], m["dark"], None, nu=10, nv=5, smooth=0)


def leg(m, side):
    hip = Vector((side * 0.095, 0.01, 0.96))
    knee = Vector((0.145, -0.17, 0.6)) if side == 1 else Vector((-0.15, -0.05, 0.55))
    ankle = Vector((0.16, 0.0, 0.22)) if side == 1 else Vector((-0.19, 0.17, 0.2))
    shin = (ankle - knee).normalized()
    with Group("LegLeft" if side == 1 else "LegRight"):
        sleeve("Trouser", (hip, knee, ankle), [(0, 0.118), (0.22, 0.108), (0.5, 0.084), (0.7, 0.09), (1, 0.068)], m["fabric"], width=0.13)
        thigh = hip.lerp(knee, 0.3), hip.lerp(knee, 0.72)
        limb("Thigh guard", *thigh, [(0, 0.112), (1, 0.1)], m["armor"], None, arc=(-80 + side * 25, 80 + side * 25), wrap=[(0, 0.8), (0.4, 1), (1, 0.65)],
             nu=24, nv=10, thickness=0.01, bevel=0.004)
        limb("Thigh stripe", hip.lerp(knee, 0.78), hip.lerp(knee, 0.84), [(0, 0.093), (1, 0.09)], m["orange"], None, nu=28, nv=2, smooth=0, thickness=0.003)
        front = (Vector((0, -1, 0)) - shin * shin.dot(Vector((0, -1, 0)))).normalized()
        limb("Knee guard", knee - shin * 0.085, knee + shin * 0.08, [(0, 0.084), (0.5, 0.104), (1, 0.086)], m["dark"], None, arc=(-68, 68),
             wrap=[(0, 0.5), (0.5, 1), (1, 0.5)], nu=20, nv=12, thickness=0.013, bevel=0.005)
        block("Knee mark", knee + front * 0.116, (0.05, 0.01, 0.03), m["orange"], None, (0, 0, 0), 0.004)
        limb("Shin guard", knee.lerp(ankle, 0.27), knee.lerp(ankle, 0.8), [(0, 0.092), (0.3, 0.096), (1, 0.08)], m["armor"], None, arc=(-95, 95),
             wrap=[(0, 0.7), (0.3, 1), (1, 0.8)], ridge=0.05, nu=26, nv=12, thickness=0.011, bevel=0.004)
        ring("Ankle ring", knee.lerp(ankle, 0.93), shin, 0.072, 0.012, m["metal"])
        boot(m, ankle, side)
        if side == -1:
            holster(m, hip.lerp(knee, 0.5))


def boot(m, ankle, side):
    """Moon boot, toes dropped as they would hang in free fall."""
    before = set(bpy.data.objects)

    def upper(u, v):
        t = 2 * math.pi * u
        c, s = math.cos(t), math.sin(t)
        k = math.cos(v * math.pi / 2) ** 0.5
        heel = 0.09 if c < 0 else 0.185
        top = 0.17 - 0.075 * max(0, c) * (1 - v)
        return Vector((s * 0.068 * k, -(0.035 - 0.035 * v + c * heel * k), top * v**0.75))

    def sole(u, v):
        p = upper(u, 0) * 1.0
        grow = 1.09 if 0.2 < v < 0.95 else 1.02
        return Vector((p.x * grow, (p.y + 0.035) * grow - 0.035, -0.034 + 0.044 * v))

    surface("Boot", upper, 36, 14, m["fabric"], closed=True, smooth=0)
    surface("Sole", sole, 36, 6, m["dark"], closed=True, smooth=0)
    surface("Sole base", lambda u, v: Vector((sole(u, 0).x * v, (sole(u, 0).y + 0.035) * v - 0.035, -0.034)), 36, 2, m["dark"], closed=True, smooth=0)
    block("Toe cap", (0, -0.165, 0.04), (0.1, 0.1, 0.07), m["shell"], bevel=0.028)
    block("Boot strap", (0, -0.075, 0.105), (0.135, 0.035, 0.02), m["orange"], None, (0.5, 0, 0), 0.006)
    limb("Boot cuff", (0, 0, 0.1), (0, 0, 0.2), [(0, 0.082), (1, 0.08)], m["dark"], None, nu=28, nv=3, smooth=0, thickness=0.008)
    pose = Euler((0.5 if side == 1 else 0.75, 0, side * 0.16))
    for obj in set(bpy.data.objects) - before:
        obj.matrix_world = obj.matrix_basis
        obj.location = pose.to_matrix() @ (obj.location - Vector((0, 0, 0.15))) + ankle
        obj.rotation_euler = (pose.to_matrix() @ obj.rotation_euler.to_matrix()).to_euler()


def holster(m, thigh):
    """Compact sidearm on the right thigh: the only weapon he carries."""
    x, y, z = thigh + Vector((-0.125, 0, 0))
    block("Holster", (x, y, z), (0.035, 0.085, 0.17), m["dark"], None, (0.12, 0.06, 0), 0.012)
    block("Grip", (x - 0.004, y + 0.04, z + 0.115), (0.026, 0.036, 0.08), m["metal"], None, (0.45, 0.06, 0), 0.008)
    block("Slide", (x - 0.004, y - 0.005, z + 0.095), (0.03, 0.09, 0.03), m["dark"], None, (0.12, 0.06, 0), 0.006)
    block("Charge light", (x - 0.021, y, z + 0.03), (0.004, 0.04, 0.008), m["amber"], None, (0.12, 0.06, 0), 0.002)
