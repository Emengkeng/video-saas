import math,random,sys,os,ctypes as c
from math import sin,cos,atan2,hypot,pi
from pathlib import Path
from PIL import Image
import numpy as np
def C(v):
 return 'url(#'+v[1:]+')' if v.startswith('@') else ('#'+v if v!='none' else v)
def add(q):out.append(q)
def p(d,f='none',s='0b101f',w=1.15,a=1):add(f'<path d="{d}" fill="{C(f)}" stroke="{C(s)}" stroke-width="{w}" opacity="{a}"/>')
def l(d,s='131527',w=0.8,a=1):p(d,'none',s,w,a)
def e(x,y,a,b,f,s='none',w=1,alpha=1):add(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{C(f)}" stroke="{C(s)}" stroke-width="{w}" opacity="{alpha}"/>')
def g(x=0,y=0,r=0,sx=1,sy=1):add(f'<g transform="translate({x} {y}) rotate({r}) scale({sx} {sy})">')
def end():add('</g>')
lib=c.CDLL('librsvg-2.so.2')
lib.rsvg_handle_new_from_data.restype=lib.rsvg_handle_get_pixbuf.restype=lib.gdk_pixbuf_get_pixels.restype=c.c_void_p
def raster(svg):
 data=svg.encode();h=c.c_void_p(lib.rsvg_handle_new_from_data(data,len(data),None));assert h
 pix=c.c_void_p(lib.rsvg_handle_get_pixbuf(h))
 im=Image.frombytes('RGBA',(1920,1080),c.string_at(lib.gdk_pixbuf_get_pixels(pix),1920*1080*4))
 lib.g_object_unref(pix);lib.g_object_unref(h)
 return im.resize((1280,720),Image.Resampling.LANCZOS)
from PIL import ImageFilter
from math import degrees,radians,sqrt
D='090d1a'
W='ccfff9'
G='ecbe70'
def grad():
 add('<defs>')
 for spec in ['face 593e4b c47c63 ffc795','white 263850 7697af d6ece9','hair 070a17 111629 26314c','cloak 090d1d 202136 3d425c','coat 0a1722 183849 356372','red 450f24 a41d31 f65742','jade 093041 0e6470 40afa5','iron 1c2841 7a94ac bce0e7','edge 93cedb fffff2 77abca','wrap 0b101b 172035 465370','gold 45282d b17942 f5df95','iris 220e19 823827 ffae39','ice 09192a 22798c 7affea']:
  k,*v=spec.split()
  add(f'<linearGradient id="{k}" x2="{0 if k in ("iris","ice") else 1}" y2="{1 if k in ("iris","ice") else .25}">'+''.join(f'<stop offset="{i/2}" stop-color="#{a}"/>' for i,a in enumerate(v))+'</linearGradient>')
 for k,h in [('blaze','ff801c'),('flare','ffeaac'),('fog','8adce0'),('glint','e4ffff')]:
  add(f'<radialGradient id="{k}"><stop stop-color="#{h}"/><stop offset="1" stop-color="#{h}" stop-opacity="0"/></radialGradient>')
 add('</defs>')
def s(a,b):
 f=max(0,min(1,(t-a)/(b-a)));return f*f*(3-2*f)
def seq(keys):
 v=keys[0][1]
 for (a,u),(b,w) in zip(keys,keys[1:]):v+=(w-u)*s(a,b)
 return v
def rot(x,y,a):
 a=radians(a);return x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)
