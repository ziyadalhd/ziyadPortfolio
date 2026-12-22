"""The space warrior: layered armour, sealed helmet, cape and energy spear."""

import math

import bpy
from mathutils import Vector

from kit import ball, block, hose, limb, material, profile, ring, surface

AMBER = (1.0, 0.36, 0.06)


def palette():
    return {
        "suit": material("Undersuit", (0.012, 0.013, 0.016), roughness=0.7, bump=0.5, bump_scale=260),
        "steel": material("Dark steel", (0.028, 0.033, 0.044), 0.8, 0.38, wear=(0.3, 0.32, 0.36), coat=0.2),
        "plate": material("Slate plate", (0.075, 0.085, 0.105), 0.55, 0.44, wear=(0.36, 0.38, 0.42), bump=0.05, bump_scale=70),
        "bone": material("Ceramic plate", (0.27, 0.25, 0.225), 0.15, 0.48, wear=(0.8, 0.78, 0.74), bump=0.06, bump_scale=60),
        "brass": material("Brass trim", (0.55, 0.27, 0.1), 1.0, 0.32),
        "black": material("Visor glass", (0.004, 0.004, 0.006), 0.2, 0.08, coat=1.0),
        "cape": material("Cape", (0.16, 0.012, 0.014), roughness=0.82, bump=0.35, bump_scale=320),
        "glow": material("Energy", AMBER, glow=9),
    }


def build_warrior():
    """Return the root empty; the figure stands at the origin facing -Y."""
    root = bpy.data.objects.new("Warrior", None)
    bpy.context.collection.objects.link(root)
    mats = palette()
    for part in (torso, helmet, legs, arms, cape, spear):
        part(root, mats)
    return root


def shell(center, radii, squash=2.0):
    """Superellipsoid point from yaw and pitch in degrees; yaw 0 faces -Y."""

    def bend(value):
        return math.copysign(abs(value) ** (2 / squash), value)

    def point(yaw, pitch, grow=0.0):
        a, b = math.radians(yaw), math.radians(pitch)
        return Vector((
            center[0] + (radii[0] + grow) * bend(math.sin(a)) * bend(math.cos(b)),
            center[1] - (radii[1] + grow) * bend(math.cos(a)) * bend(math.cos(b)),
            center[2] + (radii[2] + grow) * bend(math.sin(b)),
        ))

    return point


def helmet(root, m):
    skull = shell((0, -0.005, 1.755), (0.108, 0.135, 0.15), 2.25)
    ball("Head core", (0, -0.005, 1.75), (0.1, 0.124, 0.14), m["black"], root)

    def brow(yaw):
        """Lower edge of the crown: dips to a point between the eyes."""
        return 4 + 17 * min(1, abs(yaw) / 62) if abs(yaw) < 78 else 21 - 60 * min(1, (abs(yaw) - 78) / 30)

    def crown(u, v):
        yaw = -180 + 360 * u
        point = skull(yaw, brow(yaw) + (90 - brow(yaw)) * v, 0.008)
        point.z += 0.012 * max(0, math.cos(math.radians(yaw))) * math.sin(math.pi * v)
        return point

    def jaw(u, v):
        yaw = -100 + 200 * u
        top = -7 + 17 * min(1, abs(yaw) / 62)
        point = skull(yaw, top + (-62 - top) * v, 0.006)
        chin = max(0, math.cos(math.radians(yaw)))
        point.y -= 0.03 * chin**6 * math.sin(math.pi * min(1, v * 0.8))
        point.x *= 1 - 0.2 * v * chin
        return point

    def slit(u, v):
        yaw = -60 + 120 * u
        middle = -2 + 17 * min(1, abs(yaw) / 62)
        thickness = 2.4 * (1 - (abs(yaw) / 60) ** 3) + 0.4
        return skull(yaw, middle + thickness * (v - 0.5) * 2, -0.001)

    surface("Helmet crown", crown, 96, 20, m["steel"], root, thickness=0.009, bevel=0.003)
    surface("Helmet jaw", jaw, 64, 16, m["plate"], root, thickness=0.009, bevel=0.003)
    surface("Visor light", slit, 48, 3, m["glow"], root, smooth=0)

    def crest(u, v):
        pitch = 24 + 128 * u
        yaw, tilt = (0, pitch) if pitch <= 90 else (180, 180 - pitch)
        base = skull(yaw, tilt, 0.004)
        outward = (base - Vector((0, 0, 1.755))).normalized()
        return base + outward * v * 0.034 * math.sin(math.pi * u) ** 0.5 + Vector((0, 0.03 * v, 0))

    surface("Helmet crest", crest, 32, 4, m["bone"], root, thickness=0.01, bevel=0.003)
    for side in (-1, 1):
        ring("Ear ring", (side * 0.112, 0.01, 1.745), (1, 0, 0), 0.032, 0.007, m["brass"], root)
        ball("Ear cap", (side * 0.112, 0.01, 1.745), (0.012, 0.028, 0.028), m["steel"], root)
        hose("Air hose", ((side * 0.066, -0.118, 1.655), (side * 0.13, -0.25, 1.64), (side * 0.2, -0.24, 1.55),
                          (side * 0.125, -0.165, 1.44)), 0.0135, m["suit"], root)
        ring("Hose seat", (side * 0.125, -0.168, 1.445), (side * 0.3, -1, 0.5), 0.017, 0.006, m["brass"], root)
        block("Cheek vent", (side * 0.052, -0.125, 1.672), (0.004, 0.02, 0.034), m["black"], root, (0, side * 0.35, side * 0.4), 0.001)


