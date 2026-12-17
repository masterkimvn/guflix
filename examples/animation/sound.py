"""Original procedural sound beds; no external audio or model needed."""
from array import array
from math import sin,exp,pi
from random import Random
import sys,wave
rate=24000
name=sys.argv[1]
dest=sys.argv[2]
assert name in {'truce','banners'}
events=(
 [(0.8,3.6,293.66,.047),(4.6,3.2,440,.034),(9.95,3.3,329.63,.065),(13.3,3.7,392,.062),(16.5,4.12,293.66,.051)]
 if name=='truce' else
 [(2.9,.6,76,.091),(4,.6,64,.10),(5.25,.65,73,.13),(6.45,.64,58,.12),(7.4,.52,72,.13),(8.35,.64,66,.15),(9.03,.95,77,.08),(9.1,.44,120,.055),(12.43,2.85,387,.048),(14.71,2.08,276,.037),(17.1,3.6,220,.036)]
)
r=Random(889)
ar=array('h')
low=0.
for i in range(21*rate):
 t=i/rate
 low=.979*low+.021*(r.random()*2-1)
 bg=(.026 if name=='truce' else .014)*low+.017*sin(2*pi*(55*t))+.009*sin(2*pi*(82.5*t))
 voice=bg*(.6+.4*sin(t*.36)**2)
 for start,d,f,g in events:
  x=t-start
  if 0<x<d:
   e=min(1,x/.041)*exp(-2.45*x/d)*min(1,(d-x)/.13)
   voice+=g*e*(.70*sin(2*pi*(f*x+.02*f*x*x))+.20*sin(2*pi*2.01*f*x)+.10*sin(2*pi*3.03*f*x))
 lim=min(1,t*.75,(21-t)*1.5)
 ar.append(round(max(-1,min(1,voice*lim))*32767))
with wave.open(dest,'wb') as f:
 f.setnchannels(1);f.setsampwidth(2);f.setframerate(rate);f.writeframes(ar.tobytes())
