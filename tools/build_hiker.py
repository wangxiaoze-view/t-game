# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2.1", "trimesh>=4.6,<6", "scipy"]
# ///
"""Rebuild the clothed hiker GLB with uv run tools/build_hiker.py [path/to/base.obj]."""

import hashlib
import itertools
import json
import struct
import sys
from math import cos, pi, sin
from pathlib import Path
from urllib.request import urlopen

import numpy as np
import trimesh as tm

# MakeHuman hm08, CC0. Only use the head and neck; the outfit, equipment,
# skeleton and weights are authored below. Geometry units are metres, forward -Z.
source = "https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj"
merchant = '--merchant' in sys.argv
args = [arg for arg in sys.argv[1:] if arg != '--merchant']
if args:
    data = Path(args[0]).read_bytes()
else:
    with urlopen(source, timeout=30) as response:
        data = response.read()
if (
    hashlib.sha256(data).hexdigest()
    != "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c"
):
    raise ValueError("Unexpected MakeHuman base mesh; verify source before rebuilding")
output = Path(__file__).resolve().parents[1] / "src" / "nature" / ('merchant.glb' if merchant else 'hiker.glb')
rng = np.random.default_rng(313)
V = []
F = []
C = []
J = []
W = []
B = {}
nodes = []
P = []


def bone(n, p, parent=None):
    i = len(B)
    B[n] = i
    p = np.array(p)
    P.append(p)
    d = {"name": n, "translation": (p - (P[B[parent]] if parent else 0)).tolist()}
    nodes.append(d)
    if parent:
        nodes[B[parent]].setdefault("children", []).append(i)


bone("Pelvis", [0, 0.933, 0])
bone("Chest", [0, 1.041, 0], "Pelvis")
bone("Head", [0, 1.53, 0], "Chest")
for s, k in [(-1, "L"), (1, "R")]:
    bone("Arm" + k, [s * 0.206, 1.445, 0], "Chest")
    bone("Elbow" + k, [s * 0.257, 1.15, 0.015], "Arm" + k)
    bone("Thigh" + k, [s * 0.097, 0.935, 0], "Pelvis")
    bone("Knee" + k, [s * 0.107, 0.517, -0.024], "Thigh" + k)
    bone("Foot" + k, [s * 0.109, 0.109, 0.005], "Knee" + k)


def color(c):
    return (np.array(list(bytes.fromhex(c))) / 255) ** 2.2


def mesh(v, f, c, j):
    v = np.array(v)
    f = np.array(f)
    n = len(v)
    F.extend(f + len(V))
    V.extend(v)
    co = color(c) if isinstance(c, str) else c
    C.extend(np.minimum(1, co * rng.uniform(0.89, 1.08, (n, 1))))
    if type(j) == tuple:
        a, b, y, w = j
        t = np.clip((v[:, 1] - y) / w + 0.5, 0, 1)
        J.extend([[B[a], B[b], 0, 0]] * n)
        W.extend(np.array([t, 1 - t, t * 0, t * 0]).T)
    else:
        J.extend([[B[j], 0, 0, 0]] * n)
        W.extend([[1, 0, 0, 0]] * n)


def loft(rows, c, j="Chest", q=1, n=24, ruffle=0):
    v = []
    f = []
    for i, (y, x, z, w, h) in enumerate(rows):
        for l in range(n):
            a = l * pi * 2 / n
            r = 1 + ruffle * (sin(a * 7 + i * 0.73) + sin(a * 3 - i * 0.85) * 0.56)
            sq = lambda u: np.sign(u) * abs(u) ** q
            v.append(
                [
                    x + w * sq(cos(a)) * r,
                    y + ruffle * 0.12 * sin(a * 3 + i * 0.41),
                    z + h * sq(sin(a)) * r,
                ]
            )
            a = i * n + l
            b = i * n + (l + 1) % n
            if i:
                f.extend([[a - n, a, b], [a - n, b, b - n]])
    for i in range(1, n - 1):
        b = len(v) - n
        f.extend([[0, i, i + 1], [b, b + i + 1, b + i]])
    mesh(v, f, c, j)


def ell(p, r, c, j="Chest", q=1):
    a = tm.creation.icosphere(subdivisions=2)
    v = a.vertices
    mesh(p + np.sign(v) * abs(v) ** q * r, a.faces, c, j)


def line(p, q, r, c, j="Chest"):
    a = tm.creation.cylinder(r, segment=[p, q], sections=9)
    mesh(a.vertices, a.faces, c, j)


