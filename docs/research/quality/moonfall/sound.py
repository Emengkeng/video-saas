import numpy as np,wave
from scipy.signal import butter,sosfilt
R=48000
mix=np.zeros((20*R,2))
rng=np.random.default_rng(322)
def at(sec,n):
 return np.arange(min(int(R*n),len(mix)-round(sec*R)))/R
def add(sec,a,p=.5):
 j=round(sec*R)
 mix[j:j+len(a)]+=a[:,None]*np.sqrt([1-p,p])
def noise(t,lo,hi):
 n=sosfilt(butter(3,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))
 return n/np.std(n)
def tone(t,f):
 return np.sin(2*np.pi*t*f)
def pluck(st,f,g,p=.5,life=1):
 t=at(st,life*4)
 for j,w in enumerate([1,.55,.28,.15,.09,.05]):
  add(st,g*w*tone(t,f*(j+1.0008*j*j))*(1-np.exp(-t*900))*np.exp(-(1+j*.68)*t/life),p)
 add(st,.1*g*noise(t,800,4000)*np.exp(-t*60),p)
def drum(st,g,p=.5):
 t=at(st,1.8)
 u=2*np.pi*(54*t+1.3*(1-np.exp(-43*t)))
 add(st,g*(np.sin(u)+.54*np.sin(1.58*u)+.23*np.sin(2.17*u)+.15*noise(t,160,650)*np.exp(-t*13))*np.exp(-t*4.7)*(1-np.exp(-t*750)),p)
def swipe(st,length,g,p=.5):
 t=at(st,length)
 a=np.sin(np.pi*t/length)**2.7
 add(st,g*a*(.45*noise(t,135,590)+.13*noise(t,1900,5400)+.28*tone(t,550-185*t/length)),p)
def metal(st,g,p=.5):
 t=at(st,3)
 for f,w in [(760,.43),(1164,.53),(1718,.72),(2389,.37),(3232,.28),(3691,.25),(6640,.22),(9167,.14)]:
  add(st,g*w*(tone(t,f)+.52*tone(t,f+4))*np.exp(-(1.8+f/1680)*t),p)
 add(st,g*(noise(t,940,14600)*np.exp(-t*34)+.6*noise(t,290,760)*np.exp(-t*11)),p)
def flute(st,f,d):
 t=at(st,d)
 a=np.sin(np.pi*t/d)**1.1
 phase=np.cumsum(2*np.pi*f/R*(1-.048*np.exp(-t*25)+.007*tone(t,5.7)*a))
 add(st,a*(.061*np.sin(phase)+.024*np.sin(2*phase)+.009*np.sin(3*phase)+.009*noise(t,900,3160)),.63)
for p in [.18,.82]:
 t=at(0,20)
 add(0,.018*noise(t,150,780)*(.64+.3*tone(t,.19+p))+.003*noise(t,2100,5300),p)
 for j in range(30):
  st=rng.uniform(.1,19.3);t=at(st,.65)
  add(st,.008*tone(t,rng.uniform(3900,4230))*np.sin(126*t)**8*np.sin(np.pi*t/.65)**3,p)
t=at(0,20)
add(0,(.068*tone(t,73.42)+.042*tone(t,110)+.041*tone(t,73.65))*(.44+.3*tone(t,.13)+.3*np.minimum(t/12,1)))
for st,f,d in [(.42,440,1.7),(1.92,466.16,.57),(2.34,329.63,2.24),(5.58,293.66,2.54),(15.32,466.16,1.32),(17.88,440,1.87)]:flute(st,f,d)
for j,(st,f) in enumerate([(.21,146.83),(2.92,220),(4.23,293.66),(4.55,311.13),(5.72,146.83),(6.61,220),(7.33,164.81),(9.5,293.66),(10.35,110),(14.14,220),(16.11,311.13),(17.83,146.83),(18.07,220),(18.39,293.66)]):pluck(st,f,.116,.34+j%3*.15)
for st,g in [(.18,.47),(2.98,.34),(5.75,.38),(7.76,.31),(8.36,.21),(9.5,.48),(10.32,.33),(10.71,.62),(11.15,.33),(11.55,.53),(12.39,.94),(13.56,.36),(14.18,.24),(14.59,.24),(16.9,.51),(17.19,.24),(17.87,.73)]:drum(st,g)
for st in [9.32,10.65,11.12,11.52,12.24,17.74,17.91]:
 t=at(st,.4)
 add(st,.15*(noise(t,70,250)+.41*noise(t,2000,6400))*np.exp(-t*16),.35 if st<11.5 else .67)
for args in [(2.46,.82,.066),(5.15,1.41,.065),(7.12,.94,.12),(9.27,.58,.31),(10.39,.81,.25),(11.51,.65,.22),(12.01,.46,.41),(15.66,.88,.13),(16.86,.61,.41),(17.48,.66,.15)]:swipe(*args)
for st,g in [(8.54,.17),(9.44,.17),(297/24,.7),(305/24,.1),(13.5,.17),(338/24,.1),(349/24,.08),(405/24,.52)]:metal(st,g)
t=at(8.86,.61)
add(8.86,(.064*noise(t,3400,8200)+.076*tone(t,1760+375*t))*np.sin(np.pi*t/.61)**2,.34)
for i in [.068,.127,.214,.302,.391]:
 n=int(i*R);mix[n:]+=mix[:-n,::-1]*.14
t=at(0,20)
mix=np.tanh(1.45*mix)*np.minimum(1,(20-t[:,None])/.77)*np.minimum(1,t[:,None]/.17)
with wave.open('Rain-Steel.wav','wb') as w:
 w.setparams((2,2,R,0,'NONE',''));w.writeframes((mix*30500).astype('<i2').tobytes())
