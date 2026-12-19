# /// script
# dependencies = ["Pillow"]
# ///
"""Pack the selected Poly Haven CC0 glTFs, make regional maps. uv run tools/region_textures.py"""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont, ImageOps
import json, subprocess, struct, hashlib, tempfile, random, math, os

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir()) / 'sunbay-regions'
OUT = ROOT/'src'/'regions'/'models'
OUT.mkdir(exist_ok=True)
MAPS = ROOT/'src'/'regions'/'maps'

def get(url, key, md5=None):
    p = CACHE/key
    p.parent.mkdir(parents=True, exist_ok=True)
    if not p.exists():
        subprocess.run(['curl','-fLsS','--retry','3',url,'-o',str(p)],check=True)
    if md5 and hashlib.md5(p.read_bytes()).hexdigest()!=md5:
        raise ValueError('Incorrect download: '+str(p))
    return p

def model(slug):
    desc=json.loads(get('https://api.polyhaven.com/files/'+slug,slug+'.json').read_bytes())
    return desc,desc['gltf']['1k']['gltf']

def fetch(slug,rel,entry):
    return get(entry['url'],slug+'/'+rel,entry['md5'])

def pack(slug):
    desc,entry=model(slug)
    doc=json.loads(fetch(slug,'scene.gltf',entry).read_bytes())
    def resource(rel):return fetch(slug,rel,entry['include'][rel])
    data=bytearray(resource(doc['buffers'][0]['uri']).read_bytes())
    if slug=='fern_02':
        doc['materials'][0]['pbrMetallicRoughness'].pop('metallicRoughnessTexture')
        doc['textures']=doc['textures'][:2]
        doc['images']=doc['images'][:2]
    views={}
    for im in doc['images']:
        name=im.pop('uri')
        if name not in views:
            image=Image.open(resource(name)).convert('RGB')
            image.thumbnail((512,512),Image.Resampling.LANCZOS)
            alpha=slug=='fern_02' and '_diff_' in name
            if alpha:
                mask=Image.open(fetch(slug,'Alpha.jpg',desc['Alpha']['1k']['jpg']))
                image.putalpha(mask.convert('L').resize(image.size))
            buf=BytesIO();image.save(buf,'PNG' if alpha else 'JPEG',quality=84)
            data+=bytes(-len(data)%4)
            views[name]=dict(bufferView=len(doc['bufferViews']),mimeType='image/png' if alpha else 'image/jpeg')
            doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=buf.tell()))
            data+=buf.getvalue()
        im.update(views[name])
    data+=bytes(-len(data)%4)
    doc['buffers']=[dict(byteLength=len(data))]
    doc['asset']['copyright']='Poly Haven CC0: '+slug
    head=json.dumps(doc,separators=(',',':')).encode();head+=b' '*(-len(head)%4)
    (OUT/(slug+'.glb')).write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(head)+len(data),len(head),b'JSON')+head+struct.pack('<I4s',len(data),b'BIN\0')+data)

for name in ['fern_02','street_lamp_01','wooden_lantern_01','WoodenTable_01','tree_stump_01',
             'brass_pot_01','ceramic_pot','ceramic_vase_01','wicker_basket_02',
             'chinese_armchair','chinese_tea_table','tea_set_01',
             'outdoor_table_chair_set_01','painted_wooden_bench','planter_box_01']:
    pack(name)

for key,slug in dict(tile='grey_roof_tiles',blocks='sandstone_blocks_04',straw='thatch_roof_angled',stone='cobblestone_floor_03',snow='snow_03',coast='coast_sand_01',paving='precast_stone_paving',sand='sand_02',wood='brown_planks_03',lime='white_plaster_02').items():
    src=get(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{slug}/{slug}_nor_gl_1k.jpg',key+'.jpg')
    Image.open(src).resize((512,512),Image.Resampling.LANCZOS).save(MAPS/(key+'-n.webp'),quality=84)

# Individual ragged palm leaflets and folded midrib, plus a snow-dusted fir bough.
r=random.Random(954)
leaf=Image.new('RGBA',(512,1024),(43,79,24,0));draw=ImageDraw.Draw(leaf)
for i in range(82):
    y=i*12+8
    for side in [-1,1]:
        x=256+side*(32+181*math.sin(i/83*math.pi)**.72)*r.uniform(.78,1.13)
        tip=y-r.uniform(45,130);g=r.randint(94,151)
        draw.polygon([(256,y),(x,tip),(256,y+20)],(g-46,g,29))
        draw.polygon([(256,y+10),(x,tip),(256,y+20)],(g-67,g-22,24))
        draw.line([(256,y+9),(x,tip)],fill=(155,165,67),width=1)
draw.polygon([(249,1024),(256,0),(263,1024)],fill=(148,143,60))
leaf.save(MAPS/'frond.webp',quality=92)
meta,_=model('fir_tree_01')
def twig(k):return Image.open(fetch('fir_tree_01',k+'.jpg',meta[k]['1k']['jpg'])).crop((610,20,980,452))
branch=twig('twig_diff').convert('RGB'); mask=twig('twig_alpha').convert('L')
branch=ImageOps.colorize(ImageOps.grayscale(branch),'#102521','#c6dce4',mid='#749086',midpoint=85)
branch.putalpha(mask);branch.save(MAPS/'bough.webp',quality=93)

# Local shop nameplates; a CJK font is only needed when regenerating these textures.
font=os.getenv('REGION_FONT','/System/Library/Fonts/Supplemental/Songti.ttc')
for i,words in enumerate(['听雨茶楼','云水客栈','锦绣布庄','星港  ·  HARBOUR','ATLAS   COFFEE','NORTH   BANK']):
    board=Image.new('RGB',(768,160),['#1c3836','#472d24','#76372a','#142732','#293938','#183958'][i]);draw=ImageDraw.Draw(board)
    draw.rectangle((7,7,760,152),outline='#c0a36c',width=4)
    draw.text((384,75),words,font=ImageFont.truetype(font,105 if i<3 else 62),fill='#ffe4ae',anchor='mm')
    board.save(MAPS/f'sign{i}.webp',quality=95)
