# Quick contact sheet of the form while sculpting: blender -b -P look.py -- <out.png> <voxel> <triangles>
import bpy, sys, os, math, time; sys.path.insert(0, os.path.dirname(__file__)); from surface import *; from mathutils import Vector
out, voxel, tris = sys.argv[sys.argv.index('--') + 1:][:3]; bpy.ops.wm.read_factory_settings(use_empty=True); t = time.time(); P, T = skin(float(voxel), int(tris)); print('skin', len(P), len(T), round(time.time() - t, 1), 's')
F = np.concatenate([T, T[:, ::-1] + len(P)]); Q = np.concatenate([P, P * [-1, 1, 1]]); Q = Q[:, [0, 2, 1]] * [1, -1, 1]; me = bpy.data.meshes.new('m'); me.from_pydata(Q.tolist(), [], F.tolist()); me.shade_smooth(); ob = bpy.data.objects.new('m', me); sc = bpy.context.scene; sc.collection.objects.link(ob)
sc.render.engine = 'BLENDER_WORKBENCH'; s = sc.display.shading; s.light = 'MATCAP'; s.studio_light = 'basic_grey.exr' if 0 else s.studio_light; s.show_cavity = True; s.cavity_type = 'BOTH'; sc.render.resolution_x, sc.render.resolution_y = 900, 520; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
# Blender space here: x, y = -z (bow towards +y), z = up.
for i, (d, far) in enumerate([((-1.1, 1.2, .45), 17), ((-1, 0, 0), 19), ((0, .001, 1), 19), ((-.6, -1.2, .35), 15), ((-1, .9, -.6), 17), ((0, 1, .12), 14)]):
    v = Vector(d).normalized(); cam.location = v * far; cam.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler() if i != 2 else (0, 0, math.pi / 2); sc.render.filepath = f'{out}-{i}.png'; bpy.ops.render.render(write_still=True)
