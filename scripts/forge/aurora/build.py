# Aurora class: assembles the ship and hands plain meshes to scripts/forge/ship.mjs, which bakes occlusion and compresses them.
# blender -b --factory-startup -P build.py -- <out folder> <name> <quality 0..1> <voxel> <hull triangles>
import bpy, sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from surface import *; from zones import *; from parts import *; from mathutils.bvhtree import BVHTree
out, name, q, voxel, tris = sys.argv[sys.argv.index('--') + 1:][:5]; q, voxel, tris = float(q), float(voxel), int(tris); fine = q > .7; rnd = np.random.default_rng(14); TILE = .62; bpy.ops.wm.read_factory_settings(use_empty=True)
meshes, blob = [], []; S = lambda n: max(4, int(round(n * (1 if fine else .4))))
def put(part, material, P, T, UV=None, N=None, tint=(1, 1, 1), mirror=False, crease=.6):
    P, T = np.asarray(P, float), np.asarray(T, int)
    if not len(T): return
    UV = np.zeros((len(P), 2)) if UV is None else np.asarray(UV, float); C = np.broadcast_to(np.asarray(tint, float), (len(P), 3))
    for s in ((1, -1) if mirror else (1,)):
        k = np.array([s, 1, 1]); rec = dict(part=part, material=material, vertices=len(P), triangles=len(T), normals=N is not None, crease=crease); blob.extend([(P * k).astype('<f4'), UV.astype('<f4'), C.astype('<f4')]); 
        if N is not None: blob.append((N * k).astype('<f4'))
        blob.append((T if s > 0 else T[:, ::-1]).astype('<u4')); meshes.append(rec)
