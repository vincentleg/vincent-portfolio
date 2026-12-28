# Aurora class: what each part of the hull is made of. Every zone is a signed distance on the surface: positive inside.
from form import *
ALL = NAMES + ['sinew']
def near(z, stops, half):
    """Clear of every joint. One in three is a structural break that bares the frame; the others are hairlines."""
    return np.min([np.abs(z - s) - (half * 1.0 if i % 3 == 1 else half * .28) for i, s in enumerate(stops)], 0)
def frame(x, y, z, S): u, v, w, h, n = S.local(np.abs(x), y, z); return u / w, v / h, w, h
def survey(P):
    """Owner of each point and how far it is from the next body: plates stop short of every junction and leave the sinew bare."""
    x, y, z = P.T; f, d, s, slot, top = field(x, y, z, True); D = np.stack([d[n] for n in NAMES] + [s]); o = np.sort(D, 0); return D.argmin(0), o[1] - o[0], slot, top
SEAMS = dict(lance=[-4.5, -3.75, -3.0, -2.25, -1.45, -.65, .15, .8, 1.45, 2.1], terrace=[-3.1, -2.6, -2.1, -1.6, -1.1, -.6], upper=[-2.0, -1.15, -.3, .55, 1.4, 2.2, 2.95, 3.6, 4.15], lower=[-.9, -.1, .7, 1.5, 2.3, 3.0, 3.65], crest=[.35, .85, 1.35, 1.85, 2.4, 2.95, 3.45], shroud=[2.95, 3.32, 3.72, 4.1])
def zones(P):
    x, y, z = P.T; own, gap, slot, top = survey(P); plate, glazed, smoked = (np.full(len(P), -1.) for _ in range(3)); eye = void(np.abs(x), y, z)
    for i, name in enumerate(NAMES):
        m = own == i
        if not m.any(): continue
        X, Y, Z = x[m], y[m], z[m]; a, b, w, h = frame(X, Y, Z, BODIES[name]); A = np.abs(a); lag = lambda k: near(Z - k * A, SEAMS[name], .011)
        if name == 'lance':
            upper, keel = np.minimum((b - .20) * h, lag(.30)), np.minimum((-.26 - b) * h, np.minimum(lag(-.22), (A - .09) * w)); p = np.maximum(upper, keel); g = np.minimum(np.minimum((.15 - b) * h, (b + .16) * h), np.minimum(Z + 4.35, -.35 - Z)); q = np.full_like(p, -1); p = np.where(Z < -4.62, .05, p)
        elif name == 'terrace': p = np.minimum(np.maximum((b - .62) * h, Z + 1.0), lag(.24)); g = np.minimum(np.minimum((b + .25) * h, (.54 - b) * h), np.minimum(-1.12 - Z, Z + 3.55)); q = np.full_like(p, -1); 
        elif name == 'dome': p = np.maximum((.035 - A) * w, Z + 1.28); p = np.maximum(p, .0065 - (np.abs((Z + .16 * A + 5) % .19 - .095))); q = np.minimum(b * h + .03, -1.30 - Z); g = np.full_like(p, -1); p = np.minimum(p, np.minimum(Z + 2.72, b * h + .02))
        elif name == 'chin': p = np.minimum(np.maximum(Z + 2.05, (.10 - A) * w), np.abs(Z + 1.5) - .01); p = np.minimum(p, (-.05 - b) * h); q = np.minimum((-.12 - b) * h, np.minimum(-2.08 - Z, Z + 3.65)); g = np.full_like(p, -1)
        elif name in ('upper', 'lower'):
            out = b if name == 'upper' else -b; lo, hi = (-1.75, 3.55) if name == 'upper' else (-.75, 3.3); p = np.minimum((out + .30) * h, lag(.26 if name == 'upper' else .2)); walk = np.minimum(np.minimum((.085 - np.abs(a - .30)) * w, out * h), np.minimum(Z - lo, hi - Z)); p = np.minimum(p, -walk - .008)
            inner = np.minimum(np.minimum((.34 - np.abs(a - .05)) * w, (-out - .3) * h), np.minimum(Z - lo - .5, hi - .5 - Z)); inner = np.minimum(inner, np.abs((Z + 10) % .44 - .22) - .022); g = np.maximum(walk, inner); g = np.minimum(g, np.where(out > 0, lag(.26 if name == 'upper' else .2) + .002, 9)); q = np.full_like(p, -1)
        elif name == 'crest': p = np.minimum(np.minimum(lag(-.0), near(Z - .5 * b, SEAMS[name], .011)), (.80 - np.abs(b)) * h); g = q = np.full_like(p, -1)
        elif name == 'shroud': out = SHROUD(np.abs(X), Y, Z); p = np.minimum(np.maximum(out + .016, -out - .046), near(Z + .10 * np.cos(4 * np.arctan2(Y / .55, X / .8)), SEAMS[name], .013)); p = np.minimum(p, np.minimum(slot[m] - .035, np.maximum(top[m] - .035, .02 - np.abs(Y)))); g = q = np.full_like(p, -1)
        plate[m], glazed[m], smoked[m] = p, g, q
    edge = np.minimum((gap - .035) * .8, eye - .045); return np.minimum(plate, edge), np.minimum(np.minimum(glazed, edge + .01), -plate - .004), np.minimum(np.minimum(smoked, edge + .012), -plate - .002)