def torso(root, m):
    body = [(0, 0.15), (0.22, 0.142), (0.45, 0.135), (0.75, 0.175), (0.92, 0.155), (1, 0.07)]
    limb("Torso", (0, 0.01, 0.92), (0, 0.01, 1.62), body, m["suit"], root, flat=1.18)
    limb("Neck", (0, 0, 1.55), (0, 0, 1.7), [(0, 0.075), (1, 0.066)], m["suit"], root)
    trunk = shell((0, 0.01, 1.4), (0.205, 0.158, 0.19), 2.5)
    for side in (-1, 1):

        def chest(u, v, side=side):
            yaw = side * (4 + 78 * u)
            low = -36 + 26 * u
            point = trunk(yaw, low + (56 - low) * v, 0.012)
            point.y -= 0.02 * math.exp(-(((u - 0.35) / 0.35) ** 2)) * math.sin(math.pi * v)
            return point

        def back(u, v, side=side):
            yaw = side * (98 + 78 * u)
            return trunk(yaw, -34 + 92 * v, 0.012)

        surface("Chest plate", chest, 28, 20, m["plate"], root, thickness=-0.014 * side, bevel=0.004)
        surface("Back plate", back, 28, 20, m["steel"], root, thickness=-0.014 * side, bevel=0.004)

        for row in range(3):

            def belly(u, v, side=side, row=row):
                height = 1.255 - row * 0.062
                yaw = math.radians(side * (5 + (60 - row * 5) * u))
                radius = 0.152 - row * 0.002
                z = height - 0.052 * v + 0.022 * u - 0.012 * (1 - u)
                return Vector((math.sin(yaw) * radius * 1.12, 0.01 - math.cos(yaw) * radius, z))

            surface("Belly plate", belly, 16, 5, m["steel"], root, thickness=0.01 * side, bevel=0.003)

        def tasset(u, v, side=side):
            yaw = math.radians(side * (14 + 62 * u))
            flare = 0.17 + 0.055 * v
            drop = 0.23 - 0.07 * abs(u - 0.4) ** 1.5 * 3
            return Vector((math.sin(yaw) * flare * 1.12, 0.01 - math.cos(yaw) * flare, 1.02 - drop * v))

        def trim(u, v):
            low = tasset(u, 0.955 + 0.045 * v)
            return low + Vector((low.x, low.y - 0.01, 0)).normalized() * 0.0135

        surface("Hip trim", trim, 18, 2, m["brass"], root, thickness=0.003 * side, smooth=0)
        surface("Hip plate", tasset, 18, 12, m["plate"], root, thickness=0.012 * side, bevel=0.004)

    chest_light(root, m)
    power_pack(root, m)
    limb("Belt", (0, 0.01, 1.0), (0, 0.01, 1.055), [(0, 0.172), (1, 0.168)], m["steel"], root, flat=1.14, nv=2, bevel=0.004, thickness=0.006)
    block("Buckle", (0, -0.178, 1.027), (0.07, 0.024, 0.06), m["brass"], root, bevel=0.01)
    limb("Collar", (0, 0.02, 1.565), (0, 0.012, 1.655), [(0, 0.15), (0.5, 0.108), (1, 0.104)], m["steel"], root, thickness=0.01, bevel=0.003, flat=1.05)
    block("Loin plate", (0, -0.185, 0.905), (0.075, 0.014, 0.19), m["steel"], root, (0.1, 0, 0), 0.01)


