"""Bake CMU subject 02 walk and jog trials into sagittal joint tracks.

python3 tools/bake_motion.py /folder/containing/02_01.amc/and/02_03.amc
Source: https://mocap.cs.cmu.edu/subjects/02/ (120 Hz; see public/MOCAP.txt).
Only use the X flexion channels on the matching ASF rig. Other axes, including
arm abduction, don't correspond to the hiker's neutral pose.
"""

from math import radians
from pathlib import Path
import sys
import json


def clip(trial, first, period):
    frames = []
    for line in (Path(sys.argv[1]) / f"02_{trial:02}.amc").read_text().splitlines():
        if line.startswith(("#", ":")) or not line.strip():
            continue
        if line.strip().isnumeric():
            frames.append({})
        else:
            joint, *values = line.split()
            frames[-1][joint] = list(map(float, values))

    def sample(i):
        frame = frames[i]
        root = frame["root"]
        # Source faces +Z. The hiker faces -Z. Centre pelvis yaw on the path.
        row = [
            root[1] * 0.0254 / 0.45,
            -radians(root[3]),
            radians(root[4]),
            -radians(root[5]),
            -radians(frame["lowerback"][0]),
            radians(frame["lowerback"][1] + frame["upperback"][1]),
        ]
        for hand in ("l", "r"):
            for bone in ("femur", "tibia", "foot", "humerus", "radius"):
                row.append(-radians(frame[hand + bone][0]))
        return row

    # Phase-align at the right/left knee peaks, then blend the small residual
    # drift over the cycle and decimate from 120 to 30 Hz.
    start, end = sample(first), sample(first + period)
    rows = []
    for i in range(0, period, 4):
        row = sample(first + i)
        rows.append([v + (a - b) * i / period for v, a, b in zip(row, start, end)])
    for channel in (0, 2, 3, 5, 9, 14):
        mean = sum(r[channel] for r in rows) / len(rows)
        for row in rows:
            row[channel] -= mean
    for row in rows:
        # Neutral shoulder angles of the captured T-stance differ from the
        # jacket. Restore shoulder excursion, and flip elbow hinge direction.
        for shoulder in (9, 14):
            row[shoulder] = row[shoulder] * 1.32 - (0.63 if trial == 3 else 0.28)
            row[shoulder + 1] *= -0.86
    return [[round(x, 4) for x in r] for r in rows]


tracks = {"walk": clip(1, 104, 132), "jog": clip(3, 24, 92)}
(Path(__file__).resolve().parents[1] / "src" / "nature" / "motion.json").write_text(
    json.dumps(tracks, separators=(",", ":")) + "\n"
)