def head(red):
 hair='@hair' if red else '@white'
 shade='080d1d' if red else '435470'
 hilite='465572' if red else 'c9f1f7'
 if red:
  g(-21,-20,18*sin(t*3.5)-25*wind)
  p('M3 4Q-23 -12 -30 21T-56 66Q-42 64 -32 51Q-33 61 -54 78Q-22 64 -16 36Q-13 53 -21 61Q-6 47 -10 15L4 8Z',hair)
  l('M-3 2Q-16 -7 -24 16T-41 54M-16 2Q-32 11 -31 43T-56 78',hilite,.52)
  l('M-3 6Q-14 -12 -28 12T-60 59','080b14',.7)
  p('M-6 1L-2 -4L5 4L3 11L-3 9Z','@red')
  end()
 p('M-12 -3L-9 24L-15 31L10 35L14 12Z','@face')
 p('M-9 3L14 12L9 25L-9 28Z','452d3a','none')
 p('M-15 -13C-11 -28 18 -28 21 -13L23 -4L22 0L28 8L24 9L24 12L22 13L23 15L20 21Q19 23 16 22L5 18L-4 12L-13 6Z','@face',D,.8)
 p('M-11 -9L20 -18L21 -8L17 -4L11 -5L1 6L2 12L13 20L3 18L-9 10Z','573344','none',0,.69)
 p('M4 -5L21 -10L20 -2L15 -4Z','784047','none')
 p('M16 3L22 0L25 6L21 7Z','ffe2ab','none',0,.56)
 l('M23 .8L27.8 7.8L24 9M23 15L20 21L18 22','ffdbab',.77)
 l('M20.4 8.1L22 7.5L23 8.1M16 15L19 15.4','602a30',.44)
 p('M23.7 12L17 11.8L14 12.5L18 12.7L22 13Z','451f28','none')
 if red:
  p('M5 -12L9 2L13 12L10 1Z','81353a','none')
  l('M10 3L13.4 11.5','efa177',.32)
  for j in range(7):l(f'M{8+j*1.55} {17+j*.56}l.55 -.85','673841',.24)
 else:
  p('M-6 4L15 8L28 6L25 10L24 16L17 25L8 27L-11 9Z','@wrap')
  p('M26 7L14 10L-3 6L17 13L25 11Z','576579','none')
  l('M-3 8L18 17L24 13M6 17L16 22','080d1a',.6)
  l('M15 8L28 6L25 10','a7e1dd',.8)
 # lids and iris
 shut=(.55*s(3.55,4.65)+.15*s(9,10)) if red else (.26*s(5.85,7)+.55*s(15,15.65)-.73*s(15.78,16.14))
 shut+=.12*sin(t*3)
 g(14,-1,0,1,max(.18,1-shut))
 p('M-8 -3Q-2 -3 6 0L4 3Q-1 4 -8 -3','ffecd0',D,.38)
 u=2.23-.8*s(4.2,4.4)+.68*s(6,6.3)
 e(u,.56,2.53,2.62,'@iris' if red else '@ice',D,.35)
 e(u+.2,.33,1.16,1.78,D)
 e(u+.8,-.38,.65,.59,'fffcea');e(u-1.15,1.43,.36,.32,W)
 p('M-10 -4Q-5 -5 6 -.5L6.5 .45Q0 -1.5 -6 -2L-8 -1Z',D,'none')
 l('M-5 1L-2 3.2L2 3.9','57323c',.46)
 end()
 p(f'M2 {-11+3*shut}Q9 {-10+4*shut} 21 {-4+2*shut}L20 {-2+2*shut}L5 {-7+3*shut}Z',shade,D,.35)
 l('M7 3L11 5M6 4L9 6M5 5L7 6','81444a',.3)
 e(-5,2,4.5,6.3,'@face',D,.65);l('M-8 1Q-6 -5 -3 1L-5 3L-4 5','663446',.69)
 if red:
  p('M-4 0Q-8 -8 -12 0L-11 15L-17 11L-16 21Q-31 1 -26 -16Q-19 -39 6 -33Q29 -31 30 -7L23 -17L25 -4L17 -13L17 -9L11 -15L1 -7L-2 8Z',hair)
  p('M-26 -11Q-8 -29 18 -24L12 -19L-2 -19L4 -23L-16 -16L-11 -21Z','334261','none')
  l('M-25 -18Q-9 -40 13 -30Q26 -25 30 -8M-16 -22Q-32 -13 -23 8',hilite,.8)
  g(7,-20,7*sin(t*3.2)+6*wind)
  p('M0 -2Q3 9 -8 25Q-5 19 -4 10L-8 15L-6 3Z',hair,D,.45)
  l('M-1 2Q2 19 -5 31M4 0Q9 11 5 18',D,.5);end()
  l('M18 -23Q24 -20 27 -4M-13 -27Q11 -43 28 -20','95cbe2',.48)
 else:
  p('M-12 4L-16 13L-22 5L-27 10L-25 -2L-36 -6L-25 -10L-41 -21L-25 -19L-34 -32L-14 -25L-21 -39L-4 -32L-3 -43L8 -32Q23 -32 29 -20L22 -21L31 -7L17 -16L13 -9L12 -17L1 -7L-3 4L-4 -6L-11 -4Z',hair)
  p('M-31 -17L-12 -16L-21 -23L6 -24L-6 -20L-16 -6L-16 -11L-26 -9L-20 -14Z','4a607b','none')
  l('M-32 -31L-12 -24L-20 -37L0 -29L-3 -41L9 -31Q22 -31 28 -21M17 -24L29 -10L18 -17',W,.86)
  l('M-26 -5L-14 -9L-6 -17M1 -11L11 -21L-1 -16L3 -21M-13 -27L-2 -24','334264',.6)
  l('M-6 8L-6 14','ecc06e',.7);e(-6,15,1.3,1.5,'@gold',D,.36)