def chest_light(root, m):
    """A sternum plate carrying a narrow light that repeats the visor's angle."""
    block("Sternum", (0, -0.163, 1.41), (0.05, 0.02, 0.23), m["steel"], root, (-0.04, 0, 0), 0.008)
    for side in (-1, 1):
        block("Chest light", (side * 0.013, -0.178, 1.462), (0.036, 0.006, 0.0065), m["glow"], root, (0, -side * 0.6, 0), 0.002)
    for row in range(4):
        block("Sternum vent", (0, -0.175, 1.4 - row * 0.022), (0.028 - row * 0.003, 0.006, 0.006), m["black"], root, bevel=0.002)


def power_pack(root, m):
    """Life support and twin thrusters, worn over the cape."""
    block("Pack", (0, 0.225, 1.42), (0.25, 0.13, 0.3), m["plate"], root, bevel=0.03)
    block("Pack spine", (0, 0.295, 1.42), (0.05, 0.03, 0.24), m["steel"], root, bevel=0.01)
    block("Pack light", (0, 0.312, 1.46), (0.012, 0.006, 0.1), m["glow"], root, bevel=0.002)
    for side in (-1, 1):
        x = side * 0.15
        limb("Thruster", (x, 0.25, 1.62), (x, 0.25, 1.2), [(0, 0.02), (0.12, 0.05), (0.7, 0.054), (0.85, 0.036), (1, 0.058)], m["steel"], root)
        ring("Thruster band", (x, 0.25, 1.5), (0, 0, 1), 0.053, 0.006, m["brass"], root)
        ball("Thruster core", (x, 0.25, 1.215), (0.04, 0.04, 0.01), m["glow"], root)


def legs(root, m):
    poses = {
        -1: ((-0.1, 0.01, 0.97), (-0.17, -0.07, 0.54), (-0.2, 0.0, 0.1)),
        1: ((0.1, 0.01, 0.97), (0.19, -0.03, 0.54), (0.25, 0.09, 0.1)),
    }
    for side, (hip, knee, ankle) in poses.items():
        limb("Thigh", hip, knee, [(0, 0.105), (0.35, 0.1), (1, 0.066)], m["suit"], root)
        limb("Calf", knee, ankle, [(0, 0.064), (0.3, 0.075), (1, 0.046)], m["suit"], root)
        limb("Thigh plate", Vector(hip).lerp(Vector(knee), 0.2), Vector(hip).lerp(Vector(knee), 0.86),
             [(0, 0.108), (0.4, 0.108), (1, 0.074)], m["plate"], root, arc=(-100, 100), wrap=[(0, 0.7), (0.35, 1), (1, 0.42)], ridge=0.06, thickness=0.011, bevel=0.004)
        limb("Greave", Vector(knee).lerp(Vector(ankle), 0.1), Vector(knee).lerp(Vector(ankle), 0.97),
             [(0, 0.07), (0.3, 0.08), (1, 0.056)], m["plate"], root, arc=(-125, 125), wrap=[(0, 0.5), (0.3, 1), (1, 0.9)], ridge=0.14, thickness=0.011, bevel=0.004)
        limb("Calf guard", Vector(knee).lerp(Vector(ankle), 0.14), Vector(knee).lerp(Vector(ankle), 0.85),
             [(0, 0.072), (0.3, 0.086), (1, 0.056)], m["steel"], root, arc=(135, 225), thickness=0.009, bevel=0.003)
        limb("Knee guard", Vector(knee) + Vector((0, 0, 0.085)), Vector(knee) + Vector((0, 0, -0.075)),
             [(0, 0.07), (0.45, 0.088), (1, 0.07)], m["steel"], root, arc=(-70, 70), wrap=[(0, 0.35), (0.45, 1), (1, 0.4)],
             ridge=0.2, thickness=0.011, bevel=0.004)
        for edge in (-1, 1):
            low = Vector(knee).lerp(Vector(ankle), 0.34) + Vector((edge * 0.066, -0.068, 0))
            limb("Shin light", low, low + Vector((-edge * 0.014, 0.022, -0.15)), [(0, 0.002), (0.5, 0.006), (1, 0.002)], m["glow"], root, nu=8)
        boot(root, m, side, ankle)


