"""Generate a library of fractured masonry in Blender."""
import bpy,bmesh,math,random,json
from math import sin,cos,pi,sqrt
from mathutils import Vector
random.seed(81)
r=random.uniform
models=[]
def export(bm,bevel):
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    edges=[e for e in bm.edges if e.is_manifold and e.calc_face_angle()>.38]
    bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=2,profile=.52,affect='EDGES',clamp_overlap=True)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    models.append([[round(x,4) for v in f.verts for x in v.co] for f in bm.faces])
    bm.free()
for i in range(12):
    bm=bmesh.new()
    for j in range(19):
        x,y,z=[r(-1,1) for _ in range(3)]
        bm.verts.new((x*.55,y*.54,z*.55))
    bmesh.ops.convex_hull(bm,input=list(bm.verts))
    export(bm,.028)
open('models.js','w').write('const models='+json.dumps(models,separators=(',',':'))+';\n')
print([len(m) for m in models])