def scarf(red):
 col='@red' if red else '@jade'
 light='f65d52' if red else '69cfcc'
 for j in range(2):
  g(-12,-103,8+wind*26+7*sin(5*t+j)-18*j,1-.22*j,1)
  a=13*sin(5*t+j);b=12*sin(5*t+j-2)
  p(f'M2 0C-36 0 -54 {34+a} -82 {39+a}S-120 {55+b} -149 {73+b}L-133 {72+b}L-139 {84+b}Q-110 {60+b} -79 {52+a}T-1 18Z',col)
  l(f'M0 1C-36 1 -54 {34+a} -82 {39+a}S-120 {55+b} -149 {73+b}',light,1);end()
def leg(ax,ay,fx,fy,near):
 dx,dy=fx-ax,fy-ay
 h=sqrt(max(0,83**2-(dx*dx+dy*dy)/4))/max(1,hypot(dx,dy))
 kx=ax+dx/2+dy*h;ky=ay+dy/2-dx*h
 for j,(x,y,u,v) in enumerate([(ax,ay,kx,ky),(kx,ky,fx,fy)]):
  g(x,y,degrees(atan2(v-y,u-x))-90,1,hypot(u-x,v-y)/83)
  if j==0:
   p('M-23 -5L21 -4L28 17L22 21L26 60L15 88L-8 94L-22 81L-29 71L-23 61Z','@cloak' if near else '111527')
   p('M-20 21L14 72L-6 63L18 85L-19 78L-25 68L-7 76Z','090d1a','none')
   l('M20 19L25 59L18 70','587185',1)
  else:
   p('M-15 0L11 -5L15 19L9 82L-8 84L-15 24Z','@wrap')
   for y0 in [12,20,28,36,65,73]:l(f'M-10 {y0}l20 -5','55637b',1)
   l('M14 18L9 74','8aa8b8',1)
  end()
 g(fx,fy)
 p('M-10 -6L9 -9L16 -1L33 7L35 13L-11 13Z','@hair')
 l('M-10 11H34','848991',1.8);l('M9 -6L19 2L31 6','9cb1bb',1)
 end()
def blade(x,y,deg,red):
 g(x,y,deg)
 p('M17 -4Q105 -2 175 -11L162 -1Q80 5 17 4Z','@iron')
 p('M17 1Q93 2 174 -10L162 -1Q95 5 17 4Z','@edge','none')
 l('M23 -3Q110 -1 174 -11',W,.95)
 p('M-36 -4H20V4H-36Z','@wrap')
 for j in range(-31,18,7):p(f'M{j} 0l3 -3l3 3l-3 3Z','a54b3b' if red else '93b4aa','none')
 e(18,0,3.2,16,'@gold',D,1)
 p('M-39 -5H-34V5H-39Z','@gold')
 if red and 8.86<t<10.05:
  u=23+149*s(8.86,10.05)
  g(u,-.00036*u*u,15);e(0,0,18,18,'@glint');e(0,0,1,28,W,alpha=.88);end()
 end()
