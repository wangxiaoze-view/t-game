# /// script
# dependencies = ["Pillow", "numpy"]
# ///
"""Original repeatable ceramic relief and silk shop panels. uv run tools/ornament.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from math import cos, sin, pi, tau
import os
import numpy as np

OUT=Path(__file__).resolve().parents[1]/'src'/'regions'/'maps'
rand=np.random.default_rng(845)
N=1024
art=Image.new('RGB',(N,N),'#195359')
height=Image.new('L',(N,N),100)
ink=ImageDraw.Draw(art)
relief=ImageDraw.Draw(height)

def flower(cx,cy,r):
    def point(a,f):return cx+r*f*cos(a),cy+r*f*sin(a)
    def shape(points,fill,h,edge=6):
        ink.polygon(points,fill,outline='#eac287',width=edge)
        relief.polygon(points,h,outline=24,width=edge)
    for i in range(8):
        a=i*tau/8
        shape([point(a-.38,.44),point(a-.38,.94),point(a,1.04),point(a+.38,.94),point(a+.38,.44)],'#154062' if i%2 else '#176369',150)
        shape([point(a,.55),point(a-.13,.76),point(a,.92),point(a+.13,.76)],'#56afb1',184,4)
        for s in [-1,1]:
            ring=[point(a+s*.29,.84),point(a+s*.25,.7),point(a+s*.185,.59)]
            ink.line(ring,'#f8e5bf',width=6);relief.line(ring,191,width=6)
    for size,fill,h in [(.69,'#f5e4bf',143),(.59,'#2f8686',172),(.45,'#16415c',183),(.32,'#f5c26c',211),(.21,'#194551',133)]:
        shape([point(i*tau/16,size*(1 if i%2==0 else .68)) for i in range(16)],fill,h)
    ink.ellipse((cx-r*.065,cy-r*.065,cx+r*.065,cy+r*.065),'#fbe6c5')

for x in range(-1,3):
    for y in range(-1,3):
        flower(x*512+256,y*512+256,256)
        flower(x*512,y*512,123)
for i in [0,512,1023]:
    for d in [ink,relief]:
        color='#746551' if d is ink else 6
        d.line((0,i,N,i),color,width=5);d.line((i,0,i,N),color,width=5)
pixels=np.array(art,dtype=float)
noise=rand.normal(0,6,(N,N,1))
for n,amp in [(7,22),(33,12),(186,7)]:
    noise+=(np.array(Image.fromarray(rand.integers(0,255,(n,n),dtype=np.uint8)).resize((N,N),Image.Resampling.BICUBIC))[:,:,None]/255-.5)*amp
Image.fromarray(np.clip(pixels+noise,0,255).astype('uint8')).resize((768,768)).save(OUT/'arabesque.webp',quality=92)
h=np.asarray(height.filter(ImageFilter.GaussianBlur(2.6)),dtype=float)+.42*noise[:,:,0]
y,x=np.gradient(h)
n=np.stack([-x,y,np.full_like(h,42.)],axis=-1)
n/=np.linalg.norm(n,axis=2,keepdims=True)
Image.fromarray((128+127*n).astype('uint8')).resize((768,768)).save(OUT/'arabesque-n.webp',quality=87)
font=os.getenv('REGION_FONT','/System/Library/Fonts/Supplemental/Songti.ttc')
for i,(phrase,hue) in enumerate([('春水煎茶','#763024'),('枕河听雨','#31494c'),('锦绣云裳','#293749')]):
    im=Image.new('RGB',(256,1024),hue);d=ImageDraw.Draw(im)
    for margin in [9,18,28]:d.rectangle((margin,margin,255-margin,1023-margin),outline='#e3b675',width=3)
    for y in (103,920):
        for j in range(8):
            dx=29*cos(j*pi/4);dy=29*sin(j*pi/4)
            d.ellipse((113+dx,y-15+dy,143+dx,y+15+dy),outline='#d1a970',width=4)
    for j,c in enumerate(phrase):d.text((128,251+175*j),c,font=ImageFont.truetype(font,143),fill='#ffedbd',anchor='mm')
    im.save(OUT/f'silk{i}.webp',quality=93)
