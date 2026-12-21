"""Install the pinned GUFLIX audio pack, then search and audition it offline."""
import argparse, hashlib, html, io, json, math, os, re, stat, subprocess, tempfile, unicodedata, wave, zipfile
from datetime import date
from urllib.parse import urlsplit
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
def make_cue(rows, a):
    item = next((x for x in rows if x['id'] == a.id), None)
    require(item is not None, 'Unknown sound ID; use pack search')
    require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,76}', a.id), 'Unsafe sound ID')
    require(0 <= a.at < 5400 and -60 <= a.db <= 0, 'Expected a frame from 0 to 5399 and gain from -60 to 0 dB')
    if a.onset_sample is not None:
        require(a.bus != 'music' and 0 <= a.onset_sample <= a.at*1600,
                'Onset must fit before the cue frame and use a Foley/environment clip')
    require(re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', a.reviewed_date)
            and date.fromisoformat(a.reviewed_date).isoformat() == a.reviewed_date,
            'Expected an ISO review date (YYYY-MM-DD)')
    source = urlsplit(item['source'])
    require(source.scheme == 'https' and source.hostname and not source.username and not source.password
            and not source.query and not re.search(r'[\x00-\x1f<>]', item['source'])
            and len(item['source']) <= 1000, 'Sound needs a canonical HTTPS source')
    creator = item['author']
    require(isinstance(creator, str) and creator.strip() and len(creator) <= 400
            and not re.search(r'[\x00-\x1f<>]', creator), 'Sound needs a valid creator credit')
    require(item['license'] in {'CC0-1.0', 'Public-Domain', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'Original'},
            'License is not accepted by the scene workflow; review this sound separately')
    sound = HOME / item['path']
    require(sound.resolve() == sound and sound.is_file(), 'Installed sound is missing or has an unsafe path')
    require(0 < sound.stat().st_size == item['bytes'] < 2_000_000, 'Installed sound size mismatch')
    blob = sound.read_bytes()
    require(sha(blob) == item['sha256'], 'Installed sound checksum mismatch')
    project = a.project.resolve(strict=True)
    require(project.is_dir() and (project/'draft.json').is_file(), 'Use a scene project directory with draft.json')
    target = project / ('sfx-v2-'+a.id+'.wav')
    require(not os.path.lexists(target), 'Cue WAV already exists; it was not overwritten')
    codec_format = sound.suffix[1:]
    with tempfile.TemporaryDirectory(dir=project, prefix='.sfx-cue-') as temporary:
        local = Path(temporary) / ('source'+sound.suffix)
        local.write_bytes(blob)
        wav = Path(temporary) / 'cue.wav'
        ff = subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-n','-protocol_whitelist','file',
                             '-f',codec_format,'-i',str(local),'-map','0:a:0','-t','181','-ac','1','-ar','48000',
                             '-c:a','pcm_s16le',str(wav)], capture_output=True, timeout=60)
        require(ff.returncode == 0, 'FFmpeg could not decode the selected sound')
        with wave.open(str(wav), 'rb') as pcm:
            require(0 < pcm.getnframes() <= 180*48000, 'Clip exceeds the 180-second cue limit or is empty')
            if a.onset_sample is not None:
                require(a.onset_sample < pcm.getnframes(), 'Onset is outside the decoded WAV')
        os.link(wav, target)
    print(json.dumps({'bus':a.bus,'at':a.at,'db':a.db,'file':target.name,
                      **({} if a.onset_sample is None else {'onsetSample':a.onset_sample}),
                      'rights':{'creator':creator,'source':item['source'],'date':a.reviewed_date,
                                'license':item['license'],'verified':True}},ensure_ascii=False,indent=2))

def seconds(raw):
    try:
        value=float(raw)
    except ValueError:
        raise argparse.ArgumentTypeError('Use a finite, non-negative number of seconds') from None
    if not math.isfinite(value) or value<0:
        raise argparse.ArgumentTypeError('Use a finite, non-negative number of seconds')
    return value

def main():
    p=argparse.ArgumentParser(description=__doc__); cmds=p.add_subparsers(dest='op',required=True)
    x=cmds.add_parser('install');x.add_argument('zip',type=Path)
    x=cmds.add_parser('search');x.add_argument('query',nargs='*');x.add_argument('--category');x.add_argument('--json',action='store_true')
    x.add_argument('--license',help='Exact catalog license identifier, e.g. CC0-1.0')
    x.add_argument('--min-seconds',type=seconds,help='Minimum duration (inclusive)')
    x.add_argument('--max-seconds',type=seconds,help='Maximum duration (inclusive)')
    cmds.add_parser('browse');cmds.add_parser('scenes')
    x=cmds.add_parser('cue');x.add_argument('id');x.add_argument('project',type=Path)
    x.add_argument('--bus',choices=['foley','environment','music'],required=True)
    x.add_argument('--at',type=int,required=True);x.add_argument('--db',type=int,required=True)
    x.add_argument('--onset-sample',type=int,help='Reviewed source sample at 48 kHz; align it to --at without trimming')
    x.add_argument('--reviewed-date',required=True,help='Confirm you reviewed the source, license and intended use')
    a=p.parse_args()
    if a.op=='install':
        install(a.zip)
        return
    require(HOME.resolve()==HOME and (HOME/'catalog.json').is_file(),'Download the pinned ZIP and use pack install first. See SOUND_EFFECTS.md.')
    rows=records(json.loads((HOME/'catalog.json').read_text(encoding='utf-8')))
    if a.op=='cue':
        make_cue(rows,a)
    elif a.op=='browse':
        browse(rows)
    elif a.op=='scenes':
        for s in json.loads((HOME/'scene-recipes.json').read_text(encoding='utf-8')):
            print(s['name']+'\t'+', '.join(([s['ambience']] if s['ambience'] else [])+s['sync_effects']))
    else:
        require(a.min_seconds is None or a.max_seconds is None or a.min_seconds<=a.max_seconds,
                '--min-seconds cannot exceed --max-seconds')
        query=norm(' '.join(a.query))
        terms=ALIASES.get(query,query).split()
        hits=[{**x,'path':'local/sfx-v2/'+x['path']} for x in rows
              if (not a.category or a.category==x['category'])
              and (not a.license or a.license.casefold()==x['license'].casefold())
              and (a.min_seconds is None or a.min_seconds<=x['duration_s'])
              and (a.max_seconds is None or x['duration_s']<=a.max_seconds)
              and all(t in norm(lane(x)) for t in terms)]
        if a.json:
            print(json.dumps(hits,ensure_ascii=False,indent=2))
        else:
            for x in hits:print(f'{x["id"]}\t{x["category"]}\t{x["duration_s"]}s\t{x["path"]}')
            if not hits:print('No matches. Try broader filters or a shorter search such as rain, bird, hand, metal.')
if __name__=='__main__':
    try: main()
    except (ValueError, OSError, KeyError, subprocess.TimeoutExpired, wave.Error, zipfile.BadZipFile) as e:
        raise SystemExit(str(e))