def path(pts, r, c, j="Chest"):
    for a, b in itertools.pairwise(pts):
        line(a, b, r, c, j)


# CC0 makehuman head and neck
vs = []
fs = []
g = ""
for l in data.decode().splitlines():
    if l.startswith("v "):
        vs.append(list(map(float, l.split()[1:])))
    if l.startswith("g "):
        g = l.split()[1]
    if l.startswith("f ") and g == "body":
        a, b, c, d = [int(u.split("/")[0]) - 1 for u in l.split()[1:]]
        fs.extend([[a, b, c], [c, d, a]])
v = np.array(vs)
f = np.array(fs)
f = f[v[f, 1].min(axis=1) > 5.44]
ix, f = np.unique(f, return_inverse=True)
v = v[ix]
x, y, z = v.T
co = np.tile(color("d89973"), (len(x), 1))
co[(abs(y - 6.58) < 0.089) & (z > 1.45) & (abs(x) < 0.22)] = color("a55244")
co[(y < 6.31) | (z < 0.1)] = color("aa6347")
co[(y > 7.5 - 0.52 * (0.95 - z)) | (y > 7.91)] = color("30211e")
co[(abs(y - 7.465 + 0.17 * (abs(x) - 0.3)) < 0.043) & (abs(x) > 0.14) & (abs(x) < 0.52) & (z > 1.2)] = (
    color("493129")
)
mesh((v - [0, 6.15, 0.43]) * [-0.107, 0.107, -0.107] + [0, 1.548, 0], f.reshape(-1, 3), co, "Head")
for s in (-1, 1):
    for z, r, c in [(-0.090, 0.016, "ece2d7"), (-0.105, 0.006, "392522"), (-0.111, 0.003, "140f10")]:
        ell([s * 0.033, 1.669, z], [r, r, r], c, "Head")
    ell([s * 0.065, 1.655, 0.005], [0.018, 0.056, 0.05], "372729", "Head")
ell([0, 1.665, 0.043], [0.079, 0.094, 0.048], "302322", "Head")
for i in range(28):
    a = i * 0.22
    ell(
        [0.067 * cos(a), 1.623 + 0.014 * sin(5 * a), 0.033 + 0.036 * sin(a)],
        [0.014, 0.032, 0.018],
        ["392821", "473128", "33211a"][i % 3],
        "Head",
    )
navy = "223336"
trim = "263436"
ochre = "df7324"
gold = "f39a38"
teal = "216465"
cream = "f4dfb4"
strap = "303c3e"
pants = "38464b"
brown = "965633"
if merchant:
    gold, ochre, teal, navy = 'f4e8cc', 'c3a781', '20635c', '393433'
    # Eyebrows and fine wire frames follow the head bone.
    for s in [-1, 1]:
        path([(s*.014,1.688,-.105),(s*.033,1.691,-.107),(s*.052,1.688,-.101)],.002,'4c3527','Head')
        path([(s*.034+.028*cos(i*pi/12),1.667+.024*sin(i*pi/12),-.117) for i in range(25)],.00165,'65432b','Head')
        line((s*.06,1.673,-.117),(s*.077,1.681,.012),.002,'885c39','Head')
    line((-.009,1.67,-.117),(.009,1.67,-.117),.002,'b48545','Head')
