import re
import autopins   # 31 Dec: hand-only places + close parks rules
import asyncio, json, base64, subprocess, sys, os, time
from playwright.async_api import async_playwright
SP = os.environ.get('AERIAL_SP') or os.path.dirname(os.path.abspath(__file__)) + '/'   # run from any clone (was a fixed session scratchpad)
OUT=SP+'e2e/'
F=SP+'fonts/' if os.path.exists(SP+'fonts/source-sans-3-latin-300-normal.woff2') else SP+'fontpkg/package/files/'
ff=''.join(f"@font-face{{font-family:'Source Sans 3';font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(open(F+f'source-sans-3-latin-{w}-normal.woff2','rb').read()).decode()}) format('woff2');}}" for w in (300,400,700))+''.join(f"@font-face{{font-family:'Open Sans';font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(open(F+f'open-sans-latin-{w}-normal.woff2','rb').read()).decode()}) format('woff2');}}" for w in (400,700))
srv=subprocess.Popen(['python3','-m','http.server','8765','--bind','127.0.0.1'],cwd=SP,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1)
JOBS=json.loads(sys.argv[1]) if len(sys.argv)>1 else []

def street_no(job):
    """16 Dec 2026 (Laurie Kelly reception, Devon's example): the lot label shows the street number in red above the m2 ('#44', '#1/49').
    Uses the address when the job has one, otherwise the slug (33_middleton_st__nadir -> 33, 1_49_welshpool_rd -> 1/49)."""
    import re as _re
    a = str(job.get('addr') or '')
    m = _re.match(r'\s*((?:[A-Za-z]{0,2}\d+[A-Za-z]?/)?\d+[A-Za-z]?)\b', a)
    if m: return m.group(1)
    t = str(job.get('slug') or '').split('__')[0].split('_')
    num = lambda x: bool(_re.match(r'^[a-z]{0,2}\d+[a-z]?$', x))
    if len(t) >= 3 and num(t[0]) and num(t[1]) and not num(t[2]): return (t[0] + '/' + t[1]).upper()
    if t and num(t[0]): return t[0].upper()
    return ''


async def drag(pg, paths):
    # real drag-and-drop: build File objects, fire dragenter/dragover/drop on the stage
    await pg.evaluate("""async (paths)=>{
      const dt = new DataTransfer();
      for (const p of paths){ const r = await fetch('http://127.0.0.1:8765/'+p); const b = await r.blob(); const n=p.split('/').pop();
        dt.items.add(new File([b], n, { type: /\\.html?$/i.test(n) ? 'text/html' : 'image/jpeg' })); }
      const st = document.getElementById('stage'); const o = { bubbles:true, cancelable:true, dataTransfer:dt };
      st.dispatchEvent(new DragEvent('dragenter', o)); st.dispatchEvent(new DragEvent('dragover', o));
      await new Promise(r=>setTimeout(r,600));
      st.dispatchEvent(new DragEvent('drop', o));
    }""", paths)
async def clickImg(pg,x,y):
    sx,sy = await pg.evaluate(f"window.__bae.imgToScreen({x},{y})"); await pg.mouse.move(sx,sy,steps=8); await pg.mouse.click(sx,sy); await pg.wait_for_timeout(300)
async def export(pg,name):
    if os.environ.get('PLAIN_JOB'): await pg.evaluate('window.__bae.plain()'); await pg.wait_for_timeout(300)   # 30 Oct: agent wants clean photos
    async with pg.expect_download() as d: await pg.click('#exportBtn')
    dl=await d.value; await dl.save_as(OUT+name)
async def busy(pg): await pg.wait_for_function("document.getElementById('busy').hidden===true", timeout=400000)
# ---- 25 Nov 2026 (Jason): every frame in a job matches (ground colour/exposure + the same replaced sky) ----
import statistics as _st
def _clampM(src, tgt):
    m=[src['m'][i]+max(-L,min(L,tgt['m'][i]-src['m'][i])) for i,L in enumerate((9,5,6))]
    sd=[src['sd'][i]*max(0.85,min(1.15,tgt['sd'][i]/max(1e-3,src['sd'][i]))) for i in range(3)]
    return {'m':m,'sd':sd}