def add(part, material, g, scale=(1, 1), **o): P, T, uv = g; put(part, material, P, T, uv * np.array(scale), **o)
def corners(part, material, P, T, UV, N=None, tint=None, **o):
    """Triangles with their own uv and tint per corner, welded where they agree."""
    if not len(T): return
    c = np.zeros((*T.shape, 3)) + (1 if tint is None else tint[:, None]); key = np.concatenate([T.reshape(-1, 1), np.round(UV.reshape(-1, 2) * 1024), np.round(c.reshape(-1, 3) * 255)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = T.reshape(-1)[first]; put(part, material, P[v], inv.reshape(-1, 3), UV.reshape(-1, 2)[first], None if N is None else N[v], c.reshape(-1, 3)[first], mirror=True, **o)

# ---- Hull: bare structure, glazing, and the pearl carapace standing clear of it.
P, T = skin(voxel, tris); tag = np.zeros(len(T), int); Z0 = lambda k, at=0: (lambda p: zones(p)[k] - at)
for k in (0, 1): P, T, tag, _ = split(P, T, tag, lambda p, k=k: folds(p, k))
for bit, value in ((1, Z0(0)), (2, Z0(0, .004)), (4, Z0(1)), (8, Z0(2))): P, T, tag, on_ = split(P, T, tag, value); tag = tag | (on_ * bit)
N = unit(gradient(*P.T)); N[np.abs(P[:, 0]) < 1e-5, 0] = 0; N = unit(N); UV, own = chart(P, T, TILE); plate = (tag & 1) > 0; top = (tag & 3) == 3; mid = P[T].mean(1)
bare = ~plate; glass = bare & ((tag & 8) > 0); glazed = bare & ~glass & ((tag & 4) > 0); corners('body', 'glass', P, T[glass], UV[glass], N); corners('body', 'window', P, T[glazed], UV[glazed][..., ::-1] * 1.15, N); rest = bare & ~glass & ~glazed; corners('body', 'graphite', P, T[rest], UV[rest], N)
lift = np.where(zones(P)[0] > .003, .025, .018); R = P + N * lift[:, None]; R[np.abs(P[:, 0]) < 1e-5, 0] = 0; scale = own * 40 + scales(mid, own) * 2
pick = np.random.default_rng(5).random(400); shade = np.where(pick < .13, .36, .80 + pick * .2)[scale]; warm = np.random.default_rng(8).uniform(-.018, .018, 400)[scale]; lining = (own == NAMES.index('shroud')) & (SHROUD(*(np.abs(mid) * [1, 0, 0] + mid * [0, 1, 1]).T) < -.03); shade = np.where(lining, shade * .16, shade); tint = np.stack([shade + warm, shade, shade - warm], 1); corners('body', 'ceramic', R, T[top], UV[top], N, np.clip(tint[top], 0, 1))
rim = plate & ~top; golden = np.isin(own, [1, 2]); corners('body', 'gold', R, T[rim & golden], UV[rim & golden]); corners('body', 'titanium', R, T[rim & ~golden], UV[rim & ~golden])
e = borders(T[plate]); e = e[~((np.abs(P[e[:, 0], 0]) < 1e-5) & (np.abs(P[e[:, 1], 0]) < 1e-5))]; n = len(e); W = np.concatenate([R[e[:, 0]], R[e[:, 1]], P[e[:, 0]] - N[e[:, 0]] * .003, P[e[:, 1]] - N[e[:, 1]] * .003]); i = np.arange(n); put('body', 'graphite', W, np.concatenate([np.stack([i, i + 2 * n, i + n], 1), np.stack([i + n, i + 2 * n, i + 3 * n], 1)]), mirror=True)
print('hull', len(T), 'plates', int(top.sum()), 'walls', n)

# ---- Rooms: windows sit on true decks, three metres apart, in cabins that are lit or dark together.
tree = BVHTree.FromPolygons(np.concatenate([P, R]).tolist(), np.concatenate([T[bare], T[plate] + len(P)]).tolist()); found = []
for k, y in enumerate(np.arange(-1.3, 1.7, .05)):
    for z in np.arange(-4.4, 4.5, .0215 if fine else .058):
        x = 2.4
        for _ in range(8):
            hit = tree.ray_cast((x, y, z), (-1, 0, 0)); 
            if hit[0] is None or hit[0].x < .02: break
            x = hit[0].x - .004; found.append((hit[0].x, y, z, k))
F = np.array(found); G = unit(gradient(*F[:, :3].T)); pz, gz, sz = zones(F[:, :3]); who = survey(F[:, :3])[0]; good = (np.abs(G[:, 1]) < .84) & (np.abs(G[:, 2]) < .6) & (gz < -.012) & (sz < -.012) & ((pz > .012) | (pz < -.016)) & (void(*F[:, :3].T) > .05) & (who != len(NAMES)) & (who != NAMES.index('shroud')); F, G = F[good], G[good]
for side in (1, -1):
    h = lambda a, b, c: np.modf(np.abs(np.sin(a * 12.9898 + b * 78.233 + c * 37.719 + side) * 43758.5453))[0]; cell = np.floor(F[:, 2] / .19); depth = np.round(F[:, 0] * 4); level = np.choose((h(cell, F[:, 3], depth) * 5).astype(int), [0, .22, .6, .86, .97]); lit = rnd.random(len(F)) < level; f, g = F[lit], G[lit]; d = unit(np.cross(g, [0, 1, 0])); u = np.cross(d, g); w, t = .0068 if fine else .012, .0046 if fine else .007
    c = f[:, :3] + g * np.where(zones(f[:, :3])[0] > 0, .0268, .0022)[:, None]; V = np.concatenate([c - d * w - u * t, c + d * w - u * t, c + d * w + u * t, c - d * w + u * t]) * [side, 1, 1]; m = len(c); i = np.arange(m); Q = np.concatenate([np.stack([i, i + m, i + 2 * m], 1), np.stack([i, i + 2 * m, i + 3 * m], 1)]); nn = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]); wrong = (nn * np.tile(g * [side, 1, 1], (2, 1))).sum(1) < 0; Q[wrong] = Q[wrong][:, ::-1]
    tone = np.array([[1, .80, .55], [1, .87, .68], [.78, .90, 1], [1, .70, .42]])[(h(cell, F[:, 3], 7.) * 11).astype(int).clip(0, 13)[lit] % 4 * (h(cell, F[:, 3], 3.)[lit] > .25)]; glow = rnd.uniform(.35, 1, m)[:, None]; put('body', 'lamp', V, Q, tint=np.tile(tone * glow, (4, 1))); print('windows', m)