def fist(x,y,angle):
 g(x,y,angle)
 p('M-12 6L-12 -5L-6 -10L7 -9L11 -5L9 5L4 9L-7 10Z','@face')
 p('M-11 -3L8 -3L6 9L-5 11Z','@wrap')
 for j in [-6,-1,4]:l(f'M{j} -8l-1 5','452439',.67)
 l('M-10 -6L-6 -10L7 -9','fce3bb',.9)
 end()
def arm(ax,ay,hx,hy,col,near=True):
 dx,dy=hx-ax,hy-ay
 h=sqrt(max(0,61**2-hypot(dx,dy)**2/4))/max(1,hypot(dx,dy))
 ex=ax+dx/2-dy*h;ey=ay+dy/2+dx*h
 for j,(x,y,u,v) in enumerate([(ax,ay,ex,ey),(ex,ey,hx,hy)]):
  g(x,y,degrees(atan2(v-y,u-x)),hypot(u-x,v-y)/61,1)
  if not j:
   p('M-10 -15Q15 -25 49 -16L56 -20L72 -9L68 16L56 25L32 20L28 24L-12 18Q-24 -5 -10 -15',col)
   p('M-9 16L35 4L21 15L47 7L59 24L30 17L26 22Z','0a1021','none')
   l('M-12 -13Q9 -25 44 -16','8daec3',1.1)
   l('M17 -17L24 18M20 -17L27 17','48556d',1)
  else:
   p('M-8 -11L56 -8L60 7L-4 13L-14 8Z','@wrap')
   for q in range(0,51,9):l(f'M{q} -8l-6 17','687387',1.1)
   p('M38 -10L53 -10L54 9L39 10Z','@hair')
   l('M41 -8L42 9M51 -8L52 8',G,1.1)
   l('M0 -10L54 -8',W,.85)
  end()
