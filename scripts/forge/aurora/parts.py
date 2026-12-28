# Aurora class: small solid parts, written as plain grids.
import numpy as np
from form import *
def grid(rows, closed=False, flip=False):
    """rows: (n, m, 3) points. Returns points, triangles, and uv in 0..1."""
    R = np.asarray(rows, float); n, m = R.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); a = (i * m + j).ravel(); b, c, d = a + 1, a + m, a + m + 1; T = np.concatenate([np.stack([a, b, c], 1), np.stack([b, d, c], 1)]); T = T[:, ::-1] if flip else T
    U, V = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); return R.reshape(-1, 3), T, np.stack([V.ravel(), U.ravel()], 1)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def tube(path, r, around=6, ends=True):
    """A pipe along a path; r may vary."""
    p = np.asarray(path, float); r = np.broadcast_to(r, len(p)); t = unit(np.gradient(p, axis=0)); up = np.where(np.abs(t[:, 1:2]) > .9, [[1., 0, 0]], [[0, 1., 0]]); s = unit(np.cross(t, up)); n = np.cross(s, t); a = np.linspace(0, 2 * np.pi, around + 1); rows = p[:, None] + (s[:, None] * np.cos(a)[None, :, None] + n[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]
    if ends: rows = np.concatenate([np.repeat(p[:1, None], around + 1, 1), rows, np.repeat(p[-1:, None], around + 1, 1)])
    return grid(rows, flip=True)
def outline(a, w, h, n=2.6, lobes=0, depth=0., turn=0.):
    c, s = np.cos(a), np.sin(a); k = (1 + depth * np.cos(lobes * a + turn)); return np.sign(c) * np.abs(c) ** (2 / n) * w * k, np.sign(s) * np.abs(s) ** (2 / n) * h * k
def hoop(w, h, z, radial, axial, around=96, section=6, n=2.6, lobes=0, depth=0., turn=0., cy=.02):
    """A closed frame of the shape of the drive: never a plain ring."""
    a = np.linspace(0, 2 * np.pi, around + 1); x, y = outline(a, w, h, n, lobes, depth, turn); b = np.linspace(0, 2 * np.pi, section + 1); rows = np.stack([np.stack([x * (1 + radial / w * np.cos(k)), y * (1 + radial / h * np.cos(k)) + cy, np.full_like(a, z + axial * np.sin(k))], 1) for k in b]); return grid(rows)
def shell(w, h, z0, z1, k0=1., k1=1., around=72, along=2, n=2.6, lobes=0, depth=0., cy=.02):
    a = np.linspace(0, 2 * np.pi, around + 1); rows = []
    for t in np.linspace(0, 1, along + 1): k = k0 + (k1 - k0) * t; x, y = outline(a, w * k, h * k, n, lobes, depth); rows.append(np.stack([x, y + cy, np.full_like(a, z0 + (z1 - z0) * t)], 1))
    return grid(rows)
def block(c, X, Y, Z, size, bevel=.25):
    """A chamfered block: centre, axes, half sizes."""
    c, X, Y, Z = (np.asarray(v, float) for v in (c, X, Y, Z)); w, h, l = size; k = min(w, h, l) * bevel; rows = []
    prof = [(w, -h), (w, h - k), (w - k, h), (-w + k, h), (-w, h - k), (-w, -h), (w, -h)]; ring = lambda z, q: np.array([c + X * (u * q) + Y * (v if v < 0 else v - (1 - q) * h) + Z * z for u, v in prof]); rows = np.stack([np.repeat((c - Z * l)[None], 7, 0), ring(-l, .86), ring(-l + k, 1), ring(l - k, 1), ring(l, .86), np.repeat((c + Z * l)[None], 7, 0)]); return grid(rows)
def on(S, z, th, lift=0.):
    """Point and normal on a strake at angle th (0 = outer edge, pi/2 = top)."""
    z, th = np.broadcast_arrays(np.asarray(z, float), np.asarray(th, float)); cx, cy, w, h, roll, n = S.curve(z); c, s = np.cos(th), np.sin(th); u, v = np.sign(c) * np.abs(c) ** (2 / n) * w, np.sign(s) * np.abs(s) ** (2 / n) * h; nu, nv = np.sign(c) * np.abs(c) ** (2 - 2 / n) / w, np.sign(s) * np.abs(s) ** (2 - 2 / n) / h; l = np.hypot(nu, nv); nu, nv = nu / l, nv / l
    C, R = np.cos(roll), np.sin(roll); u, v = u + nu * lift, v + nv * lift; return np.stack([cx + u * C - v * R, cy + u * R + v * C, z], -1), np.stack([nu * C - nv * R, nu * R + nv * C, np.zeros_like(z)], -1)
