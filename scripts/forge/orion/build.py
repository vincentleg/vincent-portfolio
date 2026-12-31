# Orion class: assembles the ship in Blender and hands plain meshes to scripts/forge/ship.mjs, which bakes occlusion and compresses them.
# blender -b --factory-startup -P build.py -- <out folder> <name> <quality 0..1> <font file>
# Parts: "blade" is ONE habitat with its two supports (the site repeats it three times, 120 degrees apart); "rotor" the turning half of the
# bearings; "body" everything that never turns: core, bridge, drive.
import bpy, sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; from parts import *
out, name, q, font = sys.argv[sys.argv.index('--') + 1:][:4]; q = float(q); fine = q > .7; rnd = np.random.default_rng(15); TILE = 2.4; meshes, blob, boxes = [], [], {}
S = lambda n, least=4: max(least, int(round(n * (1 if fine else .45))))
def put(part, material, g, toward=None, tint=None, crease=.6, tile=TILE, solid=False):
    """toward: points -> the direction their faces must look to. solid: a closed shape, faces look out of it."""
    P, T, U = g; P = np.asarray(P, float); T = np.asarray(T, int); a, b, c = (P[T[:, i]] for i in range(3)); n = np.cross(b - a, c - a); area = np.linalg.norm(n, axis=1); keep = area > 1e-9; T, n, m = T[keep], n[keep], ((a + b + c) / 3)[keep]
    if not len(T): return
    look = (m - P.mean(0)) if solid else toward(m) if toward else np.stack([m[:, 0] * 0, m[:, 1], m[:, 2]], 1)
    if (n * look).sum() < 0: T = T[:, ::-1]
    C = np.ones((len(P), 3)) if tint is None else np.broadcast_to(tint, (len(P), 3)); U = np.asarray(U, float) / (tile or 1); lo, hi = P.min(0), P.max(0); box = boxes.setdefault(part, [lo, hi]); box[0], box[1] = np.minimum(box[0], lo), np.maximum(box[1], hi)
    blob.extend([ship(P).astype('<f4'), U.astype('<f4'), C.astype('<f4'), T.astype('<u4')]); meshes.append(dict(part=part, material=material, vertices=len(P), triangles=len(T), normals=False, crease=crease))
def lamps(part, C, warm=1., dark=.07):
    """Lit panes, four corners each, the lower edge first. Every room has its own lamp, and is brighter near its ceiling."""
    P, T, U = quads(C); n = len(C); hue = np.array([[1, .40, .07], [1, .47, .11], [1, .55, .18], [1, .70, .38]])[rnd.choice(4, n, p=[.36, .36, .2, .08])]; v = (.42 + .58 * rnd.random(n) ** .8) * warm; v[rnd.random(n) < dark] = .05
    put(part, 'lamp', (P, T, U), tint=(hue * v[:, None])[:, None] .repeat(4, 1).reshape(-1, 3) * np.tile([.55, .55, 1, 1], n)[:, None], toward=FACE[0])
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
for v in (-.52, .52): t = np.linspace(.03, .97, S(60, 24)); put('blade', 'flow', tube(at(t, *low(t, v, .05)), .024, S(7, 5), wave=9 / 1024), tile=None)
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
# Supports: slender in the middle, opening like a trumpet at both ends. Drawn in polar coordinates, so the foot lies on the blade exactly.
for t0, bend in ((.19, .26), (.81, -.26)):
    x0, foot = -HALF + REACH * t0, radius(t0) - half_depth(t0) + .02; k = np.linspace(0, 1, S(34, 16)); r = .80 + (foot - .80) * k; wx = .125 + .40 * k ** 9 + .10 * k ** 3 + .15 * (1 - k) ** 5; wy = .082 + .26 * k ** 9 + .05 * k ** 3 + .13 * (1 - k) ** 5; a = np.linspace(0, TAU, S(22, 12) + 1)
    def limb(grow=1., k=k, r=r, wx=wx, wy=wy): c, s = np.cos(a), np.sin(a); X = x0 + (bend * np.sin(np.pi * k))[:, None] + (np.sign(c) * np.abs(c) ** .8)[None] * (wx * grow)[:, None]; A = theta(t0) + (np.sign(s) * np.abs(s) ** .8)[None] * (wy * grow)[:, None] / r[:, None]; return np.stack([X, r[:, None] * np.cos(A), r[:, None] * np.sin(A)], -1)
    axis = lambda m, x0=x0, bend=bend, foot=foot, t0=t0: m - np.stack([x0 + bend * np.sin(np.pi * np.clip((np.hypot(m[:, 1], m[:, 2]) - .8) / (foot - .8), 0, 1)), np.hypot(m[:, 1], m[:, 2]) * np.cos(theta(t0)), np.hypot(m[:, 1], m[:, 2]) * np.sin(theta(t0))], 1)
    R = limb(); L2 = np.stack([np.broadcast_to(a[None] / TAU * 1.2, R.shape[:2]), np.broadcast_to(r[:, None], R.shape[:2])], -1); put('blade', 'ceramic', grid(R, uv=L2), toward=axis)
    for u, g in ((.10, 1.10), (.86, 1.13)):
        i = np.array([u - .012, u - .006, u + .012, u + .018]); f = lambda w: np.interp(i, k, w); band = limb(np.array([1, g, g, 1]), i, f(r), f(wx), f(wy)); put('blade', 'gold', grid(band), toward=axis)
