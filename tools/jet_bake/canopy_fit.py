import bpy, bmesh, math, numpy as np, json, time
from mathutils.bvhtree import BVHTree
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/jax/models/vehicles/jet_segmented.glb')
P={o.name.replace('tripo_part_',''):o for o in bpy.context.scene.objects if o.name.startswith('tripo_part')}
bm=bmesh.new()
for k in P:
    if k not in ('1','23'): bm.from_mesh(P[k].data)
bvh=BVHTree.FromBMesh(bm)
cv=np.array([tuple(v.co) for k in ('1','23') for v in P[k].data.vertices])
c0=cv.mean(0)
def score(a,dy,dz,full=False):
    ca,sa=math.cos(a),math.sin(a)
    y=cv[:,1]-c0[1]; z=cv[:,2]-c0[2]
    ny=ca*y-sa*z+c0[1]+dy; nz=sa*y+ca*z+c0[2]+dz
    ds=[];pen=0
    for x,yy,zz in zip(cv[:,0],ny,nz):
        p=Vector((x,yy,zz)); loc,n,i,d=bvh.find_nearest(p)
        if (p-loc).dot(n)<0: pen+=1; d=-d
        ds.append(d)
    ds=np.array(ds); pos=np.sort(np.abs(ds))
    s=pos[:len(pos)//5].mean()+ 0.3*pen/len(ds) + 0.5*np.clip(-ds,0,None).mean()
    return (s,pen,pos[:len(pos)//5].mean()) if full else s
t=time.time(); best=(1e9,)
for a in np.radians(np.arange(-70,11,3)):
    for dy in np.arange(-0.12,0.121,0.02):
        for dz in np.arange(-0.2,0.041,0.02):
            s=score(a,dy,dz)
            if s<best[0]: best=(s,a,dy,dz)
print('coarse',best,time.time()-t)
s,a,dy,dz=best
for step in [(1,0.005),(0.3,0.002)]:
    for aa in np.radians(np.arange(-3,3.01,step[0]))+a:
        for yy in np.arange(-0.01,0.0101,step[1])+dy:
            for zz in np.arange(-0.01,0.0101,step[1])+dz:
                s2=score(aa,yy,zz)
                if s2<best[0]: best=(s2,aa,yy,zz)
    s,a,dy,dz=best
print('fine',math.degrees(a),dy,dz,score(a,dy,dz,True))
# fixed point of rotation-about-c0 then translate: p' = R(p-c0)+c0+t ; fixed p: (I-R)(p-c0)=t
R=np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]]); t2=np.array([dy,dz])
pc=np.linalg.solve(np.eye(2)-R,t2)+c0[1:]
print('hinge (blender y,z)',pc)
json.dump({'angle':a,'dy':dy,'dz':dz,'c0':c0.tolist(),'hinge_yz':pc.tolist()},open('canopy.json','w'))
