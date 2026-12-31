# Orion class: assembles the ship in Blender and hands plain meshes to scripts/forge/ship.mjs, which bakes occlusion and compresses them.
# blender -b --factory-startup -P build.py -- <out folder> <name> <quality 0..1>
# Parts: "blade" is ONE habitat with its two supports (the site repeats it three times, 120 degrees apart); "rotor" the turning half of the
# bearings; "body" everything that never turns: core, bridge, drive.
import bpy, sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shape import *; from parts import *; import body; from body import skin as hull, stretch, lens, stations, cell, BEARINGS, STERN, NOSE, PETALS, swirl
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
# Supports: slender in the middle, opening like a trumpet at both ends. Drawn in polar coordinates, so the foot lies on the blade exactly.
for t0, bend in ((.19, .26), (.81, -.26)):
    x0, foot = -HALF + REACH * t0, radius(t0) - half_depth(t0) + .02; k = np.linspace(0, 1, S(34, 16)); r = .80 + (foot - .80) * k; wx = .125 + .40 * k ** 9 + .10 * k ** 3 + .15 * (1 - k) ** 5; wy = .082 + .26 * k ** 9 + .05 * k ** 3 + .13 * (1 - k) ** 5; a = np.linspace(0, TAU, S(22, 12) + 1)
    def limb(grow=1., k=k, r=r, wx=wx, wy=wy): c, s = np.cos(a), np.sin(a); X = x0 + (bend * np.sin(np.pi * k))[:, None] + (np.sign(c) * np.abs(c) ** .8)[None] * (wx * grow)[:, None]; A = theta(t0) + (np.sign(s) * np.abs(s) ** .8)[None] * (wy * grow)[:, None] / r[:, None]; return np.stack([X, r[:, None] * np.cos(A), r[:, None] * np.sin(A)], -1)
    axis = lambda m, x0=x0, bend=bend, foot=foot, t0=t0: m - np.stack([x0 + bend * np.sin(np.pi * np.clip((np.hypot(m[:, 1], m[:, 2]) - .8) / (foot - .8), 0, 1)), np.hypot(m[:, 1], m[:, 2]) * np.cos(theta(t0)), np.hypot(m[:, 1], m[:, 2]) * np.sin(theta(t0))], 1)
    R = limb(); L2 = np.stack([np.broadcast_to(a[None] / TAU * 1.2, R.shape[:2]), np.broadcast_to(r[:, None], R.shape[:2])], -1); put('blade', 'ceramic', grid(R, uv=L2), toward=axis)
    for u, g in ((.10, 1.10), (.86, 1.13)):
        i = np.array([u - .012, u - .006, u + .012, u + .018]); f = lambda w: np.interp(i, k, w); band = limb(np.array([1, g, g, 1]), i, f(r), f(wx), f(wy)); put('blade', 'gold', grid(band), toward=axis)

# ---- The bearings: this half turns with the blades, a smooth band flush with the hull on either side -----------------------
for x0 in BEARINGS:
    n = S(120, 48); e = np.linspace(-1, 1, S(13, 7)); put('rotor', 'ceramic', lathe([(x0 + .27, .72)] + [(x0 - .27 * v, .915 + .075 * (1 - v * v) ** .6) for v in e] + [(x0 - .27, .72)], n))
    for s_ in (-1, 1): put('rotor', 'titanium', drum(x0 + s_ * .285 - .018, x0 + s_ * .285 + .018, .925, .72, .008, n)); put('rotor', 'gold', drum(x0 + s_ * .20 - .008, x0 + s_ * .20 + .008, .972, .9, .003, n))