# ---- Lines that follow the hull: promenade frames, energy conduits, pipes, running lights.
angle = lambda a, n=2.6: np.arccos(np.clip(abs(a), 0, 1) ** (n / 2)) if a >= 0 else np.pi - np.arccos(np.clip(abs(a), 0, 1) ** (n / 2))
def follow(S_, z0, z1, th, lift, r, material, part='body', steps=54, around=5): p, _ = on(S_, np.linspace(z0, z1, S(steps)), th, lift); add(part, material, tube(p, r, min(around, 5) if fine else 3), (1, (z1 - z0) * 3), mirror=True)
for body, sg, a, b in ((UPPER, 1, -1.7, 3.5), (LOWER, -1, -.7, 3.25)):
    for k in (.205, .395): follow(body, a, b, sg * angle(k), .026, .0042, 'gold')
    for k, r in ((.40, .0085), (.47, .0055)): follow(body, a + .35, b - .1, -sg * angle(k), .012, r, 'flow')
    for k in (-.36, -.42, -.48): follow(body, a + .3, b - .3, -sg * angle(k), .009, .006, 'titanium' if k != -.42 else 'gold')
    follow(body, a - .1, b + .4, -sg * .34, .006, .0032, 'light'); follow(body, b + .15, b + .95, -sg * (np.pi - .3), .004, .009, 'coil')
for th in (.75, -.75): follow(LANCE, 1.45, 2.95, th, .014, .011, 'flow')
for th in (.95, 1.1, -.95, -1.1): follow(LANCE, 1.4, 3.0, th, .012, .008, 'gold' if abs(th) > 1 else 'titanium')
follow(LANCE, -4.3, -.5, angle(.985), .004, .0032, 'light')
# Sinews carry collars and one line of energy each.
for c in SINEWS:
    path = np.stack(Curve([(i, *p) for i, p in enumerate(c)])(np.linspace(.35, 2.75, S(26))), 1); p, r = path[:, :3], path[:, 3] + .012; way = unit(np.gradient(p, axis=0)); over = unit(np.cross(way, np.cross([0, 1., .3], way))); add('body', 'flow', tube(p + over * (r * .9)[:, None], .0075, 5 if fine else 3), (1, 2.5), mirror=True)
    for k in np.linspace(.12, .88, 6 if fine else 3): i = int(k * (len(p) - 1)); add('body', 'titanium' if i % 2 else 'gold', tube([p[i] - way[i] * .016, p[i] - way[i] * .012, p[i] + way[i] * .012, p[i] + way[i] * .016], np.array([.95, 1.1, 1.1, .95]) * r[i], S(20)), mirror=True)
# Service modules, one bay after another, beside the inner galleries.
for body, sg, a, b in ((UPPER, 1, -1.2, 2.9), (LOWER, -1, -.2, 2.7)):
    for k in (-.56, .60) if fine else ():
        for j, z in enumerate(np.arange(a, b, .13 if fine else .34)):
            p, n = on(body, z, -sg * angle(k), .004); p2, _ = on(body, z + .01, -sg * angle(k), .004); d = unit(p2 - p); add('body', 'graphite' if j % 3 else 'titanium', block(p, unit(np.cross(n, d)), n, d, (.024, .012 + .006 * (j % 2), .034 if j % 4 else .046)), mirror=True)
