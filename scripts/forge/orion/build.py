# Orion class: assembles the ship in Blender and hands plain meshes to scripts/forge/ship.mjs, which bakes occlusion and compresses them.
# blender -b --factory-startup -P build.py -- <out folder> <name> <quality 0..1>
# Parts: "blade" is ONE habitat with its two supports (the site repeats it three times, 120 degrees apart); "rotor" the turning rings; "body" the
# still rails they run on. The hull itself is the Aurora class (scripts/forge/aurora).
import bpy, sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; from parts import *; 
out, name, q = sys.argv[sys.argv.index('--') + 1:][:3]; q = float(q); fine = q > .7; rnd = np.random.default_rng(15); TILE = 2.4; meshes, blob, boxes = [], [], {}
S = lambda n, least=4: max(least, int(round(n * (1 if fine else .45))))
def put(part, material, g, toward=None, tint=None, crease=.6, tile=TILE, solid=False, off=None):
    """toward: points -> the direction their faces must look to. solid: a closed shape, faces look out of it. off: for each point, a point behind the surface."""
    P, T, U = g; P = np.asarray(P, float); T = np.asarray(T, int); a, b, c = (P[T[:, i]] for i in range(3)); n = np.cross(b - a, c - a); area = np.linalg.norm(n, axis=1); keep = area > 1e-9; T, n, m = T[keep], n[keep], ((a + b + c) / 3)[keep]
    if not len(T): return
    look = (m - P.mean(0)) if solid else toward(m) if toward else np.stack([m[:, 0] * 0, m[:, 1], m[:, 2]], 1)
    if off is not None: Q = P - np.asarray(off, float).reshape(-1, 3); look = Q[T].mean(1)
    if (n * look).sum() < 0: T = T[:, ::-1]
    C = np.ones((len(P), 3)) if tint is None else np.broadcast_to(tint, (len(P), 3)); U = np.asarray(U, float) / (tile or 1); lo, hi = P.min(0), P.max(0); box = boxes.setdefault(part, [lo, hi]); box[0], box[1] = np.minimum(box[0], lo), np.maximum(box[1], hi)
    blob.extend([ship(P).astype('<f4'), U.astype('<f4'), C.astype('<f4'), T.astype('<u4')]); meshes.append(dict(part=part, material=material, vertices=len(P), triangles=len(T), normals=False, crease=crease))
def lamps(part, C, warm=1., dark=.07, off=None):
    """Lit panes, four corners each, the lower edge first. Every room has its own lamp, and is brighter near its ceiling."""
    P, T, U = quads(C); n = len(C); hue = np.array([[1, .40, .07], [1, .47, .11], [1, .55, .18], [1, .70, .38]])[rnd.choice(4, n, p=[.36, .36, .2, .08])]; v = (.42 + .58 * rnd.random(n) ** .8) * warm; v[rnd.random(n) < dark] = .05
    put(part, 'lamp', (P, T, U), tint=(hue * v[:, None])[:, None] .repeat(4, 1).reshape(-1, 3) * np.tile([.55, .55, 1, 1], n)[:, None], toward=FACE[0], off=off)
FACE = [None]
step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
outward = lambda m: np.stack([m[:, 0] * 0, m[:, 1], m[:, 2]], 1); inward = lambda m: -outward(m)

# ---- One blade -------------------------------------------------------------------------------------------------------
END = .36 / REACH                                      # the plain white cap at each cut end
near = np.concatenate([[0, .004, .009, .016, .025], [END, END + .010]]); T = np.unique(np.round(np.concatenate([near, 1 - near, np.linspace(END + .010, 1 - END - .010, S(104))]), 6)); part_of = lambda lo, hi: T[(T >= lo - 1e-6) & (T <= hi + 1e-6)]
def skin(material, stops, rows, toward, tile=TILE, **o):
    """rows: functions of t giving (w, d); neighbours are joined."""
    wd = [f(stops) for f in rows]; W = np.stack([np.broadcast_to(w, stops.shape) for w, d in wd], 1); D = np.stack([np.broadcast_to(d, stops.shape) for w, d in wd], 1); t = stops[:, None]; s, p = flat(t, W); put('blade', material, grid(at(t, W, D), uv=np.stack([p + D * .7, s], -1)), toward=toward, tile=tile, **o)
