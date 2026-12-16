#!/usr/bin/env python3
"""Aerial quality gate. Checks published (or about-to-publish) drone jobs against Jason's standing rules.

usage: SITE=<site repo> python3 aerial_audit.py <day> [<day> ...]      e.g. 08-dec-2026
       SITE=... python3 aerial_audit.py --since 7                       (last 7 published days)
Exit code 1 if any FAIL. Prints one line per problem: FAIL (must fix before/after publish) or WARN (look at it).

Rules checked (each came from a real mistake):
  1. Every photo in project.json has a full-size image + thumbnail, readable, sensible size.
  2. Laurie Kelly (black / lk): a lot outline on the top-down AND the R-code line under the m2 (Devon, 8 Dec).
  3. Lot area text: only with a sourced area (plan/title first, else council IntraMaps; NEVER property.com.au
     or cadastre maths - Jason 8 Dec). Area on the photo must equal the day file's area.
  4. Side lengths only when they come from a plan/IntraMaps (day file has lens) - never invented.
  5. noBlur only on jobs Jason named (Birchley, 8 Dec - "just for this one").
  6. Agency style matches agency_map.json for the booking agent's email domain (when the day file has it).
  7. Every oblique has the house pin; no pin marked as clashing; Stratton jobs use the plain house pin.
  8. No two published photos that are near-identical (duplicate frames).
  9. Sky/horizon: no blown-white or grey-band sky strip in obliques (cheap pixel test; a WARN means look).
"""
import json, os, sys, glob, re, datetime as dt
from PIL import Image, ImageStat

SITE = os.environ.get('SITE', '/home/claude/baker-production-website/').rstrip('/') + '/'
HERE = os.path.dirname(os.path.abspath(__file__))
NOBLUR_OK = {'2_31_birchley_sq'}
LK = {'black', 'lk'}
AREA_OK = re.compile(r'title|\bct\b|plan|\bdp\b|ssp|\bsp\d|\bsp\b|diagram|deposited|strata|survey|sketch|intramaps|council|agent|booking', re.I)
AREA_BAD = re.compile(r'property\.com|realestate\.com|domain\.com|reiwa|cadastre (maths|area)|computed|calculated', re.I)

probs = []
def P(level, job, msg): probs.append((level, job, msg))

def day_jobs():
    """slug -> day-file job dict (newest day file wins)."""
    out = {}
    for f in sorted(glob.glob(HERE + '/days/*.json'), key=os.path.getmtime):
        try: d = json.load(open(f))
        except Exception: continue
        jobs = d if isinstance(d, list) else d.get('jobs', []) if isinstance(d, dict) else []
        for j in jobs:
            if isinstance(j, dict) and j.get('slug'): out[j['slug']] = j
    return out

def ahash(path, n=16):
    im = Image.open(path).convert('L').resize((n, n))
    px = list(im.tobytes()); m = sum(px) / len(px)
    return [p > m for p in px]

def is_topdown(ph):
    c = ph.get('cam') or {}
    return (c.get('pitch') is not None and c['pitch'] < -80) or '_sq' in ph['name'] or 'nadir' in ph['name']

def sky_check(path):
    im = Image.open(path).convert('RGB'); w, h = im.size
    band = im.crop((0, 0, w, int(h * 0.12)))
    r, g, b = ImageStat.Stat(band).mean
    if min(r, g, b) > 238: return 'sky strip blown white'
    if abs(r - b) < 4 and abs(g - b) < 4 and 120 < b < 200: return 'sky strip flat grey (grey band/haze?)'
    return None