def fighter(red):
 sign=1 if red else -1
 x=seq([(0,263),(10.67,263),(11,311),(11.5,389),(12.45,476),(12.65,467),(14.9,478),(16.88,474),(17.14,448),(17.63,313),(17.93,294),(20,300)]) if red else seq([(0,1000),(10.9,1000),(11.63,955),(12.45,804),(12.65,813),(14.9,802),(16.88,806),(17.14,832),(17.63,973),(17.93,992),(20,986)])
 leap=sin(pi*s(17.1,17.88))
 breath=2.4*sin(2.9*t+sign)
 ready=s(7.4,10.5)
 lock=s(12,12.5)-s(16.9,17.2)
 crouch=seq([(0,0),(7,0),(9,17),(10.59,42),(11,21),(11.6,40),(12,19),(12.5,37),(12.7,43),(14.75,35),(16.96,37),(17.18,18),(17.85,42),(18.06,49),(19.97,22)])
 y=429+breath+crouch-67*leap
 lean=seq([(0,4),(7,4),(9,17),(10.64,38 if red else 11),(11.56,40 if red else 16),(12.06,12),(12.5,24),(12.69,19),(14.8,26),(16.95,24),(17.38,-15),(17.9,29),(20,10)])
 hx,hy=rot(0,-132,lean);headpos=(x+sign*hx,y+hy)
 shx,shy=rot(-6,-84,lean)
 if red:
  slide=seq([(0,29),(8.38,29),(8.65,35),(8.87,37),(9.46,179)])
  wx,wy=rot(slide,0,-20)
  wx+=seq([(9.46,0),(9.94,-54),(10.6,-108),(11.51,-105),(12,-119),(12.21,-100),(12.5,-62),(14.89,-62),(16.95,-62),(17.48,-77),(17.94,-90),(20,-86)])
  wy+=seq([(9.46,-12),(9.94,9),(10.63,36),(11.5,24),(12,-103),(12.21,-92),(12.5,-24),(16.95,-24),(17.45,-57),(17.92,14),(20,20)])
  angle=seq([(0,-20),(9.46,-20),(9.87,12),(10.55,22),(11.5,18),(11.79,-36),(12.05,-125),(12.28,-110),(12.5,-41),(12.68,-44),(14.8,-40),(16.94,-41),(17.35,-86),(17.93,15),(20,-12)])
 else:
  wx=seq([(0,68),(7,68),(9,73),(11,86),(12,107),(12.5,106),(16.95,106),(17.43,75),(17.89,81),(20,93)])
  wy=seq([(0,-24),(7,-24),(9,-55),(11,-74),(12,-90),(12.5,-84),(16.95,-84),(17.47,-73),(18,-38),(20,-58)])
  angle=seq([(0,23),(6,23),(9,9),(11,-5),(12.1,-13),(12.5,-41),(12.68,-43),(14.8,-40),(16.95,-41),(17.39,-65),(17.99,12),(20,-27)])
 g(x,y,0,sign,1)
 # planted feet, passing step and jump
 slide=s(10.67,12.47)
 foot=579-y-65*leap
 for side in [-1,1]:
  dist=45+side*3+ready*21+lock*32
  phase=sin(pi*slide*2+(.0 if red else pi))
  step=sin(pi*slide)
  fx=side*dist*(1-step)+side*phase*90*step
  fy=foot-max(0,-side*cos(pi*slide*2))*step*60-24*leap*(side+1)
  if t<17.12 and (red or t<10.56 or t>12.46):
   # Foot targets are in world coordinates while planted.
   start=263 if red else 280
   mid=476
   if side==1:
    pos=seq([(0,start+48),(8.9,start+48),(9.52,start+78),(11.03,start+78),(11.67,450),(11.84,450),(12.46,mid+99)])
    lift=17*sin(pi*s(8.9,9.52))+53*sin(pi*s(11.03,11.67))+34*sin(pi*s(11.84,12.46))
   else:
    pos=seq([(0,start-42),(10.56,start-42),(11.14,331),(11.35,331),(12.04,mid-86)])
    lift=63*sin(pi*s(10.56,11.14))+38*sin(pi*s(11.35,12.04))
   fx=pos-(x if red else 1280-x)
   fy=foot-lift
  leg(side*12,1,fx,fy,side==1)
 col='@cloak' if red else '@coat'
 g(0,0,lean)
 scarf(red)
 # rear hand and draped jacket
 arm(15,-80,-8,-5,col,False)
 p('M-32 -88L-10 -110L23 -94L36 -68L29 -43L24 0L41 47L16 48L-4 24L-18 53L-53 44L-30 -2L-39 -66Z',col)
 p('M-34 -85L-14 -91L18 -20L-2 -31L-26 -18L-35 -57Z','0c1020','none')
 p('M-8 -100L20 -86L28 -66L16 -52Z','@face')
 p('M-23 -97L-7 -100L20 -57L23 -90L34 -76L27 -23Z','@wrap')
 l('M-11 -93L19 -48L30 -80M-16 -89L16 -40','a3b9bb',1.5)
 l('M35 -67L29 -43L25 -7L40 46','97c6cf',1.2)
 p('M-32 -20L29 -17L29 1L-31 -2Z','@wrap')
 l('M-28 -14L27 -11M-27 -9L27 -6',G,.9)
 p('M-5 -17L6 -11L-5 -5L-16 -11Z','@gold')
 g(0,-132,-lean*.78+sin(t*2)*1.5+4*lock)
 head(red);end()
 p('M-24 -111L-13 -115L16 -109L22 -101L16 -93L-3 -90L-28 -98Z','@red' if red else '@jade')
 l('M-22 -109L2 -102L19 -103','f19966' if red else '89dcd5',1.1)
 p('M-25 -102L11 -96L-13 -92Z',D,'none',1,.52)
 end()
 g(0,-12,-20)
 p('M-162 0L0 -6V6L-164 9Z','@hair')
 l('M-155 1L-8 -4','61809b',1.2)
 p('M-12 -7L1 -7V7H-12Z','@gold')
 end()
 fist(-11,-10,-20)
 arm(shx,shy,wx,wy,col)
 blade(wx,wy,angle+180*(1-s(9.46,9.89)) if red else angle,red)
 if red and t<9.46:
  g(0,-12,-20)
  p('M-162 0L0 -6V6L-164 9Z','@hair')
  l('M-155 1L-8 -4','61809b',1.2)
  p('M-12 -7L1 -7V7H-12Z','@gold')
  end();fist(-11,-10,-20)
 fist(wx,wy,angle)
 end()
 return headpos,(x+sign*wx,y+wy),angle
