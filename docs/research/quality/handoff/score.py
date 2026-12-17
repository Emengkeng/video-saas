import numpy as np,wave
from scipy.signal import butter,sosfilt
rate=48000
t=np.arange(rate*5)/rate
rng=np.random.default_rng(318)
mix=np.zeros((len(t),2))
def pan(sound,p):
 mix[:,0]+=sound*(1-p)**.5
 mix[:,1]+=sound*p**.5
def note(when,midi,gain,decay,p,attack=.016,ratios=(1,2,3.002,4.009)):
 u=np.maximum(t-when,0)
 f=440*2**((midi-69)/12)
 for j,r in enumerate(ratios):
  env=(1-np.exp(-u/attack))*np.exp(-u*(1+.6*j)/decay)
  pan(gain*env*.36**j*np.sin(2*np.pi*f*r*u),p)
for start,chord in [(0,[50,57,64,65,72]),(1.91,[46,53,60,65,69]),(3.38,[41,48,57,60,67])]:
 for j,n in enumerate(chord):note(start+j*.078,n,.086,1.14,.25+.1*j,.064)
for s,n in [(.26,81),(.97,79),(1.42,76),(2.12,77),(2.65,72),(3.7,76),(3.95,77)]:
 note(s,n,.125, .54, .59,.009,(1,2.005,4.13))
for s,g in [(2.055,.1),(2.312,.048),(3.15,.025)]:
 note(s,95,g,.153,.53,.001,(1,1.47,2.21,3.92))
 note(s,75,g*.66,.042,.52,.001)
for p in [.2,.8]:
 noise=rng.normal(0,1,len(t))
 pan(sosfilt(butter(2,[200,2200],fs=rate,btype='band',output='sos'),noise)*(.009+.02*np.exp(-((t-1.46)/.24)**2)+.018*np.exp(-((t-2.74)/.2)**2)),p)
 for k in range(10):
  u=t-rng.uniform(0,5)
  pan(.005*np.sin(2*np.pi*rng.uniform(3300,4560)*u)*np.exp(-(u/.14)**2)*np.sin(87*u)**8,p)
for delay,amount in [(.106,.13),(.17,.1),(.234,.08)]:
 i=int(rate*delay)
 mix[i:]+=mix[:-i,::-1]*amount
mix*=np.minimum(1,t/.05)[:,None]*np.minimum(1,(5-t)/.56)[:,None]
with wave.open('score.wav','wb') as f:
 f.setparams((2,2,rate,0,'NONE',''))
 f.writeframes((mix*26000/np.max(abs(mix))).astype('<i2').tobytes())
