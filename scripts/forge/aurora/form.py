# Aurora class: the form. One continuous body described by blended volumes, so every junction is a real fillet.
# Ten units long, about 60 m to the unit; the bow points to -Z, +Y is up. Everything is written for x >= 0 and mirrored.
import numpy as np

def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

class Curve:
    """Cubic through uneven stops: rows of (z, values...)."""
    def __init__(self, rows):
        r = np.array(rows, float); self.z, self.v = r[:, 0], r[:, 1:]; dz = np.diff(self.z)[:, None]; s = np.diff(self.v, axis=0) / dz
        m = np.empty_like(self.v); m[0], m[-1] = s[0], s[-1]; m[1:-1] = (s[:-1] * dz[1:] + s[1:] * dz[:-1]) / (dz[1:] + dz[:-1]); self.m = m
    def __call__(self, z):
        z = np.clip(z, self.z[0], self.z[-1]); i = np.clip(np.searchsorted(self.z, z, 'right') - 1, 0, len(self.z) - 2); h = self.z[i + 1] - self.z[i]; t = (z - self.z[i]) / h
        t2, t3 = t * t, t * t * t; f = lambda k: (2 * t3 - 3 * t2 + 1) * self.v[i, k] + (t3 - 2 * t2 + t) * h * self.m[i, k] + (3 * t2 - 2 * t3) * self.v[i + 1, k] + (t3 - t2) * h * self.m[i + 1, k]
        return [f(k) for k in range(self.v.shape[1])]

class Strake:
    """A body swept along z: centre, half width, half height, roll, squareness. a and b are its own normalised axes."""
    def __init__(self, rows): self.curve = Curve(rows); self.lo, self.hi = rows[0][0], rows[-1][0]
    def local(self, x, y, z):
        cx, cy, w, h, roll, n = self.curve(z); c, s = np.cos(roll), np.sin(roll); dx, dy = x - cx, y - cy; return dx * c + dy * s, dy * c - dx * s, w, h, n
    def __call__(self, x, y, z):
        u, v, w, h, n = self.local(x, y, z); a, b = np.abs(u / w) + 1e-6, np.abs(v / h) + 1e-6; an, bn = a ** (n - 1), b ** (n - 1); q = (a * an + b * bn) ** (1 / n)
        d = (q - 1) / (q ** (1 - n) * np.sqrt((an / w) ** 2 + (bn / h) ** 2)); d = np.maximum(d, -np.minimum(w, h)); out = np.maximum(np.maximum(self.lo - z, z - self.hi), 0); return np.where(out > 0, np.sqrt(np.maximum(d, 0) ** 2 + out ** 2), d)

def cord(points, x, y, z, lateral=1.):
    """A tapered sinew through points (x, y, z, radius). lateral < 1 flattens it across the flow."""
    d = np.full(np.broadcast(x, y, z).shape, 1e9, np.float32); P = Curve([(i, *p) for i, p in enumerate(points)]); t = np.linspace(0, len(points) - 1, (len(points) - 1) * 5 + 1); Q = np.stack(P(t), 1)
    for p, q in zip(Q[:-1], Q[1:]):
        e = q[:3] - p[:3]; k = np.clip(((x - p[0]) * e[0] + (y - p[1]) * e[1] + (z - p[2]) * e[2]) / (e @ e), 0, 1); d = np.minimum(d, np.sqrt((x - p[0] - k * e[0]) ** 2 + (y - p[1] - k * e[1]) ** 2 + ((z - p[2] - k * e[2]) * lateral) ** 2) - (p[3] + (q[3] - p[3]) * k))
    return d

