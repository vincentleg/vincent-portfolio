# Orion class: the still body, one flowing skin from the bridge to the drive. Its section swells, thins and turns along the way.
# The skin is made of long ribbons. Where two ribbons part they leave a lens: an opening on the works inside, or a glazed gallery.
from parts import *
_X = np.linspace(-9., 9., 3601)
def flow(knots, soft=.20):
    """A smooth curve through a few heights along the ship."""
    y = np.interp(_X, *np.array(knots, float).T); k = np.exp(-.5 * (np.arange(-400, 401) * .005 / soft) ** 2); y = np.convolve(np.pad(y, 400, 'edge'), k / k.sum(), 'valid'); return lambda x: np.interp(x, _X, y)
step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
BEARINGS, NOSE, STERN = (-3.1, 3.1), 7.95, -8.50
neck = [(-3.9, .90), (-2.35, .90)], [(2.35, .90), (3.8, .90)]
aft = [(-9, 1.56), (-8.45, 1.62), (-7.9, 1.80), (-7.1, 1.86), (-6.3, 1.56), (-5.5, 1.04), (-4.8, .68), (-4.35, .66)]
wide = flow(aft + neck[0] + [(-1.7, .70), (-1.0, .58), (-.2, .60), (.6, .92), (1.35, 1.20), (1.9, 1.08)] + neck[1] + [(4.35, .62), (4.8, .58), (5.4, .78), (6.1, .98), (6.8, 1.04), (9, 1.02)])
high = flow(aft[:-1] + [(-4.35, .74)] + neck[0] + [(-1.7, 1.06), (-1.0, .98), (-.2, .62), (.6, .56), (1.35, .64), (1.9, .80)] + neck[1] + [(4.35, .74), (4.8, .70), (5.4, .66), (6.1, .68), (6.8, .60), (9, .54)])
belly = flow([(4.4, 1), (5.6, .80), (9, .74)]); turn = flow([(-2.6, -1.0), (2.6, 1.0), (2.9, 0), (9, 0)], .04); turn_ = lambda x: np.where(np.abs(x) < 2.75, np.interp(x, [-2.7, 2.7], [-1.05, 1.05]), 0.)
side = flow([(-2.4, 0), (-1.2, .10), (.9, -.10), (2.3, 0)]); lift = flow([(-2.4, 0), (-1., -.05), (1., .06), (2.3, 0), (4.2, 0), (6., .04), (9, -.16)]); square = flow([(-3.6, 1), (-1.5, .90), (1.5, .86), (2.6, 1), (3.8, 1), (6, .86), (9, .84)])
shut = lambda x: (1 - np.clip((x - 6.0) / (NOSE - 6.0), 0, 1) ** 2.35) ** (1 / 1.95)
PETALS = 5; swirl = lambda x: .30 + .26 * (x + 3.5); puff = lambda x: .055 * step((-4.6 - x) / 1.4) * step((x + 8.45) / .9)
def _skin(x, a):
    x, a = np.broadcast_arrays(np.asarray(x, float), np.asarray(a, float)); c, s, e, k = np.cos(a), np.sin(a), square(x), shut(x); swell = 1 - puff(x) * np.cos(PETALS * (a - swirl(x)))
    full = lambda v: v * (v * v + .012) ** ((e - 1) / 2); y = full(c) * wide(x) * k * swell; z = full(s) * high(x) * k * swell * np.where(s < 0, belly(x), 1); f = turn_(x); C, S = np.cos(f), np.sin(f)
    return np.stack([x + .42 * step((x - 5.8) / 1.9) * z, side(x) + y * C - z * S, lift(x) + y * S + z * C], -1)     # the bow leans forward: the brow shades the glass
def skin(x, a, drop=0.):
    """A point of the hull: x along the ship, a round it, drop below the surface."""
    x, a, drop = np.broadcast_arrays(np.asarray(x, float), np.asarray(a, float), np.asarray(drop, float)); x = np.minimum(x, NOSE - 4e-4); h = 1e-3; P = _skin(x, a); n = np.cross(_skin(x, a + h) - _skin(x, a - h), _skin(np.minimum(x + h, NOSE - 1e-4), a) - _skin(x - h, a)); n = unit(n)
    axis = P - np.stack([x, side(x), lift(x)], -1); n = np.where(((n * axis).sum(-1) < 0)[..., None], -n, n); return P - n * drop[..., None]
def stretch(x, a): h = 1e-3; return np.linalg.norm(_skin(x, a + h) - _skin(x, a - h), axis=-1) / (2 * h)   # length of one radian, here
def lens(x, x0, x1, skew=1., power=1.35): s = np.clip((x - x0) / (x1 - x0), 0, 1); return np.sin(np.pi * s ** skew) ** power
def stations(x0, x1, n, marks=()):
    """Stations along the ship, closer together near the tips of the openings."""
    t = np.linspace(x0, x1, n); near = [np.clip(m + np.array([-.12, -.05, -.02, 0, .02, .05, .12]), x0, x1) for m in marks]; t = np.unique(np.round(np.concatenate([t, *near]), 4)); return t[np.concatenate([[True], np.diff(t) > 6e-3])]
def cell(theta, inside, far=2., n=400):
    """How far a ray runs from the middle of a cell before it leaves it."""
    r = np.linspace(0, far, n)[None]; ok = inside(r * np.cos(theta)[:, None], r * np.sin(theta)[:, None]); return r[0][np.argmin(ok, 1) - 1]
