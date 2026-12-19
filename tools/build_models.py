# /// script
# dependencies = ["numpy", "Pillow"]
# ///
"""Build the original Sunbay architecture library with: uv run tools/build_models.py"""

from contextlib import contextmanager
from pathlib import Path
from math import pi, sin, cos, atan, hypot, tau
from io import BytesIO
import json, struct, subprocess, tempfile
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir()) / "sunbay-cc0"
CACHE.mkdir(exist_ok=True)
SOURCES = {
    "Tile": ("clay_roof_tiles_02", 2.65),
    "Stone": ("rustic_stone_wall", 2.4),
    "Timber": ("brown_planks_03", 1.55),
    "Lime": ("white_plaster_02", 2.2),
}

# The GLB contains one named node per prototype, one primitive per surface finish.
scene = dict(
    asset={"version": "2.0", "generator": "Sunbay architecture"},
    scene=0,
    scenes=[{"nodes": []}],
    nodes=[],
    meshes=[],
    materials=[],
    textures=[],
    images=[],
    accessors=[],
    bufferViews=[],
)
binary = bytearray()


def store(data):
    scene["bufferViews"].append(
        dict(buffer=0, byteOffset=len(binary), byteLength=len(data))
    )
    binary.extend(data)
    binary.extend(bytes(-len(binary) % 4))
    return len(scene["bufferViews"]) - 1


def source(slug, kind):
    path = CACHE / f"{slug}_{kind}.jpg"
    if not path.exists():
        url = f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{slug}/{slug}_{kind}_1k.jpg"
        subprocess.run(
            ["curl", "-fLsS", "--retry", "2", url, "-o", str(path)], check=True
        )
    return np.asarray(Image.open(path).convert("RGB"), dtype=float)


def texture(rgb, size):
    buf = BytesIO()
    Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")).resize(
        (size, size), Image.Resampling.LANCZOS
    ).save(buf, "JPEG", quality=89)
    idx = len(scene["textures"])
    scene["images"].append(
        dict(bufferView=store(buf.getvalue()), mimeType="image/jpeg")
    )
    scene["textures"].append(dict(source=idx))
    return {"index": idx}


finishes = [*SOURCES, "Trim", "Shutters", "Glass", "Brass", "Detail", "Lamp"]
for name in finishes:
    pbr = dict(
        metallicFactor=0.42 if name == "Brass" else 0,
        roughnessFactor={"Glass": 0.2, "Brass": 0.35}.get(name, 0.86),
    )
    mat = dict(name=name, pbrMetallicRoughness=pbr)
    if name in SOURCES:
        slug, _ = SOURCES[name]
        rgb = source(slug, "diff")
        # Preserve photographed tonal variation, but allow a different roof/wall stain per address.
        gray = rgb.mean(axis=2, keepdims=True)
        albedo = (
            (gray * 0.8 + rgb * 0.2)
            * (210 / gray.mean())
            * np.sqrt(source(slug, "ao") / 255)
        )
        size = {"Lime": 256, "Tile": 1024}.get(name, 512)
        pbr["baseColorTexture"] = texture(albedo, size)
        mat["normalTexture"] = dict(
            **texture(source(slug, "nor_gl"), size), scale=0.65 if name == "Lime" else 1
        )
    if name == "Lamp":
        mat["emissiveFactor"] = [1, 0.62, 0.22]
    scene["materials"].append(mat)

# Flat-shaded indexed faces, with physical texture coordinates and linear vertex colours.
parts = {}
frame = np.eye(3)
origin = np.zeros(3)


@contextmanager
def local(x=0, y=0, z=0, yaw=0, roll=0, pitch=0):
    global frame, origin
    old = frame, origin
    origin = origin + frame @ [x, y, z]
    for i, j, a in [(2, 0, yaw), (0, 1, roll), (1, 2, pitch)]:
        if a:
            rot = np.eye(3)
            rot[i, i] = rot[j, j] = cos(a)
            rot[j, i], rot[i, j] = sin(a), -sin(a)
            frame = frame @ rot
    yield
    frame, origin = old


