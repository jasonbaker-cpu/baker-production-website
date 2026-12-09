import re,json,sys,math
html,out,addr=sys.argv[1],sys.argv[2],sys.argv[3]
extra=json.loads(sys.argv[4]) if len(sys.argv)>4 else []
drop=set(json.loads(sys.argv[5])) if len(sys.argv)>5 else set()
s=open(html).read()
P=json.loads(re.search(r'\bP\s*=\s*(\[[^\]]*\])',s).group(1))
i=(re.search(r'\bA\s*=\s*\[',s) or re.search(r'\bD\s*=\s*\[',s)).start(); j=s.index('[',i); d=0
for k in range(j,len(s)):
    if s[k]=='[': d+=1
    elif s[k]==']':
        d-=1
        if d==0: break
near=json.loads(s[j:k+1])
def cat(n,notes):
    t=(n+' '+notes).lower()
    if re.search(r'childcare|early learning|kindy|kinder|daycare|day care',t): return None
    if 'station' in t and 'train' in t or n.endswith('Station'): return 'train'
    if re.search(r'beach',n.lower()): return 'beach'
    if re.search(r'golf|country club',t): return 'golf'
    if re.search(r'school|college',n.lower()): return 'school'
    if re.search(r'shopping|forum|centro|plaza|mall|village|westfield',t): return 'shopping'
    if re.search(r'lake|wetland|river|foreshore|estuary',t): return 'lake'
    if re.search(r'library|aquatic|recreation centre|hospital',t): return 'park'
    return 'park'
pins=[]
for x in near:
    n=x.get('n') or x.get('name'); x.setdefault('la',x.get('lat')); x.setdefault('ln',x.get('lng')); x.setdefault('notes',(x.get('type') or '')+' '+(x.get('addr') or '')+' '+(x.get('kind') or ''))
    if n in drop: continue
    c=cat(n,x.get('notes',''))
    if not c: continue
    pins.append({'name':n,'cat':c,'lat':x['la'],'lng':x['ln']})
for e in extra:
    if not any(p['name']==e['name'] for p in pins): pins.append(e)
json.dump({'address':addr,'lat':P[0],'lng':P[1],'pins':pins},open(out,'w'),indent=1)
for p in pins:
    dd=math.hypot((p['lat']-P[0])*111133,(p['lng']-P[1])*111320*math.cos(math.radians(P[0])))
    print(f"{p['cat']:9}{int(dd):6} {p['name']}")