# ---- Bodies: z, x, y, half width, half height, roll, squareness ------------------------------------------------------
LANCE = Strake([(-5.05, 0, -.10, .02, .014, 0, 2), (-4.7, 0, -.085, .085, .036, 0, 2), (-4.1, 0, -.05, .22, .082, 0, 2.1), (-3.3, 0, 0, .42, .15, 0, 2.2), (-2.4, 0, .04, .56, .215, 0, 2.3), (-1.4, 0, .05, .50, .25, 0, 2.3), (-.4, 0, .03, .36, .25, 0, 2.3), (.7, 0, .0, .31, .27, 0, 2.4), (1.7, 0, 0, .34, .27, 0, 2.3), (2.6, 0, 0, .36, .25, 0, 2.2), (3.3, 0, 0, .24, .17, 0, 2), (3.9, 0, 0, .05, .04, 0, 2)])
TERRACE = Strake([(-3.75, 0, .10, .06, .02, 0, 2.2), (-3.2, 0, .185, .23, .085, 0, 2.3), (-2.5, 0, .285, .34, .14, 0, 2.5), (-1.7, 0, .335, .34, .16, 0, 2.5), (-.9, 0, .30, .24, .14, 0, 2.3), (-.1, 0, .22, .10, .06, 0, 2)])
DOME = Strake([(-2.85, 0, .37, .04, .02, 0, 2), (-2.4, 0, .46, .15, .078, 0, 2.3), (-1.85, 0, .525, .19, .105, 0, 2.3), (-1.3, 0, .52, .15, .09, 0, 2.2), (-.6, 0, .43, .05, .035, 0, 2)])
CHIN = Strake([(-3.9, 0, -.12, .05, .02, 0, 2), (-3.2, 0, -.165, .20, .07, 0, 2.2), (-2.3, 0, -.19, .29, .12, 0, 2.3), (-1.4, 0, -.18, .22, .12, 0, 2.2), (-.6, 0, -.14, .08, .06, 0, 2)])
UPPER = Strake([(-3.0, .22, .05, .08, 0.057, 0, 2.2), (-2.2, .60, .13, .22, 0.097, -.10, 2.4), (-1.2, 1.12, .32, .33, 0.116, -.36, 2.6), (.1, 1.56, .60, .38, 0.131, -.72, 2.6), (1.4, 1.56, .80, .37, 0.135, -.95, 2.6), (2.6, 1.17, .80, .35, 0.139, -.90, 2.6), (3.6, .84, .64, .30, 0.135, -.74, 2.5), (4.4, .74, .55, .17, 0.085, -.66, 2.3), (4.95, .73, .53, .03, 0.021, -.6, 2)])
LOWER = Strake([(-1.9, .20, -.10, .08, 0.069, .1, 2.2), (-1.0, .50, -.34, .22, 0.103, .5, 2.4), (.2, .86, -.70, .30, 0.121, .78, 2.6), (1.5, .95, -.90, .33, 0.127, .86, 2.6), (2.7, .76, -.78, .31, 0.127, .80, 2.6), (3.6, .60, -.56, .27, 0.124, .70, 2.5), (4.35, .56, -.47, .13, 0.062, .62, 2.3), (4.75, .56, -.46, .03, 0.021, .6, 2)])
CREST = Strake([(-.55, 0, .20, .04, .05, 0, 2), (.2, 0, .33, .062, .10, 0, 2.2), (1.1, 0, .66, .07, .125, 0, 2.3), (2.1, 0, 1.06, .072, .135, 0, 2.3), (3.1, 0, 1.33, .06, .12, 0, 2.2), (4.0, 0, 1.45, .03, .06, 0, 2), (4.5, 0, 1.47, .012, .015, 0, 2)])
SHROUD = Strake([(2.35, 0, -.02, .60, .40, 0, 2.6), (3.0, 0, 0, .74, .50, 0, 2.6), (3.8, 0, .02, .82, .56, 0, 2.6), (4.9, 0, .03, .80, .55, 0, 2.6)])
BODIES = dict(lance=LANCE, terrace=TERRACE, dome=DOME, chin=CHIN, upper=UPPER, lower=LOWER, crest=CREST, shroud=SHROUD); NAMES = list(BODIES)
SINEWS = [[(.22, .06, -.75, .070), (.62, .14, -.35, .049), (1.08, .36, -.05, .046), (1.42, .55, .05, .077)], [(.24, .08, 1.35, .090), (.62, .20, 1.72, .054), (1.02, .48, 1.98, .051), (1.30, .74, 2.05, .083)],
    [(.20, -.10, -.10, .077), (.42, -.26, .25, .051), (.68, -.50, .55, .049), (.84, -.68, .68, .077)], [(.22, -.12, 1.75, .083), (.40, -.32, 2.1, .054), (.62, -.58, 2.4, .051), (.74, -.74, 2.5, .077)],
    [(0, 1.02, 2.0, .077), (.42, 1.10, 2.22, .046), (.84, 1.02, 2.42, .046), (1.10, .88, 2.5, .074)]]

def void(x, y, z):
    """The opening through the neck: a long eye, seen right through from either side."""
    return (np.sqrt(((z - .62) / .74) ** 2 + ((y - .01) / .135) ** 2) - 1) * .12
def shroud_wall(x, y, z):
    outer = SHROUD(x, y, z); wall = np.abs(outer + .028) - .034; th = np.arctan2(y / .55, x / .8)
    wall = smax(wall, 2.62 + .16 * np.cos(4 * th) - z, .05); wall = smax(wall, z - (4.42 + .24 * np.cos(4 * th + np.pi)), .04)
    slot = (np.sqrt(((z - 3.52) / .46) ** 2 + (y / .19) ** 2) - 1) * .16; top = (np.sqrt(((z - 3.5) / .4) ** 2 + (x / .3) ** 2) - 1) * .2 ; return smax(smax(wall, -slot, .03), -np.maximum(top, .02 - np.abs(y)), .03), slot, top
def parts(x, y, z):
    x = np.abs(x); d = {n: b(x, y, z) for n, b in BODIES.items() if n != 'shroud'}; d['shroud'], slot, top = shroud_wall(x, y, z); return d, slot, top
def field(x, y, z, full=False):
    """Distance to the hull, negative inside."""
    ax = np.abs(x); d, slot, top = parts(x, y, z); f = smin(d['lance'], d['terrace'], .035); f = smin(f, d['dome'], .03); f = smin(f, d['chin'], .05); f = smin(f, d['upper'], .16); f = smin(f, d['lower'], .14); f = smin(f, d['crest'], .12)
    f = smin(f, d['shroud'], .10); s = np.full(np.shape(f), 1e9)
    for c in SINEWS: s = np.minimum(s, cord(c, ax, y, z, .62))
    f = smin(f, s, .13); f = smax(f, -np.maximum(void(ax, y, z), ax - .6), .05); return (f, d, s, slot, top) if full else f
def gradient(x, y, z, e=.004):
    g = np.stack([field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], -1) / (2 * e); return g
