"""Camera angles from the real skyline (30 Dec 2026, 6 Kyarra St). Fits yaw/pitch/roll/f35 so the terrain skyline (AWS terrarium DEM) lands on the photo skyline.
Working copy from that job: slug, house lat/lng and /tmp/cams1.json (start cameras) are hard-coded, change them first."""
import sys,glob,os,math,json,io,numpy as np,cv2,requests
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from scipy.optimize import least_squares
sys.path.insert(0,'/root/aerial'); os.chdir('/root/aerial')
D=math.pi/180
def dem(z,lat,lng,N):
    p=f'/root/dem{z}.npz'
    if os.path.exists(p): d=np.load(p); return d['a'],int(d['x0']),int(d['y0']),z
    n=2**z; x=(lng+180)/360*n; y=(1-math.asinh(math.tan(lat*D))/math.pi)/2*n; x0=round(x-N/2); y0=round(y-N/2); A=np.zeros((256*N,256*N),np.float32)
    def g(a):
        i,j=a; r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x0+i}/{y0+j}.png',timeout=40); r.raise_for_status()
        t=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32); return i,j,t[...,0]*256+t[...,1]+t[...,2]/256-32768
    with ThreadPoolExecutor(12) as e:
        for i,j,t in e.map(g,[(i,j) for i in range(N) for j in range(N)]): A[j*256:j*256+256,i*256:i*256+256]=t
    np.savez(p,a=A,x0=x0,y0=y0); return A,x0,y0,z
def elev(d,lat,lng):
    A,x0,y0,z=d; n=2**z; x=((lng+180)/360*n-x0)*256; y=((1-np.arcsinh(np.tan(lat*D))/math.pi)/2*n-y0)*256
    return cv2.remap(A,np.float32(np.atleast_2d(x)),np.float32(np.atleast_2d(y)),cv2.INTER_LINEAR)
far=dem(11,-31.89,115.85,8); near=dem(13,-31.89,115.80,8)
G0=float(elev(near,np.array([-31.893486]),np.array([115.797271]))[0,0])
def profile(c):
    az=np.arange(0,360,0.05); dist=np.concatenate([np.arange(300,6000,60),np.arange(6000,60000,150)])
    a,d=np.meshgrid(az*D,dist,indexing='ij'); la=c['lat']+d*np.cos(a)/111320; lo=c['lng']+d*np.sin(a)/(111320*math.cos(c['lat']*D))
    h=np.where(d<6000,elev(near,la,lo),elev(far,la,lo)); h=np.maximum(h,0)+np.where((h>1)&(d<9000),6,0)   # trees/houses nearby
    ang=np.degrees(np.arctan((h-(G0+c['h'])-d*d/(2*6371000)*0.87)/d)); return az,ang.max(1)
def skyline(f):
    im=cv2.imread(f).astype(np.float32); g=im.mean(2)*.5+im[:,:,2]*.5; H,W=g.shape; pts=[]
    for x in range(10,W-50,30):
        col=np.convolve(g[:,x:x+30].mean(1),np.ones(5)/5,'same'); lo=300
        d=col[lo-7:1000]-col[lo+7:1014]
        k=np.where(d>3.2)[0]
        k=[q for q in k if (d[q:q+5]>3.0).all()]
        if k: q=k[0]; pts.append((x+15,lo-7+7+q+int(np.argmax(d[q:q+10]))))
    return W,H,np.array(pts,float)
def pix(c,W,H,az,el):
    v=np.stack([np.sin(az*D)*np.cos(el*D),np.cos(az*D)*np.cos(el*D),np.sin(el*D)]); y,p=c['yaw']*D,c['pitch']*D
    f=np.array([math.sin(y)*math.cos(p),math.cos(y)*math.cos(p),math.sin(p)]); r=np.array([math.cos(y),-math.sin(y),0]); u=np.cross(r,f)
    fp=c['f35']*math.hypot(W,H)/43.27; z=f@v; dx=fp*(r@v)/z; dy=-fp*(u@v)/z; t=c.get('roll',0)*D
    X=W/2+dx*math.cos(t)-dy*math.sin(t); Y=H/2+dx*math.sin(t)+dy*math.cos(t); X=np.where(z>.2,X,np.nan); return X,Y
if __name__=='__main__':
    C=json.load(open('/tmp/cams1.json')); out={}; vis=[]
    for k in sorted(C):
        c=dict(C[k][1]); f=glob.glob(f'batch/6_kyarra_st/und/*_{k}_D.jpg')[0]; W,H,P=skyline(f); az,el=profile(c)
        def res(p):
            q=dict(c,yaw=p[0],pitch=p[1],roll=p[2],f35=p[3]); X,Y=pix(q,W,H,az,el); m=np.isfinite(X)&(X>-300)&(X<W+300); o=np.argsort(X[m])
            return np.append(P[:,1]-np.interp(P[:,0],X[m][o],Y[m][o]),(p[3]-24)*60)
        best=None
        for y0 in np.arange(c['yaw']-6,c['yaw']+6.1,1.5):
            r=least_squares(res,[y0,c['pitch'],0,24],loss='soft_l1',f_scale=4,x_scale=[1,1,1,1],bounds=([c['yaw']-9,c['pitch']-3,-3,23],[c['yaw']+9,c['pitch']+3,3,26]))
            if best is None or r.cost<best.cost: best=r
        p=best.x; e=res(p)[:-1]
        print(k,'solve yaw %.2f pitch %.2f'%(c['yaw'],c['pitch']),'| sky yaw %.2f pitch %.2f roll %.2f f35 %.2f'%tuple(p),'cost %.0f n %d med|e| %.1f in5 %.2f'%(best.cost,len(P),np.median(abs(e)),(abs(e)<5).mean()))
        out[k]=dict(c,yaw=p[0],pitch=p[1],roll=p[2],f35=p[3])
        im=cv2.imread(f); m=int(np.median(P[:,1])); s=im[m-160:m+160]; s=cv2.convertScaleAbs(s,alpha=1.6,beta=-60)
        X,Y=pix(out[k],W,H,az,el)
        for a,b in zip(X,Y):
            if a==a and 0<=a<W and abs(b-m)<155: cv2.circle(s,(int(a),int(b-m+160)),2,(0,0,255),-1)
        for a,b in P: cv2.circle(s,(int(a),int(b-m+160-25)),3,(0,255,0),-1) if abs(b-m)<130 else 0
        cv2.putText(s,k,(200,60),0,2,(0,0,255),5); vis.append(cv2.resize(s,(1900,190),interpolation=cv2.INTER_AREA))
    json.dump(out,open('/tmp/cams_sky.json','w')); cv2.imwrite('/tmp/sk.jpg',np.vstack(vis)); print('ground',G0)
