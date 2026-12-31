# Aurora class: turns the form into a mesh. The smooth body is meshed once; the pearl carapace is then cut out of it as scales with real thickness.
import bpy, bmesh, numpy as np, openvdb
from form import *

def skin(voxel, target):
    """Half of the hull (x >= 0): points on the exact surface and triangles, about `target` of them."""
    lo, hi = np.array([-.08, -1.3, -5.2]), np.array([2.2, 1.7, 5.1]); n = np.ceil((hi - lo) / voxel).astype(int); ax = [(lo[i] + voxel * np.arange(n[i])).astype(np.float32) for i in range(3)]; grid = np.empty(n, np.float32)
    for k in range(0, n[2], 24): X, Y, Z = np.meshgrid(ax[0], ax[1], ax[2][k:k + 24], indexing='ij'); grid[:, :, k:k + 24] = field(X, Y, Z)
    g = openvdb.FloatGrid(1.); g.copyFromArray(np.clip(grid / voxel, -4, 4)); p, q = g.convertToQuads(0.); p = p * voxel + lo
    me = bpy.data.meshes.new('hull'); me.from_pydata(p.tolist(), [], q[:, ::-1].tolist()); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('hull', me); bpy.context.scene.collection.objects.link(ob); settle(me); mod = ob.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1, target / len(me.polygons)); out = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); settle(out, 3)
    P = np.empty(len(out.vertices) * 3); out.vertices.foreach_get('co', P); out.calc_loop_triangles(); T = np.empty(len(out.loop_triangles) * 3, int); out.loop_triangles.foreach_get('vertices', T); P, T = P.reshape(-1, 3), T.reshape(-1, 3)
    c = P[T].mean(1); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); turn = (fn * gradient(*c.T)).sum(1) < 0; T[turn] = T[turn][:, ::-1]; bpy.data.objects.remove(ob); return P, T
def settle(me, steps=2):
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); seam = np.abs(P[:, 0]) < 1e-4
    for _ in range(steps): f, g = field(*P.T), gradient(*P.T); move = -np.clip(f, -.03, .03)[:, None] * g / np.maximum((g * g).sum(1), .05)[:, None]; move[seam, 0] = 0; P += np.clip(move, -.02, .02)
    P[seam, 0] = 0; me.vertices.foreach_set('co', P.ravel()); me.update()

def split(P, T, tag, value):
    """Cuts every triangle along value(P) = 0. Returns the new mesh and, per triangle, whether it lies on the positive side."""
    s = value(P); s = np.where(np.abs(s) < 1e-5, 1e-5, s); pos = s > 0; k = pos[T].sum(1); whole = (k == 0) | (k == 3); keep, cut = T[whole], T[~whole]; side = k[whole] == 3; tags = tag[whole]
    if not len(cut): return P, keep, tags, side
    ct, one = tag[~whole], pos[cut].sum(1) == 1; odd = np.where(one[:, None], pos[cut], ~pos[cut]).argmax(1); r = np.arange(len(cut)); A, B, C = cut[r, odd], cut[r, (odd + 1) % 3], cut[r, (odd + 2) % 3]
    E = np.sort(np.concatenate([np.stack([A, B], 1), np.stack([A, C], 1)]), 1); U, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); lo, hi = np.zeros(len(U)), np.ones(len(U)); up = pos[U[:, 1]]
    for i in range(7): m = (lo + hi) / 2 if i else np.clip(s[U[:, 0]] / (s[U[:, 0]] - s[U[:, 1]]), .02, .98); v = value(P[U[:, 0]] + (P[U[:, 1]] - P[U[:, 0]]) * m[:, None]) > 0; same = v == up; hi = np.where(same, m, hi); lo = np.where(same, lo, m)
    m = np.clip((lo + hi) / 2, .02, .98); new = P[U[:, 0]] + (P[U[:, 1]] - P[U[:, 0]]) * m[:, None]; ab, ac = len(P) + inv[:len(cut)], len(P) + inv[len(cut):]
    T2 = np.concatenate([keep, np.stack([A, ab, ac], 1), np.stack([ab, B, C], 1), np.stack([ab, C, ac], 1)]); return np.concatenate([P, new]), T2, np.concatenate([tags, ct, ct, ct]), np.concatenate([side, one, ~one, ~one])
def borders(T):
    """Edges used by one triangle only, in the triangle's direction."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); key = np.sort(e, 1); _, i, n = np.unique(key, axis=0, return_index=True, return_counts=True); return e[i[n == 1]]
def compact(P, T): u, i = np.unique(T, return_inverse=True); return P[u], i.reshape(T.shape), u