def boot(root, m, side, ankle):
    x, y, _ = ankle
    turn = side * 0.3
    forward = Vector((math.sin(turn), -math.cos(turn), 0))
    sideways = Vector((-forward.y, forward.x, 0))

    def last(u, v, grow=0.0, height=1.0):
        """Closed boot upper: tall at the ankle and low, rounded at the toe."""
        a = 2 * math.pi * u
        reach = Vector((math.cos(a) * (0.145 if math.cos(a) > 0 else 0.085), math.sin(a) * 0.056, 0))
        k = math.cos(v * math.pi / 2) ** 0.55
        lean = -0.055 * v
        top = 0.135 - 0.05 * max(0, math.cos(a)) * (1 - v)
        spot = Vector((x, y, 0)) + forward * (0.045 + lean + reach.x * k * (1 + grow)) + sideways * reach.y * k * (1 + grow)
        spot.z = 0.012 + top * v**0.8 * height
        return spot

    surface("Boot", last, 40, 14, m["steel"], root, closed=True)
    surface("Sole", lambda u, v: last(u, 0.0, 0.1) * 1 + Vector((0, 0, 0.026 * v - 0.012)), 40, 2, m["suit"], root, closed=True, thickness=0.006, smooth=0)
    block("Toe cap", Vector((x, y, 0.045)) + forward * 0.15, (0.07, 0.06, 0.045), m["plate"], root, (0, 0, turn), 0.018)
    limb("Boot cuff", (x, y, 0.09), (x, y, 0.185), [(0, 0.07), (1, 0.066)], m["plate"], root, thickness=0.007, bevel=0.003)


def arms(root, m):
    poses = {
        -1: ((-0.225, 0.01, 1.5), (-0.4, 0.045, 1.27), (-0.47, -0.2, 1.33)),
        1: ((0.225, 0.01, 1.5), (0.36, 0.055, 1.245), (0.37, -0.05, 0.995)),
    }
    for side, (shoulder, elbow, wrist) in poses.items():
        shoulder, elbow, wrist = Vector(shoulder), Vector(elbow), Vector(wrist)
        ball("Shoulder", shoulder, (0.075, 0.075, 0.075), m["suit"], root)
        limb("Upper arm", shoulder, elbow, [(0, 0.068), (0.4, 0.066), (1, 0.05)], m["suit"], root)
        limb("Forearm", elbow, wrist, [(0, 0.05), (0.3, 0.056), (1, 0.036)], m["suit"], root)
        ball("Elbow", elbow, (0.055, 0.055, 0.055), m["steel"], root)
        limb("Bracer", elbow.lerp(wrist, 0.16), elbow.lerp(wrist, 0.95), [(0, 0.062), (0.3, 0.069), (1, 0.05)],
             m["plate"], root, arc=(-150, 150), ridge=0.08, thickness=0.01, bevel=0.003)
        ring("Wrist ring", elbow.lerp(wrist, 0.96), wrist - elbow, 0.052, 0.006, m["brass"], root)
        pauldron(root, m, side, shoulder)
        hand(root, m, side, elbow, wrist, grips=side == -1)


def pauldron(root, m, side, shoulder):
    """Three overlapping domes stepping down the upper arm."""
    for layer, finish in enumerate(("steel", "steel", "bone")):
        grow = 0.012 * layer
        center = shoulder + Vector((side * (0.045 - 0.017 * layer), 0, -0.085 + 0.052 * layer))
        dome = shell(center, (0.108 + grow, 0.105 + grow, 0.092 + grow), 2.3)

        def plate(u, v, dome=dome, layer=layer):
            yaw = side * (90 - 98 + 196 * u)
            low = -8 + 10 * math.sin(math.pi * u)
            return dome(yaw, low + (88 - low) * v)

        surface("Pauldron", plate, 40, 14, m[finish], root, thickness=0.012 * side, bevel=0.004)
    ring("Pauldron stud", shoulder + Vector((side * 0.118, -0.045, 0.045)), (side, -0.5, 0.5), 0.016, 0.005, m["brass"], root)


