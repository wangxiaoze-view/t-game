# /// script
# dependencies = ["Pillow"]
# ///
"""uv run tools/detail_assets.py [slug ...]. Download CC0 originals once; ship only the adapted GLBs."""
from pathlib import Path
from io import BytesIO
from PIL import Image
import hashlib, json, struct, subprocess, sys, tempfile

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir()) / 'sunbay-regions'
OUT = ROOT / 'src' / 'regions' / 'art'
OUT.mkdir(exist_ok=True)
# source: triangle target, texture size, number of top-level nodes (zero = complete object)
MODELS = {
    'dutch_ship_medium': (32700, 768, 0),
    'namaqualand_cliff_01': (13400, 1024, 0),
    'namaqualand_cliff_02': (15600, 1024, 0),
    'rock_face_01': (8500, 768, 0),
    'large_castle_door': (11200, 768, 0),
    'bronze_whale_statue': (4000, 768, 0),
    'flower_gazania': (1800, 512, 1),
    'flower_ursinia': (1650, 512, 1),
    'wooden_crate_01': (3700, 512, 0),
    'wooden_barrels_01': (2900, 512, 1),
    'fire_hydrant': (7400, 512, 5),
    'pine_sapling_small': (8800, 512, 1),
    'croissant': (6500, 1024, 0),
    'carrot_cake': (9500, 1024, 0),
    'food_lychee_01': (6500, 768, 0),
    'food_pomegranate_01': (6500, 768, 0),
    'food_kiwi_01': (6500, 768, 0),
    'food_apple_01': (6500, 768, 0),
    'GothicBed_01': (14500, 768, 0),
    'painted_wooden_chair_01': (900, 512, 0),
    'mantel_clock_01': (9500, 512, 0),
    'vintage_suitcase': (9200, 512, 0),
    'vintage_oil_lamp': (7400, 512, 0),
    'wooden_bookshelf_worn': (9500, 768, 0),
    'book_encyclopedia_set_01': (6200, 512, 6),
}

def get(path, url, md5=None):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-fsSL', '--retry', '3', url, '-o', str(path)], check=True)
    if md5 and hashlib.md5(path.read_bytes()).hexdigest() != md5:
        raise ValueError('Unexpected download: '+str(path))
    return path


def compile_model(name):
    limit, resolution, subset = MODELS[name]
    manifest=json.loads(get(CACHE/(name+'.json'), 'https://api.polyhaven.com/files/'+name).read_bytes())
    main=manifest['gltf']['1k']['gltf']
    folder=CACHE/name
    def fetch(key,meta=None):
        meta=meta or main['include'][key]
        return get(folder/key,meta['url'],meta['md5'])
    src=json.loads(fetch('scene.gltf',main).read_bytes())
    fetch(src['buffers'][0]['uri'])
    subprocess.run(['node',ROOT/'tools'/'detail_mesh.js',folder,str(limit),str(subset)],check=True)
    glb=(folder/'geometry.glb').read_bytes()
    end=20+struct.unpack_from('<I',glb,12)[0]
    doc=json.loads(glb[20:end]);data=bytearray(glb[end+8:])
    doc.update(images=[],textures=[])
    doc['asset']['copyright']='Poly Haven CC0 | '+name+' | reduced geometry, repacked surfaces'
    for i,slot in enumerate(doc['materials']):
        m=src['materials'][int(slot['name'][8:])]
        doc['materials'][i]=m
        m.pop('extensions',None)
        pbr=m['pbrMetallicRoughness']
        for key,owner in [('baseColorTexture',pbr),('normalTexture',m),('metallicRoughnessTexture',pbr),('emissiveTexture',m)]:
            if key not in owner:continue
            idx=src['textures'][owner[key]['index']]['source']
            uri=src['images'][idx]['uri']
            im=Image.open(fetch(uri)).convert('RGB')
            size=resolution if key!='metallicRoughnessTexture' else resolution//2
            im.thumbnail((size,size),Image.Resampling.LANCZOS)
            mask=next((k for k in manifest if k.lower().endswith('alpha') and k.lower()[:-5] in uri.lower()),None)
            if key=='baseColorTexture' and mask:
                alpha=Image.open(fetch(mask+'.jpg',manifest[mask]['1k']['jpg'])).convert('L')
                im.putalpha(alpha.resize(im.size,Image.Resampling.LANCZOS))
                m.update(alphaMode='MASK',alphaCutoff=.38,doubleSided=True)
            buf=BytesIO();im.save(buf,'WEBP',quality=89 if key=='baseColorTexture' else 83,method=6)
            doc['images'].append(dict(bufferView=len(doc['bufferViews']),mimeType='image/webp'))
            doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=buf.tell()))
            data+=buf.getvalue();data+=bytes(-len(data)%4)
            owner[key]['index']=len(doc['textures'])
            doc['textures'].append({'extensions':{'EXT_texture_webp':{'source':len(doc['images'])-1}}})
        if 'occlusionTexture' in m:
            m['occlusionTexture']={'index':pbr['metallicRoughnessTexture']['index']}
    doc['extensionsUsed']=doc['extensionsRequired']=['EXT_texture_webp']
    doc['buffers'][0]['byteLength']=len(data)
    header=json.dumps(doc,separators=(',',':')).encode();header+=b' '*(-len(header)%4)
    (OUT/(name+'.glb')).write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(data),len(header),b'JSON')+header+struct.pack('<I4s',len(data),b'BIN\0')+data)

for name in sys.argv[1:] or MODELS:
    compile_model(name)
