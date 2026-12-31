"""Build the run file for one shoot day.
usage: python3 prep_day.py <day-id>        reads  days/<day-id>.json   writes e2e/run_<day-id>.json and e2e/meta_<day-id>.json

days/<day-id>.json = {"label": "Thu 22 Oct 2026", "jobs": [
  {"slug": "55_wright_st", "addr": "55 Wright St, Kewdale", "who": "Devon Kelly · Laurie Kelly",
   "agency": "red",                      # pin style key (see agency_map.json / editor AGENCIES)
   "photos": "batch/55_wright_st/raw",   # folder of the DJI JPGs
   "map": "batch/55_wright_st/raw/55_wright_st_kewdale_map.html",   # amenity map html, or a places .json
   "poly": [[lat,lng],...],              # optional: lot boundary (cadastre). None = strata / no boundary
   "must": ["Kelmscott Station"]          # optional: places the agent asked for
  }]}
Cameras: uses reg_all.json (satellite registration) where it beat the drone's own numbers; otherwise the drone data."""
import json, sys, glob, re, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, 'pipeline')
from straighten import level_file, level_flight   # 26 Oct: every drone photo is levelled before editing
day = sys.argv[1]
D = json.load(open(f'days/{day}.json'))
REG = json.load(open('reg_all.json')) if os.path.exists('reg_all.json') else {}

def pitch(f):
    s = open(f, 'rb').read(400000).decode('latin1'); m = re.search(r'GimbalPitchDegree="([-+\d.]+)"', s)
    return float(m.group(1)) if m else 0.0