def hand(root, m, side, elbow, wrist, grips):
    axis = (wrist - elbow).normalized()
    palm = wrist + axis * 0.045
    ball("Palm", palm, (0.034, 0.04, 0.046), m["suit"], root)
    block("Hand plate", palm + Vector((side * 0.03, 0, 0.005)), (0.014, 0.06, 0.06), m["steel"], root, bevel=0.005)
    for i in range(4):
        offset = (i - 1.5) * 0.021
        if grips:
            ring("Finger", (SPEAR.x, SPEAR.y, palm.z + offset), (0, 0, 1), 0.027, 0.0115, m["suit"], root)
        else:
            base = palm + Vector((0, offset, -0.03))
            knuckle = base + Vector((side * 0.008, 0, -0.035))
            limb("Finger", base, knuckle, [(0, 0.012), (1, 0.011)], m["suit"], root)
            limb("Fingertip", knuckle, knuckle + Vector((-side * 0.022, -0.004, -0.024)), [(0, 0.011), (0.7, 0.01), (1, 0.003)], m["suit"], root)


SPEAR = Vector((-0.49, -0.262, 0))


def spear(root, m):
    x, y, _ = SPEAR
    limb("Spear shaft", (x, y, 0.0), (x, y, 1.98), [(0, 0.012), (1, 0.012)], m["steel"], root, nu=16)
    for z in (0.06, 0.95, 1.16, 1.52, 1.9):
        limb("Spear band", (x, y, z), (x, y, z + 0.045), [(0, 0.017), (1, 0.017)], m["brass"], root, nu=16, nv=2, thickness=0.002, bevel=0.002)
    limb("Spear neck", (x, y, 1.94), (x, y, 2.06), [(0, 0.014), (0.6, 0.032), (1, 0.02)], m["steel"], root, nu=16)

    def blade(width, low, high, depth):
        def point(u, v):
            a = 2 * math.pi * u
            half = width * profile([(0, 0.35), (0.22, 1), (1, 0.0)], v)
            return Vector((x + math.cos(a) * half, y + math.sin(a) * depth * (1 - v), low + (high - low) * v))
        return point

    surface("Energy blade", blade(0.03, 2.05, 2.46, 0.007), 24, 20, m["glow"], root, closed=True)
    for side in (-1, 1):

        def prong(u, v, side=side):
            reach = 0.034 + 0.03 * math.sin(math.pi * min(1, v * 0.85 + 0.1))
            return Vector((x + side * (reach + 0.012 * u * (1 - v)), y + 0.004 * (u - 0.5), 2.02 + 0.24 * v))

        surface("Prong", prong, 3, 14, m["steel"], root, thickness=0.01, bevel=0.002)


def cape(root, m):
    """Heavy cloth pinned at both shoulders and blown to the figure's left."""

    def cloth(u, v):
        across = (u - 0.5) * 2
        fall = v**0.92
        spread = 0.2 + 0.26 * v
        folds = math.sin(across * 9 + 1.6 * v) * 0.6 + math.sin(across * 17 + 3 * v + 1) * 0.25
        x = across * spread + 0.52 * v**1.7
        y = 0.15 - 0.09 * across**2 * (1 - v) + 0.4 * v**1.35 + folds * 0.075 * v**0.8
        z = 1.565 - 0.03 * across**2 - 1.32 * fall + 0.17 * v**2 * across + 0.05 * math.sin(across * 5 + 6 * v) * v**2
        return Vector((x, y, z))

    surface("Cape", cloth, 110, 80, m["cape"], root, thickness=0.004)
    for side in (-1, 1):
        ring("Cape clasp", (side * 0.13, -0.075, 1.555), (side * 0.3, -1, 0.8), 0.02, 0.006, m["brass"], root)
