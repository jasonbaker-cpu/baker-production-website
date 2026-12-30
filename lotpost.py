import sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
im=Image.open('/tmp/pl3.jpg').convert('RGB'); W=2730; H=1820; y0=90
c=im.crop((0,y0,W,y0+H)); m=Image.new('L',(204,204),0); ImageDraw.Draw(m).ellipse((2,2,201,201),fill=255)
c.paste(im.crop((2738,58,2942,262)),(W-254,45),m); c=c.resize((3000,2000),Image.LANCZOS)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',31); t="Above diagram is for illustration purposes only and should not be relied upon"
w=ImageDraw.Draw(c).textlength(t,font=f); sh=Image.new('RGBA',c.size,(0,0,0,0)); ImageDraw.Draw(sh).text(((3000-w)/2,1930),t,font=f,fill=(0,0,0,230)); sh=sh.filter(ImageFilter.GaussianBlur(4))
for _ in 'ab': c.paste(sh,(0,0),sh)
ImageDraw.Draw(c).text(((3000-w)/2,1930),t,font=f,fill='white')
o='/root/site/aerials/29-dec-2026/6_kyarra_st/'; c.save(o+'6_kyarra_st_potential_lots.jpg',quality=92); c.thumbnail((720,720)); c.save(o+'t/6_kyarra_st_potential_lots.jpg',quality=78,optimize=True)