# brushed twill cap with peak
loft(
    [
        (1.702, 0, -0.025, 0.092, 0.109),
        (1.725, 0, -0.024, 0.093, 0.11),
        (1.773, 0, -0.024, 0.08, 0.098),
        (1.801, 0, -0.02, 0.051, 0.074),
        (1.81, 0, -0.016, 0.025, 0.042),
    ],
    teal,
    "Head",
    0.94,
)
ell([0, 1.7, -0.116], [0.095, 0.007, 0.08], navy, "Head")
ell([0, 1.74, -0.133], [0.03, 0.018, 0.003], cream, "Head", 0.55)
ell([0, 1.812, -0.02], [0.009, 0.005, 0.009], navy, "Head")
ell([0, 1.71, 0.083], [0.041, 0.009, 0.004], brown, "Head", 0.5)
# hiking shell
loft(
    [
        (y, 0, z, w, h)
        for y, z, w, h in [
            (0.866, 0, 0.215, 0.16),
            (0.895, 0, 0.22, 0.166),
            (0.919, 0, 0.218, 0.163),
            (0.94, 0.006, 0.207, 0.152),
            (0.96, 0.004, 0.199, 0.15),
            (1, 0.008, 0.181, 0.132),
            (1.03, 0, 0.17, 0.134),
            (1.048, 0, 0.177, 0.14),
            (1.07, 0, 0.162, 0.129),
            (1.11, 0, 0.164, 0.124),
            (1.14, 0, 0.161, 0.126),
            (1.16, -0.005, 0.159, 0.122),
            (1.208, 0, 0.166, 0.13),
            (1.257, -0.007, 0.177, 0.142),
            (1.318, -0.013, 0.191, 0.148),
            (1.39, -0.009, 0.21, 0.138),
            (1.453, 0, 0.233, 0.112),
            (1.49, 0, 0.184, 0.092),
            (1.525, 0, 0.085, 0.082),
        ]
    ],
    gold,
    ("Chest", "Pelvis", 1.026, 0.195),
    0.91,
    32,
    0.031,
)
loft(
    [
        (1.408, 0, 0.06, 0.16, 0.13),
        (1.456, 0, 0.045, 0.209, 0.185),
        (1.482, 0, 0.04, 0.2, 0.184),
        (1.501, 0, 0.026, 0.177, 0.164),
        (1.53, 0, 0.01, 0.151, 0.131),
        (1.56, 0, 0.01, 0.115, 0.112),
        (1.564, 0, 0.01, 0.078, 0.082),
    ],
    ochre,
    ruffle=0.045,
)
path(
    [
        (0, 0.88, -0.133),
        (0, 1.025, -0.143),
        (0, 1.17, -0.132),
        (0, 1.33, -0.166),
        (0, 1.41, -0.15),
        (0, 1.53, -0.125),
    ],
    0.006,
    navy,
)
ell([0, 0.91, 0.004], [0.173, 0.125, 0.119], pants, "Pelvis", 0.74)
for s, k in [(-1, "L"), (1, "R")]:
    j = "Thigh" + k
    h = "Knee" + k
    b = "Foot" + k
    a = "Arm" + k
    e = "Elbow" + k
    loft(
        [
            (y, s * x, z, w, h1)
            for y, x, z, w, h1 in [
                (0.154, 0.109, 0, 0.068, 0.069),
                (0.18, 0.109, 0, 0.083, 0.084),
                (0.198, 0.109, 0, 0.076, 0.079),
                (0.219, 0.109, 0, 0.078, 0.081),
                (0.24, 0.109, 0, 0.068, 0.07),
                (0.29, 0.108, 0.008, 0.073, 0.079),
                (0.36, 0.106, 0.01, 0.081, 0.087),
                (0.421, 0.106, 0.003, 0.075, 0.082),
                (0.45, 0.106, 0, 0.078, 0.085),
                (0.48, 0.105, -0.005, 0.073, 0.085),
                (0.5, 0.105, -0.015, 0.077, 0.083),
                (0.545, 0.104, -0.016, 0.078, 0.087),
                (0.567, 0.104, -0.005, 0.076, 0.089),
                (0.586, 0.103, -0.004, 0.079, 0.094),
                (0.65, 0.1, 0, 0.089, 0.102),
                (0.736, 0.098, 0.002, 0.098, 0.117),
                (0.827, 0.095, 0.002, 0.097, 0.117),
                (0.914, 0.09, 0.004, 0.092, 0.112),
                (0.957, 0.088, 0.004, 0.086, 0.105),
            ]
        ],
        pants,
        (j, h, 0.52, 0.166),
        0.9,
        20,
        0.036,
    )
    ell([s * 0.185, 0.72, 0.012], [0.025, 0.091, 0.077], "2c393d", j, 0.48)
    ell([s * 0.198, 0.778, 0.012], [0.017, 0.023, 0.082], "445050", j, 0.4)
    for y, w, z, c, r in [
        (0.023, 0.068, -0.054, "27272a", 0.023),
        (0.047, 0.064, -0.052, "644533", 0.018),
        (0.079, 0.063, -0.054, brown, 0.047),
        (0.074, 0.065, -0.134, trim, 0.038),
        (0.131, 0.066, 0.001, "74432e", 0.067),
        (0.176, 0.069, 0.002, trim, 0.021),
    ]:
        ell(
            [s * 0.109, y, z],
            [w, r, 0.146 if y < 0.09 and z > -0.1 else 0.069 if z < -0.1 else 0.085],
            c,
            b,
            0.48,
        )
    for i in range(5):
        line(
            [s * 0.109 - 0.033, 0.118 + i * 0.01, -0.113 + i * 0.012],
            [s * 0.109 + 0.033, 0.118 + i * 0.01, -0.113 + i * 0.012],
            0.003,
            cream,
            b,
        )
    loft(
        [
            (y, x * s, z, w, w * 1.108)
            for y, x, z, w in [
                (0.885, 0.264, 0, 0.049),
                (0.914, 0.264, 0.005, 0.056),
                (0.94, 0.264, 0.005, 0.063),
                (0.963, 0.264, 0.007, 0.057),
                (1.018, 0.263, 0.009, 0.065),
                (1.078, 0.26, 0.011, 0.073),
                (1.106, 0.26, 0.011, 0.068),
                (1.124, 0.26, 0.014, 0.074),
                (1.143, 0.257, 0.015, 0.067),
                (1.16, 0.257, 0.012, 0.071),
                (1.187, 0.257, 0.012, 0.065),
                (1.21, 0.252, 0.01, 0.073),
                (1.258, 0.246, 0.005, 0.075),
                (1.285, 0.239, 0, 0.077),
                (1.328, 0.23, 0, 0.08),
                (1.389, 0.221, 0, 0.083),
                (1.445, 0.206, 0, 0.08),
                (1.477, 0.202, 0, 0.066),
                (1.494, 0.195, 0, 0.037),
            ]
        ],
        gold,
        (a, e, 1.15, 0.14),
        0.94,
        20,
        0.045,
    )
    ell([s * 0.263, 0.899, 0], [0.054, 0.027, 0.062], ochre, e, 0.61)
    ell([s * 0.23, 1.41, 0], [0.07, 0.079, 0.089], ochre, a, 0.85)
    ell([s * 0.303, 1.369, 0], [0.006, 0.035, 0.035], navy, a)
    ell([s * 0.309, 1.369, 0], [0.004, 0.019, 0.019], cream, a)
    palm, finger = ('d79873', 'dda47b') if merchant else (navy, trim)
    ell([s * 0.265, 0.835, 0], [0.039, 0.079, 0.052], palm, e, 0.82)
    ell([s * 0.235, 0.823, -0.041], [0.019, 0.041, 0.021], finger, e)
    for i in range(4):
        ell([s * 0.264, 0.78 + 0.006 * i, -0.028 + i * 0.02], [0.024, 0.038, 0.012], finger, e)
    if merchant:
        continue
    # padded shoulder harness
    path(
        [
            (s * 0.154, 1.26, 0.185),
            (s * 0.141, 1.473, 0.107),
            (s * 0.125, 1.494, 0),
            (s * 0.113, 1.44, -0.107),
            (s * 0.109, 1.35, -0.15),
            (s * 0.126, 1.222, -0.112),
            (s * 0.147, 1.121, -0.079),
            (s * 0.162, 1.07, 0.134),
        ],
        0.027,
        strap,
    )
    line([s * 0.109, 1.34, -0.178], [s * 0.126, 1.223, -0.138], 0.008, teal)
    ell([s * 0.122, 1.238, -0.137], [0.022, 0.018, 0.016], trim, q=0.42)