def intersect(h,k,a,b):
 d1=rot(1,0,a);d2=rot(1,0,b)
 den=d1[0]*d2[1]+d1[1]*d2[0]
 if abs(den)<1e-6:return None
 u=((k[0]-h[0])*d2[1]+(k[1]-h[1])*d2[0])/den
 v=((k[0]-h[0])*d1[1]-(k[1]-h[1])*d1[0])/den
 if 18<=u<=172 and 18<=v<=172:return (h[0]+d1[0]*u,h[1]+d1[1]*u)
def fx(i,screen,contact):
 rng=random.Random(96)
 for n in range(63):
  v=rng.uniform(.4,1.4)
  x=(rng.uniform(0,1580)-t*81*v-508*s(5,10)-1356*s(10.4,12.67)-1042*s(16.8,17.9))%1580-145
  y=(rng.uniform(-100,820)+v*t*27+sin(t*2.5+n)*39)%880-80
  size=rng.uniform(.12,.5) if n<58 else 1.5
  g(x,y,40*sin(3*t+n)-14,size,size*cos(t*5+n)+.01)
  p('M-21 -2Q2 -15 21 1Q4 9 -21 -2',('101725' if n>=58 else ['548796','914336','102238'][n%3]),'none',0,.85);end()
 if 256<=i<=282:
  rng=random.Random(i)
  for j in range(57):
   u=rng.uniform(-400,1300);v=rng.uniform(54,666)
   if 122<v<480 and 270<u<790:continue
   p(f'M{u} {v}l{rng.uniform(42,494)} -5l-292 7','c2f8ff','none',0,rng.uniform(.04,.25))
 if 293<=i<=299:
  g(*screen(537,300),-71+(i-293)*11)
  p('M-150 -190Q180 -230 215 65Q140 -167 -150 -190','b8fbfe','none',0,.24)
  l('M-161 -190Q172 -239 215 65',W,2,.63);end()
 if 297<=i<=410 and (i<359 or i>403) and contact:
  x,y=screen(*contact)
  for key,count in [(297,88),(305,14),(324,36),(338,23),(349,17),(405,72)]:
   age=(i-key)/24
   if age<0 or age>1.05:continue
   rng=random.Random(key)
   if age<.22:
    size=(1-age/.22)*(280 if count>50 else 129)
    e(x,y,size,size,'@blaze');e(x,y,size*1.9,size*.16,'@flare');e(x,y,size*.3,size*.3,'@glint')
   for n in range(count):
    theta=rng.random()*6.28;vel=rng.uniform(115,1040)
    dur=rng.uniform(.17,.94)
    if age>dur:continue
    q=age+.022
    dx,dy=vel*cos(theta),vel*sin(theta)
    px=x+q*dx;py=y+q*dy+420*q*q
    r=(1-age/dur)*rng.uniform(1.2,3.8)
    g(px,py,degrees(atan2(dy+840*q,dx)))
    e(0,0,r*9,r*4,'@blaze',alpha=.86)
    p(f'M{-r*vel*.026} 0L0 {-r}L{r*3} 0L0 {r}Z','ffb635','none');e(0,0,2*r,.57*r,'ffffd0');end()
 if i in [297,298,406]:
  p('M0 0H1280V720H0Z','fff0c9','none',0,.43 if i==297 else .14)
 if 359<=i<404:
  g(650,650,-15)
  p('M-970 0Q0 -84 970 0L970 140H-970Z','@iron',D,6)
  l('M-970 0Q0 -84 970 0',W,14)
  e(560-1060*s(15.7,16.73),-41,170,77,'@glint');end()
 for k in [257,272,428]:
  dt=(i-k)/24
  if not 0<=dt<=.5:continue
  rng=random.Random(k)
  for pos in ([278,1020] if k==428 else [255 if k==257 else 388]):
   x,y=screen(pos,588)
   e(x,y,185*dt,19*dt,'none','a0e0ed',1.7,.8-1.6*dt)
   for _ in range(38):
    vx,vy=rng.uniform(-342,224),rng.uniform(80,392)
    if vy>800*dt:e(x+vx*dt,y-vy*dt+800*dt*dt,1.4,3,'cfedff',alpha=.8-1.5*dt)

