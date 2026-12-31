# Orion class: small solid parts, written as plain grids. Every function returns points, triangles, uv.
import numpy as np
TAU = 2 * np.pi
def grid(R, flip=False, uv=None):
    R = np.asarray(R, float); n, m = R.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); a = (i * m + j).ravel(); b, c, d = a + 1, a + m, a + m + 1
    T = np.concatenate([np.stack([a, b, c], 1), np.stack([b, d, c], 1)]); T = T[:, ::-1] if flip else T
    if uv is None: U, V = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); uv = np.stack([V, U], -1)
    return R.reshape(-1, 3), T, np.asarray(uv, float).reshape(-1, 2)
def join(*all):
    P, T, U, n = [], [], [], 0
    for p, t, u in all: P.append(p); T.append(t + n); U.append(u); n += len(p)
    return np.concatenate(P), np.concatenate(T), np.concatenate(U)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ring(x, r, a): return np.stack([np.broadcast_to(x, np.broadcast(r, a).shape), r * np.cos(a), r * np.sin(a)], -1)
def lathe(profile, around=64):
    """A solid turned about the axis: profile is [(x, r), ...] from bow to stern, seen with the outside up."""
    p = np.asarray(profile, float); a = np.linspace(0, TAU, around + 1); rows = np.stack([ring(x, r, a) for x, r in p]); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    U = np.broadcast_to(a[None] * p[:, 1].max(), rows.shape[:2]); V = np.broadcast_to(s[:, None], rows.shape[:2]); return grid(rows, uv=np.stack([U, V], -1))
def drum(x0, x1, r, bore=0., bevel=.03, around=64):
    """A turned ring with broken edges, from x0 (stern) to x1 (bow)."""
    b = min(bevel, (x1 - x0) * .3); return lathe([(x1, bore), (x1, r - b), (x1 - b, r), (x0 + b, r), (x0, r - b), (x0, bore)], around)
def shell(x0, x1, a0, a1, r0, r1, bevel=.02, steps=4):
    """A plate of armour curved round the axis, standing from r0 to r1, with bevelled edges."""
    a = np.linspace(a0, a1, steps + 1); c = bevel / max(r1, .1); top = np.linspace(a0 + c, a1 - c, steps + 1)
    face = grid(np.stack([ring(x1 - bevel, r1, top), ring(x0 + bevel, r1, top)]), uv=np.stack([np.stack([top * r1, np.full_like(top, v)], -1) for v in (0, x1 - x0)]))
    loop = lambda b, r, A: np.concatenate([ring(x1 - b, r, A), ring(x0 + b, r, A[::-1])]); outer, crest = loop(0, r1 - bevel, a), loop(bevel, r1, top); foot = loop(0, r0, a); close = lambda L: np.concatenate([L, L[:1]])
    return join(face, grid(np.stack([close(crest), close(outer), close(foot)]), flip=True))
def tube(path, r, around=6, wave=None):
    p = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(p)); t = unit(np.gradient(p, axis=0)); up = np.where(np.abs(t[:, 1:2]) > .9, [[0, 0, 1.]], [[0, 1., 0]]); s = unit(np.cross(t, up)); n = np.cross(s, t); a = np.linspace(0, TAU, around + 1)
    rows = p[:, None] + (s[:, None] * np.cos(a)[None, :, None] + n[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]; g = grid(rows, flip=True)
    if wave: g[2][:, 1] *= wave
    return g
def quads(C):
    """Loose four-cornered faces: C is (n, 4, 3)."""
    C = np.asarray(C, float); n = len(C); k = np.arange(n)[:, None] * 4; return C.reshape(-1, 3), np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]), np.tile([[0, 0], [1, 0], [1, 1], [0, 1.]], (n, 1))
def turned(g, k, n): c, s = np.cos(TAU * k / n), np.sin(TAU * k / n); P = g[0]; return np.stack([P[:, 0], P[:, 1] * c - P[:, 2] * s, P[:, 1] * s + P[:, 2] * c], 1), g[1], g[2]
def around(g, n): return join(*[turned(g, k, n) for k in range(n)])