def face(mat, color, points, uv=None):
    pos, norm, tex, tint, indices, tangents = parts.setdefault(
        mat, ([], [], [], [], [], [])
    )
    n = len(pos)
    xyz = np.array(points) @ frame.T + origin
    normal = np.cross(xyz[1] - xyz[0], xyz[2] - xyz[0])
    normal /= np.linalg.norm(normal)
    pos.extend(xyz)
    norm.extend([normal] * len(xyz))
    if uv is None:
        u, v = np.linalg.norm(xyz[1] - xyz[0]), np.linalg.norm(xyz[-1] - xyz[0])
        uv = [(0, v), (u, v), (u, 0), (0, 0)][: len(xyz)]
    if mat in SOURCES:
        uv = np.array(uv) / SOURCES[mat][1]
        tex.extend(uv)
        tangent, bitangent = np.linalg.solve(uv[1:3] - uv[0], xyz[1:3] - xyz[0])
        tangent /= np.linalg.norm(tangent)
        sign = np.sign(np.cross(normal, tangent) @ bitangent)
        tangents.extend([[*tangent, sign]] * len(xyz))
    for c in color if isinstance(color, list) else [color] * len(xyz):
        tint.append([round(255 * (b / 255) ** 2.2) for b in bytes.fromhex(c)] + [255])
    for i in range(2, len(xyz)):
        indices.extend((n, n + i - 1, n + i))


def box(mat, c, x, y, z, w, h, d):
    a, b = x - w / 2, x + w / 2
    l, t = y - h / 2, y + h / 2
    f, r = z + d / 2, z - d / 2
    face(mat, c, [(a, l, f), (b, l, f), (b, t, f), (a, t, f)])
    face(mat, c, [(b, l, r), (a, l, r), (a, t, r), (b, t, r)])
    face(mat, c, [(b, l, f), (b, l, r), (b, t, r), (b, t, f)])
    face(mat, c, [(a, l, r), (a, l, f), (a, t, f), (a, t, r)])
    face(mat, c, [(a, l, r), (b, l, r), (b, l, f), (a, l, f)])
    face(mat, c, [(a, t, f), (b, t, f), (b, t, r), (a, t, r)])


def drum(mat, c, y, h, r, top=None, N=24):
    if top is None:
        top = r
    for i in range(N):
        a, b = tau * i / N, tau * (i + 1) / N
        u, v = r * a, r * b
        base = (r * sin(a), y, r * cos(a)), (r * sin(b), y, r * cos(b))
        rim = (top * sin(a), y + h, top * cos(a)), (top * sin(b), y + h, top * cos(b))
        face(mat, c, [*base, *rim[::-1]], [(u, h), (v, h), (v, 0), (u, 0)])
        face(mat, c, [(0, y + h, 0), *rim])
        face(mat, c, [(0, y, 0), *base[::-1]])


def accessor(data, dtype, kind, component, **kw):
    arr = np.array(data, dtype=dtype)
    view = store(arr.tobytes())
    scene["bufferViews"][view]["target"] = 34963 if kind == "SCALAR" else 34962
    scene["accessors"].append(
        dict(bufferView=view, componentType=component, count=len(arr), type=kind, **kw)
    )
    return len(scene["accessors"]) - 1