# Dark inlays sweeping across the white face, as shares of its width; "up" is where the tops of the letters point.
soft = lambda t, knots: np.mean([np.interp(t + o, *np.array(knots).T) for o in np.linspace(-.007, .007, 7)], 0)
hi = lambda t: soft(t, [(.095, -1), (.130, -.46), (.24, -.34), (.30, -.18), (.475, 1), (.57, 1), (.66, .52), (.79, .74), (.90, 1), (1, 1)]); lo = lambda t: soft(t, [(.095, -1), (.262, -1), (.31, -.62), (.505, 1), (.57, 1), (.66, .52), (.83, .63), (.945, .90), (.965, 1), (1, 1)])
inset = lambda t: .10 * half_depth(t) / .255; edge = lambda t: 1 - inset(t) / half_width(t); crown = lambda t, v: half_depth(t) + .07 * np.cos(np.pi / 2 * v) * half_depth(t) / .255
face = lambda t, v, sink=0.: (-v * edge(t) * half_width(t), crown(t, v * edge(t)) - sink); depth = lambda t: .035 * step((hi(t) - lo(t)) / .12); mix = lambda a, b, k: a + (b - a) * k
cols = S(9, 5); L = lambda t: np.clip(lo(t), -1, 1); H = lambda t: np.maximum(np.clip(hi(t), -1, 1), L(t))
skin('ceramic', T, [lambda t, k=k: face(t, mix(-1, L(t), k)) for k in np.linspace(0, 1, cols)], outward); skin('ceramic', T, [lambda t, k=k: face(t, mix(H(t), 1, k)) for k in np.linspace(0, 1, cols)], outward)
skin('glass', T, [lambda t, k=k: face(t, mix(L(t), H(t), k), depth(t)) for k in np.linspace(0, 1, S(6, 4))], outward)
for f, sg in ((L, 1), (H, -1)): skin('titanium', T, [lambda t, f=f: face(t, f(t)), lambda t, f=f: face(t, f(t), depth(t))], outward)
# Edges: a rounded shoulder, a gallery three decks high set back in the hull, a machined lower lip.
z = lambda t: half_depth(t) / .255
for sg in (1, -1):
    sideways = lambda m, sg=sg: np.cross(outward(m), np.array([-1., 0, 0])) * sg; pt = lambda i, d, sg=sg: (lambda t: (sg * (half_width(t) - i * z(t)), d * z(t))); FACE[0] = sideways; top = lambda t, sg=sg: face(t, -sg)
    away = lambda m, sg=sg: sideways(m) + outward(m) * .2; mid = part_of(END, 1 - END); caps = (part_of(0, END), part_of(1 - END, 1))
    skin('ceramic', T, [top, pt(.055, .243), pt(.02, .212), pt(0, .172), pt(0, .142)], away); skin('titanium', T, [pt(0, -.150), pt(0, -.185), pt(.022, -.226), pt(.075, -.255)], sideways)
    for c in caps: skin('ceramic', c, [pt(0, .142), pt(0, 0), pt(0, -.150)], sideways)
    skin('gold', mid, [pt(0, .142), pt(.012, .134), pt(.062, .130)], sideways); skin('graphite', mid, [pt(.062, .130), pt(.062, -.138)], sideways, tile=1.2); skin('titanium', mid, [pt(.062, -.138), pt(0, -.150)], lambda m: -sideways(m) * 0 + outward(m))
    for t0, s0 in ((END, 1), (1 - END, -1)): put('blade', 'graphite', grid(np.stack([at(t0, sg * (half_width(t0) - i * z(t0)), np.array([-.150, .142]) * z(t0)) for i in (0, .062)])), toward=lambda m, s0=s0: np.tile([s0, 0, 0], (len(m), 1)))
    decks = [-.090, -.004, .082] if fine else [-.068, .060]; tall, wide, pitch = (.052, .058, .083) if fine else (.074, .088, .128); stops = np.arange(run(END) + .16, run(1 - END) - .14, pitch); room = np.arange(len(stops)); bay = 17 if fine else 11; lit = room % bay < bay - 2; C = []
    for d in decks:
        t0, t1 = (np.interp(stops + e * wide / 2, SS, TS) for e in (-1, 1)); f = lambda t, h: at(t, sg * (half_width(t) - .058 * z(t)), h * z(t)); C.append(np.stack([f(t0, d - tall / 2), f(t1, d - tall / 2), f(t1, d + tall / 2), f(t0, d + tall / 2)], 1)[lit])
    lamps('blade', np.concatenate(C))
    # Decks and bulkheads divide the gallery.
    if fine:
        for d in (-.047, .039): skin('titanium', mid, [pt(.062, d - .006), pt(.030, d - .005), pt(.030, d + .005), pt(.062, d + .006)], sideways)
    for s0 in stops[room % bay == bay - 1] - pitch / 2: tt = np.interp(s0 + np.array([-.055, .055]), SS, TS); put('blade', 'titanium', grid(np.stack([at(tt[:, None], sg * (half_width(tt) - i * z(tt))[:, None], np.array([-.146, .138]) * z(tt)[:, None]) for i in (.062, .012)]).transpose(1, 0, 2, 3).reshape(4, 2, 3)[[0, 1, 3, 2]]), toward=sideways)
