"""Blender geometry and visibility checks, and 5 cm ground occlusion map."""
import numpy as np
from mathutils.bvhtree import BVHTree
from math import *
all_tri=np.fromfile('tools/town.tmp',dtype='f').reshape(-1,3,12)
# Do not treat thin grass/foliage cutouts or water as solid occluders.
p=all_tri[(all_tri[:,0,9]<32)&(all_tri[:,0,9]!=14),:,:3]
s=np.fromfile('tools/ship.tmp',dtype='f').reshape(-1,3,12)[:,:,:3]+[-1.85,14.4,-30]
def tree(a):
 return BVHTree.FromPolygons(a.reshape(-1,3).tolist(),np.arange(a.shape[0]*3).reshape(-1,3).tolist(),all_triangles=True)
# Test the whole airship envelope including vegetation.
bounds = (all_tri[:,:,:3].max(axis=1)>=s.min(axis=(0,1))) & (all_tri[:,:,:3].min(axis=1)<=s.max(axis=(0,1)))
overlap=all_tri[bounds.all(axis=1),:,:3]
if len(overlap):
 assert not tree(overlap).overlap(tree(s)), 'Airship intersects static scenery'
print('ship bounds',s.min((0,1)),s.max((0,1)),'overlaps 0',flush=True)
# Limit tree to the playable area.
p=p[(p[:,:,1].min(1)<3.05)&(p[:,:,2].min(1)<12.1)&(p[:,:,2].max(1)>-91)&(abs(p[:,:,0]).min(1)<10.3)]
t=tree(p)
w,h=400,2048
def height(i,j):
 hit=t.ray_cast(((j+.5)/20-10,3.,12-(i+.5)/20),(0, -1,0),3.22)[0]
 return max(-.15,hit.y) if hit else 0
a=np.array([[height(i,j) for j in range(w)] for i in range(h)],dtype='f')
occ=0
for angle in np.arange(16)*pi/8:
 cover=np.zeros_like(a)
 for d in [1,2,3,5,8,12,18,27,42,64]:
  y=np.roll(a,(round(d*cos(angle)),round(d*sin(angle))),axis=(0,1))
  cover=np.maximum(cover,(y-a-.01)/(d/20))
 occ+=cover/np.sqrt(cover**2+1)
# Darken ground directly below a body as well as neighboring texels.
np.uint8(255*(1-occ/16)**1.55*np.clip(1.37-2.6*a,.16,1.)).tofile('tools/contact.tmp')