def finish(name):
    primitives = []
    for mat, (p, n, uv, c, ix, tangent) in parts.items():
        assert len(p) < 65536 and np.isfinite(n).all()
        a = dict(
            POSITION=accessor(
                p,
                "<f4",
                "VEC3",
                5126,
                min=np.min(p, axis=0).tolist(),
                max=np.max(p, axis=0).tolist(),
            ),
            NORMAL=accessor(n, "<f4", "VEC3", 5126),
            COLOR_0=accessor(c, "u1", "VEC4", 5121, normalized=True),
        )
        if uv:
            a["TEXCOORD_0"] = accessor(uv, "<f4", "VEC2", 5126)
            a["TANGENT"] = accessor(tangent, "<f4", "VEC4", 5126)
        primitives.append(
            dict(
                attributes=a,
                indices=accessor(ix, "<u2", "SCALAR", 5123),
                material=finishes.index(mat),
            )
        )
    idx = len(scene["nodes"])
    scene["nodes"].append(dict(name=name, mesh=idx))
    scene["scenes"][0]["nodes"].append(idx)
    scene["meshes"].append(dict(name=name + "Parts", primitives=primitives))
    print(name, sum(len(v[4]) // 3 for v in parts.values()), "triangles")
    parts.clear()


wood, oak, dark, ivory, iron, gold = (
    "915636",
    "bc8150",
    "583526",
    "ffedc6",
    "374449",
    "ffbf52",
)
white = "ffffff"
sides = (-1, 1)


def window(x, y, z, flowers=False, shutters=True):
    with local(x, y, z):
        box("Trim", dark, 0, 0, 0.033, 1.16, 1.49, 0.11)
        face(
            "Glass",
            ["233d4b", "263b49", "8cc4d4", "c3e1e8"],
            [
                (-0.48, -0.65, 0.093),
                (0.48, -0.65, 0.093),
                (0.48, 0.65, 0.093),
                (-0.48, 0.65, 0.093),
            ],
        )
        for dx in [-0.47, 0, 0.47]:
            box("Detail", ivory, dx, 0, 0.12, 0.054, 1.32, 0.062)
        for dy in [-0.64, 0.21, 0.64]:
            box("Detail", ivory, 0, dy, 0.12, 1, 0.053, 0.063)
        box("Trim", oak, 0, -0.76, 0.13, 1.37, 0.105, 0.32)
        box("Trim", wood, 0, 0.76, 0.09, 1.32, 0.11, 0.24)
        if shutters:
            for s in sides:
                box("Shutters", white, s * 0.805, 0, 0.07, 0.416, 1.39, 0.087)
                for a in sides:
                    box("Detail", iron, s * 0.74, a * 0.48, 0.126, 0.29, 0.046, 0.024)
                for dy in range(-3, 4):
                    box(
                        "Detail",
                        "b59965",
                        s * 0.805,
                        dy * 0.105,
                        0.115,
                        0.31,
                        0.018,
                        0.022,
                    )
        if flowers:
            box("Trim", "a35632", 0, -0.72, 0.34, 1.25, 0.23, 0.28)
            box("Detail", oak, 0, -0.625, 0.34, 1.31, 0.059, 0.31)
            for i in range(9):
                with local(
                    (i - 4) * 0.135, -0.56 + 0.045 * sin(i * 4), 0.38, roll=i * 1.3
                ):
                    box("Detail", "527531", 0, 0, 0, 0.22, 0.135, 0.18)
                    box(
                        "Detail",
                        ["df3440", "ffac2e", "ff555e", "fff1cc"][i % 4],
                        0.05,
                        0.04,
                        0.1,
                        0.103,
                        0.12,
                        0.1,
                    )


def entrance(z):
    with local(z=z):
        for i in range(2):
            box(
                "Stone",
                "cabaa5",
                0,
                0.07 + i * 0.15,
                0.24,
                1.87 - i * 0.16,
                0.16,
                0.99 - i * 0.32,
            )
        box("Trim", dark, 0, 1.43, 0.04, 1.5, 2.45, 0.21)
        box("Timber", oak, 0, 1.425, 0.16, 1.17, 2.25, 0.09)
        for dy in [0.55, 1.38, 2.36]:
            box("Detail", wood, 0, dy, 0.22, 1.14, 0.094, 0.045)
        box("Glass", "36525b", 0, 1.88, 0.22, 0.87, 0.72, 0.055)
        for dx in [-0.44, 0, 0.44]:
            box("Detail", ivory, dx, 1.88, 0.26, 0.052, 0.77, 0.04)
        box("Detail", ivory, 0, 1.88, 0.26, 0.92, 0.057, 0.045)
        box("Brass", gold, 0.42, 1.23, 0.26, 0.085, 0.11, 0.11)
        for dy in [1.95, 2.35]:
            box("Detail", iron, 1, dy, 0.19, 0.26, 0.065, 0.34)
        box("Detail", "ffcc63", 1, 2.15, 0.215, 0.19, 0.38, 0.19)
        box("Detail", iron, 1, 2.37, 0.09, 0.075, 0.47, 0.1)


def house(tall):
    w, d, e = (3.5, 2.85, 5.84) if tall else (3.05, 2.55, 3.38)
    slope = 0.63 if tall else 0.77
    peak = e + w * slope
    box("Stone", "e6d7c6", 0, -0.2, 0, 2 * w + 0.2, 1.54, 2 * d + 0.2)
    box("Lime", white, 0, 1.83, 0, 2 * w, 2.6, 2 * d)
    box("Trim", dark, 0, 3.08, 0, 2 * w + 0.21, 0.23, 2 * d + 0.22)
    box(
        "Timber" if tall else "Lime",
        oak if tall else white,
        0,
        (3.14 + e) / 2,
        0,
        2 * w,
        e - 3.14,
        2 * d,
    )
    entrance(d)
    for s in sides:
        for k in sides:
            box("Timber", wood, k * (w - 0.06), 1.81, s * (d - 0.06), 0.24, 2.62, 0.24)
        with local(yaw=0 if s == 1 else pi):
            face(
                "Timber",
                wood,
                [(-w, e, d), (w, e, d), (0, peak, d)],
                [(0, w * slope), (2 * w, w * slope), (w, 0)],
            )
            for k in sides:
                window(k * (w - 0.99), 1.78, d, s == 1)
                if tall:
                    window(k * 2.22, 4.48, d, False, False)
            box("Trim", dark, 0, e, d + 0.06, 2 * w, 0.16, 0.16)
            for k in range(-2, 3):
                h = (w - abs(k) * 1.03) * slope
                box("Trim", dark, k * 1.03, e + h / 2, d + 0.05, 0.125, h, 0.14)
            if tall:
                box("Trim", dark, 0, 4.33, d + 0.04, 1.47, 2.34, 0.18)
                window(0, 4.56, d + 0.11, False, False)
            else:
                window(0, e + 0.86, d + 0.11, False, False)
        with local(yaw=s * pi / 2):
            for k in sides:
                window(k * d * 0.51, 1.78, w, False, False)
                if tall:
                    window(k * d * 0.51, 4.49, w, True)
        # Overhanging tile field, fascia, exposed purlins and rainwater pipes.
        span = w + 0.63
        length = span * hypot(1, slope)
        with local(s * span / 2, peak - span * slope / 2, 0, roll=-s * atan(slope)):
            box("Trim", dark, 0, 0.024, 0, length + 0.04, 0.19, 2 * d + 1.66)
            with local(y=0.166, yaw=s * pi / 2):
                box("Tile", white, 0, 0, 0, 2 * d + 1.71, 0.13, length + 0.09)
            for k in sides:
                box("Trim", oak, 0, 0.013, k * (d + 0.85), length + 0.04, 0.22, 0.115)
            for k in range(1, 5):
                box(
                    "Detail",
                    wood,
                    s * (k / 5 - 0.5) * length,
                    -0.11,
                    0,
                    0.145,
                    0.22,
                    2 * d + 1.49,
                )
        box("Trim", iron, s * span, e - 0.38, 0, 0.145, 0.15, 2 * d + 1.65)
        box("Detail", iron, s * (w + 0.095), e / 2, -d + 0.23, 0.105, e, 0.105)
        box("Detail", iron, s * (w + 0.3), e - 0.41, -d + 0.23, 0.56, 0.11, 0.11)
    box("Tile", white, 0, peak + 0.23, 0, 0.33, 0.22, 2 * d + 1.84)
    box("Stone", "d9c5ac", 1.98, peak - 0.23, -1.36, 0.76, 3.39, 0.83)
    box("Trim", "635745", 1.98, peak + 1.46, -1.36, 0.95, 0.17, 1.02)
    for k in sides:
        with local(1.98, peak + 1.53, -1.36 + k * 0.21):
            drum("Trim", "ab5233", 0, 0.36, 0.147, 0.119, 10)
    if tall:
        box("Timber", wood, 0, 3.11, d + 0.63, 6.95, 0.23, 1.3)
        for i in range(-3, 4):
            x = i * 1.08
            box("Trim", dark, x, 3.66, d + 1.19, 0.137, 1.21, 0.14)
            if i < 3:
                for k in sides:
                    with local(x + 0.54, 3.67, d + 1.19 + k * 0.033, roll=k * 0.605):
                        box("Detail", oak, 0, 0, 0, 1.29, 0.088, 0.064)
            if i % 2:
                with local(x, 2.7, d + 0.38, pitch=0.79):
                    box("Trim", wood, 0, 0, 0, 0.175, 1.02, 0.17)
        for y in (3.29, 4.08):
            box("Trim", oak, 0, y, d + 1.19, 6.75, 0.11, 0.18)
            for s in sides:
                box("Trim", oak, s * 3.24, y, d + 0.57, 0.12, 0.11, 1.2)
    finish("Chalet" if tall else "Cottage")


def clock():
    # Paving sits just above the path; the kerb continues below grade on the downhill side.
    box("Stone", "d8c3ac", 0, -0.26, 4.2, 9.2, 0.75, 14)
    for s in sides:
        box("Stone", "b69f85", s * 4.42, -0.18, 4.2, 0.36, 0.62, 14.04)
        box("Stone", "eee2c6", s * 3.96, 0.112, 5.03, 0.09, 0.022, 12.2)
        for z in (2.4, 10.45):
            with local(s * 4.19, 0, z):
                box("Stone", "d7c0aa", 0, 0.27, 0, 0.49, 0.54, 0.49)
                drum("Trim", iron, 0.54, 0.31, 0.2, 0.085, 12)
                drum("Trim", iron, 0.85, 1.98, 0.076, 0.056, 12)
                drum("Trim", iron, 2.83, 0.24, 0.094, 0.257, 6)
                drum("Lamp", "ffdd93", 3.07, 0.53, 0.234, 0.296, 6)
                for j in range(6):
                    with local(yaw=j * tau / 6):
                        box("Trim", iron, 0, 3.34, 0.27, 0.042, 0.58, 0.064)
                drum("Trim", iron, 3.6, 0.29, 0.39, 0.061, 6)
                drum("Brass", gold, 3.89, 0.112, 0.061)
    box("Stone", "eddcca", 0, 0.37, 0, 5.04, 2.45, 5.04)
    box("Lime", white, 0, 5.84, 0, 4.64, 8.54, 4.64)
    box("Stone", "d8c9b3", 0, 2.19, 2.39, 2.45, 1.4, 0.32)
    entrance(2.52)
    box("Timber", dark, 0, 11.53, 0, 4.25, 2.92, 4.25)
    for y, w, h in [
        (1.66, 5, 0.18),
        (6.74, 4.93, 0.22),
        (10.32, 5.4, 0.45),
        (13, 5.17, 0.28),
    ]:
        box("Trim", dark, 0, y, 0, w, h, w)
        box("Trim", oak, 0, y + h / 2, 0, w + 0.08, 0.087, w + 0.08)
    for i in range(4):
        with local(yaw=i * pi / 2):
            for s in sides:
                box("Stone", "cfb89d", s * 2.16, 5.9, 2.18, 0.43, 8.42, 0.42)
                box("Trim", oak, s * 1.94, 11.75, 2.15, 0.22, 2.58, 0.2)
                for j in range(9):
                    with local(s * 0.85, 10.79 + j * 0.236, 2.27, pitch=0.4):
                        box("Detail", wood, 0, 0, 0, 1.49, 0.205, 0.17)
            window(0, 4.76, 2.32, False, False)
            with local(0, 8.47, 2.33, pitch=pi / 2):
                drum("Trim", iron, 0, 0.15, 1.46, N=48)
                drum("Brass", gold, 0.15, 0.044, 1.35, N=48)
                drum("Trim", ivory, 0.194, 0.02, 1.27, N=48)
            for j in range(12):
                with local(0, 8.47, 2.57, roll=j * pi / 6):
                    box(
                        "Trim",
                        iron,
                        0,
                        1.086,
                        0,
                        0.096 if j % 3 == 0 else 0.056,
                        0.23,
                        0.046,
                    )
    with local(yaw=pi / 4):
        drum("Trim", "276167", 13.14, 1.61, 3.93, 2, 4)
        drum("Trim", "327574", 14.75, 3.57, 2, 0.1, 4)
    drum("Brass", gold, 18.29, 0.34, 0.22, 0.1)
    drum("Brass", gold, 18.63, 0.74, 0.038)
    box("Trim", "b73625", 0.45, 19.03, 0, 0.92, 0.42, 0.04)
    finish("Clock")
    for name, h, w in [("Hour", 0.68, 0.115), ("Minute", 0.99, 0.078)]:
        box("Trim", "252a32", 0, h / 2 - 0.067, 0, w, h + 0.134, 0.043)
        finish(name)


def rail(y, r, n):
    for i in range(n):
        with local(yaw=tau * i / n):
            box("Trim", iron, 0, y + 0.51, r, 0.059, 1.02, 0.059)
            with local(yaw=pi / n):
                for h in (0.42, 0.96):
                    box(
                        "Trim",
                        iron,
                        0,
                        y + h,
                        r * cos(pi / n),
                        2 * r * sin(pi / n) + 0.04,
                        0.053,
                        0.061,
                    )


def beacon():
    drum("Stone", "d7cabb", -0.95, 2.22, 2.85, 2.66, 32)
    for i in range(5):
        drum(
            "Lime",
            white if i % 2 == 0 else "df3427",
            1.27 + 2.24 * i,
            2.24,
            2.66 - 0.204 * i,
            2.66 - 0.204 * (i + 1),
            32,
        )
    entrance(2.65)
    for i in range(8):
        h = 3.24 + i * 1.12
        with local(y=h, yaw=i * pi / 2):
            with local(z=2.66 - (h - 1.27) * 0.204 / 2.24, pitch=pi / 2 - 0.091):
                drum("Trim", iron, -0.053, 0.15, 0.393)
                drum("Brass", gold, 0.097, 0.051, 0.31)
                drum("Glass", "23536a", 0.148, 0.014, 0.254)
    drum("Trim", iron, 12.47, 0.61, 1.65, 2.37)
    drum("Trim", "af3823", 13.08, 0.17, 2.48)
    rail(13.25, 2.33, 28)
    drum("Trim", iron, 13.25, 0.47, 1.48)
    drum("Glass", "558897", 13.72, 1.93, 1.31, N=12)
    for i in range(12):
        with local(yaw=i * tau / 12):
            box("Trim", iron, 0, 14.7, 1.315, 0.105, 2, 0.122)
            with local(yaw=pi / 12):
                box("Lamp", "fff5c4", 0, 14.72, 1.28, 0.505, 1.23, 0.031)
                box("Trim", iron, 0, 14.72, 1.32, 0.68, 0.051, 0.048)
    drum("Trim", iron, 15.65, 0.24, 1.71)
    drum("Trim", "c33325", 15.89, 1.44, 1.93, 0.28)
    drum("Brass", gold, 17.33, 0.27, 0.24, 0.137)
    drum("Trim", iron, 17.6, 0.87, 0.04)
    finish("Beacon")


def mill():
    drum("Stone", "e2c9aa", -0.9, 2.26, 2.95, 2.82, 32)
    drum("Lime", white, 1.36, 8.43, 2.82, 1.84, 32)
    entrance(2.81)
    for i in range(4):
        with local(yaw=i * pi / 2):
            for y in (4.27, 7.15):
                with local(y=y, z=2.82 - (y - 1.36) * 0.116, pitch=-0.116):
                    window(0, 0, 0, False, False)
    for y, r in [(1.36, 2.87), (5.73, 2.39), (9.73, 2.35)]:
        drum("Trim", dark, y, 0.175, r)
    drum("Timber", wood, 9.905, 1.05, 2.11, 1.93)
    drum("Tile", white, 10.955, 1.27, 2.51, 1.3)
    drum("Tile", white, 12.225, 0.74, 1.3, 0.16)
    drum("Brass", gold, 12.965, 0.29, 0.14)
    with local(y=9.16, z=1.65, pitch=pi / 2):
        drum("Trim", dark, 0, 1.51, 0.38)
    finish("Mill")
    for i in range(4):
        with local(roll=i * pi / 2):
            box("Trim", dark, 0, 3.41, 0, 0.19, 6.84, 0.21)
            box("Trim", wood, -1.26, 4.38, 0, 0.086, 4.81, 0.101)
            box("Trim", "fff1cb", -0.79, 4.39, -0.072, 0.86, 4.67, 0.045)
            box("Trim", oak, -0.34, 4.38, 0, 0.06, 4.81, 0.102)
            for j in range(12):
                box("Trim", wood, -0.64, 2 + j * 0.43, 0.062, 1.44, 0.051, 0.073)
    with local(pitch=pi / 2):
        drum("Trim", wood, 0, 0.32, 0.48, 0.39)
        drum("Trim", iron, 0.32, 0.15, 0.28, 0.22)
    finish("Sails")


house(False)
house(True)
clock()
beacon()
mill()
scene["buffers"] = [dict(byteLength=len(binary))]
header = json.dumps(scene, separators=(",", ":")).encode()
header += b" " * (-len(header) % 4)
out = ROOT / "src" / "architecture.glb"
out.write_bytes(
    struct.pack(
        "<4sIII4s", b"glTF", 2, 28 + len(header) + len(binary), len(header), b"JSON"
    )
    + header
    + struct.pack("<I4s", len(binary), b"BIN\0")
    + binary
)
print(out, out.stat().st_size)
