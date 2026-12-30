# flatten the hazy band just above the true horizon (the sky is replaced anyway) so the editor's far-hill follower has no false ridge to follow
import cv2,numpy as np,glob,shutil,os
f=glob.glob('batch/9_296_the_strand/lvl/*_0184_*')[0]; bk='/tmp/0184_orig.jpg'
if not os.path.exists(bk): shutil.copy(f,bk)
raw=open(bk,'rb').read(); im=cv2.imread(bk).astype(np.float32); H,W=im.shape[:2]; k=W/3000; off=(H-W/1.5)/2
Y=lambda y:int(round(y*k+off))
x1=int(720*k); y0,yt,y1=Y(270),Y(300),Y(372)
b=cv2.GaussianBlur(im,(0,0),1.2)
ref=cv2.blur(im[Y(285):Y(305),:x1+200].mean(0,keepdims=True),(301,1))[0]     # sky colour well above the horizon, per column (towers at y>315 only)
n=0
for y in range(yt,y1):
    row=b[y,:x1]; d=(ref[:x1]-row)
    # sky at this row: median of pixels close to ref
    m=np.abs(d).max(1)<16; 
    if m.sum()<.12*x1: print('stop row',(y-off)/k); break
    s=np.median(row[m],0); w=np.clip((9-np.abs(row-s).max(1))/3,0,1)*np.clip((x1-np.arange(x1))/(60*k),0,1)*min(1,(y-yt)/10)
    # row is real sky only while its median is within haze range of ref
    u=np.clip(((y-off)/k-336)/14,0,1); im[y,:x1]+=w[:,None]*(ref[:x1]+u*np.array([5,8,16],np.float32)-row); n+=1
print(n,(y-off)/k)
ok,enc=cv2.imencode('.jpg',np.clip(im,0,255).astype(np.uint8),[1,97]); enc=enc.tobytes()
seg=b'';p=2
while raw[p]==0xFF and raw[p+1]!=0xDA:
    L=int.from_bytes(raw[p+2:p+4],'big')
    if 0xE1<=raw[p+1]<=0xEF: seg+=raw[p:p+2+L]
    p+=2+L
open(f,'wb').write(enc[:2]+seg+enc[2:])
a=cv2.imread(bk);c=cv2.imread(f); q=lambda z:cv2.resize(z[Y(290):Y(410),:int(900*k)],(1800,240)); g=lambda z:np.clip((z.astype(float)-150)*2.6,0,255).astype(np.uint8)
cv2.imwrite('/tmp/fs.jpg',np.vstack([g(q(a)),g(q(c)),q(c)]))
