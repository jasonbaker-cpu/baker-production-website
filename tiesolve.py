"""Second step after skysolve.py: matches the ground against satellite (sat/<name>.jpg) and refines position + height together with the skyline.
Working copy from 6 Kyarra St: change slug, sat name and start cams first. Import as `sky` = skysolve.py."""
import sys; sys.path.insert(0,'.')
from skysolve import *
from multiprocessing import Pool
cv2.setNumThreads(1)
sj=json.load(open('/root/aerial/sat/kyb.json')); S=cv2.imread('/root/aerial/sat/kyb.jpg',0).astype(np.float32); S=cv2.GaussianBlur(S,(0,0),.8)
C=json.load(open('/tmp/cams_sky.json')); q=5
def g0(k): return k
def ground(c,W,H,X,Y):
    fp=c['f35']*math.hypot(W,H)/43.27; t=c['roll']*D; x=X-W/2; y=Y-H/2; dx=x*math.cos(t)+y*math.sin(t); dy=-x*math.sin(t)+y*math.cos(t)
    Yw,p=c['yaw']*D,c['pitch']*D; f=np.array([math.sin(Yw)*math.cos(p),math.cos(Yw)*math.cos(p),math.sin(p)]); r=np.array([math.cos(Yw),-math.sin(Yw),0]); u=np.cross(r,f)
    v=f[:,None]*fp+r[:,None]*dx-u[:,None]*dy; alt=np.full(X.shape,c['h'],float)
    for _ in range(6):
        s=np.where(v[2]<-1,alt/np.maximum(-v[2],1),np.nan); e=v[0]*s; n=v[1]*s; la=c['lat']+n/111320; lo=c['lng']+e/(111320*math.cos(c['lat']*D))
        z=np.concatenate([elev(near,a,b)[0] for a,b in zip(np.array_split(np.nan_to_num(la,nan=-31.89),len(la)//20000+1),np.array_split(np.nan_to_num(lo,nan=115.8),len(la)//20000+1))]); alt=G0+c['h']-z
    return la,lo,z,np.hypot(e,n)
def satpx(la,lo):
    n=2**sj['z']; return ((lo+180)/360*n-sj['x0'])*256,((1-np.arcsinh(np.tan(la*D))/math.pi)/2*n-sj['y0'])*256
def proj(c,W,H,la,lo,z):
    e=(lo-c['lng'])*111320*math.cos(c['lat']*D); n=(la-c['lat'])*111320; d=np.hypot(e,n); return pix(c,W,H,np.degrees(np.arctan2(e,n)),np.degrees(np.arctan2(z-(G0+c['h'])-d*d*.87/12742000,d)))
def feat(a):
    a=cv2.GaussianBlur(a,(0,0),1.2); m=cv2.GaussianBlur(a,(0,0),18); s=np.sqrt(cv2.GaussianBlur((a-m)**2,(0,0),18))+3; return ((a-m)/s).astype(np.float32)
def work(k):
    f=glob.glob(f'/root/aerial/batch/6_kyarra_st/und/*_{k}_D.jpg')[0]; W,H,P=skyline(f); im=cv2.imread(f,0).astype(np.float32); sm=cv2.resize(im,(W//q,H//q),interpolation=cv2.INTER_AREA); F=feat(sm); h,w=sm.shape
    c=dict(C[k]); g=dict(c); log=[]
    yy,xx=np.mgrid[0:h,0:w]
    for it,(R,T) in enumerate([(70,60),(40,45),(24,40),(14,36),(10,36)]):
        la,lo,z,d=ground(c,W,H,(xx.ravel()+.5)*q,(yy.ravel()+.5)*q); sx,sy=satpx(la,lo); ok=(d<2200)&np.isfinite(sx)
        sx=np.where(ok,sx,-9).reshape(h,w).astype(np.float32); sy=np.where(ok,sy,-9).reshape(h,w).astype(np.float32); rd=cv2.remap(S,sx,sy,cv2.INTER_LINEAR); Rf=feat(rd); okm=ok.reshape(h,w); ts=[]
        for y in range(T+2,h-T-2,40):
            for x in range(T+2,w-T-2,40):
                if not okm[y-T:y+T,x-T:x+T].all(): continue
                y0,y1,x0,x1=max(0,y-T-R),min(h,y+T+R),max(0,x-T-R),min(w,x+T+R)
                m=cv2.matchTemplate(F[y0:y1,x0:x1],Rf[y-T:y+T,x-T:x+T],cv2.TM_CCOEFF_NORMED); _,v,_,l=cv2.minMaxLoc(m)
                if v>.22: ts.append((la[y*w+x],lo[y*w+x],z[y*w+x],(x0+l[0]+T+.5)*q,(y0+l[1]+T+.5)*q,v))
        t=np.array(ts); az,el=profile(c)
        def mk(p): return dict(c,yaw=p[0],pitch=p[1],roll=p[2],f35=p[3],lat=g['lat']+p[4]/111320,lng=g['lng']+p[5]/94520,h=g['h']+p[6])
        def res(p):
            a=mk(p); X,Y=proj(a,W,H,t[:,0],t[:,1],t[:,2]); r1=np.concatenate([X-t[:,3],Y-t[:,4]])/(25 if it<2 else 10)
            X,Y=pix(a,W,H,az,el); m=np.isfinite(X)&(X>-300)&(X<W+300); o=np.argsort(X[m]); r2=(P[:,1]-np.interp(P[:,0],X[m][o],Y[m][o]))/4
            return np.concatenate([np.arcsinh(np.nan_to_num(r1,nan=9)),np.arcsinh(r2),[(p[3]-24)*4,p[4]/4,p[5]/4,p[6]/3]])
        best=None
        for dy in (([-9,-6,-3,0,3,6,9] if k!='0182' else [6,8,10]) if it==0 else [0]):
            r=least_squares(res,[c['yaw']+dy,c['pitch'],c['roll'],c['f35'],(c['lat']-g['lat'])*111320,(c['lng']-g['lng'])*94520,c['h']-g['h']],x_scale=[.1,.1,.1,.1,2,2,2],loss='soft_l1',f_scale=.8)
            if best is None or r.cost<best.cost: best=r
        c=mk(best.x); X,Y=proj(c,W,H,t[:,0],t[:,1],t[:,2]); e=np.hypot(X-t[:,3],Y-t[:,4]); log.append(f'{len(t)}:{np.median(e):.0f}px in20 {(e<20).mean():.2f}')
    X,Y=pix(c,W,H,az,el); m=np.isfinite(X); o=np.argsort(X[m]); sk=np.median(abs(P[:,1]-np.interp(P[:,0],X[m][o],Y[m][o])))
    return k,c,'%s yaw %.2f p %.2f r %.2f f %.2f dN %.1f dE %.1f dh %.1f sky %.1f | '%(k,*best.x[[0,1,2,3,4,5,6]],sk)+' '.join(log)
if __name__=='__main__':
    out={}
    with Pool(4) as p:
        for k,c,s in p.imap(work,sorted(C)): print(s,flush=True); out[k]=c
    json.dump(out,open('/tmp/cams_f.json','w'))
