# usage: dl.py <slug-dir-map-json>   downloads every download_url in the session log not yet fetched
import json,re,sys,os,subprocess
log=sorted(__import__('glob').glob('/root/.claude/projects/-home-claude-baker-production-website/*.jsonl'),key=os.path.getmtime)[-1]
dest=json.loads(sys.argv[1])  # {"substring in path": "target dir"}
seen={}
for line in open(log):
    for m in re.finditer(r'\{\\*"content_hash.*?\}', line):
        pass
    if 'download_url' not in line: continue
    try: o=json.loads(line)
    except: continue
    s=json.dumps(o)
    # find all embedded JSON tool outputs
    for t in re.findall(r'\{"entries":\[.*?\]\}', s.replace('\\"','"').replace('\\\\','\\')):
        try: e=json.loads(t)
        except Exception as ex: continue
        for x in e['entries']:
            seen[x['path_display']]=x
for p,x in seen.items():
    for k,d in dest.items():
        if k in p:
            os.makedirs(d,exist_ok=True)
            out=os.path.join(d,x['name'])
            if os.path.exists(out) and os.path.getsize(out)==x['size']: continue
            r=subprocess.run(['curl','-sS','-L','-o',out,x['download_url']])
            print(x['name'], os.path.getsize(out) if os.path.exists(out) else 'FAIL', x['size'])