def scene(i):
 global t,out,wind
 t=i/24;out=[]
 add('<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1280 720" stroke-linecap="round" stroke-linejoin="round">');grad()
 wind=.14+.55*s(5.3,7.9)+.22*sin(3*t)
 cut=len(out)
 A,hand,a=fighter(True);B,hand2,b=fighter(False)
 actors=out[cut:];del out[cut:]
 cx,cy,z=640,360,1
 if t<3:z=1+.09*s(0,3);cy=360+12*s(0,3)
 elif t<5.75:cx,cy,z=A[0]+14,A[1]-2,12+7*s(3,5.75)
 elif t<7.75:cx,cy,z=B[0]-10,B[1]+12,6+.6*s(5.75,7.75)
 elif t<9.5:cx,cy,z=250+76*s(8.7,9.5),426,4.9
 elif t<10.77:cx,cy,z=353,450,1.72
 elif t<11.55:cx,cy,z=A[0]+12,388,2.79
 elif t<12.5:cx,cy,z=640,395,1.36
 elif t<13.45:cx,cy,z=640,391,1.63+.14*s(12.5,13.45)
 elif t<14.96:cx,cy,z=640,323,3.47+.28*s(13.45,15)
 elif t<16.83:cx,cy,z=B[0]-13,B[1]-1,13+5*s(15,16.65)
 elif t<17.42:cx,cy,z=640,368,1.65
 else:cx,cy,z=640,380,1.04
 if 12.5<=t<13.1 or 17.04<t<17.5:
  q=13*math.exp(-8*(t-(12.5 if t<14 else 17.04)))
  cx+=q*sin(i*7);cy+=q*cos(i*9)
 def screen(x,y):return 640+(x-cx)*z,360+(y-cy)*z
 g(*screen(0,0),0,z,z)
 for q in [A,B]:
  e(q[0],594,159,10,D,alpha=.65)
 out.extend(actors)
 end()
 fx(i,screen,intersect(hand,hand2,a,b))
 add('</svg>')
 return ''.join(out),(cx,cy,z),hand,hand2,a,b
back=Image.open('cedars.png').convert('RGB').resize((1280,720))
def render(i):
 svg,(cx,cy,z),h,k,a,b=scene(i)
 zoom=min(2.4,1+(z-1)*.47)
 xx=640+(cx-640)*.45;yy=360+(cy-360)*.41
 bg=back.transform((1280,720),Image.Transform.AFFINE,(1/zoom,0,xx-640/zoom,0,1/zoom,yy-360/zoom),Image.Resampling.BILINEAR)
 if zoom>1.2:bg=bg.filter(ImageFilter.GaussianBlur(min(5,(zoom-1)*5)))
 im=bg.convert('RGBA')
 im.alpha_composite(raster(svg))
 if i<11 or i>462:
  im=Image.blend(Image.new('RGBA',im.size,'#030510'),im,min(1,i/11,(479-i)/17))
 im.paste('black',(0,0,1280,58));im.paste('black',(0,662,1280,720))
 im.convert('RGB').save(f'frames/{i:03}.png',compress_level=1)
if __name__=='__main__':
 os.makedirs('frames',exist_ok=True)
 if len(sys.argv)>1:
  for i in map(int,sys.argv[1:]):render(i)
 else:
  import multiprocessing as mp
  with mp.get_context('fork').Pool(4) as pool:pool.map(render,range(480),chunksize=4)