# The name of the ship's owner: letters of graphite laid into the pearl, following the curve of the hull.
def lettering(text, size, tracking, weight):
    c = bpy.data.curves.new(text, 'FONT'); c.body = text; c.font = bpy.data.fonts.load(font, check_existing=True); c.size = size; c.space_character = tracking; c.fill_mode = 'FRONT'; c.offset = weight; c.resolution_u = 6 if fine else 3; o = bpy.data.objects.new(text, c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    import bmesh; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); rim = [e for e in b.edges if e.is_boundary]
    wall = bmesh.ops.extrude_edge_only(b, edges=rim)['geom']; [setattr(v.co, 'z', -1) for v in wall if isinstance(v, bmesh.types.BMVert)]
    # Cut along the blade so that long strokes bend with it.
    xs = [v.co.x for v in b.verts]; cut = .11 if fine else .2
    for x in np.arange(min(xs) + cut, max(xs), cut): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
    bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update(); P = np.array([v.co[:] for v in b.verts]); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); return P, F
big, small = lettering('LEGUIDE', .82, 1.22, .010), lettering('corporation', .52, 1.30, .002); start = run(.462); width = big[0][:, 0].max(); line = -.20
for (P, F), x0 in ((big, start), (small, start + width + .30)):
    s, up = x0 + P[:, 0], line + P[:, 1] - .29; t, w = unflat(s, -up); d = crown(t, w / half_width(t)) + np.where(P[:, 2] < -.5, -.006, .007); put('blade', 'ink', (at(t, w, d), F, np.stack([s, up], 1)), toward=outward, crease=.5)
print('lettering ends at', round(float(np.interp(start + width + .30 + small[0][:, 0].max(), SS, TS)), 3), 'of the blade')

# ---- The bearings: this half turns with the blades ---------------------------------------------------------------------
for x0 in (-3.1, 3.1):
    n = S(96, 40); put('rotor', 'ceramic', drum(x0 - .25, x0 + .25, .90, .70, .05, n)); put('rotor', 'gold', drum(x0 - .10, x0 + .10, .935, .8, .015, n)); [put('rotor', 'titanium', drum(x0 + s * .225 - .035, x0 + s * .225 + .035, .955, .72, .015, n)) for s in (-1, 1)]
    t0 = (x0 + HALF) / REACH
    for k in range(3): a = theta(t0) + k * TAU / 3; put('rotor', 'titanium', shell(x0 - .31, x0 + .31, a - .34, a + .34, .84, 1.0, .04, 6))
    for k in range(24):
        a = theta(t0) + (k + .5) * TAU / 24
        if min(abs((a - theta(t0)) % (TAU / 3) - e) for e in (0, TAU / 3)) > .42: put('rotor', 'graphite', shell(x0 - .19, x0 - .13, a - .07, a + .07, .88, .925, .008, 1)); put('rotor', 'graphite', shell(x0 + .13, x0 + .19, a - .07, a + .07, .88, .925, .008, 1))

# ---- The core: never turns ---------------------------------------------------------------------------------------------
def panes(x0, x1, r, n, rows=1, duty=.6, gap=0, **o):
    """A belt of small lit windows round the axis."""
    n = n if fine else n // 2; FACE[0] = outward; a = (np.arange(n) + .5) * TAU / n; a = a[(np.arange(n) % gap) < gap - 1] if gap else a; h = (x1 - x0) / rows; C = []
    for j in range(rows): lo_, hi_ = x0 + h * (j + .18), x0 + h * (j + .82); b = duty * np.pi / n; C.append(np.stack([ring(lo_, r, a - b), ring(lo_, r, a + b), ring(hi_, r, a + b), ring(hi_, r, a - b)], 1))
    lamps('body', np.concatenate(C), **o)