def expedition_pack():
    line([-0.11, 1.302, -0.172], [0.11, 1.302, -0.172], 0.01, navy)
    ell([0.015, 1.302, -0.175], [0.024, 0.014, 0.008], trim, q=0.43)
    # waxed canvas expedition pack
    for p, r, c, q in [
        ([0, 1.243, 0.182], [0.181, 0.274, 0.121], navy, 0.45),
        ([0, 1.247, 0.206], [0.17, 0.264, 0.126], teal, 0.56),
        ([0, 1.02, 0.202], [0.173, 0.066, 0.122], "754536", 0.5),
        ([0, 1.433, 0.237], [0.182, 0.088, 0.121], "317975", 0.59),
        ([0, 1.399, 0.272], [0.17, 0.036, 0.089], teal, 0.5),
        ([0, 1.179, 0.316], [0.139, 0.101, 0.048], "25605a", 0.47),
        ([0, 1.242, 0.33], [0.137, 0.029, 0.038], "38817a", 0.41),
        ([0, 1.173, 0.367], [0.032, 0.028, 0.004], brown, 0.55),
        ([0, 1.173, 0.371], [0.023, 0.017, 0.003], cream, 0.85),
    ]:
        ell(p, r, c, q=q)
    for s in [-1, 1]:
        x = s * 0.102
        ell([0.179 * s, 1.19, 0.2], [0.042, 0.138, 0.064], navy, q=0.55)
        line([0.187 * s, 1.18, 0.2], [0.187 * s, 1.337, 0.2], 0.039, cream if s > 0 else "839d85")
        line([0.187 * s, 1.338, 0.2], [0.187 * s, 1.363, 0.2], 0.025, trim)
        ell([0.18 * s, 1.151, 0.2], [0.052, 0.097, 0.068], "34726a", q=0.65)
        path(
            [(x, 1.497, 0.282), (x, 1.458, 0.354), (x, 1.388, 0.359), (x, 1.32, 0.34), (x, 1.247, 0.361)],
            0.012,
            "723e24",
        )
        ell([x, 1.32, 0.351], [0.021, 0.022, 0.009], cream, q=0.43)
        ell([x, 1.32, 0.361], [0.014, 0.015, 0.003], brown, q=0.43)
    line([-0.21, 1.01, 0.334], [0.21, 1.01, 0.334], 0.072, "9eac89")
    for x in (-0.137, 0.137):
        line([x - 0.015, 1.01, 0.334], [x + 0.015, 1.01, 0.334], 0.075, strap)
