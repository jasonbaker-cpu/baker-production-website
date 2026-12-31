"""Rules for which places may be pinned automatically (Jason, 31 Dec 2026).
1. Places of worship of any faith, and the schools in hand_only_places.json (Australian Islamic College: agents complain about the pin),
   are never pinned automatically: they stay in the places file as potential pins to tick by hand in the editor. Only an agent's own
   request (`must`) puts one on. Every other school is automatic, religious ones included.
2. Every park within ~300 m of the house has to be in the places file. The Strand, Dianella (30 Dec) went out without the park next
   door because the places file was written by hand and nothing looked for close parks.

usage: python3 autopins.py <places.json> [--write]   lists close parks missing from the file (and adds the named ones with --write)"""
import json, math, os, re, sys, time, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
_R = json.load(open(os.path.join(HERE, 'hand_only_places.json')))
_H, _W, _N = (re.compile(_R[k], re.I) for k in ('schools', 'words', 'not'))
NEAR_M = 300   # to the park's EDGE. Jason said "within like 200 m" but wanted Surrey Pola Reserve, 216 m away, so leave room

def hand_only(name, cat=''):
    """Same logic as handOnly() in pins/index.html."""
    n, c = re.sub('[\u2018\u2019]', "'", name or ''), (cat or '').lower()
    if _H.search(n) or re.search(r'church|worship|mosque|temple|religio|synagogue', c): return True
    return bool(_W.search(n) and not _N.search(n) and not re.match(r'(school.*|college|education|university|park|reserve|beach|lake|golf|train|bus|shopping|playground|regional_park|hospital)$', c))

def asked(name, must): return any(m.lower() in name.lower() for m in must or [])

def _get(url, data=None, t=45):
    q = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode() if data else None, headers={'User-Agent': 'aerial-pins/1.0'})
    return json.load(urllib.request.urlopen(q, timeout=t))

def _xy(lat, lng, a, b): return ((b - lng) * 111320 * math.cos(math.radians(lat)), (a - lat) * 110900)

def _edge(P):
    best = 9e9
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        dx, dy = x1 - x0, y1 - y0; L = dx*dx + dy*dy or 1e-9; t = max(0, min(1, -(x0*dx + y0*dy) / L))
        best = min(best, math.hypot(x0 + t*dx, y0 + t*dy))
    return best

def _inside(P, x=0.0, y=0.0):
    c = False
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: c = not c
    return c

def near_parks(lat, lng, r=NEAR_M):
    """-> (named, unnamed, warnings). Names: Landgate GEONOMA. Outlines: OpenStreetMap. named = [{name, lat, lng, m}]"""
    named, unnamed, warn, geo, osm = [], [], [], [], None
    try:
        q = {'geometry': f'{lng},{lat}', 'geometryType': 'esriGeometryPoint', 'inSR': 4326, 'distance': r + 350, 'units': 'esriSRUnit_Meter',
             'where': "feature_class='PARK'", 'outFields': 'full_name,latitude,longitude', 'returnGeometry': 'false', 'f': 'json'}
        d = _get('https://public-services.slip.wa.gov.au/public/rest/services/SLIP_Public_Services/Places_and_Addresses/MapServer/10/query?' + urllib.parse.urlencode(q))
        if 'features' not in d: raise RuntimeError(str(d)[:120])
        geo = [(a['full_name'], float(a['latitude']), float(a['longitude'])) for a in (f['attributes'] for f in d['features'])]
    except Exception as e: warn.append(f'Landgate park names not checked: {e}')
    ql = f'[out:json][timeout:30];nwr["leisure"~"^(park|playground|garden|nature_reserve|recreation_ground)$"](around:{r},{lat},{lng});out geom tags;'
    for host in ('overpass.private.coffee', 'overpass.kumi.systems') * 5:
        try: osm = _get(f'https://{host}/api/interpreter', {'data': ql})['elements']; break
        except Exception as e: err = e; time.sleep(4)
    if osm is None: warn.append(f'park outlines not checked ({err}): run again, or look at https://www.google.com/maps/@{lat},{lng},18z and add every park within 300 m by hand')
    used = set()
    for e in osm or []:
        rings = [e['geometry']] if e.get('geometry') else [m['geometry'] for m in e.get('members', []) if m.get('geometry')]
        if not rings: continue
        P = [[_xy(lat, lng, g['lat'], g['lon']) for g in ring] for ring in rings]
        m = 0 if any(_inside(p) for p in P) else min(_edge(p) for p in P)
        if m > r: continue
        b = [g for ring in rings for g in ring]; la = (min(g['lat'] for g in b) + max(g['lat'] for g in b)) / 2; lo = (min(g['lon'] for g in b) + max(g['lon'] for g in b)) / 2
        def dist(g): x, y = _xy(lat, lng, g[1], g[2]); return 0 if any(_inside(p, x, y) for p in P) else min(math.hypot(x - q[0], y - q[1]) for p in P for q in p)
        nm = (e.get('tags') or {}).get('name'); hit = min(geo, key=dist, default=None)
        if hit and dist(hit) <= 25: nm = hit[0]; used.add(hit[0])
        if nm: named.append({'name': nm, 'lat': round(la, 6), 'lng': round(lo, 6), 'm': round(m)})
        elif (e.get('tags') or {}).get('leisure') != 'playground': unnamed.append({'lat': round(la, 6), 'lng': round(lo, 6), 'm': round(m)})
    for n, a, b in geo:   # a named park with no outline: its point is all there is
        m = math.hypot(*_xy(lat, lng, a, b))
        if n not in used and m <= r: named.append({'name': n, 'lat': a, 'lng': b, 'm': round(m)})
    out = {}
    for q in sorted(named, key=lambda q: q['m']): out.setdefault(q['name'], q)
    return list(out.values()), sorted(unnamed, key=lambda q: q['m']), warn

def add_near_parks(path, write=True):
    """Adds the close named parks to a places .json (marks them "near"). -> flags to deal with before publishing."""
    d = json.load(open(path)); flags = []
    named, unnamed, warn = near_parks(d['lat'], d['lng'])
    have = {p['name'].lower(): p for p in d['pins']}
    for q in named:
        p = have.get(q['name'].lower())
        if p is None: p = {'name': q['name'], 'cat': 'park', 'lat': q['lat'], 'lng': q['lng']}; d['pins'].append(p); print('close park added:', q['name'], q['m'], 'm')
        p['near'] = q['m']
    for q in unnamed:
        known = next((p for p in d['pins'] if p.get('cat') in ('park', 'reserve', 'playground') and math.hypot(*_xy(q['lat'], q['lng'], p['lat'], p['lng'])) < 90), None)
        if known: known['near'] = q['m']
        else: flags.append(f"park {q['m']} m away has no name in Landgate/OSM: open https://www.google.com/maps/@{q['lat']},{q['lng']},18z , read its name and add it to the places file as a park")
    flags += warn
    if write: json.dump(d, open(path, 'w'), indent=1)
    return flags

if __name__ == '__main__':
    for f in add_near_parks(sys.argv[1], '--write' in sys.argv): print('NEARPARK?', f)