# Radiators let into the spine, and the ribs of the neck.
for j, z in enumerate(np.linspace(1.42, 2.42, S(34))): p, n = on(LANCE, z, np.pi / 2, .004); add('body', 'radiator', block([0, p[1], z], [1, 0, 0], [0, .95, -.3], [0, .3, .95], (.17, .028, .0035)))
for z in np.linspace(-.02, 1.26, S(18)): p = np.stack([on(LANCE, z, t, .008)[0] for t in np.linspace(.62, np.pi / 2, 9)]); add('body', 'titanium', tube(p, .0075, 5), mirror=True); p[:, 1] *= -1; add('body', 'titanium', tube(p, .0075, 5), mirror=True)
# Airlocks and docking ports.
def port(S_, z, th, r, mat='titanium', lift=.024):
    p, n = on(S_, z, th, lift); d = unit(np.cross(n, [0, 1, 0])); u = np.cross(d, n); a = np.linspace(0, 2 * np.pi, S(28) + 1); B = lambda k, l: p + n * l + (d * np.cos(a)[:, None] + u * np.sin(a)[:, None] * 1.25) * r * k
    add('body', mat, grid([B(1.25, -.004), B(1.2, .010), B(.98, .012), B(.92, -.002)], flip=False), mirror=True); add('body', 'graphite', grid([B(.92, 0), B(.5, .004), B(.001, .004)]), mirror=True); add('body', 'light', grid([B(1.36, .003), B(1.30, .0035)]), mirror=True)
for z, th in ((-.62, .30), (.62, .34), (1.82, .30), (2.92, .30)): port(UPPER, z, th, .034)
for z, th in ((.02, -.34), (.55, -.34), (1.15, -.34), (1.76, -.34), (2.35, -.34)): port(LOWER, z, th, .042)
for z in (-1.98, -.98): port(LANCE, z, .62, .028)
# Senses: a comb of needles at the bow, whiskers on the crest.
for i, (x, l) in enumerate([(0, .62), (.03, .42), (.055, .28)]): add('body', 'titanium', tube([[x, -.10 - .004 * i, -4.86 + .05 * i], [x * 1.25, -.105, -5.0 - l]], [.007, .0018], 6), mirror=x > 0)
for i, z in enumerate((2.7, 3.05, 3.4, 3.7)): p, _ = on(CREST, z, np.pi / 2); add('body', 'titanium', tube([p, p + [0, .22 + .05 * i, .16]], [.006, .0014], 5))
for z in (-3.0, -2.75, -2.5): p, _ = on(CHIN, z, -np.pi / 2, .004); add('body', 'gold', hoop(.03, .03, 0, .004, .004, S(20), 5, 2., cy=0) if 0 else tube([p, p - [0, .05, .02]], [.012, .004], 8))

# ---- The drive: nested frames that close inwards, deep in the shroud, round a spindle of light.
W_, H_ = .755, .505
for i in range(7):
    t = i / 6; k, z = .93 - .52 * t ** .9, 4.14 - 1.12 * t; part = 'nesta' if i % 2 else 'nestb'; o = dict(n=2.5, lobes=4, depth=.045, turn=np.pi)
    add(part, 'titanium' if i % 3 else 'gold', hoop(W_ * k, H_ * k, z, .017, .062 - .02 * t, S(120), 6, **o)); add(part, 'coil', hoop(W_ * k - .022, H_ * k - .022, z + .012, .0045, .022, S(120), 5, **o)); add(part, 'graphite', hoop(W_ * k + .004, H_ * k + .004, z - .085, .022, .02, S(96), 6, **o))
for i in range(S(26)):
    a0 = i / S(26) * 2 * np.pi; rows = [];
    for t in np.linspace(0, 1, S(12)): r = np.linspace(.40, 1.0 - .02 * t, 5); a = a0 + .62 * t + .18 * r; x, y = outline(a, W_ * (1 - .02), H_ * (1 - .02), 2.5); rows.append(np.stack([x * r, y * r + .02, 2.86 + 1.02 * t + .10 * (1 - r)], 1))
    add('body', 'titanium', grid(rows))
add('body', 'graphite', shell(W_, H_, 2.78, 2.86, .40, .96, S(96), 4, 2.5))
for k in (.5, .62, .74, .86): add('body', 'coil', hoop(W_ * k, H_ * k, 2.90, .012, .012, S(96), 5, n=2.5))
for i, z in enumerate(np.linspace(3.0, 4.05, 8)): add('body', 'graphite' if i % 2 else 'titanium', hoop(W_ * .985, H_ * .985, z, .012, .03, S(110), 6, n=2.6))
for z, k in ((2.75, 1.03), (3.05, .9), (3.3, .72)): c = LANCE.curve(np.array(z)); add('body', 'gold', hoop(float(c[1 + 1]) * k + .03, float(c[3]) * k + .03, z, .012, .02, S(60), 6, 2.2, cy=0))
# The heart of the ship, turning in the eye of the neck.
for j in range(3):
    for s in (1, -1): t = np.linspace(-1, 1, S(40)); a = j * 2 * np.pi / 3 + s * t * 1.9; r = .098 * np.sqrt(np.clip(1 - (t * .97) ** 2, 0, 1)) + .006; add('heart', 'titanium' if s > 0 else 'gold', tube(np.stack([np.cos(a) * r, np.sin(a) * r, t * .56], 1), .006, 5))