def _dE(a,b): return sum((a['m'][i]-b['m'][i])**2 for i in range(3))**0.5
def _look_path(job): return OUT+job.get('slug','x').split('__')[0]+'/job_look.json'
async def set_match(pg, job, obl, report):
    good=[o for o in obl if o[3]]
    if len(good) < 3 or job.get('noMatch') or job.get('noFinish'): return
    tgt={'m':[_st.median(o[3]['m'][i] for o in good) for i in range(3)], 'sd':[_st.median(o[3]['sd'][i] for o in good) for i in range(3)]}
    skies=[o[3]['sky'] for o in good if o[3].get('sky')]; skyT=[_st.median(s[i] for s in skies) for i in range(3)] if len(skies)>=2 else None
    swapped=[o for o in good if o[4] and o[4].get('skyLine') and not o[4].get('skyKept') and not o[4].get('skyWarm')]
    json.dump({'tgt':tgt,'sky':skyT}, open(_look_path(job),'w'))
    flags=[]
    for job_, ph, idx, st, stt in good:
        dE=_dE(st,tgt); sky_off = (skyT and st.get('sky')) and sum((st['sky'][i]-skyT[i])**2 for i in range(3))**0.5
        fix_sky = (not job.get('noSky')) and stt and stt.get('geoH') and len(swapped) >= max(2, len(good)//2) and stt not in [o[4] for o in swapped] and stt.get('finishOn')
        if dE < 2.5 and not fix_sky and not (sky_off and sky_off > 10): continue
        await pg.locator('.thumb').nth(idx).click(); await busy(pg); await pg.wait_for_timeout(300)
        if fix_sky:   # sky left unswapped while the rest of the job got the new sky: swap it above the drone's true horizon
            fr = stt['geoH']/stt['h']; await pg.evaluate(f"window.__bae.setSky(true,true)"); await pg.evaluate(f"window.__bae.setHorizon({fr:.4f},{fr:.4f})"); await busy(pg); await pg.wait_for_timeout(300)
        st2 = await pg.evaluate("window.__bae.groundStats()") or st
        if _dE(st2,tgt) >= 2.5:
            await pg.evaluate("M=>window.__bae.setMatch(M)", {'src':st2,'tgt':_clampM(st2,tgt),'k':0.85}); await pg.wait_for_timeout(400)
        await export(pg, job.get('slug','x')+'/'+os.path.basename(ph).rsplit('.',1)[0]+'.jpg')
        report[ph]=await pg.evaluate("window.__bae.photo()")
        st3 = await pg.evaluate("window.__bae.groundStats(true)")
        msg=f"  match {os.path.basename(ph)} dE {dE:.1f} -> {_dE(st3,tgt) if st3 else -1:.1f}" + (" +sky(geo)" if fix_sky else "") + (f" skyOff {sky_off:.0f}" if sky_off else "")
        print(msg); flags.append(msg)
        if st3 and st3.get('sky') and skyT and sum((st3['sky'][i]-skyT[i])**2 for i in range(3))**0.5 > 10: open('SETMATCH_FLAGS.txt','a').write(f"{job.get('slug')}: {os.path.basename(ph)} sky still differs from the job - check by eye\n")
async def apply_job_look(pg, job, ph):
    try: L=json.load(open(_look_path(job)))
    except Exception: return
    if job.get('noMatch') or job.get('noFinish'): return
    st = await pg.evaluate("window.__bae.groundStats()")
    if st and _dE(st, L['tgt']) >= 2.5:
        await pg.evaluate("M=>window.__bae.setMatch(M)", {'src':st,'tgt':_clampM(st,L['tgt']),'k':0.8}); await pg.wait_for_timeout(400)
        print(f"  match top-down {os.path.basename(ph)} dE {_dE(st,L['tgt']):.1f}")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':1500,'height':950}, accept_downloads=True, )
        pg = await ctx.new_page(); pg.set_default_timeout(120000); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        # 5 Dec: always render with the LIVE editor (main: pins/index.html) so editor fixes (e.g. label-below-pin ban) can never go stale here
        try:
            if os.environ.get('NOLIVE'): raise RuntimeError('NOLIVE set - using local aerial-editor.html')
            subprocess.run(['git','-C',SP,'fetch','-q','origin','+main:refs/remotes/origin/main'],timeout=60,check=True)
            live=subprocess.run(['git','-C',SP,'show','origin/main:pins/index.html'],capture_output=True,text=True,check=True).stdout
            if len(live)>10000: open(SP+'aerial-editor.html','w').write(live)
        except Exception as e: print('  WARN live editor fetch failed, using local aerial-editor.html:', e)
        html=open(SP+'aerial-editor.html').read()
        html=html.replace('62*s*(sh.lensScale||1)','62*s*(sh.lensScale||window.__LENSSCALE||1)')
        html=html.replace('if (best){ /* stays centred; only shrinks to fit */','if (best){ if (window.__AREAROOMY){ t.x=best[0]; t.y=best[1]; }   /* 17 Dec 2026: L-shaped lot (7/60 Villena) - centroid falls in the notch, day-file areaRoomy puts the m2 in the roomiest spot */')   # 17 Dec 2026: day-file 'lensScale' shrinks side-length labels (55 Deller: two short frontage edges overlapped)
        if 'setTip:' not in html: html=html.replace('window.__bae = {','window.__bae = { finished:async()=>{ const p=P(); if(!p) return null; await waitFinished(p); return photoImage(p,false).toDataURL("image/jpeg",0.95); }, setTip:(n,x,y)=>{ const p=P(); const q=p&&p.pins.find(q=>q.name===n); if(!q) return false; q.ex=x; q.ey=y; q.moved=true; tidySides(p); refreshAll(); return true; },',1)   # 30 Dec: exact pin tips (steps.<photo>.tip)
        open(SP+'e2e/page.html','w').write('<!doctype html><html><head><meta charset=utf-8><style>'+ff+'html,body{margin:0}[hidden]{display:none!important}.toast{pointer-events:none!important}</style></head><body>'+html+'</body></html>')
        await pg.goto('http://127.0.0.1:8765/e2e/page.html')
        await pg.evaluate("Promise.all([document.fonts.load('400 40px \"Source Sans 3\"'),document.fonts.load('400 40px \"Open Sans\"'),document.fonts.load('700 40px \"Open Sans\"')])"); await pg.wait_for_timeout(800)
        if JOBS and JOBS[0].get('tune'): await pg.evaluate('t=>{window.__TUNE=t}', JOBS[0]['tune'])
        report={}; OBL=[]
        for job in JOBS:
            os.environ['PLAIN_JOB'] = '1' if job.get('plain') else ''
            await pg.evaluate('v=>{window.__LENSSCALE=v}', job.get('lensScale'))
            await pg.evaluate('v=>{window.__AREAROOMY=v}', job.get('areaRoomy'))
            await pg.click('#tabBtnPins')
            await pg.evaluate("o=>{window.__edgeOff=o}", job.get('edgeOff',{}))
            if job.get('snap'): await pg.evaluate("c=>{window.__snapCfg=c}", job['snap'])
            if job.get('nosnap'): await pg.evaluate("window.__noSnap=true")
            await pg.evaluate("g=>{window.__gridAng=(typeof g==='number')?g:null; window.__squared=null; window.__yawFix=null}", job.get('gridAng'))   # 10 Nov: square the lot to the houses
            await pg.evaluate("k=>window.__bae.setPref('skyPlate',k)", job.get('skyPlate','C')); await pg.wait_for_timeout(300)
            if job.get('full'): await pg.evaluate("window.__bae.setPref('outMode','full')")
            await pg.evaluate("p=>{window.__portrait=!!p}", bool(job.get('portrait')))   # 29 Oct: booking asked for vertical drone photos
            _roof = job.get('roof') or {k: job[k] for k in ('storeys','roofH') if job.get(k)}   # 25 Nov: house pin on the roof (storeys for apartments)
            await pg.evaluate("([r,l])=>{window.__roof=r||{}; window.__lotLL=l||null}", [_roof, job.get('poly') or job.get('pinPoly')])   # pinPoly: the unit's own cadastre lot, used only to place the house pin (strata, no boundary drawn)
            try: _pins=json.load(open(job['map']))['pins'] if str(job['map']).endswith('.json') else []
            except Exception: _pins=[]
            _pcat={q['name']:q.get('cat','') for q in _pins}; _near={q['name']:q['near'] for q in _pins if 'near' in q}   # near = metres to the park's edge (autopins.py)
            await drag(pg, [job['map']]+job['photos']); await pg.wait_for_timeout(1500); await busy(pg)
            if job.get('agency'): await pg.select_option('#agSel', job['agency']); await pg.wait_for_timeout(300)
            th = pg.locator('.thumb'); n = await th.count(); base = n-len(job['photos'])
            for k,ph in enumerate(job['photos']):
                # 3 Nov (Jason): close-ups (drone under 60 m) and bird's-eye views get NO pins at all (no house pin, no places).
                # Top-downs with a boundary keep the lot outline + size; top-downs with no boundary go out clean.
                import re as _rq
                _x=open(ph,'rb').read(600000).decode('latin1')
                _alt=float((_rq.search(r'RelativeAltitude="([-+\d.]+)"',_x) or [0,'999'])[1]); _pit=float((_rq.search(r'GimbalPitchDegree="([-+\d.]+)"',_x) or [0,'0'])[1])
                _clean = bool(job.get('plain')) or (_alt < 60 and _pit > -75) or (_pit < -75 and not job.get('poly') and not job.get('mapPins'))
                os.environ['PLAIN_JOB'] = '1' if _clean else ''
                await th.nth(base+k).click(); await busy(pg); await pg.wait_for_timeout(400)
                if job.get('cams',{}).get(ph): await pg.evaluate("o=>window.__bae.setCam(o)", job['cams'][ph]); await pg.wait_for_timeout(300)
                if job.get('adj'): await pg.evaluate("o=>window.__bae.setAdj(o)", job['adj']); await pg.wait_for_timeout(300)
                nadir = bool(job.get('poly')) and (job.get('cams',{}).get(ph,{}).get('pitch',0) < -75 or bool(job.get('full')))   # 27 Oct: top-down jobs with no registered camera (drone XMP only) lost their boundary
                if nadir:
                    import math
                    ll=job['poly']; la0=math.radians(ll[0][0])
                    MY=111132.92-559.82*math.cos(2*la0)+1.175*math.cos(4*la0); MX=111412.84*math.cos(la0)-93.5*math.cos(3*la0)
                    xy=lambda q:((q[1]-ll[0][1])*MX,(q[0]-ll[0][0])*MY)
                    _P0=[xy(q) for q in ll]; _area0=round(abs(sum(_P0[i][0]*_P0[(i+1)%len(_P0)][1]-_P0[(i+1)%len(_P0)][0]*_P0[i][1] for i in range(len(_P0))))/2)   # 15 Nov: lot size from the FULL cadastre ring (dropping kinks over-read 31 Tokay by 148 m2)
                    # drop near-collinear vertices (cadastre kinks)
                    while len(ll)>3:
                        drop=None
                        for i in range(len(ll)):
                            qa,qb,qc=xy(ll[i-1]),xy(ll[i]),xy(ll[(i+1)%len(ll)])
                            v1=(qb[0]-qa[0],qb[1]-qa[1]); v2=(qc[0]-qb[0],qc[1]-qb[1])
                            ang=abs(math.degrees(math.atan2(v1[0]*v2[1]-v1[1]*v2[0], v1[0]*v2[0]+v1[1]*v2[1])))
                            if ang<12: drop=i; break
                        if drop is None: break
                        ll=ll[:drop]+ll[drop+1:]
                    P=[xy(q) for q in ll]
                    fmt=lambda v: f"{v:.2f}m"
                    lens=[(fmt(math.dist(P[i],P[(i+1)%len(P)])) if math.dist(P[i],P[(i+1)%len(P)])>=1.5 else '') for i in range(len(P))]
                    # curved frontages come as runs of short chords: label the arc once (total length, on its middle chord); drop slivers < 3 m
                    E=[math.dist(P[i],P[(i+1)%len(P)]) for i in range(len(P))]
                    hd=lambda i: math.atan2(P[(i+1)%len(P)][1]-P[i][1], P[(i+1)%len(P)][0]-P[i][0])
                    turn=lambda i: abs((hd((i+1)%len(P))-hd(i)+math.pi)%(2*math.pi)-math.pi)
                    i=0; n=len(P)
                    while i<n:
                        j=i
                        while j+1<n and E[j]<8 and E[j+1]<8 and turn(j)<math.radians(40): j+=1
                        if j-i>=2:
                            for k in range(i,j+1): lens[k]=''
                            lens[(i+j)//2]=fmt(sum(E[i:j+1]))
                        i=j+1
                    lens=[('' if E[k]<max(3,0.04*sum(E)) else v) for k,v in enumerate(lens)]
                    area=_area0
                    # 25 Nov 2026 (Jason, 28 Cameron Way went out with cadastre-derived sides 1-4 cm off the plan): side lengths come ONLY from
                    # the land plan, copied exactly as printed; land size ONLY from the plan/title. The cadastre gives the outline's shape, never numbers.
                    if job.get('lens') and len(job['lens'])==len(P): lens=[(v if isinstance(v,str) else (fmt(v) if v else '')) for v in job['lens']]
                    else:
                        lens=['']*len(P); open('PLAN_FLAGS.txt','a').write(f"{job.get('slug')}: no side lengths from a plan - top-down shows NO side numbers. Add 'lens' (exact plan figures, edge order) and rerun.\n"); print('  PLAN? no plan side lengths for', job.get('slug'), '- sides left blank')
                    if job.get('area') and job.get('areaSource'): area=int(job['area'])   # lot size from the title/strata plan — only with a stated source
                    else: area=0; open('PLAN_FLAGS.txt','a').write(f"{job.get('slug')}: no plan land size - top-down shows NO m2. Add 'area' + 'areaSource' from the plan/title.\n"); print('  PLAN? no plan land size for', job.get('slug'))
                    wt=700   # Jason (25 Oct): bold Open Sans lot size with a real ² (like his 195m² example)
                    rg = job.get('reg',{}).get(ph,[0,0])
                    ok = await pg.evaluate("([ll,a,b,l,ar,w,px,z,n])=>window.__bae.addLot(ll,a,b,l,ar,w,px,z,n)", [ll, rg[0], rg[1], lens, area, wt, job.get('pxpoly'), job.get('zone') or '', street_no(job)]); print('  lot', ph, ok, area, lens, 'squared', await pg.evaluate("[window.__yawFix, window.__squared]"))
                    # 9 Dec (Jason, 2/31 Birchley: agent had to ask for the shared driveway): strata jobs draw every common
                    # property area the lot uses (driveway / accessway) from the plan - day-file "cp": [{"ll":[[lat,lng],...], "label":"Common Property Driveway"}]
                    if ok and job.get('cp'):
                        for cpa in job['cp']:
                            okc = await pg.evaluate("([c,a,b,l,t])=>window.__bae.addCP(c,a,b,l,t)", [cpa['ll'], rg[0], rg[1], ll, cpa.get('label') or 'Common Property'])
                            print('  common property', ph, okc, cpa.get('label'))
                    # 8 Dec (21 Lateral Lp: 18 m and 38 m labels landed on the wrong sides): plan lengths are given in the cadastre's edge order, but
                    # the drawn outline can start on a different corner (closing-point drop, fence-traced pxpoly). Match the numbers to the drawn
                    # edges by shape: try every start corner and both directions, keep the one whose lengths fit the drawn edge lengths best.
                    if ok and job.get('lens') and any(lens):
                        try:
                            pr=await pg.evaluate("(()=>{let j=window.__bae.project(); if (typeof j==='string') j=JSON.parse(j); if (j instanceof Promise) return null; const ph=(j.photos||[]).find(x=>x.shapes&&x.shapes.length)||{}; const s=(ph.shapes||[]).find(x=>x.type==='poly'); return s?s.pts:null})()")
                            if pr and len(pr)==len(lens):
                                n_=len(pr); D=[math.dist(pr[i],pr[(i+1)%n_]) for i in range(n_)]
                                num=lambda v: sum(float(x) for x in re.findall(r'[\d.]+', v)) if v else None
                                best=None
                                for rev in (False,True):
                                    L=list(reversed(lens)) if rev else list(lens)
                                    if rev: L=L[-1:]+L[:-1]   # reversed ring keeps edge i between the same two corners
                                    for k in range(n_):
                                        C=L[k:]+L[:k]; V=[num(c) for c in C]; pairs=[(v,d) for v,d in zip(V,D) if v]
                                        if len(pairs)<2: continue
                                        sc=sum(v for v,_ in pairs)/sum(d for _,d in pairs)
                                        err=sum(abs(v-d*sc)/v for v,d in pairs)
                                        if best is None or err<best[0]: best=(err,C)
                                if best and best[1]!=lens:
                                    await pg.evaluate("(l)=>window.__bae.setLotLens(l)", best[1]); print('  lens re-ordered to drawn edges', lens, '->', best[1]); lens=best[1]
                        except Exception as e: print('  lens order check failed', e)
                    await pg.wait_for_timeout(500)
                    await apply_job_look(pg, job, ph)   # 25 Nov: top-down gets the same ground look as the job's aerials
                    # 30 Dec 2026 (Jason: "the base image doesnt seem edited"): keep the finished top-down with no lines, text or blur - potlots.py draws the lots on it
                    _fin = await pg.evaluate("window.__bae.finished ? window.__bae.finished() : null")
                    if _fin: os.makedirs(OUT+'lotbase',exist_ok=True); open(OUT+'lotbase/'+os.path.basename(ph),'wb').write(base64.b64decode(_fin.split(',')[1])); print('  lot base', os.path.basename(ph))
                    report[ph]=await pg.evaluate("window.__bae.photo()")
                    os.makedirs(OUT+job.get('slug','x'),exist_ok=True); fn=OUT+job.get('slug','x')+'/'+os.path.basename(ph).rsplit('.',1)[0]+'.jpg'; await export(pg, job.get('slug','x')+'/'+os.path.basename(ph).rsplit('.',1)[0]+'.jpg')
                    if ok and ok.get('crop'): report[ph]['cropbox']=ok['crop']
                    if ok and ok.get('crop'):
                        from PIL import Image
                        im=Image.open(fn)
                        if abs(im.width/im.height-1.5)<0.01: continue   # editor already exported the 3:2 lot crop
                        kx=im.width/ok['w']; cx,cy,cw,ch=[v*kx for v in ok['crop']]
                        im.crop((round(cx),round(cy),round(cx+cw),round(cy+ch))).resize((3000,2000),Image.LANCZOS).save(fn,quality=93)
                        if job.get('portrait'):
                            im=Image.open(fn); w_,h_=im.size; c_=int(h_*0.8); x_=(w_-c_)//2; im.crop((x_,0,x_+c_,h_)).resize((1800,2250),Image.LANCZOS).save(fn,quality=93)
                    continue
                if job.get('adj'): await pg.evaluate('a=>window.__bae.setAdj(a)', job['adj']); await pg.wait_for_timeout(300)   # 30 Oct: twilight dusk grade
                if job.get('noFinish'): await pg.evaluate("window.__bae.setFinish(false)"); await pg.wait_for_timeout(300)   # twilight: keep the drone's own colour and dusk mood
                if job.get('noSky'): await pg.evaluate("window.__bae.setSky(false)"); await pg.wait_for_timeout(300); await busy(pg)   # twilight/sunset shoots keep their real sky
                st = job.get('steps',{}).get(ph,{})
                if job.get('houseOnly'): st = {**st, 'ticks': [], 'tip': {}, 'lift': {}}   # 30 Dec: agent wants the pin on the house only, no place pins
                if not job.get('noAutoLevel') and not (_alt < 60 and _pit > -75):   # low front-of-house frames: horizon hidden, leave them   # 13 Nov (Jason: "make sure aerials are straight"): editor Auto level on every oblique
                    _lv = await pg.evaluate("window.__bae.autoStraight ? window.__bae.autoStraight() : null"); await busy(pg)
                    if _lv and _lv.get('applied'): print('  level', os.path.basename(ph), _lv.get('straight'), 'deg  (n', _lv.get('n'), '/', _lv.get('of'), ')')
                    elif _lv and _lv.get('none') and not _clean: print('  LEVEL? no clear horizon on', os.path.basename(ph), '- check it by eye')
                if 'house' in st:
                    await pg.click('text=Click the house'); await clickImg(pg,*st['house'])
                    if 'lm' in st: await pg.select_option('#lmSel', st['lm'][0]); await pg.click('#lmGo'); await clickImg(pg,*st['lm'][1])
                if not _clean and await pg.locator('#plHouse').count() and not any(q['house'] for q in (await pg.evaluate("window.__bae.photo()"))['pins']): await pg.click('#plHouse'); await pg.wait_for_timeout(300)   # 18 Nov: a hand 'house' click re-aims the camera but never added the house pin (0121/0134/0138 went out pinless)
                if 'housepin' in st:   # 29 Oct: move only the house pin (e.g. onto an apartment roof) without re-aiming the camera
                    await pg.evaluate(f"window.__bae.setHouse({st['housepin'][0]},{st['housepin'][1]})"); await pg.wait_for_timeout(200)
                if 'hz' in st:   # 25 Nov: hand sky line [left, right] as fractions of photo height (skyline finder cut 0279 Arlunya far too low)
                    await pg.evaluate(f"window.__bae.setHorizon({st['hz'][0]},{st['hz'][1]})"); await pg.wait_for_timeout(300); await busy(pg)
                if _clean: pass
                elif 'ticks' in st:
                    for t in st['ticks']:
                        if autopins.hand_only(t, _pcat.get(t,'')) and not autopins.asked(t, job.get('must')): print('  skipped, add by hand only:', t); continue   # 31 Dec (Jason)
                        import re as _r2   # exact name match first ("Lake Goollelal" must not hit "Lake Goollelal Boardwalk")
                        ex = pg.locator('.place').filter(has=pg.locator('.t', has_text=_r2.compile('^\\s*'+_r2.escape(t)+'\\s*$')))
                        exv = pg.locator('.place:not(.off)').filter(has=pg.locator('.t', has_text=_r2.compile('^\\s*'+_r2.escape(t)+'\\s*$')))
                        if await exv.count(): ex = exv   # 23 Dec: one place can be listed at several points (Swan River wraps the suburb) - take the one in this photo
                        await (ex.first if await ex.count() else pg.locator('.place', has_text=t).first).click(); await pg.wait_for_timeout(250)
                    for nm_,lf_ in st.get('lift',{}).items():   # 23 Dec: raise one box label by hand (e.g. clear of a skyline): {"Swan River": 130}
                        q_=next((q for q in (await pg.evaluate("window.__bae.photo()"))['pins'] if q.get('name')==nm_), None)
                        if not q_: print('  lift: no pin', nm_); continue
                        await clickImg(pg, q_['ex'], q_['ey']-175-(q_.get('lift') or 0)); await pg.wait_for_timeout(200)
                        await pg.locator('#pnLift').evaluate("(e,v)=>{ e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); }", lf_)
                        await pg.click('#pnDone'); await pg.wait_for_timeout(200)
                    for nm_,xy_ in st.get('tip',{}).items():   # 30 Dec: exact pin tips (terrain-corrected, 3000x2000 frame), e.g. {"Trigg Beach": [745, 215]}
                        if not await pg.evaluate('([n,x,y])=>window.__bae.setTip(n,x,y)', [nm_, xy_[0], xy_[1]]): print('  tip: no pin', nm_)
                    _vis=await pg.evaluate("()=>[...document.querySelectorAll('.place:not(.off)')].map(b=>[b.querySelector('.t').textContent,b.getAttribute('aria-pressed')])")
                    for _n,_on in _vis:   # 31 Dec: hand ticks must not leave out the park next door
                        if _n in _near and _on!='true' and not job.get('houseOnly'): print('  NEARPARK?', os.path.basename(ph), _n, _near[_n], 'm away is in this photo but not ticked')
                    if st.get('tip'):
                        await pg.wait_for_timeout(300); print('  tips', os.path.basename(ph), [(q['name'],q['side'],q['clash']) for q in (await pg.evaluate('window.__bae.photo()'))['pins']])
                else:  # add places one at a time (landmarks first); keep each only if it doesn't clash; stop at 5
                    names = await pg.evaluate("""()=>[...document.querySelectorAll('.place:not(.off)')].map(b=>[b.querySelector('.t').textContent,b.querySelector('small').textContent+' · '+((b.querySelector('.d')||{}).textContent||'')])""")
                    if os.environ.get('DBG'): print('   NAMES', names)
                    PRI=['landmark','beach','train','regional shopping','shopping','school','university','regional park','lake','hospital','golf','aquatic','library','sport','park','reserve','transport','community','childcare','playground']   # 3 Nov (Jason): beaches, shopping centres, schools, stations, big parks first   # 25 Nov (Jason): "always pin the most important thing" - headline landmarks (Perth CBD, river, stadium, Kings Park) first; they were never picked before (cat 'landmark' ranked 99)
                    import re as _re   # never auto-pick childcare/kindy/driving/dance schools (Jason's amenity rules)
                    def _kmS(s):
                        m=_re.search(r'([\d.]+)\s*(km|m)', s.split('·')[-1]); return None if not m else (float(m.group(1)) if m.group(2)=='km' else float(m.group(1))/1000)
                    SMALL=('park','reserve','playground')
                    def rank(c, nm='', s=''):   # 12 Nov (Jason): big key features beat little places; a park only wins if it's within 200 m
                        km=_kmS(s) if s else None
                        if c=='landmark':   # 25 Nov: the city skyline reads from far away; other landmarks only while they're still recognisable
                            if _re.search(r'perth cbd|elizabeth quay', nm, _re.I): return 0 if (km is not None and km<=7) else 99   # 25 Nov (Jason): only pin the CBD / Elizabeth Quay within ~7 km
                            if _re.search(r'kings park|optus stadium|matagarup|crown perth|rac arena|swan river|perth zoo|university|perth airport|racecourse|fremantle|hillarys', nm, _re.I): return 0.5 if (km is not None and km<=5) else 99   # 25 Nov (Jason): these landmarks only within 5 km
                            return PRI.index('sport') if (km is not None and km<=5) else 99   # other landmarks (cinema, tavern, small attractions) rank below stations/shopping/schools
                        if c in SMALL: return -0.5 if (nm in _near or (km is not None and km<=0.2)) else (14 if (km is not None and km<=0.5) else 50)
                        if c=='beach' and _re.search(r'\bdog\b', nm, _re.I): return 51   # dog beaches are minor
                        if c=='shopping' and not _re.search(r'shopping|westfield|plaza|centro|forum|square|village|central|precinct|markets|mall|galleria|dfo|quarter', nm, _re.I): return 52   # corner shops/marts are minor
                        return PRI.index(c) if c in PRI else 99
                    names=[(nm,cat) for nm,cat in names if autopins.asked(nm, job.get('must')) or not autopins.hand_only(nm, cat.split('·')[0].strip())]   # 31 Dec (Jason): places of worship and hand-only schools are potential pins, never automatic
                    cands=sorted([(rank(cat.split('·')[0].strip(), nm, cat), i, nm, cat.split('·')[0].strip()) for i,(nm,cat) in enumerate(names)])
                    cands=[c for c in cands if not _re.search(r'child ?care|early learning|kindergarten|kindy|daycare|driving school|dance', c[2], _re.I) and c[3]!='childcare']
                    # 26 Oct: no far-off filler. Small parks/reserves/playgrounds only within 1.5 km; anything else beyond 6 km only if it is a big landmark.
                    def _km(cat):
                        m=_re.search(r'([\d.]+)\s*(km|m)', cat.split('·')[-1])
                        return None if not m else (float(m.group(1)) if m.group(2)=='km' else float(m.group(1))/1000)
                    _cat={nm:cat for nm,cat in names}
                    BIG=('train','regional shopping','hospital','beach','regional park','golf','lake','landmark')
                    SKIP=[x.lower() for x in job.get('skip',[])]   # 28 Oct: agent-excluded categories or names (e.g. Jenny: no library)
                    cands=[c for c in cands if not any(x==c[3].lower() or x in c[2].lower() for x in SKIP)]
                    MUST=[m.lower() for m in job.get('must',[])]   # places the agent asked for (e.g. the CBD) skip the distance rules
                    cands=[c for c in cands if any(m in c[2].lower() for m in MUST) or not ((_km(_cat[c[2]]) or 0)>1.5 and c[3] in ('park','reserve','playground')) and not ((_km(_cat[c[2]]) or 0)>6 and c[3] not in BIG)]
                    def _mi(nm): return next((k for k,m in enumerate(MUST) if m in nm.lower()), None)
                    cands=sorted(cands, key=lambda c:(0, _mi(c[2]), c[1]) if _mi(c[2]) is not None else (1, c[0], c[1]))   # 9 Dec: must places go in the order listed (CBD/airport first on commercial jobs), not by distance rank
                    cands=[(-1 if any(m in c[2].lower() for m in MUST) else c[0],)+tuple(c[1:]) for c in cands]
                    seen={}; kept=0; TARGET=int(job.get('perPhoto',3))   # 28 Oct (Jason): every location photo carries 3 pins
                    _all=[(rank(cat.split('·')[0].strip(), nm, cat), i, nm, cat.split('·')[0].strip()) for i,(nm,cat) in enumerate(names)]
                    _all=[c for c in _all if not _re.search(r'child ?care|early learning|kindergarten|kindy|daycare|driving school|dance', c[2], _re.I) and c[3]!='childcare' and not any(x==c[3].lower() or x in c[2].lower() for x in SKIP)]
                    _extra=[(c[0]+100,)+tuple(c[1:]) for c in sorted(_all) if c[2] not in {d[2] for d in cands} and not (c[3] in SMALL and (_km(_cat[c[2]]) or 0)>1.5)]   # fallback pool if the strict list can't reach 3   # 25 Nov (Jason): no far-off little parks/reserves as filler - 2 good pins beat 3 with filler
                    import re as _rx
                    def _pl(nm):   # 12 Nov: exact name match — 'Scarborough Beach' must not hit 'Scarborough Beach Skate Park'
                        ex = pg.locator('.place').filter(has=pg.locator('.t', has_text=_rx.compile('^\\s*'+_rx.escape(nm)+'\\s*$')))
                        return ex.first
                    for r_,i,nm,c in cands+_extra:
                        if kept>=TARGET: break
                        if r_==99 or r_==199 or (0<=r_<100 and seen.get(c,0)>=2): continue
                        await _pl(nm).click(); await pg.wait_for_timeout(250)
                        ph_ = await pg.evaluate("window.__bae.photo()")
                        if any(q['clash'] for q in ph_['pins'] if not q['house']) or any(q['clash'] for q in ph_['pins'] if q['house']):
                            await _pl(nm).click(); await pg.wait_for_timeout(150)
                            await pg.evaluate("window.__bae.retidy()"); await pg.wait_for_timeout(150)
                        elif not any(q['name']==nm for q in ph_['pins']):   # 29 Oct: ticked but no pin drawn (e.g. Perth Station) - untick, don't count it
                            await _pl(nm).click(); await pg.wait_for_timeout(150)
                        else:
                            kept+=1; seen[c]=seen.get(c,0)+1
                        if os.environ.get('DBG'): print('   try',nm,[(q['name'][:12],q['side'],q['clash']) for q in ph_['pins']])
                    # final pass: drop any place whose label still clashes (editors never overlap or contort labels)
                    for _ in range(6):
                        ph_ = await pg.evaluate("window.__bae.photo()")
                        bad=[q['name'] for q in ph_['pins'] if q['clash'] and not q['house']]
                        if not bad: break
                        await _pl(bad[-1]).click(); await pg.wait_for_timeout(150); kept-=1
                        await pg.evaluate("window.__bae.retidy()"); await pg.wait_for_timeout(150)
                    if kept < TARGET:   # 29 Oct: greedy order can paint itself into a corner; try other 3-place combinations before giving up
                        import itertools as _it, re as _r3
                        async def _tog(nm):
                            ex = pg.locator('.place').filter(has=pg.locator('.t', has_text=_r3.compile('^\\s*'+_r3.escape(nm)+'\\s*$')))
                            await (ex.first if await ex.count() else pg.locator('.place', has_text=nm).first).click(); await pg.wait_for_timeout(120)
                        ph_ = await pg.evaluate("window.__bae.photo()"); cur=[q['name'] for q in ph_['pins'] if not q['house']]
                        pool=[]
                        for r_,i,nm,c in cands+_extra:
                            if r_ in (99,199) or nm in pool: continue
                            pool.append(nm)
                        pool=pool[:10]; done=False; tries=0
                        if len(pool) >= TARGET:
                            for nm in cur: await _tog(nm)
                            for combo in _it.combinations(pool, TARGET):
                                if tries > 120: break
                                tries+=1
                                for nm in combo: await _tog(nm)
                                await pg.evaluate("window.__bae.retidy()"); await pg.wait_for_timeout(150)
                                ph_ = await pg.evaluate("window.__bae.photo()")
                                if len([q for q in ph_['pins'] if not q['house']])==TARGET and not any(q['clash'] for q in ph_['pins']):
                                    done=True; kept=TARGET; print('  combo', combo); break
                                for nm in combo: await _tog(nm)
                            if not done:   # put the greedy result back
                                for nm in cur: await _tog(nm)
                                await pg.evaluate("window.__bae.retidy()"); await pg.wait_for_timeout(150)
                    if kept < 2:   # 25 Nov: never fewer than 2 pins - last resort, the nearest named park/reserve up to 3 km
                        ph_ = await pg.evaluate("window.__bae.photo()"); cur=[q['name'] for q in ph_['pins'] if not q['house']]
                        last=sorted([(_km(_cat[nm]) or 9, nm) for nm,cat in names if nm not in cur and cat.split('·')[0].strip() in SMALL and (_km(_cat[nm]) or 9) <= 3 and not any(x in nm.lower() for x in SKIP)])
                        for _d, nm in last:
                            if kept >= 2: break
                            await _pl(nm).click(); await pg.wait_for_timeout(200); await pg.evaluate("window.__bae.retidy()"); await pg.wait_for_timeout(150)
                            ph_ = await pg.evaluate("window.__bae.photo()")
                            if any(q['clash'] for q in ph_['pins']) or not any(q['name']==nm for q in ph_['pins']): await _pl(nm).click(); await pg.wait_for_timeout(150)
                            else: kept += 1
                    print('  kept', kept)
                await pg.wait_for_timeout(300)
                if False and job.get('poly'):
                    rg = job.get('reg',{}).get(ph,[0,0])
                    ok = await pg.evaluate("([ll,a,b])=>window.__bae.addPolyLL(ll,a,b)", [job['poly'], rg[0], rg[1]]); print('  boundary', ph, ok)
                    await pg.wait_for_timeout(500)
                stt = await pg.evaluate("window.__bae.photo()")
                report[ph]=stt
                pass
                os.makedirs(OUT+job.get('slug','x'),exist_ok=True); await export(pg, job.get('slug','x')+'/'+os.path.basename(ph).rsplit('.',1)[0]+'.jpg')
                OBL.append((job, ph, base+k, await pg.evaluate("window.__bae.groundStats()"), stt))
            await set_match(pg, job, [o for o in OBL if o[0] is job], report)
        try:
            if os.environ.get("DBG"): print("SKY", await pg.evaluate("JSON.stringify(window.__ltDbg||[])"), await pg.evaluate("JSON.stringify(window.__skyDbg||[])"))
            pj = await pg.evaluate("window.__bae.project()"); s_=JOBS[0]['slug'] if JOBS else 'x'; os.makedirs(OUT+s_,exist_ok=True); open(OUT+s_+'/'+s_+'.baker.json','w').write(pj)
        except Exception as e: print('project save failed', e)
        ne = [os.path.basename(k) for k,v in report.items() if isinstance(v,dict) and v.get('needsEditor')]
        if ne: print('NEEDS EDITOR (ocean shot with a bad sky, can not swap):', ne); json.dump(ne, open(OUT+'needs_editor_'+(JOBS[0]['slug'] if JOBS else 'x')+'.json','w'))   # 5 Nov (Jason)
        json.dump(report, open(OUT+'report.json','w')); json.dump(report, open(OUT+'report_'+(JOBS[0]['slug'] if JOBS else 'x')+'.json','w'))
        for k,v in report.items(): print(k, v['cam'] and {kk:round(vv,1) for kk,vv in v['cam'].items() if isinstance(vv,(int,float))}, [(q['name'],q['ex'],q['ey'],q['side']) for q in v['pins']])
        try:   # 25 Nov: house-pin check sheet - the tip must sit on the roof (Jason). Look at it before publishing.
            from PIL import Image, ImageDraw
            tiles=[]
            for k,v in report.items():
                if not isinstance(v,dict): continue
                hp=[q for q in v.get('pins',[]) if q.get('house')]
                fn=OUT+(JOBS[0]['slug'] if JOBS else 'x')+'/'+os.path.basename(k).rsplit('.',1)[0]+'.jpg'
                if not hp or not os.path.exists(fn): continue
                im=Image.open(fn).convert('RGB'); s=im.width/v['w']; x,y=hp[0]['ex']*s, hp[0]['ey']*s
                c=im.crop((int(x-260*s),int(y-330*s),int(x+260*s),int(y+170*s))).resize((520,500)); ImageDraw.Draw(c).text((6,4),os.path.basename(k)[-12:],fill='yellow'); tiles.append(c)
            if tiles:
                sh_=Image.new('RGB',(520*min(4,len(tiles)),500*((len(tiles)+3)//4)),'white')
                for i,c in enumerate(tiles): sh_.paste(c,((i%4)*520,(i//4)*500))
                os.makedirs(SP+'qc',exist_ok=True); sh_.save(SP+'qc/housepins_'+(JOBS[0]['slug'] if JOBS else 'x')+'.jpg',quality=85)
        except Exception as e: print('housepin sheet failed', e)
        print('errors', errs)
        await ctx.close(); await b.close()
asyncio.run(main()); srv.terminate()