def plates(material, x0, x1, r0, r1, n, fill=.84, bevel=.018, phase=0., steps=3): put('body', material, around(shell(x0, x1, phase - np.pi / n * fill, phase + np.pi / n * fill, r0, r1, bevel, S(steps, 1)), n), solid=False)
C64, C96 = S(56, 28), S(96, 40)
put('body', 'graphite', drum(-5.6, 5.75, .44, 0, .02, C64), tile=1.2); x, i = -5.3, 0
while x < 5.55:
    w = [.46, .30, .56, .24][i % 4]; clear = min(abs(x + w / 2 - b) for b in (-3.1, 3.1)) > .62
    if clear:
        kind = i % 4
        if kind == 0: plates('graphite', x + .02, x + w - .02, .42, .565, 9, .86); panes(x + .09, x + w - .09, .568, 90, 3, .5, 10, dark=.55)
        elif kind == 1: put('body', 'titanium', drum(x + .03, x + w - .03, .60, .4, .03, C64)); put('body', 'graphite', drum(x + w / 2 - .035, x + w / 2 + .035, .625, .5, .01, C64))
        elif kind == 2: plates('titanium', x + .02, x + w * .46, .42, .545, 12, .8, .014, .1, 2); plates('graphite', x + w * .54, x + w - .02, .42, .56, 6, .9, .02, 0, 4); panes(x + w * .60, x + w - .08, .563, 96, 2, .5, 16, dark=.5)
        else: put('body', 'graphite', drum(x + .04, x + w - .04, .52, .4, .03, C64)); put('body', 'gold', drum(x + w / 2 - .02, x + w / 2 + .02, .535, .4, .008, C64)) 
    x += w; i += 1
for x0 in (-3.1, 3.1):                                 # Fixed collars hold the turning ring between them.
    for s in (-1, 1): c = x0 + s * .43; put('body', 'graphite', drum(c - .075, c + .075, .86, .4, .02, C96), tile=1.2); put('body', 'titanium', drum(c + s * .11 - .045, c + s * .11 + .045, .74, .4, .015, C96)); plates('titanium', c - .05, c + .05, .84, .90, 18, .5, .01, 0, 1); panes(c + s * .02 - .035, c + s * .02 + .035, .865, 72, 1, .5, 4, dark=.2)
    put('body', 'titanium', drum(x0 - .36, x0 + .36, .66, .4, .02, C64))
for k in range(6):                                     # Conduits carry the drive's energy past the bearings.
    a = TAU * (k + .5) / 6; t = np.linspace(0, 1, S(40, 20)); r = .625 + .05 * np.sin(t * TAU * 2.5) ** 2; put('body', 'flow', tube(ring(-5.35 + 10.7 * t, r, np.full_like(t, a)), .026, S(7, 5), wave=10 / 1024), tile=None, toward=None)
    for x0 in np.linspace(-4.6, 4.9, S(9, 5)):
        if min(abs(x0 - b) for b in (-3.1, 3.1)) > .6: put('body', 'titanium', shell(x0 - .05, x0 + .05, a - .09, a + .09, .5, .71, .015, 1))

