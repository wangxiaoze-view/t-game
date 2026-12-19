# /// script
# dependencies = ["Pillow"]
# ///
"""Original alpha-cut willow sprays. Optional: uv run tools/willow.py."""
from pathlib import Path
from random import Random
from math import sin, pi
from PIL import Image,ImageDraw

rng=Random(351)
im=Image.new('RGBA',(512,2048),(97,129,42,0))
draw=ImageDraw.Draw(im)
for branch in range(5):
    length=rng.randrange(1490,1850) if branch!=2 else 1910
    def stem(t):
        return (255+17*sin(t*9+branch)+69*(branch-2)*min(1,t*4),length*t)
    draw.line([stem(i/60) for i in range(61)],(114,104,35),4)
    for j in range(53):
        t=(j+rng.random()*.7)/53
        x,y=stem(t);side=1 if j%2 else -1
        width=rng.uniform(7,15);bend=side*rng.uniform(29,78);fall=rng.uniform(64,143)
        c=rng.randint(99,156);hue=rng.randint(-15,12)
        def mid(s):return (x+bend*(1-(1-s)**2),y+fall*s)
        for k in [-1,1]:
            edge=[(mid(i/8)[0]+sin(pi*i/8)*width*k,mid(i/8)[1]) for i in range(9)]
            draw.polygon(edge+[mid(i/8) for i in range(8,-1,-1)],(c-43+hue+13*k,c+16*k,32+8*k))
        draw.line([mid(i/8) for i in range(9)],(c+23,c+39,76),1)
im.resize((256,1024),Image.Resampling.LANCZOS).save(Path(__file__).resolve().parents[1]/'src'/'regions/maps/willow.webp',quality=92)
