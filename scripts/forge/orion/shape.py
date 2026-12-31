# Orion class: the one curve everything else hangs from. Axis along x, stern at -x, bow at +x, as in the validated prototype.
import numpy as np
TWIST, HALF, REACH = 1.96, 5., 10.                      # 112 degrees of twist over a blade ten units long
radius = lambda t: 3.57 + .72 * np.sin(np.pi * np.clip(t, 0, 1)) ** .75
theta = lambda t: TWIST * (np.asarray(t, float) - .5)
def fold(q, n): q = np.clip(q, 0, 1); return (1 - (1 - q) ** n) ** (1 / n)
def ends(t): return np.minimum(t, 1 - t) * REACH        # distance to the nearer cut end
half_width = lambda t: (.262 + .032 * np.sin(np.pi * t)) * radius(t) * (.90 + .10 * fold(ends(t) / .42, 2.4))
half_depth = lambda t: .255 * (.62 + .38 * fold(ends(t) / .30, 2.2))
def at(t, w, d):
    """A point of the first blade: t along, w across (length on the arc), d outwards from its middle surface."""
    t, w, d = np.broadcast_arrays(np.asarray(t, float), np.asarray(w, float), np.asarray(d, float)); r = radius(t); a = theta(t) + w / r; R = r + d
    return np.stack([-HALF + REACH * t, R * np.cos(a), R * np.sin(a)], -1)
# The skin laid flat: s runs along the blade, p squarely across it. Panels and lettering are drawn there, so they are never skewed.
TS = np.linspace(0, 1, 2001); CS = at(TS, 0, 0); SS = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(CS, axis=0), axis=1))]); LENGTH = SS[-1]
run = lambda t: np.interp(t, TS, SS)
def lean(t): slope = TWIST * radius(t) / REACH; k = np.sqrt(1 + slope ** 2); return 1 / k, slope / k
def flat(t, w): c, s = lean(t); return run(t) + w * s, w * c
def unflat(s, p):
    """From the flat drawing back to (t, w)."""
    t0 = np.interp(s, SS, TS); c, k = lean(t0); t = np.clip(t0 - p * k / REACH, 0, 1); a = theta(t0) + p * c / radius(t0); return t, (a - theta(t)) * radius(t)
def ship(P): return np.stack([-P[..., 1], P[..., 2], -P[..., 0]], -1)   # to the site's axes: bow at -z, without mirroring