t = np.linspace(-1, 1, S(24)); add('heart', 'coil', tube(np.stack([t * 0, t * 0, t * .5], 1), .036 * np.sqrt(np.clip(1 - t * t, 0, 1)) + .003, S(16)))
for z in (-.3, 0, .3): add('heart', 'graphite', hoop(.075, .075, z, .009, .02, S(48), 5, 2.0, 3, .12, z * 3, cy=0))

# ---- One feather of the wing: a radiator blade with a pearl leading edge, gold spine and veins. Root at the origin, tip towards +X.
s, c = np.linspace(0, 1, S(26)), np.linspace(-1, 1, S(16) + 1); chord = .055 + .115 * np.sin(np.pi * s ** .62) ** .9 * (1 - .15 * s); chord[-1] = .006; sweep = .30 * s ** 2.2; rise = 0 * s; thick = .017 * (1 - .75 * s)
def sheet(c0, c1, side, lift=0., n=9): cc = np.linspace(c0, c1, n); return grid([np.stack([np.full(n, s[i]), rise[i] + side * (thick[i] * np.sqrt(np.clip(1 - cc ** 2, 0, 1)) + .001 + lift), sweep[i] + cc * chord[i]], 1) for i in range(len(s))], flip=side < 0)
for side in (1, -1):
    add('fin', 'ceramic', sheet(-1, -.42, side, .003, S(8)), (.4, 1.6)); add('fin', 'radiator', sheet(-.44, 1, side, 0, S(12)), (.5, 1.6)); at = lambda t, k: np.array([t, rise[int(t * (len(s) - 1))] + side * (thick[int(t * (len(s) - 1))] * math.sqrt(max(0, 1 - k * k)) + .002), sweep[int(t * (len(s) - 1))] + k * chord[int(t * (len(s) - 1))]])
    add('fin', 'gold', tube([at(t, -.42) for t in s[:-1]], .0032, 4))
    for t in np.linspace(.08, .86, S(15)): add('fin', 'titanium', tube([at(t, -.42), at(min(.97, t + .035), .25), at(min(.98, t + .085), .93)], [.0026, .0022, .0012], 4))
add('fin', 'titanium', tube([[-.05, 0, 0], [.07, .004, 0]], [.030, .020], S(14))); add('fin', 'graphite', tube([[0, -.03, 0], [0, .03, 0]], .034, S(14))); add('fin', 'light', tube([[.985, rise[-1], sweep[-1] - .004], [1.004, rise[-1], sweep[-1] + .012]], .0045, 5))
mounts = []
for S_, zs, long in ((UPPER, np.linspace(.75, 3.75, 9), lambda t: .72 + .82 * np.sin(np.pi * (.08 + .72 * t))), (LOWER, np.linspace(1.5, 3.4, 5), lambda t: .5 + .38 * np.sin(np.pi * (.2 + .6 * t)))):
    for i, z in enumerate(zs): t = i / (len(zs) - 1); p, _ = on(S_, z, 0., -.012); roll = float(S_.curve(np.array(z))[4]); mounts.append(dict(at=[round(float(v), 4) for v in p], roll=-.10 if S_ is UPPER else -.42, long=round(float(long(t)), 3), step=round(t, 3), upper=S_ is UPPER))
os.makedirs(out, exist_ok=True); json.dump(dict(meshes=meshes, mounts=mounts), open(f'{out}/{name}.json', 'w')); open(f'{out}/{name}.bin', 'wb').write(b''.join(b.tobytes() for b in blob)); print('total', sum(m['triangles'] for m in meshes), 'triangles')