if not merchant:
    expedition_pack()
else:
    # Tailored apron: folded front panel, contrast stitching, pocket and pen.
    rows = [(.625,.196,.19),(.646,.195,.19),(.81,.2,.176),(.915,.194,.176),(1.01,.179,.16),(1.11,.16,.16),(1.26,.127,.185),(1.39,.108,.194)]
    def panelpt(y,w,d,u):
        return [w*u,y,-d+(.026 if y>1 else .046)*u*u+.003*sin(u*13+y*8)]
    verts = [panelpt(*row,i/15) for row in rows for i in range(-15,16)]
    faces=[]
    for i in range(1,len(rows)):
        for n in range(30):
            a=i*31+n
            faces.extend([[a-31,a,a+1],[a-31,a+1,a-30]])
    mesh(verts,faces,teal,'Chest')
    for s in [-1,1]:
        path([panelpt(*row,s*.965) for row in rows],.0025,cream)
        path([(s*.081,1.38,-.179),(s*.097,1.47,-.15),(s*.117,1.503,-.064),(s*.106,1.519,.046),(s*.106,1.41,.19)],.012,brown)
        ell([s*.081,1.37,-.182],[.009,.009,.004],'e6b45a')
    ell([0,.97,-.171],[.112,.073,.013],teal,q=.35)
    line([-.108,1.034,-.182],[.108,1.034,-.182],.003,cream)
    line([.066,1.034,-.18],[.059,1.089,-.176],.006,brown)
    ell([-.05,1.276,-.19],[.045,.021,.004],cream,q=.44)
    for i in range(3):
        line([-.076,1.283-.007*i,-.196],[-.03+.006*i,1.283-.007*i,-.196],.0013,brown)
if not merchant:
    # Equipment fixed to the original chest joint. Piping, compression cord and
    # zip pulls project beyond the pack shell; the climbing clips have open centres.
    for s in (-1, 1):
        for a in range(9):
            y = 1.09 + a * .018
            line([s * .134, y, .352], [s * .134, y + .009, .352], .0017, cream)
        for h, z in [(1.435, .356), (1.391, .362), (1.216, .365)]:
            line([s * .118, h, z], [s * .082, h, z], .004, navy)
        for i in range(5):
            y = 1.267 + i * .021
            line([s * .069, y, .339], [s * .068, y + .02, .336], .0021, 'afb6a6')
            line([s * .069, y, .339], [-s * .068, y + .02, .34], .0025, 'dfbb76')
        for i in range(12):
            a = i * pi / 6
            line([s * .211, 1.01 + .058 * cos(a), .334 + .058 * sin(a)],
                 [s * .211, 1.01 + .058 * cos(a + pi/6), .334 + .058 * sin(a + pi/6)],
                 .0032, '4c604e')
        for i in range(3):
            y = 1.35 + i * .0045
            line([s * .187, y, .2], [s * .187, y + .0026, .2], .027, '91a4a2')
        for i in range(5):
            x = s * (.016 + .013 * i)
            line([x, 1.419, .365], [x + s * .006, 1.419, .365], .0016, cream)
        # Curved stitch lines on the cap and a contrasting edge on the visor.
        path([(s*.056,1.707,.065),(s*.055,1.738,.063),(s*.042,1.775,.055),
              (s*.019,1.799,.047),(0,1.812,-.016)],.00165,'99a69a','Head')
        for i in range(6):
            a = (i/6-.5)*1.28
            line([s*.092*cos(a),1.706,.092*sin(a)-.02],
                 [s*.092*cos(a+.115),1.706,.092*sin(a+.115)-.02],.0015,'e0ae70','Head')
        # Boot welt and rubber tread. Keep sole clearance identical to the existing rig.
        for i in range(6):
            z = -.155 + i * .041
            line([s*.109-.053,.014,z],[s*.109+.053,.014,z],.006, '262324','Foot'+('L' if s<0 else 'R'))
    for i in range(25):
        x = -.12 + .01*i
        line([x,1.245,.369],[x+.0063,1.245,.369],.0027,'b3a272')
    path([(.078,1.244,.37),(.089,1.225,.376),(.076,1.212,.376),(.067,1.229,.376),(.078,1.244,.37)],.0027,'d4d0af')
    for i in range(20):
        def clip(t):
            a = t*pi/10
            return (.162+.021*cos(a)+.009*sin(a),1.184+.044*sin(a),.328)
        line(clip(i),clip(i+1),.004,'ced2c8' if 6 <= i < 12 else 'dc481b')