run, meta = [], {}
FF = {}   # fence-fit report per top-down
for j in D['jobs']:
    ph = sorted(f for f in glob.glob(j['photos'].rstrip('/') + '/*') if f.lower().endswith(('.jpg', '.jpeg')))
    ph = [f for f in ph if not re.search(r'_(sq|r\d+)\.jpe?g$', f, re.I)]   # 17 Nov: stale _sq/_rNN outputs from an earlier run were picked as extra top-downs (nadirPick matched 0079 and 0079_sq)
    if j.get('pick'): ph = [f for f in ph if pitch(f) < -75 or any(p in os.path.basename(f) for p in j['pick'])]   # pick only narrows the aerials; top-downs always stay   # 28 Oct: agent wants only these frames
    if not ph: print('no photos for', j['slug']); continue
    cams = {}
    for f in ph:
        r = REG.get(f)
        if r and 'cam' in r and r.get('sc', 0) >= r.get('sc0', 0): cams[f] = r['cam']
    # level the horizon on every oblique shot; the satellite-registered camera gets the same roll/zoom
    lv = {}
    # 10 Nov: lens correction first (Mavic 3 Pro DNG conversions bow the horizon) so levelling and fences see straight lines
    if not j.get('noLens'):
        from straighten import undistort_flight
        UD = undistort_flight(ph, os.path.join(os.path.dirname(os.path.dirname(ph[0])), 'und'))
        for f in list(ph):
            if UD[f] != f and f in cams: cams[UD[f]] = cams.pop(f)
        ph = [UD[f] for f in ph]
    LF = level_flight(ph, os.path.join(os.path.dirname(os.path.dirname(ph[0])), 'lvl'), force=j.get('level'), per=j.get('levels'))
    for f in ph:
        nf, ang, zm = LF[f]
        if nf != f:
            lv[nf] = f
            if f in cams: c = dict(cams.pop(f)); c['roll'] = c.get('roll', 0) + ang; c['f35'] = c.get('f35', 24) * zm; cams[nf] = c
    ph = [next((n for n, o in lv.items() if o == f), f) for f in ph]
    # 7 Nov 2026 (Jason): cars, people and clothes on washing lines on the property (washing only — the line stays).
    # clean_lot.py: auto-removes cars/people/utes/motorbikes inside the cadastre lot (LaMa); every photo gets a review sheet
    # in e2e/clean_<day>/ (yellow = lot, blue = search area, red = removed, green = left). LOOK at every sheet: clothes on
    # washing lines and anything missed go in the day file  "remove": {"<photo file name>": ["c2", [x0,y0,x1,y1]]},
    # wrong removals in  "keep": {"<photo file name>": ["c1"]}  — then run prep_day again. "noClean": true skips a job.
    if not j.get('noClean') and not os.environ.get('NOCLEAN'):
        from clean_lot import clean as _clean, xmp_cam as _xcam
        _lot = {'poly': j.get('poly')} if j.get('poly') else None
        if _lot is None and str(j.get('map', '')).endswith('.json'):
            try: _m = json.load(open(j['map'])); _lot = {'lat': _m['lat'], 'lng': _m['lng']}
            except Exception: _lot = None
        if _lot:
            _cd = os.path.join(os.path.dirname(os.path.dirname(ph[0])), 'clean'); _rd = f'e2e/clean_{day}'
            os.makedirs(_cd, exist_ok=True); os.makedirs(_rd, exist_ok=True)
            _log = json.load(open(f'{_rd}/log.json')) if os.path.exists(f'{_rd}/log.json') else {}
            _new = []
            for f in ph:
                bn = os.path.basename(f); _cam = cams.get(f) or _xcam(f)
                if not _cam: _new.append(f); continue
                out = os.path.join(_cd, bn)
                _ck = f'{j["slug"]}/{bn}'
                if os.environ.get('CLEANCACHE') and _ck in _log and not (j.get('remove') or {}).get(bn) and not (j.get('keep') or {}).get(bn) \
                        and (os.path.exists(out) or not any(c['remove'] for c in _log[_ck])):
                    cs = _log[_ck]   # 1 Dec: CLEANCACHE=1 reuses the last clean of an unchanged photo (each clean takes ~1 min)
                else:
                    cs = _clean(f, out, _cam, _lot, (j.get('remove') or {}).get(bn, []), (j.get('keep') or {}).get(bn, []),
                                review=f'{_rd}/{j["slug"]}__{os.path.splitext(bn)[0]}.jpg')
                _log[f'{j["slug"]}/{bn}'] = cs
                if any(c['remove'] for c in cs):
                    if f in cams: cams[out] = cams.pop(f)
                    _new.append(out); print('cleaned', j['slug'], bn, [c['id'] + ':' + c['cls'] for c in cs if c['remove']])
                else:
                    if os.path.exists(out): os.remove(out)
                    _new.append(f)
            ph = _new; json.dump(_log, open(f'{_rd}/log.json', 'w'))
    nad = [f for f in ph if pitch(f) < -75]
    base = {'map': j['map'], 'agency': j.get('agency', 'grey')}
    if j.get('must'): base['must'] = j['must']
    _pf = next((v for k, v in (json.load(open('agent_prefs.json')) if os.path.exists('agent_prefs.json') else {}).items() if not k.startswith('_') and k in str(j.get('who', '')).lower()), {})   # 30 Dec: standing preferences per agent
    if j.get('housePinOnly', _pf.get('housePinOnly')): base['houseOnly'] = 1; base.pop('must', None); print('house pin only:', j['slug'])
    # 31 Dec (Jason, 9/296 The Strand): the park next door was never in the places file. Look up every park within ~300 m each time.
    if not base.get('houseOnly') and not j.get('plain') and not os.environ.get('NONEARPARKS'):
        from autopins import add_near_parks
        try: _np = add_near_parks(j['map']) if str(j['map']).endswith('.json') else ['places are an html map: close parks not looked up, build a places .json (scripts_local/mkplaces.py)']
        except Exception as e: _np = [f'close parks not looked up: {e}']
        for _m in _np: print('NEARPARK?', j['slug'], _m); open('e2e/NEARPARK_FLAGS.txt', 'a').write(f"{j['slug']}: {_m}\n")
    # 25 Nov (Jason): apartment pins need the storey count, or the pin lands on the facade. Flag any unit-type job without it.
    import re as _rs
    if not j.get('storeys') and not j.get('roofH') and (re.search(r'^\s*\d+\s*/', j.get('addr','')) or _rs.search(r'apartment|unit complex|storey|level \d|penthouse', (j.get('notes') or ''), _rs.I)):
        msg = f"STOREYS? {j['slug']}: unit/apartment address with no 'storeys' - count the floors in the first aerial and set storeys (1 for single-storey villas)"
        print(msg); open('e2e/STOREYS_FLAGS.txt','a').write(msg + '\n')
    # 4 Dec (Jason): when the booking, agent email or Dropbox docs mention subdivision/zoning, deliver BOTH sets - some with the subdivision overlay and some without.
    _sub_txt = ' '.join([j.get('notes') or '', j.get('emailNotes') or ''] + [d.get('name', '') + ' ' + d.get('path', '') for d in (j.get('docs') or [])])
    if j.get('subdiv') or _rs.search(r'subdivi|sub-divi|zoning|zoned|mixed use|r-?code|r\d\d(?:/\d\d)?\b|survey strata|green title lots|battle-?axe|potential lots|development site|dev site|split (?:the )?block|lot \d+ ?& ?\d+|lots \d+', _sub_txt, _rs.I):
        meta_sub = True
        msg = f"SUBDIVISION {j['slug']}: booking/email/docs mention subdivision or zoning - deliver both versions: the plain set (outline only) AND a set with the subdivision/zoning overlay (lot lines, zone shading, plan lengths). Name the overlay set '<file> - subdivision.jpg'."
        print(msg); open('e2e/SUBDIV_FLAGS.txt', 'a').write(msg + '\n')
    else: meta_sub = False
    for k in ('skip', 'perPhoto', 'tune', 'storeys', 'roofH', 'roof', 'noMatch', 'pinPoly', 'noAutoLevel'):   # 25 Nov: storeys/roofH = house pin on the roof; noMatch = skip set-match   # 8 Nov: tune = editor TUNE overrides per job (e.g. noSolid)
        if j.get(k): base[k] = j[k]   # 25 Dec: noAutoLevel was missing here, so the editor still tilted hill frames
    if j.get('steps'): base['steps'] = {f: v for f in ph for k, v in j['steps'].items() if k in os.path.basename(f)}   # 25 Dec: day-file steps ({"_0162_": {"hz": [..]}}) reach the run file by photo-name fragment
    if base['agency'] == 'green-belle':   # 29 Oct (Jason): every Belle Property office matches their listing look
        base.setdefault('skyPlate', 'B')   # 5 Nov (Jason): soft plain sky like 23 Karabil Way, every job; base.setdefault('perPhoto', 2)
    if j.get('skyPlate'): base['skyPlate'] = j['skyPlate']   # e.g. 'S' = editors' sunset sky for twilight shoots
    if j.get('noSky'): base['noSky'] = 1   # twilight / sunset shoot: keep the real sky
    if j.get('noFinish'): base['noFinish'] = 1   # twilight: no brightening grade either
    if base.get('skyPlate') == 'S' or j.get('twilight'):   # 31 Oct (Jason): twilight is edited ONLY by the photo editor (Profocus) — we never touch
        # the look: no sky, no finish, no grade. We still lay pins/boundary on the untouched photo so the editor can swap theirs in.
        base['noFinish'] = 1; base['noSky'] = 1; base.pop('adj', None); base['toEditor'] = 1
    if j.get('plain') or base['agency'] == 'plain':   # 30 Oct (Jason): agents who add their own graphics get clean photos — no pins, no boundary, no text
        base['plain'] = 1; base['agency'] = 'grey'; j['poly'] = None
    if j.get('portrait'): base['portrait'] = 1   # booking note asked for vertical drone photos
    for k in ('area', 'areaSource', 'lens', 'zone', 'noArea', 'cp', 'cpNone', 'lensScale', 'areaRoomy'):   # 8 Dec: noArea reason travels to mkday's land-size gate   # from the title / strata plan / agent's sketch in Dropbox
        if j.get(k): base[k] = j[k]
    if nad and (j.get('poly') or j.get('nadirSplit')):   # 2 Nov: nadirSplit = top-down gets its own job (street-at-bottom turn) even with no boundary (subdivided/strata lot)
        obl = [f for f in ph if f not in nad]
        run.append(dict(base, slug=j['slug'], photos=obl, poly=j.get('poly'), cams={f: cams[f] for f in obl if f in cams}))
        alt = lambda f: float((re.search(r'RelativeAltitude="([-+\d.]+)"', open(f,'rb').read(400000).decode('latin1')) or [0,'0'])[1])
        # 29 Oct (Jason): shooters often take TWO top-downs — one turned so the road is at the bottom, one higher/wider.
        # Edit both. Highest first (whole lot in frame); then the best different one (yaw differs >25 deg or >8 m higher/lower). Max 2.
        def yaw(f): return float((re.search(r'GimbalYawDegree="([-+\d.]+)"', open(f,'rb').read(400000).decode('latin1')) or [0,'0'])[1])
        nads = sorted(nad, key=alt, reverse=True); pick = [nads[0]]
        for f in nads[1:]:
            dy = abs((yaw(f) - yaw(pick[0]) + 180) % 360 - 180)
            if dy > 25 or abs(alt(f) - alt(pick[0])) > 8: pick.append(f); break
        if j.get('nadirPick'): pick = [f for p in j['nadirPick'] for f in nads if p in os.path.basename(f)][:int(j.get('nadirMax', 2))] or pick   # 8 Dec: nadirMax 3 when the shooter took three top-downs (publish every one)   # 5 Nov: nadirPick order decides which frame is __nadir (road at bottom)
        # 4 Nov (Jason): EVERY job gets two top-downs — __nadir with the ROAD AT THE BOTTOM and __nadir2 with the ROAD ON THE SIDE
        # (as shot when the road already runs down a side). Only one top-down shot -> it is used for both (noDup:1 turns this off).
        if len(pick) == 1 and not j.get('noDup'): pick = [pick[0], pick[0]]
        _sr = dict(j.get('streetRot') or {})
        if len(pick) == 2 and pick[0] == pick[1] and int(_sr.get(j['slug'] + '__nadir', 0)) % 360 == int(_sr.get(j['slug'] + '__nadir2', 0)) % 360:
            _sr[j['slug'] + '__nadir2'] = (int(_sr.get(j['slug'] + '__nadir', 0)) + 90) % 360   # same frame twice must differ: quarter turn puts the road on a side
        j['streetRot'] = _sr
        for i, n0 in enumerate(pick):
            v = j['slug'] + ('__nadir' if i == 0 else f'__nadir{i+1}')
            # 29 Oct (Jason): every top-down goes out with the STREET AT THE BOTTOM. 'streetRot' {variant: 90|180|270}
            # = clockwise turn needed (decide by looking at the frame); the photo is turned and the camera yaw follows.
            rot = int((j.get('streetRot') or {}).get(v, 0)) % 360
            # 10 Nov 2026 (Jason, 10 Spotted Wy on the listing: "make sure this is always straight"): after the street turn,
            # the top-down is also squared to the houses/fences (straighten.nadir_skew: up to 6 deg, needs a clear grid in
            # BOTH directions). The boundary is then squared to the frame in the editor (window.__gridAng). "noSquare": true skips.
            from PIL import Image as _I
            from straighten import nadir_skew as _nsk, square_nadir as _sqn
            import math as _m
            im_ = _I.open(n0); r_ = im_
            if rot: r_ = im_.transpose({90: _I.Transpose.ROTATE_270, 180: _I.Transpose.ROTATE_180, 270: _I.Transpose.ROTATE_90}[rot])
            hand = bool(j.get('pxpoly') and i == 0)   # boundary hand-traced in the original pixels: never re-turn that frame
            sk = None if (hand or j.get('noSquare')) else _nsk(r_)
            fine = sk if (sk is not None and abs(sk) >= 0.3) else 0.0
            grid = (0.0 if fine else sk) if sk is not None else None
            if (rot or fine) and n0 not in cams:   # 4 Nov: no satellite line-up (cloud run / no Mac) -> turn using the drone's own gimbal yaw
                _x = open(n0,'rb').read(400000).decode('latin1'); _f = re.search(r'FocalLength="35mm[^"]*"|FocalLengthIn35mmFormat="([\d.]+)"', _x)
                cams[n0] = {'yaw': yaw(n0), 'f35': float(_f.group(1)) if _f and _f.group(1) else 24.0}
                try:   # 3 Dec 2026: DJI Fly / Mavic 4 (FC9313) DNGs record GimbalYaw ~90 deg off; FlightYaw is the true heading — use clean_lot.xmp_cam's choice
                    from clean_lot import xmp_cam as _xc2
                    _c2 = _xc2(n0)
                    if _c2 and _c2.get('yaw') is not None: cams[n0]['yaw'] = _c2['yaw']
                except Exception: pass
            if (rot or fine) and n0 in cams:
                ex_ = im_.getexif(); ex_[274] = 1
                tag = (f'_r{rot}' if rot else '') + ('_sq' if fine else '')
                n1 = n0.rsplit('.', 1)[0] + tag + '.' + n0.rsplit('.', 1)[1]
                c_ = dict(cams[n0]); c_['yaw'] = c_['yaw'] - rot
                fp_ = c_['f35'] * _m.hypot(*r_.size) / 43.27
                if r_.size[1] > r_.size[0]:   # portrait after the turn (3 Nov, Jason: the blurred-mirror padding looked over-saturated/fake) -> real 3:2 crop, centred, no padding
                    rw_, rh_ = r_.size; ch_ = int(rw_ / 1.5); y0_ = (rh_ - ch_) // 2
                    r_ = r_.crop((0, y0_, rw_, y0_ + ch_))
                c_['f35'] = fp_ * 43.27 / _m.hypot(*r_.size)
                if fine:   # content turned anticlockwise by `fine` deg and zoomed so no corner shows
                    r_, z_ = _sqn(r_, fine); c_['yaw'] = c_['yaw'] + fine; c_['f35'] = c_['f35'] * z_
                    print('squared top-down', v, round(fine, 2), 'deg')
                r_.save(n1, quality=95, exif=ex_.tobytes(), xmp=im_.info.get('xmp')); cams[n1] = c_; n0 = n1
            run.append(dict(base, slug=v, photos=[n0], poly=j.get('poly'), full=1,
                            snap={'on': True, 'mode': 'ridge', 'sc': 0.0, 'R': 2.5, 'rot': 3},
                            edgeOff=(j.get('edgeOff', {}) if i == 0 else (j.get('edgeOffs') or {}).get(v, {})), cams={n0: cams[n0]} if n0 in cams else {}))
            if grid is not None and not hand: run[-1]['gridAng'] = round(grid, 3)   # editor squares the boundary to this
            if j.get('pxpoly') and i == 0: run[-1].update(pxpoly=j['pxpoly'], nosnap=1); run[-1].pop('snap', None)   # boundary hand-traced on the fences
            elif j.get('poly') and not j.get('noFenceFit') and not os.environ.get('NOFENCEFIT'):
                # 10 Nov 2026 (Jason: "yes automatic fence thing"): fencefit.py puts the cadastre outline on the real fences
                # (thin-line evidence, whole-outline then per-side). Applied only when it clearly finds fences; otherwise the
                # editor's own snap runs and the job is listed in e2e/fencefit_<day>.json as "check".
                try:
                    from fencefit import fit_ll
                    from clean_lot import xmp_cam as _xc
                    ring = [q for q in j.get('poly')]; ring = ring[:-1] if ring[0] == ring[-1] else ring
                    cam_ = dict(_xc(n0) or {}); cam_.update({k: v for k, v in (cams.get(n0) or {}).items() if k in ('lat', 'lng', 'h', 'yaw', 'pitch', 'roll', 'f35')})
                    px, inf = fit_ll(n0, cam_, ring, j.get('area')) if cam_.get('lat') is not None else (None, {'error': 'no camera'})
                    FF[v] = inf
                    if px and len(px) == len(ring): run[-1].update(pxpoly=px, nosnap=1, poly=ring); run[-1].pop('snap', None); print('fence fit', v, inf.get('moved_m'), 'm')
                    else: print('fence fit: CHECK', v, inf)
                except Exception as e:
                    FF[v] = {'error': str(e)}; print('fence fit failed', v, e)
    else:
        run.append(dict(base, slug=j['slug'], photos=ph, cams={f: cams[f] for f in ph if f in cams}))
    meta[j['slug']] = {'addr': j['addr'], 'who': j.get('who', ''), 'notes': j.get('notes', ''), 'portrait': bool(j.get('portrait')), 'subdiv': meta_sub, **{k: j[k] for k in ('rawPath', 'docs') if j.get(k)}}   # 29 Oct: booking notes travel to the editor
os.makedirs('e2e', exist_ok=True)
json.dump(FF, open(f'e2e/fencefit_{day}.json', 'w')); json.dump(run, open(f'e2e/run_{day}.json', 'w')); json.dump(meta, open(f'e2e/meta_{day}.json', 'w'))
print(f'e2e/run_{day}.json', len(run), 'jobs;', sum(len(r['photos']) for r in run), 'photos')
