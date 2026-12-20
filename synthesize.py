"""Authored, deterministic synthetic Foley. No sampled source."""
from pathlib import Path
from math import exp, sin, tau
from random import Random
import struct, wave
sr=32000
def make(path, seconds, definition):
 rng=Random(412)
 samples=[]
 for i in range(round(seconds*sr)):
  x=i/sr; acc=0
  for start,amp,freq,decay,noise in definition:
   t=x-start
   if t>=0:
    acc+=amp*exp(-decay*t)*min(t/.0016,1)*(sin(tau*freq*t)+noise*rng.uniform(-1,1))
  acc*=min((seconds-x)/.010,1)
  samples.append(int(max(-1,min(1,acc))*32767))
 with wave.open(str(Path('kit')/path),'wb') as out:
  out.setparams((1,2,sr,0,'NONE','not compressed'))
  out.writeframes(struct.pack('<'+'h'*len(samples),*samples))
make('service-notice/notice-latch.wav',.19,[(0,.20,430,37,1.3),(.019,.12,221,52,.55),(.067,.07,803,55,1)])
make('location-finder/finder-fix.wav',.23,[(0,.20,698,32,.14),(.042,.16,932,29,.10),(.055,.065,1397,34,0)])
make('departure-board/flap-turn.wav',.19,[(0,.13,230,67,1.8),(.036,.10,405,56,1.72),(.075,.085,218,68,1.58),(.113,.085,475,74,1.43)])
