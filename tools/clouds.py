import numpy as np
rng=np.random.default_rng(907)
n=96
v=0
for f in [3,6,12,24,48,96]:
 a=rng.standard_normal((f,f,f))
 u=np.arange(n)*f/n
 i=u.astype(int)
 t=u-i
 t=t*t*(3-2*t)
 for axis in range(3):
  b=t.reshape(tuple(n if j==axis else 1 for j in range(3)))
  a=np.take(a,i,axis)*(1-b)+np.take(a,(i+1)%f,axis)*b
 v+=a*(3/f)**.68
np.clip(128+v*51,0,255).astype('uint8').tofile('tools/cloud.tmp')
