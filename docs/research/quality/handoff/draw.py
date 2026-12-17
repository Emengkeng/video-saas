import math,random,sys,os,ctypes as c
from math import sin,cos,atan2,hypot,pi
from pathlib import Path
from PIL import Image
import numpy as np
def C(v):
 return 'url(#'+v[1:]+')' if v.startswith('@') else ('#'+v if v!='none' else v)
def add(q):out.append(q)
def p(d,f='none',s='351a26',w=2.1,a=1):add(f'<path d="{d}" fill="{C(f)}" stroke="{C(s)}" stroke-width="{w}" opacity="{a}"/>')
def l(d,s='54252a',w=1.7,a=1):p(d,'none',s,w,a)
def e(x,y,a,b,f,s='none',w=1,alpha=1):add(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{C(f)}" stroke="{C(s)}" stroke-width="{w}" opacity="{alpha}"/>')
def g(x=0,y=0,r=0,sx=1,sy=1):add(f'<g transform="translate({x} {y}) rotate({r}) scale({sx} {sy})">')
def end():add('</g>')
def smooth(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
def S(a,b):return smooth((t-a)/(b-a))
def defs():
 add('<defs>')
 for spec in ['skin b76755 ed9a66 ffd490','hair 321728 693024 9d4825','black 15152c 312038 47304b','red 621934 b03530 ed6233','coat 9d4b20 de8720 ffd05a','blue 23264b 3b5388 8493b2','teal 13324a 325a5d 72a08a','gold 6f3521 e89930 ffe28b','iron 2e1927 763e23 c88232','glass ff9822 fff9b7 ffaa22','iris 211121 50242a b55a23','ear ba5e45 ef9465 ffd994','boot 331f33 5e3627 9e5833']:
  k,*v=spec.split();x,y=(0,1) if k=='iris' else (1,0.55)
  add(f'<linearGradient id="{k}" x2="{x}" y2="{y}">'+''.join(f'<stop offset="{i/2}" stop-color="#{a}"/>' for i,a in enumerate(v))+'</linearGradient>')
 for k,h in [('blush','d63d2a'),('sun','ffc257'),('spark','fff9c5')]:
  add(f'<radialGradient id="{k}"><stop stop-color="#{h}"/><stop offset="1" stop-color="#{h}" stop-opacity="0"/></radialGradient>')
 add('</defs>')
def face(girl,down,smile,blink):
 if girl:
  g(-83,-173,-9+7*sin(t*4)+9*offer)
  p('M9 14C-23 -63 -114 -60 -156 11Q-180 44 -200 27Q-184 54 -146 34Q-180 74 -149 114Q-157 70 -105 57Q-134 85 -115 112Q-117 74 -66 58Q-29 47 9 14','@hair')
  p('M-3 2Q-78 -82 -158 15Q-98 -42 -54 -6Q-117 -16 -162 53Q-82 -2 -3 2','b2582a','none')
  l('M-9 -4Q-82 -84 -159 17Q-175 40 -193 31M-23 16Q-168 18 -149 114','f79742',2)
  l('M-23 6Q-96 3 -139 51M-53 39Q-106 62 -111 90','42172a',2)
  end()
  p('M54 -181C-21 -233 -140 -166 -109 -50Q-106 -19 -132 -4Q-109 -11 -98 -25Q-116 7 -93 25Q-96 8 -63 -7L-73 13L-3 -14Z','@hair')
 else:
  p('M-92 -33Q-136 -23 -172 -63Q-148 -51 -134 -74Q-179 -72 -191 -115Q-153 -96 -124 -138L-159 -134Q-113 -199 -54 -182Q-99 -211 -114 -207Q-51 -231 -3 -207L-15 -242Q55 -221 70 -191L72 -217Q117 -196 132 -151L-11 -35L-35 30Q-45 5 -78 -3L-70 21Q-91 4 -92 -33','@black')
  l('M-170 -62Q-126 -47 -96 -99M-164 -135Q-113 -185 -63 -163M-113 -208Q-66 -229 -13 -201','90638b',2.8)
 p('M-27 -93C-2 -180 64 -200 126 -141C148 -117 129 -76 154 -67Q173 -62 158 -48L150 -42Q149 -31 144 -24L138 -16Q151 -14 143 -4L133 12C118 38 49 2 29 14L20 67L-42 51Q-14 26 -27 -93','@skin')
 p('M-19 -55Q-5 0 53 10L34 18L26 47L-32 42Z','954635','none',0,.54)
 l('M142 -112Q135 -78 155 -68Q171 -62 157 -49M141 -3Q131 25 107 20L57 12','ffdb8b',3.3)
 l('M149 -48q-5 -4 -9 0','a95136',1.5)
 e(78,-41,40,27,'@blush',alpha=.43)
 for x,y in [(62,-43),(76,-37),(84,-47),(67,-52),(97,-42)]:e(x,y,1.8,1.6,'9c412e',alpha=.77)
 # eye, framed in local coordinates
 g(106,-84,0,1,max(.035,1-blink))
 p('M-26 -1Q-6 -28 16 -14Q24 2 15 19Q-8 22 -26 -1','ffe8c2','none')
 u=6-7*down;v=1+4*down
 e(u,v,11.8,18,'@iris','3a1b22',1.4)
 e(u+1,v-4,7,10,'1c1422');e(u-3,v-8,4,5,'fffbe8');e(u+5,v+9,2.8,2.2,'ffbc40')
 p('M-29 4Q-14 -31 16 -19L23 -11Q-2 -24 -29 4','2d1422','none')
 if girl:l('M-17 -10q-9 -2 -11 -11M-21 -6q-9 -1 -12 -8','2d1422',2.5)
 l('M-2 18q9 4 16 1','84362c',1.5)
 end()
 if blink>.65:l('M81 -84q20 13 42 1','341525',4.5)
 g(104,-120,(-6 if girl else 22-24*smile)+down*6)
 p('M-32 5Q-6 -15 25 -1Q4 -3 -5 2L-32 8Z','45202a' if girl else '25162b','none')
 end()
 l(f'M142 -23Q{127-3*smile} {-30+19*smile} {117-9*smile} {-19-11*smile}','582126',2.9)
 if smile>.55:l('M107 -33l-2 4','b35435',1.5)
 if girl:
  p('M-63 -65C-112 -91 -137 -162 -55 -198Q25 -244 91 -193Q147 -187 153 -125Q140 -148 126 -158Q125 -131 81 -112L94 -143Q64 -105 16 -92L-1 -45L-5 -79Q-49 -61 -84 -16Q-72 -59 -36 -72Q-73 -71 -95 -55','@hair')
  p('M-93 -111Q-65 -153 3 -159Q-35 -156 -76 -158Q27 -218 102 -187Q74 -186 39 -163Q-3 -137 -93 -111','a7512c','none',0,.7)
  p('M-94 -121Q-26 -127 70 -184Q35 -126 -69 -98Q-46 -93 -20 -99L-90 -45Q-76 -80 -54 -87Z','55212a','none')
  l('M-103 -123Q-69 -200 42 -211Q126 -223 150 -139M90 -193Q142 -184 162 -137M-89 -31Q-115 -51 -101 -91','ef8637',2.5)
  l('M-80 -85Q46 -104 83 -182M-56 -80Q-3 -99 50 -135M-86 -122Q-4 -117 88 -190M94 -145L105 -172M-42 -177Q22 -215 79 -193','411b22',2)
  p('M-24 -151Q-5 -169 21 -177L-6 -157L12 -164L-21 -143Z','db8044','none',0,.56)
  l('M-74 -150Q3 -199 49 -190M7 -142Q62 -176 76 -182M-70 -63Q-39 -90 -24 -94','cc6b32',1.7)
  e(-83,-172,17,17,'@red','461328',2);e(-87,-180,7,4,'ff9867')
 else:
  p('M-92 -26Q-166 -67 -141 -133Q-106 -205 21 -188Q69 -218 121 -169Q146 -147 160 -156Q158 -131 130 -125L122 -142Q115 -130 81 -117L79 -141Q65 -120 43 -115L50 -136Q31 -129 22 -76L-22 -67L-32 -39Q-78 -66 -91 -93Q-97 -69 -92 -26','@black')
  p('M-133 -130Q-65 -186 31 -169Q5 -156 -52 -157Q-32 -149 -26 -135Q-68 -161 -133 -130','5d3c5a','none')
  l('M-133 -144Q-78 -201 24 -187Q58 -209 107 -179M28 -191Q-20 -198 -53 -177','a87789',3)
  l('M22 -84Q9 -150 -31 -167M-123 -133Q-143 -73 -49 -50M85 -174Q134 -136 158 -157M-22 -111Q-59 -135 -84 -128','1f132b',2.7)
  l('M117 -171Q143 -141 162 -156M77 -190Q112 -194 135 -170M67 -195Q49 -226 -12 -242','ffa75c',2.8)
 e(-5,-60,22,28,'@ear','572836',2)
 l('M-17 -58Q-16 -83 5 -72Q-5 -62 5 -51L-2 -49','a55337',2.7)
 p('M10 -85L33 -111Q22 -90 26 -58L12 -77Z','52242a' if girl else '26172d','none')
def body(girl):
 dress='@coat' if girl else '@blue'
 if not girl:
  g(-70,102,-48)
  p('M-13 -145H13V69H-13Z','@boot')
  for y in range(-136,-29,15):l(f'M-12 {y}l24 9','d4802d',3)
  e(0,-144,19,19,'@gold','452232',3);e(6,-151,6,4,'fff4ac')
  p('M-53 -49H53V-31H-53Z','@gold')
  end()
 wave=11*sin(5*t)
 g(-64,59,-7+wave)
 p('M0 -9Q-72 18 -109 48T-245 95L-222 121L-214 156Q-86 112 17 23Z','@red')
 l('M-221 122Q-140 105 -47 47','851d29',4)
 l('M-239 95Q-175 85 -108 48','ff8c4c',3);end()
 g(-61,76,6+7*sin(5*t+.6))
 p('M-12 0Q-92 29 -142 140L-108 133L-71 159Q-77 102 35 5','@red')
 end()
 p('M-52 47C-139 68 -97 224 -130 430L115 430Q81 269 96 163Q93 84 47 57Z',dress)
 p('M-110 410L-108 163Q-80 110 -60 138L20 230Q-28 270 -64 419Z','342039','none',1,.36)
 l('M95 164Q84 205 111 410','ffc266',4)
 if girl:
  p('M-8 284L80 278L86 377Q76 405 -2 392Z','d98220','814420')
  l('M-6 302L42 311L80 295M-1 289L78 283','ffc953',3)
 else:
  p('M-85 94L-56 75L68 314L37 324Z','@boot')
  p('M-122 281L100 295L104 333L-124 322Z','@boot')
  p('M50 286L90 288L94 337L52 334Z','@gold')
  p('M61 298L80 299L82 324L62 322Z','6a3523')
  p('M-125 323L-145 430L-62 430L-67 324Z','@boot')
 p('M-91 57Q-69 10 -11 23Q44 30 70 57Q100 86 64 108L48 125Q5 79 -80 88Q-104 83 -91 57','@red')
 p('M-84 79Q-65 28 21 58L58 75Q5 69 -2 84Q-41 67 -84 79','63162c','none')
 l('M-56 53Q25 41 67 92M61 111L47 95','f88041',3)
 l('M-78 39Q-56 12 -6 25Q71 41 79 70','ffaf5b',2.8)
def arm(A,B,girl):
 x,y=A;dx,dy=B[0]-x,B[1]-y
 dist=hypot(dx,dy)
 h=math.sqrt(max(0,(151-37*release*girl)**2-(dist/2)**2))*(1 if girl else -1)
 elbow=(x+dx*.5-h*dy/dist,y+dy*.5+h*dx/dist)
 for k,(a,b) in enumerate([(A,elbow),(elbow,B)]):
  u,v=b[0]-a[0],b[1]-a[1];n=hypot(u,v)
  g(*a,math.degrees(atan2(v,u)),n/150,1 if girl else -1)
  if k==0:
   p('M-4 -39Q52 -45 151 -27Q187 -2 155 30Q90 31 9 44Q-42 46 -39 -7Q-34 -37 -4 -39','@teal' if girl else '@skin')
   if not girl:
    p('M-4 -39Q57 -50 109 -33L105 41Q41 35 9 44Q-42 46 -39 -7Q-34 -37 -4 -39','@blue')
    p('M91 -36L110 -34L107 42L88 40Z','@gold')
   p('M-37 10Q-13 37 54 23L44 31L92 36L-4 43Q-33 41 -37 10','271b36','none',0,.48)
   l('M-14 -36Q21 -48 86 -36','ffc776',3)
  else:
   p('M-18 -15Q31 -34 152 -20L154 20Q77 34 -2 32Q-30 29 -28 5','@teal' if girl else '@skin')
   l('M-25 19Q25 33 102 15','281838' if girl else 'db7542',6,.54)
   l('M0 -27Q70 -28 125 -18','ffda7c',3)
   p('M118 -25L147 -22L148 23L119 27Z','@red' if girl else '@boot')
   l('M122 -20L123 23','e79045',3)
   if not girl:e(132,0,5,6,'ffbf56')
  end()
 return dist
def lamp(x,y):
 g(x,y)
 add('<g id="lantern">')
 for w,h in [(15,'401e26'),(10,'bc6924'),(3,'ffce60')]:
  l('M-33 -77C-90 -164 90 -164 33 -77',h,w)
 p('M-63 -56L-57 86L57 86L63 -56Z','@glass','69301a',4)
 e(0,20,63,79,'@spark')
 for x1 in [-56,-27,27,56]:
  l(f'M{x1} -58L{x1*.94} 85','90441e',6)
  l(f'M{x1+2} -58L{x1*.94+2} 85','ffce57',2)
 for y1 in [-32,62]:l(f'M-57 {y1}Q0 {y1-6} 57 {y1}','a55c24',5)
 p('M-70 -51Q-81 -70 -52 -73L-34 -92L-15 -94Q-15 -112 0 -110Q17 -109 16 -94H34L53 -72Q78 -70 70 -51Q0 -57 -70 -51','@iron')
 l('M-66 -66Q-3 -73 69 -65M-38 -86L35 -87','ffb542',3)
 p('M-69 77Q0 70 69 77L64 94L44 106H-44L-66 94Z','@iron')
 l('M-67 80Q0 74 65 80M-54 96H55','ffc353',4)
 e(0,30,29,46,'@sun')
 p(f'M0 66C-32 56 -14 29 {9*sin(t*12)} {-10+7*sin(t*17)}Q5 10 14 26Q31 60 0 66','fffde0','none')
 end();end()
def grip(x,y):
 g(x,y,-27*release)
 # Reach out as the handle clears the palm. Fingers uncurl with staggered timing.
 u=17*sin(pi*release)+7*release
 g(-74,0,0,1+u/115,1-u/80)
 g(74,0)
 p('M-75 12Q-61 -21 -36 -35Q-17 -51 -5 -43L17 -34Q33 -31 38 -17L42 0Q38 12 28 5L22 -9L17 -4Q20 14 12 16L-3 14Q-13 35 -35 31L-57 42Z','@skin')
 p('M-41 -19L-13 -38Q-4 -42 2 -39L28 -28M-29 -11L-4 -29Q5 -32 12 -26L31 -15L36 5M-19 -4L0 -16Q11 -20 21 -10L26 5Q26 13 18 10L9 1Q-3 -1 -5 10','@skin','8d4328',1.8)
 l('M-49 28Q-15 34 -5 12','ffd780',4)
 end();end();end()
def palm(x,y):
 g(x,y)
 p('M78 6Q49 -14 26 -12L-6 -6L-47 -10Q-56 -9 -51 -2L-71 -7Q-84 -7 -77 3L-70 10Q-73 16 -51 26Q-24 45 19 40L62 36Z','@skin')
 l('M-72 9L-34 23L-11 23M-51 -2L-28 10L-5 11','b76039',2)
 p('M51 10Q30 -18 5 -5L-14 -1Q-24 4 -14 11Q-5 16 17 11','@skin','854028',2)
 l('M-44 -7L-18 -2M-74 -5L-57 0','fff2ac',3);end()
def scene(i):
 global t,out,offer,release
 t=i/24;out=[]
 add('<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1280 720" stroke-linecap="round" stroke-linejoin="round">');defs()
 offer=S(.36,1.94);reach=S(.78,2.05);release=S(2.25,3.23);take=S(2.65,4.12)
 x=520+115*offer+80*take
 y=532-40*sin(offer*pi)+7*offer-40*take+4*sin(5*t)*(1-reach)
 left=338+45*offer-67*release
 right=963-56*reach+27*take
 ty=301+9*sin(offer*pi)+3*sin(t*3.8)
 ky=301+15*reach-16*take+3*cos(4*t)
 for girl,cx,cy in [(True,left,ty),(False,right,ky)]:
  look=(S(.31,.62)-S(2.32,2.77)) if girl else (S(.65,1)-S(3.51,3.93))
  blink=max([max(0,1-abs(t-k)/.097) for k in ([.45,2.67,4.42] if girl else [.83,3.71])])
  smile=.86 if girl else .04+.96*S(3.7,4.55)
  g(cx,cy,0,1 if girl else -1)
  body(girl)
  g(0,0,look*10-3+sin(t*4)*1.3+5*sin(2*pi*S(4,4.82))*(not girl))
  face(girl,look,smile,blink)
  end();end()
 hx=x-210*release-80*take
 hy=y-142-49*sin(pi*release)+73*release+40*take
 px=x+200*(1-reach)-75*(1-offer)
 py=y+106+102*(1-reach)+18*(1-offer)
 for _ in [1]:
  arm((left-4,ty+119),(hx-62,hy+26),True)
  arm((right-35,ky+125),(px+66,py+21),False)
 palm(px,py)
 lamp(x,y)
 grip(hx,hy)
 e(x,y+9,256,250,'@sun',alpha=.17+.022*sin(16*t))
 e(x,y+15,95,104,'@spark',alpha=.25)
 add('</svg>')
 return ''.join(out),(i,x,y,hypot(hx-x,hy-y+142),hypot(px-x,py-y-106))
lib=c.CDLL('librsvg-2.so.2')
lib.rsvg_handle_new_from_data.restype=lib.rsvg_handle_get_pixbuf.restype=lib.gdk_pixbuf_get_pixels.restype=c.c_void_p
def raster(svg):
 data=svg.encode();h=c.c_void_p(lib.rsvg_handle_new_from_data(data,len(data),None));assert h
 pix=c.c_void_p(lib.rsvg_handle_get_pixbuf(h))
 im=Image.frombytes('RGBA',(1920,1080),c.string_at(lib.gdk_pixbuf_get_pixels(pix),1920*1080*4))
 lib.g_object_unref(pix);lib.g_object_unref(h)
 return im.resize((1280,720),Image.Resampling.LANCZOS)
def run(frames):
 bg=np.array(Image.open('forest.png').convert('RGB').resize((1280,720)),dtype='f')
 yy,xx=np.mgrid[:720,:1280].astype('f')
 noise=np.random.default_rng(721).normal(0,3.7,(720,1280,1)).astype('f')
 os.makedirs('frames',exist_ok=True)
 for i in frames:
  svg,info=scene(i);_,x,y,_,_=info
  if True:Path(f'frames/{i:03}.svg').write_text(svg)
  r=np.array(raster(svg),dtype='f')
  a=r[:,:,3:]/255
  glow=np.exp(-((xx-x)**2+(yy-y-10)**2)/54000)[:,:,None]
  rgb=bg*(1-a)+r[:,:,:3]*a
  rgb+=glow*np.array([85,42,8],dtype='f')*(1-.64*a)
  rgb+=noise
  rng=random.Random(333)
  for k in range(27):
   u=int(rng.uniform(0,1280)+20*sin(t*1.8+k));v=int(rng.uniform(0,720)+15*cos(t*1.9+k))
   if 18<u<1262 and 18<v<702:
    area=np.s_[v-16:v+16,u-16:u+16]
    d=(xx[area]-u)**2+(yy[area]-v)**2
    rgb[area]+=(.57+.42*sin(3*t+k))*(1-a[area])*(np.exp(-d/66)*.34+np.exp(-d/4))[:,:,None]*[240,180,80]
  Image.fromarray(rgb.clip(0,255).astype('uint8')).save(f'frames/{i:03}.png',compress_level=2)
  print(*info,flush=True)
if __name__=='__main__':run(list(map(int,sys.argv[1:])) or range(120))