def audit_job(day, jd, dj, amap):
    slug = os.path.basename(jd.rstrip('/'))
    tag = f'{day}/{slug}'
    pj = jd + 'src/project.json'
    if not os.path.exists(pj): P('FAIL', tag, 'no src/project.json'); return
    d = json.load(open(pj))
    ag = d.get('agency', '')
    photos = d.get('photos', [])
    if len(photos) < 3: P('FAIL', tag, f'only {len(photos)} photos')
    # 1 files
    hashes = []
    for ph in photos:
        n = ph['name']; base = re.sub(r'\.JPG$', '.jpg', n)
        full, thumb = jd + base, jd + 't/' + base
        if not os.path.exists(full): P('FAIL', tag, f'missing published image {base}'); continue
        if not os.path.exists(thumb): P('FAIL', tag, f'missing thumbnail {base}')
        try:
            im = Image.open(full); w, h = im.size
            if max(w, h) < 1600: P('FAIL', tag, f'{base} only {w}x{h}')
            if os.path.getsize(full) < 150_000: P('WARN', tag, f'{base} small file ({os.path.getsize(full)//1000} KB)')
        except Exception as e:
            P('FAIL', tag, f'{base} unreadable: {e}'); continue
        hashes.append((base, ahash(full)))
        if not is_topdown(ph):
            s = sky_check(full)
            if s: P('WARN', tag, f'{base}: {s}')
    # 8 duplicates
    for i in range(len(hashes)):
        for k in range(i + 1, len(hashes)):
            diff = sum(a != b for a, b in zip(hashes[i][1], hashes[k][1]))
            if diff <= 6: P('WARN', tag, f'near-duplicate frames: {hashes[i][0]} ~ {hashes[k][0]}')
    # 2/3/4 lot
    tops = [ph for ph in photos if is_topdown(ph)]
    polys = [(ph, s) for ph in photos for s in (ph.get('shapes') or []) if s.get('type') == 'poly']
    areas = [(ph, t) for ph in photos for t in (ph.get('texts') or []) if t.get('style') == 'area' or t.get('lot')]
    j = dj.get(slug, {})
    dday = dt.datetime.strptime(day, '%d-%b-%Y').date()
    if ag in LK:
        lv = 'FAIL' if dday >= dt.date(2026, 12, 8) else 'WARN'   # R-code rule started 8 Dec
        if not polys: P('FAIL', tag, 'Laurie Kelly job without the red lot outline')
        for ph, t in areas:
            if '\n' not in (t.get('text') or ''): P(lv, tag, f'Laurie Kelly: R-code line missing under {t.get("text")!r} ({ph["name"][-20:]})')
            if dday >= dt.date(2026, 12, 16) and not t.get('num') and not re.match(r'\s*(LOT|TOTAL)', t.get('text') or '', re.I) and re.match(r'\s*(?:[A-Za-z]{0,2}\d+[A-Za-z]?/)?\d+[A-Za-z]?\b', j.get('addr') or ''):
                P('FAIL', tag, f'Laurie Kelly: street number missing in the lot label ({t.get("text")!r}); new layout needs #number above the m2 ({ph["name"][-20:]})')
    if tops and not polys and not j.get('noArea') and not re.search(r'^\d+_\d+_', slug):
        P('WARN', tag, 'house job with top-downs but no lot outline (strata/no map? say why in the day file)')
    for ph, t in areas:
        m = re.match(r'\s*([\d,\.]+)\s*m', t.get('text') or '')
        shown = float(m.group(1).replace(',', '')) if m else None
        src = j.get('areaSource', '')
        if j:
            if not src or not AREA_OK.search(src) or AREA_BAD.search(src):
                P('FAIL', tag, f'area {t.get("text")!r} shown but source not plan/title/IntraMaps: {src!r}')
            lga = (j.get('lga') or '').split(',')[0].strip().lower()
            if lga and 'intramaps' in src.lower() and lga not in src.lower():
                P('FAIL', tag, f'areaSource {src!r} is not the council the lot is in ({j["lga"]})')
            if j.get('area') and shown and abs(shown - float(j['area'])) > 0.5:
                P('FAIL', tag, f'area on photo {shown} != day file {j["area"]}')
        else:
            P('WARN', tag, f'area {t.get("text")!r} shown, no day file found to confirm its source')
    for ph, s in polys:
        if any((x or '').strip() for x in s.get('lens') or []) and j and not j.get('lens'):
            P('FAIL', tag, 'side lengths shown but the day file has no plan lengths')
    # 4b strata: common property (shared driveway) must be drawn - Jason 9 Dec after Birchley
    strata = bool(re.search(r'strata plan|survey-strata|\bS?SP\s?\d{3,}', j.get('areaSource') or '', re.I)) or bool(re.match(r'^\d+_\d+_', slug))
    if polys and strata:
        has_cp = any(s.get('cp') or s.get('fill') for ph, s in polys)
        if not has_cp and not j.get('cpNone'):
            P('FAIL' if dday >= dt.date(2026, 12, 9) else 'WARN', tag, 'strata lot drawn without the common property / shared driveway from the plan (add day-file "cp", or "cpNone": "<why>")')
    # 5 noBlur
    if any(ph.get('noBlur') for ph in photos) or d.get('noBlur'):
        if slug not in NOBLUR_OK: P('FAIL', tag, 'noBlur set - only allowed on jobs Jason named')
    # 6 agency style
    who = (j.get('email') or j.get('agentEmail') or '').lower()
    dom = who.split('@')[-1] if '@' in who else ''
    if dom and dom in amap and amap[dom] != ag:
        P('FAIL', tag, f'agency style {ag!r} but {dom} maps to {amap[dom]!r}')
    if j.get('agency') and j['agency'] != ag:
        P('WARN', tag, f'published style {ag!r} != day file agency {j["agency"]!r} (fixed in the editor later?)')
    # 7 pins
    for ph in photos:
        if is_topdown(ph): continue
        pins = ph.get('pins') or []
        if pins and not any(p.get('house') for p in pins):
            P('FAIL', tag, f'oblique without house pin: {ph["name"][-24:]}')
        if any(p.get('clash') for p in pins):
            P('WARN', tag, f'clashing pins: {ph["name"][-24:]}')
        if ag == 'stratton' and any(p.get('house') and p.get('style') not in (None, '', 'plain') for p in pins):
            P('FAIL', tag, 'Stratton must use the plain house pin')

def main(argv):
    amap = json.load(open(HERE + '/agency_map.json'))
    dj = day_jobs()
    if argv and argv[0] == '--since':
        n = int(argv[1]); days = []
        for k in range(n + 1):
            dd = (dt.date.today() - dt.timedelta(days=k)).strftime('%d-%b-%Y').lower()
            if os.path.isdir(SITE + 'aerials/' + dd): days.append(dd)
    else:
        days = argv
    njobs = 0
    for day in days:
        for jd in sorted(glob.glob(SITE + f'aerials/{day}/*/')):
            if os.path.basename(jd.rstrip('/')) in ('t', 'src', 'portal'): continue
            njobs += 1; audit_job(day, jd, dj, amap)
    global probs
    probs = sorted(set(probs))
    fails = [p for p in probs if p[0] == 'FAIL']
    for lv, job, msg in probs: print(f'{lv} {job}: {msg}')
    print(f'AUDIT {"FAIL" if fails else "PASS"}: {njobs} jobs, {len(fails)} fail, {len(probs)-len(fails)} warn')
    return 1 if fails else 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
