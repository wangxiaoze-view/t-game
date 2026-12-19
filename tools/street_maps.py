# /// script
# dependencies = ["Pillow"]
# ///
"""Generate street surface maps with uv run tools/street_maps.py."""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw, ImageOps, ImageFilter
import math, random, subprocess

maps = Path(__file__).resolve().parents[1] / 'src' / 'regions/maps'
rng = random.Random(237)

# Fold one licensed fir sprig into a full bough, with patchy frost on the upper needles.
sprig = Image.open(maps/'bough.webp').convert('RGBA')
branch = Image.new('RGBA', (640, 768))
ImageDraw.Draw(branch).polygon([(313,768),(326,768),(320,72)], '#564733')
for j in reversed(range(12)):
    for s in [-1,1]:
        t = j/12
        a = math.radians(s*(65-34*t+rng.uniform(-8,8)))
        length = int((287-154*t)*rng.uniform(.92,1.1))
        piece = sprig.resize((int(length*.86), length))
        alpha = piece.getchannel('A')
        cols = ('#162929','#52817a','#f9ffff') if rng.random()<.6 else ('#0c201c','#3e6760','#a8c1c7')
        piece = ImageOps.colorize(piece.convert('L'),cols[0],cols[2],mid=cols[1],blackpoint=22,midpoint=87,whitepoint=159)
        piece.putalpha(alpha.point(lambda v: min(255,v*1.5)))
        piece = piece.rotate(math.degrees(a),Image.Resampling.BICUBIC,expand=True)
        x = 320 - .31*length*math.sin(a) - piece.width/2
        y = 728 - 566*t - .31*length*math.cos(a) - piece.height/2
        branch.alpha_composite(piece,(int(x),int(y)))
branch = branch.crop(branch.getbbox()).resize((512,640), Image.Resampling.LANCZOS)
branch.save(maps/'fir.webp',quality=92)

# Woven kilim: serrated medallions, double guard stripes, edge binding and thread grain.
rug = Image.new('RGB',(512,1024),'#8e301d')
d = ImageDraw.Draw(rug)
cream, blue, yellow, red, ink = '#f1d5a0','#155864','#d68c3b','#b64120','#301d25'
def motif(x,y,r,c):
    d.polygon([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],c)
for b,c in enumerate([ink,cream,red,blue,yellow,ink,blue,cream,red]):
    i = b*8
    d.rectangle((i,i,511-i,1023-i),outline=c,width=8)
for s in [28,483]:
    for y in range(32,1012,32):
        motif(s,y,15,yellow);motif(s,y,7,ink)
for x in range(64,478,32):
    for y in [28,995]: motif(x,y,14,cream);motif(x,y,7,red)
for y in [232,512,792]:
    for r,c in [(152,ink),(144,cream),(132,blue),(106,red),(98,ink),(86,yellow),(64,cream),(58,blue),(36,ink),(28,red),(17,yellow)]:
        motif(256,y,r,c)
    for s in [-1,1]:
        for i in range(-4,5):
            motif(256+s*(154-abs(i)*25),y+i*25,12,cream)
            motif(256+s*(154-abs(i)*25),y+i*25,5,ink)
        for j in [-1,1]:
            for r,c in [(50,ink),(42,yellow),(31,blue),(20,cream),(13,red)]:motif(256+128*s,y+103*j,r,c)
for i in range(1024):
    d = ImageDraw.Draw(rug,'RGBA')
    d.line((0,i,511,i),(20,8,0,rng.randint(0,72)))
for i in range(0,512,3): d.line((i,0,i,1023),(255,217,151,35))
rug.save(maps/'kilim.webp', quality=94)

# A repeating, metre-scale road surface (Poly Haven, CC0).
for channel,key in [('diff','road'),('nor_gl','road-n')]:
    url = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_{channel}_1k.jpg'
    data = subprocess.check_output(['curl','-fsSL','--retry','3',url])
    im = Image.open(BytesIO(data)).resize((768,768),Image.Resampling.LANCZOS)
    if channel=='diff': im = ImageOps.autocontrast(im.convert('L'),cutoff=.2).point(lambda v: 63+.63*v)
    im.save(maps/(key+'.webp'),quality=89)