# Underside: graphite, framed, with two conduits.
low = lambda t, v, d=0.: (v * (half_width(t) - .075 * z(t)), -half_depth(t) - d); skin('graphite', T, [lambda t, v=v: low(t, v, -.02 * (1 - v * v)) for v in np.linspace(-1, 1, S(9, 5))], inward, tile=1.7)
for t0 in np.linspace(.07, .93, S(15, 7)): v = np.linspace(-.97, .97, S(10, 5)); tt = t0 + np.array([-.034, -.026, .026, .034]) / REACH * 1.2; h = (-.01, .045, .045, -.01); put('blade', 'titanium', grid(np.stack([at(a, v * (half_width(a) - .075), -half_depth(a) - b) for a, b in zip(tt, h)])), toward=inward)
for v in (-.52, .52): t = np.linspace(.03, .97, S(60, 24)); put('blade', 'flow', tube(at(t, *low(t, v, .05)), .024, S(7, 5), wave=-9 / 16), tile=None)
FACE[0] = inward; t = np.arange(.05, .95, .022 if fine else .045); C = []
for v in (-.86, .86): f = lambda a, b: at(t + a, (v + b) * half_width(t), -half_depth(t) - .004); C.append(np.stack([f(-.0032, -.012), f(.0032, -.012), f(.0032, .012), f(-.0032, .012)], 1))
lamps('blade', np.concatenate(C), .7)
# The two cut ends, closed flat.
for t0, s0 in ((0., -1), (1., 1)):
    W, D = half_width(t0), half_depth(t0); k = D / .255; v = np.linspace(-1, 1, 15); up = [(-x * edge(t0) * W, crown(t0, x * edge(t0))) for x in v]; side = lambda sg: [(sg * (W - i * k), d * k) for i, d in ((.055, .243), (.02, .212), (0, .172), (0, .142), (0, -.150), (0, -.185), (.022, -.226), (.075, -.255))]
    loop = np.array(up + side(-1) + side(1)[::-1] + up[:1]); P = at(t0, loop[:, 0], loop[:, 1]); put('blade', 'ceramic', grid(np.stack([P, at(np.full(len(loop), t0), loop[:, 0] * .5, loop[:, 1] * .4), np.repeat(at(t0, 0, 0)[None], len(loop), 0)])), toward=lambda m, s0=s0: np.tile([s0, 0, 0], (len(m), 1)))