def slant(name, X, Y, a, b, A):
    """How far each joint leans aft: chevrons on the hull, waves on the shroud."""
    return dict(lance=np.where(b > 0, -.30, .22) * A, terrace=-.24 * A, upper=-.26 * A, lower=-.2 * A, crest=-.5 * b, shroud=.10 * np.cos(4 * np.arctan2(Y / .55, X / .8)), dome=0 * A, chin=0 * A)[name]
def scales(P, own):
    """Which scale of the carapace a point belongs to, along its body."""
    x, y, z = P.T; r = np.zeros(len(P), int)
    for i, name in enumerate(NAMES):
        m = own == i
        if m.any(): a, b, w, h = frame(x[m], y[m], z[m], BODIES[name]); r[m] = np.searchsorted(SEAMS.get(name, []), z[m] + slant(name, x[m], y[m], a, b, np.abs(a)))
    return r
def folds(P, k):
    """Signed distance to the nearest joint: 0 across the hull, 1 along it. Cutting here first keeps every joint one clean line."""
    x, y, z = P.T; own = survey(P)[0]; r = np.full(len(P), 1.)
    for i, name in enumerate(NAMES):
        m = own == i
        if not m.any(): continue
        X, Y, Z = x[m], y[m], z[m]; a, b, w, h = frame(X, Y, Z, BODIES[name]); A = np.abs(a); signed = lambda v, stops: v - np.array(stops)[np.abs(v[:, None] - np.array(stops)[None]).argmin(1)]
        if k == 0: lag = slant(name, X, Y, a, b, A); v = signed(Z + lag, SEAMS[name]) if name in SEAMS else ((Z + .16 * A + 5) % .19 - .095 if name == 'dome' else Z + 1.5)
        else: v = dict(upper=(a - .30) * w, lower=(a - .30) * w).get(name, np.full(len(X), 1.))
        r[m] = v
    return r
def chart(P, T, tile):
    """Texture coordinates that follow the flow of each body: along it, and around it."""
    own = survey(P[T].mean(1))[0]; x, y, z = (P[T][..., i] for i in range(3)); u, v = z / tile, np.zeros(z.shape)
    for i, name in enumerate(NAMES):
        m = own == i
        if not m.any(): continue
        a, b, w, h = frame(x[m], y[m], z[m], BODIES[name]); th = np.arctan2(b, a) / (2 * np.pi); th += np.round(th[:, :1] - th); around = max(1, round(np.median(4 * np.hypot(w, h)) * 1.05 / tile)); v[m] = th * around
    m = own == len(NAMES); v[m] = (np.abs(x[m]) + y[m] * .7) / tile; return np.stack([v, u], -1), own
