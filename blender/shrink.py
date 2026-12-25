"""Store a GLB's numbers in fewer bytes (KHR_mesh_quantization); three.js reads it as is.

Run: uv run --no-project --with numpy python blender/shrink.py public/space/station.glb [--keep-size]
`--keep-size` leaves positions alone, for models whose parts carry other parts.
"""

import json
import struct
import sys
from pathlib import Path

import numpy as np

TYPES = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
VERTICES, INDICES = 34962, 34963


def load(path):
    data = path.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20 : 20 + size]), data[28 + size :]


def read(gltf, blob, index):
    accessor = gltf["accessors"][index]
    view = gltf["bufferViews"][accessor["bufferView"]]
    assert "byteStride" not in view, "already shrunk"
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    kind, width = TYPES[accessor["componentType"]], WIDTH[accessor["type"]]
    values = np.frombuffer(blob, kind, accessor["count"] * width, start).reshape(-1, width)
    return values / np.iinfo(kind).max if accessor.get("normalized") else values


class Store:
    """Collects the new, smaller buffers."""

    def __init__(self):
        self.data, self.views, self.accessors = bytearray(), [], []

    def add(self, values, kind, normalized=False, target=VERTICES):
        view = {"buffer": 0, "byteOffset": len(self.data), "target": target}
        stored = values
        if target == VERTICES:
            # Each vertex must start on a multiple of four bytes.
            gap = -values.shape[1] * values.itemsize % 4 // values.itemsize
            stored = np.pad(values, ((0, 0), (0, gap)))
            view["byteStride"] = stored.shape[1] * stored.itemsize
        view["byteLength"] = stored.nbytes
        self.data.extend(stored.tobytes())
        self.data.extend(b"\0" * (-len(self.data) % 4))
        self.views.append(view)
        code = next(k for k, v in TYPES.items() if v == values.dtype)
        self.accessors.append(
            {
                "bufferView": len(self.views) - 1,
                "componentType": code,
                "count": len(values),
                "type": kind,
                "normalized": normalized,
                "min": values.min(0).tolist(),
                "max": values.max(0).tolist(),
            }
        )
        return len(self.accessors) - 1


def shrink(path, keep_size):
    gltf, blob = load(path)
    store = Store()
    for number, mesh in enumerate(gltf["meshes"]):
        spots = [read(gltf, blob, part["attributes"]["POSITION"]) for part in mesh["primitives"]]
        low, high = np.min([s.min(0) for s in spots], 0), np.max([s.max(0) for s in spots], 0)
        middle, half = (low + high) / 2, float((high - low).max() / 2)
        for part, spot in zip(mesh["primitives"], spots):
            old, new = part["attributes"], {}
            if keep_size:
                new["POSITION"] = store.add(spot.astype(np.float32), "VEC3")
            else:
                new["POSITION"] = store.add(np.round((spot - middle) / half * 32767).astype(np.int16), "VEC3", True)
            if "NORMAL" in old:
                normal = read(gltf, blob, old["NORMAL"])
                new["NORMAL"] = store.add(np.round(normal * 127).astype(np.int8), "VEC3", True)
            if "TEXCOORD_0" in old:
                uv = np.clip(read(gltf, blob, old["TEXCOORD_0"]), 0, 1)
                new["TEXCOORD_0"] = store.add(np.round(uv * 65535).astype(np.uint16), "VEC2", True)
            if "COLOR_0" in old:
                tint = read(gltf, blob, old["COLOR_0"])
                kind = gltf["accessors"][old["COLOR_0"]]["type"]
                new["COLOR_0"] = store.add(np.round(tint * 255).astype(np.uint8), kind, True)
            order = read(gltf, blob, part["indices"])
            order = order.astype(np.uint16 if order.max() < 65535 else np.uint32)
            part["attributes"], part["indices"] = new, store.add(order, "SCALAR", target=INDICES)
        if not keep_size:
            node = next(n for n in gltf["nodes"] if n.get("mesh") == number)
            assert not {"children", "rotation", "scale", "translation"} & node.keys(), "apply the transform first"
            node["translation"], node["scale"] = middle.tolist(), [half] * 3

    gltf.update(accessors=store.accessors, bufferViews=store.views, buffers=[{"byteLength": len(store.data)}])
    for key in ("extensionsUsed", "extensionsRequired"):
        gltf[key] = sorted({*gltf.get(key, []), "KHR_mesh_quantization"})
    head = json.dumps(gltf, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    total = 28 + len(head) + len(store.data)
    before = path.stat().st_size
    path.write_bytes(
        struct.pack("<4sIIII", b"glTF", 2, total, len(head), 0x4E4F534A)
        + head
        + struct.pack("<II", len(store.data), 0x004E4942)
        + bytes(store.data)
    )
    print(path.name, before // 1024, "->", total // 1024, "KB")


for name in sys.argv[1:]:
    if not name.startswith("--"):
        shrink(Path(name), "--keep-size" in sys.argv)