# Rooms behind the long dark inlay.
FACE[0] = outward; pitch = .085 if fine else .13; stops = np.arange(run(.125), run(.46), pitch); C = []
for k in (.30, .44, .58) if fine else (.34, .56): t0, t1 = (np.interp(stops + e * pitch * .34, SS, TS) for e in (-1, 1)); tm = np.interp(stops, SS, TS); ok = (H(tm) - L(tm) > .30); f = lambda t, h: at(t, *face(t, mix(L(t), H(t), k) + h, depth(t) - .006)); C.append(np.stack([f(t0, -.024), f(t1, -.024), f(t1, .024), f(t0, .024)], 1)[ok])
lamps('blade', np.concatenate(C), .8, .3)
# Pylons: short swept foils between the ring that hugs the hull and the blade, thin across the flow, opening into both.
RINGS = {-3.1: 2.26, 3.1: 1.24}                        # inner radius of each turning ring: aft, round the shroud; forward, round the neck
def foil(part, x0, a0, r0, r1, chord, bend, mark=True):
    k = np.linspace(0, 1, S(26, 12)); r = r0 + (r1 - r0) * k; wx = chord * (.62 + .30 * (2 * k - 1) ** 2 + .30 * k ** 7); wy = .030 + .07 * k ** 9 + .04 * (1 - k) ** 8; a = np.linspace(0, TAU, S(24, 12) + 1); c, s_ = np.cos(a), np.sin(a); X0 = x0 + bend * np.sin(np.pi * k) ** 1.2; A = a0 + wy[:, None] * (np.sign(s_) * np.abs(s_) ** 1.25)[None] / r[:, None]; X = X0[:, None] + wx[:, None] * c[None]
    P = np.stack([X, r[:, None] * np.cos(A), r[:, None] * np.sin(A)], -1); mid = np.stack([X0, r * np.cos(a0), r * np.sin(a0)], -1); put(part, 'titanium' if mark else 'graphite', grid(P, uv=np.stack([X, np.broadcast_to(r[:, None], X.shape)], -1)), off=np.repeat(mid, len(a), 0))
    if not mark: return
    q_ = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; kk = np.arange(.16, .80, .075 / (r1 - r0) * (1 if fine else 1.8)); C, B = [], []
    for sg in (-1, 1):                                 # two columns of lit rooms on each flank
        for u in (-.16, .16):
            f = lambda e, h, up: (lambda R, x, w: np.stack([x + (u + e * .07) * np.interp(kk, k, wx), R * np.cos(a0 + sg * (w + up) / R), R * np.sin(a0 + sg * (w + up) / R)], -1))(np.interp(kk, k, r) + h * .02, np.interp(kk, k, X0), np.interp(kk, k, wy)); C.append(np.stack([f(a_, b_, .003) for a_, b_ in q_], 1)); B.append(np.stack([f(a_, b_, -.1) for a_, b_ in q_], 1))
    lamps(part, np.concatenate(C), .9, .25, off=np.concatenate(B))
for x0, r0 in RINGS.items():
    t0 = (x0 + HALF) / REACH; foil('blade', x0, theta(t0), r0 + .03, radius(t0) - half_depth(t0) + .02, .50, .16 * np.sign(-x0))
    n = S(144, 60); band = lambda part, m, x1, x2, a_, b_, bev=.012: put(part, m, drum(x1, x2, b_, a_, bev, n), tile=1.6)
    # The turning ring, then the still rail under it, a hand's breadth apart.
    band('rotor', 'graphite', x0 - .20, x0 + .20, r0, r0 + .06, .02); [band('rotor', 'titanium', x0 + s_ * .225 - .025, x0 + s_ * .225 + .025, r0, r0 + .085) for s_ in (-1, 1)]; band('rotor', 'gold', x0 - .012, x0 + .012, r0 + .05, r0 + .078, .003)
    band('body', 'graphite', x0 - .30, x0 + .30, r0 - .07, r0 - .025); [band('body', 'titanium', x0 + s_ * .285 - .02, x0 + s_ * .285 + .02, r0 - .075, r0 + .02) for s_ in (-1, 1)]
    for a0 in (0., np.pi): foil('body', x0, a0 + np.pi / 2, .30 if x0 > 0 else .95, r0 - .05, .15, 0, False)

for part, (a, b) in boxes.items(): print(part, np.round(a, 2), np.round(b, 2))
json.dump(dict(meshes=meshes), open(os.path.join(out, f'{name}.json'), 'w')); open(os.path.join(out, f'{name}.bin'), 'wb').write(b''.join(a.tobytes() for a in blob)); by = {}; [by.__setitem__(k, by.get(k, 0) + m['triangles']) for m in meshes for k in (m['part'], m['part'] + '/' + m['material'])]; print(sorted(by.items(), key=lambda v: -v[1])[:16]); print(name, sum(m['triangles'] for m in meshes), 'triangles')