# ---- The body: never turns -----------------------------------------------------------------------------------------------
GROOVE = .010; WAVE = lambda x: (8 - x) * .62 * 64 / 1024                                        # light in the seams runs aft, to the drive
def ribbon(x, A0, A1, G0, G1, cols, inner=True, thick=.10):
    """One band of hull between two seams, given by their angles; G: half width of the opening beyond each edge. Its edges roll inwards, deeper where the opening is wide."""
    A0, A1, G0, G1 = (np.broadcast_to(v, x.shape).astype(float) for v in (A0, A1, G0, G1)); M = (A0 + A1) / 2; width = (A1 - A0) * stretch(x, M); th = np.linspace(0, np.pi / 2, S(5, 3)); edges = []
    for A, G, sg in ((A0, G0, 1), (A1, G1, -1)):
        L = stretch(x, A); open_ = np.clip(G * L / .22, 0, 1); rho = np.minimum(.012 + .085 * open_, .32 * width); wall = np.minimum(.02 + thick * open_, .10 + width); edges.append((A, L, sg, rho, wall, open_)); ang = A[:, None] + sg * (rho / L)[:, None] * (1 - np.cos(th)); drop = rho[:, None] * (1 - np.sin(th)); edges[-1] += (ang, drop)
    a0, d0, a1, d1 = edges[0][6], edges[0][7], edges[1][6], edges[1][7]; k = np.linspace(0, 1, cols + 1)[1:-1]; mid = a0[:, -1:] + (a1[:, -1:] - a0[:, -1:]) * k
    A = np.concatenate([a0, mid, a1[:, ::-1]], 1); D = np.concatenate([d0, mid * 0, d1[:, ::-1]], 1); X = np.broadcast_to(x[:, None], A.shape); P = hull(X, A, D); across = np.concatenate([np.zeros((len(x), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); across -= across[:, across.shape[1] // 2][:, None]
    behind, laid, e = hull(X, M[:, None] + (A - M[:, None]) * .8, D + .3), np.stack([across, X], -1), a0.shape[1] - 1
    for m_, c in (('titanium', slice(0, e + 1)), ('ceramic', slice(e, A.shape[1] - e)), ('titanium', slice(A.shape[1] - e - 1, None))): put('body', m_, grid(P[:, c], uv=laid[:, c]), off=behind[:, c])
    for A, L, sg, rho, wall, open_, *_ in edges:
        h = np.array([0, .30, 1.]); W = hull(x[:, None], A[:, None], rho[:, None] + wall[:, None] * h); back = hull(x[:, None], A[:, None] + sg * (.1 / L)[:, None], rho[:, None] + wall[:, None] * h); put('body', 'titanium', grid(W), off=back)
        y = np.array([.34, .34 + .22]); lit = step(open_ * 1.6)[:, None]; f = grid(hull(x[:, None], A[:, None] - sg * (.004 / L)[:, None], rho[:, None] + wall[:, None] * (.45 + (y - .45) * lit)), uv=np.stack([np.zeros((len(x), 2)), np.repeat(WAVE(x)[:, None], 2, 1)], -1)); put('body', 'flow', f, off=hull(x[:, None], A[:, None] + sg * (.1 / L)[:, None], rho[:, None] + wall[:, None] * (.4 + 0 * y)), tile=None)
    if inner:
        k = np.linspace(0, 1, max(3, cols // 2)); A = A0[:, None] + (A1 - A0)[:, None] * k; D = (edges[0][3] + edges[0][4])[:, None] * (1 - k) + (edges[1][3] + edges[1][4])[:, None] * k; put('body', 'graphite', grid(hull(x[:, None], A, D)), off=hull(x[:, None], A, D - .1), tile=1.2)
def gallery(x, A, G, pitch=.088, drop=.085, dark=.22, rib=.42):
    """Smoked glass set back in an opening, with lit decks that follow it."""
    L = stretch(x, A); sink = drop * np.clip(G * L / .10, .25, 1); k = np.linspace(-1, 1, S(11, 6)); X = np.broadcast_to(x[:, None], (len(x), len(k))); An = A[:, None] + G[:, None] * k; put('body', 'glass', grid(hull(X, An, sink[:, None])), off=hull(X, An, sink[:, None] + .2))
    f = lambda v, y: np.interp(v, x, y); across, along, C, B = (.050, .066, [], []) if fine else (.072, .10, [], []); pitch = pitch if fine else pitch * 1.5; top = (G * L).max()
    for j in np.arange(-int(top / pitch) - .5, int(top / pitch) + 1.5):
        c = np.arange(x[0] + .1, x[-1] - .1, along * 1.42) + (j % 2) * .02; c = c[(f(c, G * L) - abs(j * pitch) > across * .5 + .035)]
        if len(c): corner = lambda dx, dy, up: hull(c + dx, f(c + dx, A) + (j * pitch + dy) / f(c, L), f(c, sink) - up); q_ = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; C.append(np.stack([corner(a * along / 2, b * across / 2, .004) for a, b in q_], 1)); B.append(np.stack([corner(a * along / 2, b * across / 2, -.1) for a, b in q_], 1))
    if C: lamps('body', np.concatenate(C), .9, dark, off=np.concatenate(B))
    for c in np.arange(x[0] + rib, x[-1] - .15, rib):
        if f(c, G * L) > .07: v = np.linspace(-1, 1, S(9, 5)); a = f(c, A) + f(c, G) * v; e = np.array([-.013, -.010, .010, .013])[:, None]; up = np.array([0, .03, .03, 0])[:, None]; lean_ = .05 * v * f(c, G * L) / .2; put('body', 'titanium', grid(hull(c + e + lean_, a, f(c, sink) - up)), off=hull(c + e * 0 + lean_, a, f(c, sink) + .1))
def windows(x, A, G, sg, gap, size=(.046, .026), dark=.12):
    """One line of small lit rooms along an edge, behind a dark inlay that tapers at both ends."""
    k = np.linspace(0, 1, S(40, 14)); t = x[0] + (x[-1] - x[0]) * k; F = lambda v, y: np.interp(v, x, y); half = size[1] * 1.15 * np.sin(np.pi * k) ** .35; v = np.array([-1, 0, 1.]); put('body', 'glass', grid(hull(t[:, None], F(t, A + sg * G)[:, None] + (sg * gap + half[:, None] * v) / F(t, stretch(x, A + sg * (G + .3)))[:, None], -.003)), off=hull(t[:, None], F(t, A + sg * G)[:, None] + (sg * gap + half[:, None] * v) / F(t, stretch(x, A + sg * (G + .3)))[:, None], .1))
    L = stretch(x, A + sg * (G + .3)); c = np.arange(x[0] + .16, x[-1] - .16, size[0] * (1.7 if fine else 2.8)); f = lambda v, y: np.interp(v, x, y); q_ = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; w = size[0] * (1 if fine else 1.5); at_ = lambda a, b, up: hull(c + a * w / 2, f(c, A + sg * G) + sg * gap / f(c, L) + b * size[1] / 2 / f(c, L), up); lamps('body', np.stack([at_(a, b, -.006) for a, b in q_], 1), .8, dark, off=np.stack([at_(a, b, .1) for a, b in q_], 1))

# Between the bearings: three ribbons, turning with the section. Two long openings face each other at the waist, so the stars show through it.
x = stations(-2.70, 2.70, S(84, 34), (-2.45, -1.95, -1.7, -1.1, -.75, .15, .55, 1.0, 2.45, 2.35)); base = [-.25, 1.95, 4.05]; drift = lambda x, k: base[k] + [.05, .02, .07][k] * x
HOLES = [[(-2.0, 1.35, .62, .92, 'open')], [(-2.45, -.72, .46, 1.1, 'glass'), (-.95, 2.35, .50, .80, 'open')], [(-1.75, .35, .46, 1., 'open'), (.12, 2.45, .60, .95, 'glass')]]
gap = [GROOVE / stretch(x, drift(x, k)) + sum(a * lens(x, x0, x1, p) for x0, x1, a, p, _ in HOLES[k]) for k in range(3)]
for k in range(3): j = (k + 1) % 3; ribbon(x, drift(x, k) + gap[k], drift(x, j) + (TAU if j == 0 else 0) - gap[j], gap[k], gap[j], S(16, 7))
for k in range(3):
    for x0, x1, a, p, kind in HOLES[k]:
        if kind == 'glass': t = stations(x0, x1, S(44, 20)); gallery(t, drift(t, k), a * lens(t, x0, x1, p) + GROOVE / stretch(t, drift(t, k)))
for k, x0, x1, sg in ((0, -1.66, .86, -1), (1, -.36, 1.76, 1), (2, -1.36, .06, 1)): t = np.linspace(x0, x1, 60); windows(t, drift(t, k), np.interp(t, x, gap[k]), sg, .17)
# What the openings show: one bright artery on the axis, held by a few long ribs that lean the other way.
t = np.linspace(-2.9, 2.9, S(90, 40)); axis = np.stack([t, body.side(t), body.lift(t)], -1); g = tube(axis, .085 + .02 * np.cos(t * 2.2), S(14, 8)); g[2][:, 1] = np.repeat(WAVE(t), S(14, 8) + 1) * 1.3; put('body', 'plasma', g, tile=None, off=np.repeat(axis, S(14, 8) + 1, 0))
for x0 in np.linspace(-2.3, 2.3, S(12, 7)): m = np.array([x0, body.side(x0), body.lift(x0)]); g = lathe([(.07, .10), (.055, .15), (0, .165), (-.055, .15), (-.07, .10)], S(24, 12)); put('body', 'titanium', (g[0] + m, g[1], g[2]), toward=lambda v, m=m: (v - m) * [0, 1, 1])
for k in range(5): a = k * TAU / 5 + .3 - .62 * t; put('body', 'titanium', tube(hull(t[abs(t) < 2.66], a[abs(t) < 2.66], .19), .024, S(8, 5)))
for x0 in BEARINGS:                                    # The still hub inside each bearing, and the rolled ends of the hull beside it.
    put('body', 'graphite', drum(x0 - .42, x0 + .42, .66, 0, .02, S(64, 32)), tile=1.2)
    for s_ in (-1, 1): put('body', 'titanium', lathe([(x0 + s_ * o, r) for o, r in ((.405, .902), (.375, .896), (.350, .872), (.338, .835), (.338, .60))], S(120, 48)), toward=lambda m, x0=x0, s_=s_: np.stack([(x0 - m[:, 0]) * 0 - s_, m[:, 1], m[:, 2]], 1)); put('body', 'light', drum(x0 + s_ * .322 - .005, x0 + s_ * .322 + .005, .80, .7, .001, S(96, 40)))

# ---- The drive: the same skin opens into five petals round a chamber of plasma ----------------------------------------------
AFT = [(-7.95, -4.55, .40), (-8.05, -4.95, .36), (-7.90, -4.40, .41), (-8.05, -4.80, .37), (-7.98, -5.10, .39)]; x = stations(STERN, -3.50, S(72, 30), [e for h in AFT for e in h[:2]]); seam = lambda x, k: swirl(x) + k * TAU / PETALS
gape = [GROOVE / stretch(x, seam(x, k)) + a * lens(x, x0, x1, .86, 1.15) for k, (x0, x1, a) in enumerate(AFT)]
for k in range(PETALS): j = (k + 1) % PETALS; ribbon(x, seam(x, k) + gape[k], seam(x, k + 1) - gape[j], gape[k], gape[j], S(12, 6), thick=.13); t = np.linspace(-7.45, -5.4, 60); windows(t, seam(t, k), np.interp(t, x, gape[k]), 1, .19)
N7 = S(96, 40); D = lambda part, m, x0, x1, r, b, bev=.03: put(part, m, drum(x0, x1, r, b, bev, N7), tile=1.6)
def magnet(part, x0, r, size=1.):
    """An electromagnetic ring: a rounded titanium channel holding a coil of light."""
    w, h = .115 * size, .17 * size; c = np.linspace(0, TAU, S(13, 7)); prof = [(x0 + w * np.sign(np.cos(v)) * abs(np.cos(v)) ** .7, r - h / 2 + h / 2 * np.sign(np.sin(v)) * abs(np.sin(v)) ** .7) for v in c]; g = lathe(prof, N7); put('body', 'titanium', g, off=lathe([(x0, r - h / 2)] * len(c), N7)[0]); D(part, 'coil', x0 - w * .24, x0 + w * .24, r + .008, r - .04, .006)
    m = int(round(r * 22)) if fine else 8; put('body', 'graphite', around(shell(x0 - w * .62, x0 + w * .62, -.030 / r, .030 / r, r - .03, r + .034, .008, 1), m))
for part, x0, r, size in (('body', -5.42, .70, .8), ('nesta', -5.95, 1.02, 1.), ('nesta', -6.22, .80, .7), ('nesta', -6.62, 1.36, 1.1), ('nestb', -6.92, .90, .7), ('nestb', -7.30, 1.50, 1.15), ('nestb', -7.62, .88, .7), ('nestb', -7.92, 1.42, 1.)): magnet(part, x0, r, size)
t = np.linspace(-8.28, -3.6, S(70, 34)); r = body.flow([(-9, .30), (-8.2, .34), (-7.5, .50), (-6.8, .56), (-6.1, .46), (-5.4, .24), (-4.6, .10), (-3, .09)], .22)(t); n = S(40, 20); put('body', 'plasma', grid(np.stack([ring(a, b, np.linspace(0, TAU, n + 1)) for a, b in zip(t, r)]), uv=np.stack(np.broadcast_arrays(np.linspace(0, 8, n + 1)[None] / 16, WAVE(t)[:, None] * 1.3), -1)), tile=None)
for k in range(PETALS):                                # Vanes hold the rings to the petals, along the middle of each.
    t = np.linspace(-8.1, -5.0, S(34, 16)); a = seam(t, k + .5); top = np.linalg.norm((hull(t, a, .20) - np.stack([t, body.side(t), body.lift(t)], -1))[:, 1:], axis=1); low_ = top - .10 - .30 * step((t + 8.1) / .6) * step((-5.0 - t) / 1.2) * (top - .5) - .02; sec = [(low_, -.022), (top, -.034), (top, .034), (low_, .022), (low_, -.022)]; put('body', 'graphite', grid(np.stack([np.stack([t, r_ * np.cos(a + o / r_), r_ * np.sin(a + o / r_)], -1) for r_, o in sec], 1)), off=np.stack([np.stack([t, (r_ * .5 + (low_ + top) * .25) * np.cos(a), (r_ * .5 + (low_ + top) * .25) * np.sin(a)], -1) for r_, o in sec], 1), tile=1.2)
    for u in (.5, .5 + 1 / 2.): 
        x_ = np.linspace(-8.0, -5.3, S(40, 18)); a = seam(x_, k + u) * 1.; rr = np.interp(x_, *np.array([(-8.0, .52), (-7.4, .66), (-6.8, .72), (-6.1, .62), (-5.3, .40)]).T); put('body', 'gold' if u == .5 else 'graphite', tube(ring(x_, rr, a), .020, S(7, 5)))
# The stern: a rolled rim, and one plate that rises like cloth to the lip of every bell.
RIM, FLOOR = 1.43, -8.30; edge_ = float(np.linalg.norm(hull(STERN, .3)[1:])); put('body', 'titanium', lathe([(STERN, edge_), (STERN - .05, edge_ - .015), (STERN - .075, edge_ - .06), (STERN - .05, edge_ - .11), (STERN + .02, edge_ - .135), (FLOOR - .02, RIM)], N7), toward=lambda m: np.stack([m[:, 0] * 0 - 1, m[:, 1] * .2, m[:, 2] * .2], 1)); put('body', 'gold', drum(STERN - .010, STERN + .006, edge_ - .118, edge_ - .16, .003, N7))
BELLS = [(0., 0., .43)] + [(1.02, k * TAU / 6, .30) for k in range(6)]; where = np.array([[R0 * np.cos(a), R0 * np.sin(a), r] for R0, a, r in BELLS]); INNER = .60
def cloth(y, z): d = np.stack([np.hypot(y - c[0], z - c[1]) - c[2] for c in where]); d = -.05 * np.log(np.exp(-d / .05).sum(0)); return FLOOR - .36 * np.exp(-np.maximum(d, -.02) / .115) * step((RIM - np.hypot(y, z)) / .12 + .35)
for i, (R0, a0, r) in enumerate(BELLS):
    v = np.linspace(0, TAU, S(60, 24) + 1); cy, cz = where[i, :2]; inside = (lambda y, z: np.hypot(y, z) < INNER) if i == 0 else (lambda y, z: (np.hypot(y + cy, z + cz) > INNER) & (np.hypot(y + cy, z + cz) < RIM) & (abs((np.arctan2(z + cz, y + cy) - a0 + np.pi) % TAU - np.pi) < np.pi / 6))
    far_ = np.maximum(cell(v, inside), r + .002); k = np.linspace(0, 1, S(11, 6)) ** 1.4; d = r + (far_[:, None] - r) * k; Y, Z = cy + d * np.cos(v)[:, None], cz + d * np.sin(v)[:, None]; put('body', 'titanium', grid(np.stack([cloth(Y, Z), Y, Z], -1), uv=np.stack([Y, Z], -1)), toward=lambda m: np.tile([-1, 0, 0], (len(m), 1)), tile=1.2)
    move = lambda g: (g[0] + [0, cy, cz], g[1], g[2]); lip = float(cloth(np.array([cy + r]), np.array([cz]))[0]); into = lambda m: -(outward(m) - [0, cy, cz]); n = S(48, 24)
    put('body', 'gold', move(lathe([(lip + .01, r + .012), (lip - .012, r + .008), (lip - .016, r - .004), (lip - .006, r - .016)], n)), toward=lambda m: np.tile([-1, 0, 0], (len(m), 1))); put('body', 'graphite', move(lathe([(lip - .006, r - .014), (lip + .07, r * .92), (lip + .16, r * .80), (lip + .26, r * .66)], n)), toward=into)
    put('body', 'titanium', move(drum(lip + .10, lip + .125, r * .90, r * .80, .006, n)), toward=into); aft_ = lambda m: np.tile([-1, 0, 0], (len(m), 1)); put('nestc', 'coil', move(lathe([(lip + .25, r * .52), (lip + .21, r * .69)], n)), toward=aft_); g = move(lathe([(lip + .16, .001), (lip + .20, r * .16), (lip + .26, r * .34), (lip + .255, r * .54)], n)); g[2][:] = np.stack([g[2][:, 0] * 0 + np.tile(np.linspace(0, .5, n + 1), 4), np.repeat([.0, .02, .05, .08], n + 1)], 1); put('body', 'plasma', g, toward=aft_, tile=None)

# ---- The bow: the last two ribbons part round one panoramic window. The upper one becomes its brow, the lower one its chin -----
BAY, BROW, CHIN = 5.05, 7.66, 7.36; arc = lambda x, a, b: 1 - np.sqrt(1 - np.clip((x - a) / (b - a), 0, 1) ** 1.9)
rise = lambda x, tip: np.radians(tip) * step((x - BAY) / 1.55) ** 1.25
up_ = lambda x, m_: GROOVE + rise(x, [27, 22][m_]) + (np.pi / 2 - GROOVE - np.radians([27, 22][m_]) - shift(x)) * arc(x, 5.7, BROW); dn_ = lambda x, m_: GROOVE + rise(x, [21, 25][m_]) + (np.pi / 2 - GROOVE - np.radians([21, 25][m_]) + shift(x)) * arc(x, 5.6, CHIN)
shift = lambda x: np.radians(-9) * step((x - 3.6) / 2) + np.radians(12) * step((x - 5.6) / 1.4)      # the line of the window dips, then lifts towards the bow
near_ = lambda tip, n: tip - (tip - 3.50) * (1 - np.linspace(0, 1, n)) ** 1.9
for tip, sg, f in ((BROW - .004, 1, up_), (CHIN - .004, -1, dn_)):
    x = np.unique(np.concatenate([near_(tip, S(62, 26)), BAY + np.array([-.05, 0, .05, .12, .2])])); e0, e1 = f(x, 0), f(x, 1); g = lambda e: np.where(x > BAY, e, GROOVE)
    if sg > 0:                                         # A glazed gallery runs down the back of the bow, a little to one side, and parts the brow in two.
        sky, wide_ = (lambda x: np.pi / 2 + .16 - .05 * (x - 5)), (lambda x: GROOVE * .6 + .40 * lens(x, 3.75, 7.05, 1.15, 1.2)); x = np.unique(np.concatenate([x, [3.78, 3.85, 3.95, 6.9, 7.0, 7.04]])); e0, e1 = f(x, 0), f(x, 1); w = np.minimum(wide_(x), np.maximum(np.minimum(np.pi - shift(x) - e1 - sky(x), sky(x) - shift(x) - e0) * .5, 0)); x_, w_ = x[x <= 7.2], w[x <= 7.2]
        keep = x <= 7.2; ribbon(x_, (shift(x) + e0)[keep], sky(x_) - w_, g(e0)[keep], w_, S(14, 7), thick=.06); ribbon(x_, sky(x_) + w_, (np.pi - shift(x) - e1)[keep], w_, g(e1)[keep], S(14, 7), thick=.06); keep = x >= x_[-1]; ribbon(x[keep], (shift(x) + e0)[keep], (np.pi - shift(x) - e1)[keep], g(e0)[keep], g(e1)[keep], S(26, 12), thick=.06)
        x_ = stations(3.75, 7.05, S(56, 24)); gallery(x_, sky(x_), wide_(x_), drop=.06, dark=.12)
    else: ribbon(x, np.pi - shift(x) + e1, TAU + shift(x) - e0, g(e1), g(e0), S(26, 12), thick=.06)
bx = NOSE - 5e-4 - (NOSE - BAY - .02) * (1 - np.linspace(0, 1, S(70, 32))) ** 2.0
for m_ in (0, 1):                                      # Glass from chin to brow, port and starboard, meeting at the bow. Decks, then slender frames.
    lo_, hi_ = -dn_(bx, m_), up_(bx, m_); k = np.linspace(0, 1, S(18, 9)); turned_ = lambda a, x: np.pi - shift(x) - a if m_ else shift(x) + a; deep = lambda x: .012 + .045 * step((x - BAY) / .5); A = lo_[:, None] + (hi_ - lo_)[:, None] * k; X = np.broadcast_to(bx[:, None], A.shape); put('body', 'glass', grid(hull(X, turned_(A, X), deep(X))), off=hull(np.minimum(X, NOSE - .02) - .15, turned_(A, X), deep(X) + .3))
    # Lit rooms sit on level decks: the same height all along, whatever the curve of the glass.
    C, B = [], []; heights = (-.30, -.225, -.15) if fine else (-.28, -.17); w, h = (.044, .038) if fine else (.075, .060)
    for j, H_ in enumerate(heights):
        c = np.arange(BAY + .5, NOSE - .10, w * 1.45); fa = np.linspace(-np.pi / 2 + .02, np.pi / 2 - .02, 181); Zs = hull(c[:, None], turned_(fa[None], c[:, None]), .05)[..., 2]; pick = lambda z_: np.array([np.interp(z_, zz, fa, left=9, right=9) for zz in Zs]); a0, a1 = pick(H_ - h / 2), pick(H_ + h / 2); ok = (a0 > -dn_(c, m_) + .05) & (a1 < up_(c, m_) - .05) & (a1 < 8) & (a0 > -9); c, a0, a1 = c[ok], a0[ok], a1[ok]
        if len(c): f = lambda dx, a, up: hull(c + dx, turned_(a, c), deep(c) - up); q_ = [(-w / 2, a0), (w / 2, a0), (w / 2, a1), (-w / 2, a1)]; C.append(np.stack([f(*v, .004) for v in q_], 1)); B.append(np.stack([f(*v, -.1) for v in q_], 1))
    lamps('body', np.concatenate(C), .85, .12, off=np.concatenate(B))
    for c in np.linspace(5.75, 7.72, S(8, 5)): v = np.linspace(-dn_(c, m_), up_(c, m_), S(14, 7)); e = np.array([-.011, -.008, .008, .011])[:, None]; o = np.array([0, .022, .022, 0])[:, None]; put('body', 'titanium', grid(hull(c + e, turned_(v, c), deep(c) - o)), off=hull(np.full((4, 1), c), turned_(v, c), deep(c) + .2))
for x0, x1 in ((6.02, 7.05),):       # A line of rooms above the window.
    t = np.linspace(x0, x1, 40); [windows(t, np.pi - shift(t) if m_ else shift(t), up_(t, m_), -1 if m_ else 1, .175) for m_ in (0, 1)]
print('beacons', np.round(hull(6.2, np.array([-.62, np.pi + .62]), -.01), 3).tolist())

for part, (a, b) in boxes.items(): print(part, np.round(a, 2), np.round(b, 2))
# The turning parts must clear the still ones, whatever the angle: compare distances from the axis, slice by slice, all along the ship.
def spread(parts, n=12):
    """Distances from the axis over every triangle, not only at its corners."""
    X, R = [], []
    for i, m in enumerate(meshes):
        if m['part'] not in parts: continue
        P, T_ = blob[4 * i], blob[4 * i + 3]; w = np.array([(a, b, n - a - b) for a in range(n + 1) for b in range(n + 1 - a)]) / n; Q = np.einsum('kc,tcd->tkd', w, P[T_]).reshape(-1, 3); X.append(-Q[:, 2]); R.append(np.hypot(Q[:, 0], Q[:, 1]))
    return np.concatenate(X), np.concatenate(R)
(xs, rs), (xt, rt) = spread(('body', 'nesta', 'nestb', 'nestc'), 6), spread(('blade', 'rotor'), 6); tight = 99
for x0 in np.arange(-5.2, 5.2, .04):
    a, b = rs[(xs >= x0) & (xs < x0 + .04)], rt[(xt >= x0) & (xt < x0 + .04)]
    if len(a) and len(b): 
        if abs(abs(x0 + .02) - 3.1) < .33: a = a[a < .70]                               # inside the ring: its clearance from the hub
        tight = min(tight, b.min() - a.max()); assert b.min() > a.max() + .015, (x0, a.max(), b.min())
side = np.abs(np.abs(xs[rs > .70]) - 3.1).min() - np.abs(np.abs(xt[rt < 1.]) - 3.1).max(); assert side > .01, side     # along the ship, the ring runs between two fixed collars
print(f'x clearance between turning and still parts: at least {tight:.3f} at every angle')
json.dump(dict(meshes=meshes), open(os.path.join(out, f'{name}.json'), 'w')); open(os.path.join(out, f'{name}.bin'), 'wb').write(b''.join(a.tobytes() for a in blob)); by = {}; [by.__setitem__(k, by.get(k, 0) + m['triangles']) for m in meshes for k in (m['part'], m['part'] + '/' + m['material'])]; print(sorted(by.items(), key=lambda v: -v[1])[:16]); print(name, sum(m['triangles'] for m in meshes), 'triangles')
