"""Install the pinned GUFLIX audio pack, then search and audition it offline."""
import argparse, hashlib, html, io, json, re, stat, tempfile, unicodedata, zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / 'local' / 'sfx-v2'
PIN = json.loads((ROOT / 'sfx-pack.json').read_text(encoding='utf-8'))
ALIASES = {'mua':'rain','chim':'bird','la':'leaves','tay':'hand','gio':'wind','kim loai':'metal','tieng roi':'drop','sam':'thunder'}
META = {'README.md','SCENE_RECIPES.md','catalog.json','scene-recipes.json'}
def sha(data):
    return hashlib.sha256(data).hexdigest()
def require(ok, msg):
    if not ok:
        raise ValueError(msg)
def safe_path(name):
    return isinstance(name,str) and '..' not in name and bool(re.fullmatch(r'audio/[a-z-]+/[\w.-]+\.(mp3|wav|ogg|flac)',name,re.ASCII))
def records(cat):
    entries=cat['sounds']
    require(len(entries)==PIN['sounds'], 'Sound count mismatch')
    require(all(safe_path(x['path']) for x in entries), 'Invalid audio path')
    require(len({x['path'] for x in entries})==len(entries)==len({x['id'] for x in entries}), 'Duplicate audio ID/path')
    return entries
def install(path):
    require(path.is_file() and path.stat().st_size==PIN['bytes'], 'Wrong ZIP size or file')
    blob=path.read_bytes()
    require(sha(blob)==PIN['sha256'], 'Wrong ZIP checksum')
    require(HOME.resolve()==HOME and not HOME.exists(), 'Destination already exists or is unsafe')
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        entries=z.infolist()
        require(len(entries)==PIN['sounds']+len(META) and len({e.filename for e in entries})==len(entries), 'Unexpected ZIP entries')
        require(sum(e.file_size for e in entries)<40_000_000, 'Expanded ZIP too large')
        for e in entries:
            require(not e.is_dir() and stat.S_IFMT(e.external_attr>>16) in (0,stat.S_IFREG) and not(e.flag_bits&1), 'Only regular unencrypted files')
            require((e.filename in META or safe_path(e.filename)) and e.file_size<2_000_000, 'Unsafe archive member')
        cat=records(json.loads(z.read('catalog.json')))
        require(set(z.namelist())==META|{x['path'] for x in cat}, 'Unexpected file in ZIP')
        require(len(json.loads(z.read('scene-recipes.json')))==PIN['recipes'], 'Scene count mismatch')
        for x in cat:
            data=z.read(x['path'])
            require(len(data)==x['bytes'] and sha(data)==x['sha256'], 'Audio checksum mismatch: '+x['id'])
        HOME.parent.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=HOME.parent) as d:
            stage=Path(d)/'pack'
            for e in entries:
                q=stage/e.filename
                q.parent.mkdir(parents=True,exist_ok=True)
                q.write_bytes(z.read(e))
            require(not HOME.exists() and HOME.resolve()==HOME, 'Destination changed')
            stage.rename(HOME)
    print(f'Installed {len(cat)} sounds in local/sfx-v2')
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('đ','d')) if unicodedata.category(c)!='Mn')
def lane(x):
    return ' '.join(str(x.get(k,'')) for k in ['id','title','category','author']).replace('-',' ').replace('_',' ')
def esc(v):
    return html.escape(str(v),quote=True)
def browse(rows):
    cards=[]
    for x in rows:
        cards.append(f'<article data-find="{esc(norm(lane(x)))}"><b>{esc(x["title"])}</b> <small>{esc(x["category"])} · {esc(x["duration_s"])}s</small><br><audio controls preload="none" src="../local/sfx-v2/{esc(x["path"])}"></audio><br><code>local/sfx-v2/{esc(x["path"])}</code><br><small>{esc(x["author"])} · {esc(x["license"])}</small></article>')
    out=ROOT/'dist'/'sfx-v2.html'
    require(out.resolve()==out,'Unsafe browser output')
    out.parent.mkdir(exist_ok=True)
    data='''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GUFLIX SFX v2</title>
<style>body{font:16px system-ui;background:#121525;color:#eee;padding:2rem;max-width:1000px;margin:auto}article{padding:1rem;background:#242944;margin-bottom:.65rem;border-radius:12px}input{font:inherit;padding:.6rem}audio{width:min(100%,420px);margin:.3rem 0}code{overflow-wrap:anywhere}</style>
<h1>GUFLIX SFX v2</h1><p><a style="color:#b9d8ff" href="../local/sfx-v2/SCENE_RECIPES.md">22 scene recipes</a> · installed sounds only</p>
<label>Filter <input id="q" placeholder="rain, metal, bird, hand"></label> <span id="n" role="status"></span><hr>
'''+''.join(cards)+r'''<script>const q=document.querySelector("#q"),n=document.querySelector("#n"),all=[...document.querySelectorAll("article")];const f=()=>{const terms=q.value.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").trim().split(/\s+/).filter(Boolean);let hits=0;for(const a of all){a.hidden=!terms.every(t=>a.dataset.find.includes(t));if(!a.hidden)hits++;}n.textContent=hits+" sounds";};q.addEventListener("input",f);document.addEventListener("play",e=>{for(const a of document.querySelectorAll("audio"))if(a!==e.target)a.pause();},true);f();</script>'''
    out.write_text(data,encoding='utf-8')
    print('Open dist/sfx-v2.html; leave it in dist so relative audio links work.')
def main():
    p=argparse.ArgumentParser(description=__doc__); cmds=p.add_subparsers(dest='op',required=True)
    x=cmds.add_parser('install');x.add_argument('zip',type=Path)
    x=cmds.add_parser('search');x.add_argument('query',nargs='*');x.add_argument('--category');x.add_argument('--json',action='store_true')
    cmds.add_parser('browse');cmds.add_parser('scenes')
    a=p.parse_args()
    if a.op=='install':
        install(a.zip)
        return
    require(HOME.resolve()==HOME and (HOME/'catalog.json').is_file(),'Download the pinned ZIP and use pack install first. See SOUND_EFFECTS.md.')
    rows=records(json.loads((HOME/'catalog.json').read_text(encoding='utf-8')))
    if a.op=='browse':
        browse(rows)
    elif a.op=='scenes':
        for s in json.loads((HOME/'scene-recipes.json').read_text(encoding='utf-8')):
            print(s['name']+'\t'+', '.join(([s['ambience']] if s['ambience'] else [])+s['sync_effects']))
    else:
        query=norm(' '.join(a.query))
        terms=ALIASES.get(query,query).split()
        hits=[{**x,'path':'local/sfx-v2/'+x['path']} for x in rows if (not a.category or a.category==x['category']) and all(t in norm(lane(x)) for t in terms)]
        if a.json:
            print(json.dumps(hits,ensure_ascii=False,indent=2))
        else:
            for x in hits:print(f'{x["id"]}\t{x["category"]}\t{x["duration_s"]}s\t{x["path"]}')
            if not hits:print('No matches. Try a shorter English search such as rain, bird, hand, metal.')
if __name__=='__main__':
    try: main()
    except (ValueError, OSError, KeyError, zipfile.BadZipFile) as e:
        raise SystemExit(str(e))