# GLB: one skin, one draw, joint weights fade across sleeve and trouser folds.
v = np.array(V)
f = np.array(F)
m = tm.Trimesh(v, f, process=False)
norm = m.vertex_normals.copy()
norm[np.linalg.norm(norm, axis=1) < 0.1] = [0, 1, 0]
bin = bytearray()
views = []
acc = []


def buf(arr, typ, component=5126):
    data = np.array(arr, dtype={5126: "<f4", 5123: "<u2", 5121: "u1"}[component])
    views.append({"buffer": 0, "byteOffset": len(bin), "byteLength": data.nbytes})
    bin.extend(data.tobytes())
    bin.extend(b"\0" * (-len(bin) % 4))
    a = {"bufferView": len(views) - 1, "componentType": component, "count": len(data), "type": typ}
    if len(acc) == 0:
        a.update(min=data.min(axis=0).tolist(), max=data.max(axis=0).tolist())
    acc.append(a)
    return len(acc) - 1


attrs = {
    "POSITION": buf(v, "VEC3"),
    "NORMAL": buf(norm, "VEC3"),
    # Bind-space fabric coordinates: the weave follows every joint. Leave the
    # face and metallic accessories on the neutral swatch of the fabric atlas.
    "TEXCOORD_0": buf(np.where(
        (((v[:, 1] < 1.565) | (v[:, 1] > 1.701)) & (v[:, 1] > .19))[:, None],
        np.stack((v[:, 0] + .65*v[:, 2], v[:, 1] + .32*v[:, 2]), axis=-1) * 4.0,
        .5), 'VEC2'),
    "COLOR_0": buf(C, "VEC3"),
    "JOINTS_0": buf(J, "VEC4", 5121),
    "WEIGHTS_0": buf(W, "VEC4"),
}
assert len(v) < 65536, 'Hiker exceeds the 16-bit vertex budget'
ix = buf(f.flatten(), "SCALAR", 5123)
bm = np.tile(np.eye(4), (len(B), 1, 1))
bm[:, 3, :3] = -np.array(P)
ib = buf(bm, "MAT4")
nodes.append({"mesh": 0, "skin": 0, "name": "Hiker"})
g = {
    "asset": {
        "version": "2.0",
        "copyright": "Original Sunbay hiking outfit and rig; head adapted from MakeHuman hm08 (CC0 1.0)",
    },
    "scene": 0,
    "scenes": [{"nodes": [0, len(B)]}],
    "nodes": nodes,
    "meshes": [{"primitives": [{"attributes": attrs, "indices": ix, "material": 0}]}],
    "materials": [{"pbrMetallicRoughness": {"roughnessFactor": 0.81, "metallicFactor": 0}}],
    "skins": [{"inverseBindMatrices": ib, "joints": list(range(len(B))), "skeleton": 0}],
    "buffers": [{"byteLength": len(bin)}],
    "bufferViews": views,
    "accessors": acc,
}
t = json.dumps(g).encode()
t += b" " * (-len(t) % 4)
print(len(v), len(f), v.min(0), v.max(0))
assert len(v) < 65536
output.write_bytes(
    struct.pack("<4sIII4s", b"glTF", 2, len(t) + len(bin) + 28, len(t), b"JSON")
    + t
    + struct.pack("<I4s", len(bin), b"BIN\0")
    + bin
)