# ---- The drive, from bow to stern ---------------------------------------------------------------------------------------
D = lambda m, x0, x1, r, b=.3, bev=.03: put('body', m, drum(x0, x1, r, b, bev, C96), tile=1.6)
D('titanium', -5.62, -5.38, .70); D('graphite', -5.88, -5.60, .82); plates('graphite', -5.86, -5.64, .80, .90, 16, .8); D('gold', -5.94, -5.89, .86, bev=.01); D('graphite', -6.16, -5.94, .78); panes(-6.13, -5.97, .784, 120, 2, .5, 12, dark=.45)
D('titanium', -6.28, -6.14, 1.12, bev=.045); D('graphite', -6.58, -6.26, 1.02); plates('graphite', -6.55, -6.30, 1.0, 1.16, 20, .82, .03); panes(-6.50, -6.36, 1.163, 200, 2, .5, 10, dark=.5); D('titanium', -6.74, -6.58, 1.38, bev=.05); D('gold', -6.77, -6.74, 1.32, bev=.008)
D('graphite', -7.02, -6.76, 1.16); put('body', 'coil', drum(-6.99, -6.79, 1.27, 1.1, .05, C96)); plates('titanium', -7.03, -6.75, 1.24, 1.44, 30, .20, .015, 0, 1)      # first magnetic ring, seen through its cage
D('titanium', -7.20, -7.02, 1.60, bev=.06); D('graphite', -7.58, -7.18, 1.56); plates('graphite', -7.55, -7.23, 1.54, 1.70, 26, .84, .03); panes(-7.50, -7.30, 1.703, 260, 3, .5, 10, dark=.55); D('gold', -7.62, -7.57, 1.64, bev=.01); D('titanium', -7.72, -7.60, 1.72, bev=.04)
D('graphite', -7.90, -7.70, 1.46); put('nesta', 'coil', drum(-7.87, -7.74, 1.56, 1.4, .04, C96)); plates('titanium', -7.92, -7.70, 1.52, 1.68, 22, .22, .015, 0, 1)
D('titanium', -8.06, -7.90, 1.66, bev=.05); D('graphite', -8.26, -8.04, 1.52, bev=.08); plates('graphite', -8.24, -8.00, 1.50, 1.72, 16, .55, .035); plates('titanium', -8.20, -8.05, 1.50, 1.66, 16, .28, .03, np.pi / 16)
D('graphite', -8.34, -8.2, 1.34, bev=.05); nozzles = [(0., 0., .40)] + [(1.02, k * TAU / 8, .285) for k in range(8)]
for k in range(8): a = (k + .5) * TAU / 8; put('body', 'titanium', shell(-8.40, -8.30, a - .10, a + .10, .52, 1.28, .02, 1)); put('body', 'gold', shell(-8.42, -8.38, a - .05, a + .05, .60, 1.16, .01, 1))
for R0, a, r in nozzles:                               # Nine bells, each with its own chamber of light.
    n = S(36, 18); move = lambda g: (g[0] + [0, R0 * np.cos(a), R0 * np.sin(a)], g[1], g[2]); from_axis = lambda sg, R0=R0, a=a: (lambda m: (outward(m) - [0, R0 * np.cos(a), R0 * np.sin(a)]) * sg)
    put('body', 'graphite', move(lathe([(-8.25, r * 1.12), (-8.42, r * 1.14), (-8.44, r * 1.02), (-8.56, r * .98), (-8.58, r * 1.06), (-8.70, r * 1.10), (-8.72, r * 1.06), (-8.73, r * .98)], n)), toward=from_axis(1), tile=1.2)
    put('body', 'titanium', move(lathe([(-8.73, r * .98), (-8.62, r * .88), (-8.45, r * .70)], n)), toward=from_axis(-1)); put('body', 'gold', move(drum(-8.52, -8.48, r * 1.05, r * .9, .008, n)), toward=from_axis(1))
    put('nestb', 'coil', move(lathe([(-8.47, 0), (-8.47, r * .52), (-8.50, r * .74)], n)), toward=lambda m: np.tile([-1, 0, 0], (len(m), 1)))
for k in range(10):                                    # Feed lines arch over the stages.
    a = (k + .5) * TAU / 10; p = np.array([(-5.45, .74), (-5.75, .96), (-6.05, .98), (-6.22, 1.20), (-6.55, 1.24), (-6.66, 1.46), (-6.95, 1.52), (-7.12, 1.68), (-7.5, 1.76), (-7.7, 1.78), (-7.95, 1.72)]); t = np.linspace(0, len(p) - 1, S(40, 20)); i = np.arange(len(p)); put('body', 'flow' if k % 2 else 'titanium', tube(ring(np.interp(t, i, p[:, 0]), np.interp(t, i, p[:, 1]), np.full_like(t, a)), .028 if k % 2 else .034, S(7, 5), wave=4 / 1024 if k % 2 else None), tile=None if k % 2 else TILE)

# ---- The bridge: a pearl shell, open all round the bow on one panoramic window --------------------------------------------
X0, X1 = 5.45, 8.25; k = np.concatenate([np.linspace(0, .9, S(40, 20)), 1 - .1 * (1 - np.linspace(0, 1, S(14, 8))[1:]) ** 2]); bx = X0 + (X1 - X0) * k
wide_ = lambda k: .50 + .47 * step((k - .02) / .42) - .97 * (1 - np.sqrt(np.clip(1 - np.clip((k - .42) / .58, 0, 1) ** 2.3, 0, 1))); high = lambda k: .48 + .10 * step(k / .4) - .58 * (1 - np.sqrt(np.clip(1 - np.clip((k - .36) / .64, 0, 1) ** 2.1, 0, 1)))
up_ = lambda k: np.radians(np.interp(k, [0, .20, .30, .60, 1], [4, 4, 22, 40, 47])); dn_ = lambda k: np.radians(np.interp(k, [0, .20, .32, .62, 1], [4, 4, -7, -13, -20]))
def hull(k, a, lift=0.): k, a, lift = np.broadcast_arrays(k, a, lift); c, s = np.cos(a), np.sin(a); W, Hh = wide_(k) + lift, high(k) + lift; return np.stack([X0 + (X1 - X0) * k + lift * step((k - .8) / .2), np.sign(c) * np.abs(c) ** .9 * W, np.sign(s) * np.abs(s) ** .9 * np.where(s < 0, Hh * .92, Hh)], -1)
K = k[:, None]; centre = lambda m: m - np.stack([np.minimum(m[:, 0], 7.2), m[:, 1] * 0, m[:, 2] * 0], 1)
def strip(material, a0, a1, n, lift=0., **o): f = np.linspace(0, 1, n)[None]; A = a0[:, None] + (a1 - a0)[:, None] * f; P = hull(K, A, lift); put('body', material, grid(P, uv=np.stack([A * .9, np.broadcast_to(bx[:, None], A.shape)], -1)), toward=centre, **o)
U_, N_ = up_(k), dn_(k); lip = .035 * step((U_ - N_) / .2); strip('ceramic', U_, np.pi - U_, S(28, 14), lip[:, None]); strip('ceramic', np.pi - N_, TAU + N_, S(28, 14), lip[:, None]); strip('glass', N_, U_, S(12, 6)); strip('glass', np.pi - U_, np.pi - N_, S(12, 6))
for A in (U_, N_, np.pi - U_, np.pi - N_): put('body', 'gold', grid(np.stack([hull(k, A, lip), hull(k, A, lip * .4), hull(k, A)], 1)), toward=centre)
for x0 in np.linspace(.36, .93, S(8, 5)):              # Mullions, then the lit decks behind the glass.
    for m_ in (0, 1): a = np.linspace(dn_(x0), up_(x0), S(10, 5)); a = np.pi - a if m_ else a; put('body', 'titanium', grid(np.stack([hull(x0 + e, a, l) for e, l in ((-.006, 0), (-.004, .012), (.004, .012), (.006, 0))])), toward=centre)
FACE[0] = centre; C = []; kk = np.arange(.27, .96, .0125 if fine else .024)
for deck in (.16, .34, .52, .74): 
    for m_ in (0, 1): ang = lambda k, e: (lambda a: np.pi - a if m_ else a)(mix(dn_(k), up_(k), deck + e)); ok = (up_(kk) - dn_(kk) > .3) & (rnd.random(len(kk)) < (.9 if deck < .5 else .5)); f = lambda dk, e: hull(kk + dk, ang(kk + dk, e), .004); w = .0042 if fine else .008; C.append(np.stack([f(-w, -.045), f(w, -.045), f(w, .045), f(-w, .045)], 1)[ok])
lamps('body', np.concatenate(C), .85, .22); s_ = np.linspace(.30, .72, S(24, 12)); [put('body', 'light', grid(np.stack([hull(s_, np.full_like(s_, a + e), .038) for e in (-.022, .022)])), toward=centre) for a in (np.radians(-34), np.radians(214))]
put('body', 'titanium', drum(5.30, 5.52, .62, .3, .04, C64)); put('body', 'gold', drum(5.50, 5.55, .58, .3, .01, C64)); put('body', 'graphite', drum(5.10, 5.32, .56, .3, .03, C64))
put('body', 'titanium', (lambda g: (g[0] * [1, .05, .04] + [6.35, 0, .60], g[1], g[2]))(lathe([(.5, 0), (.3, .5), (-.3, 1), (-.5, 0)], 12)), solid=True)

for part, (a, b) in boxes.items(): print(part, np.round(a, 2), np.round(b, 2))
# The turning parts must clear the still ones, whatever the angle: compare distances from the axis.
reach = [np.concatenate([np.hypot(*P[:, :2].T)[None], P[:, 2][None]]) for P in blob[0::4]]; far = lambda part, x0, x1, pick: pick([pick(r[0][(-r[1] >= x0) & (-r[1] <= x1)], initial=(0 if pick is np.max else 99)) for r, m in zip(reach, meshes) if m['part'] in part]); still = ('body', 'nesta', 'nestb')
for x0, x1 in ((-5.05, -3.45), (-2.75, 2.75), (3.45, 5.05)): inner, outer = far(('blade',), x0, x1, np.min), far(still, x0, x1, np.max); print(f'x {x0}..{x1}: still parts reach {outer:.2f}, blades begin at {inner:.2f}'); assert inner > outer + .1
json.dump(dict(meshes=meshes), open(os.path.join(out, f'{name}.json'), 'w')); open(os.path.join(out, f'{name}.bin'), 'wb').write(b''.join(a.tobytes() for a in blob)); print(name, sum(m['triangles'] for m in meshes), 'triangles')
