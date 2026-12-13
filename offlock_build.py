"""
OFFLOCK interactive GLB builder.

Models the OFFLOCK remote from the reference photos and writes OFFLOCK.glb
with separate, named, pivot-correct objects for web interaction (Three.js).

Units: millimetres while modelling, exported in metres (glTF standard).
Axes:  +Y up, +Z = front (screen side), +X = right (volume dial side).

Run:  python3 offlock_build.py <logo.png> <out.glb>
Edit the PARAMETERS block to change proportions.
"""
import sys, json, struct, io, math
import numpy as np
from PIL import Image

# ----------------------------------------------------------------- PARAMETERS
W, H, T = 73.0, 115.0, 24.0        # body width / height / thickness (mm)
RC = 12.0                          # top corner radius (front outline)
RF = 4.0                           # front/back edge fillet radius
MARGIN = 5.5                       # bezel side margin == bezel top margin
BEZ_W, BEZ_H, BEZ_R = W - 2 * MARGIN, 54.0, 5.0
BEZ_RAISE, BEZ_FILLET = 0.7, 0.5   # bezel stands 0.7mm proud of the body
DISP_BORDER, DISP_R = 2.4, 2.6     # black glass border around the display
DISP_RECESS = 0.15                 # display sits 0.15mm under bezel glass
DPAD_GAP_BELOW_BEZEL = 24.0        # bezel bottom -> d-pad centre
RING_RI, RING_RO, RING_H = 12.6, 19.5, 2.6
SEL_R, SEL_H = 11.6, 3.0
PRESS_DEPTH = 0.6                  # button press travel (mm)
DIAL_R, DIAL_PROTRUDE, DIAL_T = 14.5, 5.0, 9.0
DIAL_Y_FROM_TOP = 33.0
DIAL_TEETH, DIAL_TOOTH_DEPTH = 44, 0.7
PWR_Y_FROM_TOP = 49.0              # power slider track centre
PWR_TRACK_L, PWR_TRACK_W = 25.7, 8.0
PWR_KNOB_R, PWR_KNOB_H = 3.4, 2.8
PWR_PLATE = 0.6                    # slider plate stands out of the wall
PWR_TRAVEL = 6.0                   # knob moves +-6mm: up = ON, down = OFF
LOGO_W = 36.0                      # logo badge width on the top face

# sRGB colours
C_CREAM = "#F1E4D3"; C_SEAM = "#D2C5B4"; C_HOLE = "#5E5246"
C_DPAD_SHADOW = "#1C3A2B"; C_TRACK = "#C4471C"; C_TRACK_RECESS = "#E2D3C0"
C_SLOT = "#3A302A"; C_USB_RIM = "#B9B5AF"; C_USB_IN = "#2A2623"
C_GREEN = "#2F6B4E"; C_ARROW = "#23543D"; C_ORANGE = "#E25A24"
C_BEZEL = "#141418"

MM = 0.001
TOP = H / 2
YC = -H / 2 + W / 2                       # centre of bottom semicircle
BEZ_CX, BEZ_CY = 0.0, TOP - MARGIN - BEZ_H / 2
DPAD_CX, DPAD_CY = 0.0, BEZ_CY - BEZ_H / 2 - DPAD_GAP_BELOW_BEZEL
FRONT = T / 2


def lin(hexc):
    c = np.array([int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# ----------------------------------------------------------------- mesh tools
class MB:
    def __init__(self):
        self.P, self.N, self.C, self.UV, self.I = [], [], [], [], []
        self.n = 0

    def verts(self, P, N, C=None, UV=None):
        P = np.asarray(P, float); N = np.asarray(N, float)
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        k = len(P); b = self.n
        self.P.append(P); self.N.append(N)
        if C is not None:
            C = np.asarray(C, float)
            self.C.append(np.tile(C, (k, 1)) if C.ndim == 1 else C)
        if UV is not None:
            self.UV.append(np.asarray(UV, float))
        self.n += k
        return b

    def tri(self, a, b, c):
        self.I.append((a, b, c))

    def strip(self, P0, N0, C0, P1, N1, C1, closed=True):
        a = self.verts(P0, N0, C0); b = self.verts(P1, N1, C1)
        k = len(P0); m = k if closed else k - 1
        for i in range(m):
            j = (i + 1) % k
            self.tri(a + i, a + j, b + j); self.tri(a + i, b + j, b + i)

    def fan(self, P, N, C=None, UV_fn=None):
        P = np.asarray(P, float); c = P.mean(0)
        allp = np.vstack([c, P]); alln = np.tile(N, (len(allp), 1))
        uv = UV_fn(allp) if UV_fn else None
        b = self.verts(allp, alln, C, uv)
        k = len(P)
        for i in range(k):
            self.tri(b, b + 1 + i, b + 1 + (i + 1) % k)

    def build(self, offset=(0, 0, 0)):
        P = np.vstack(self.P) - np.asarray(offset)
        N = np.vstack(self.N)
        I = np.array(self.I, dtype=np.int64)
        # remove degenerate tris, orient every tri with its vertex normals
        a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
        fn = np.cross(b - a, c - a)
        area = np.linalg.norm(fn, axis=1)
        keep = area > 1e-9
        I, fn = I[keep], fn[keep]
        vn = N[I[:, 0]] + N[I[:, 1]] + N[I[:, 2]]
        flip = (fn * vn).sum(1) < 0
        I[flip] = I[flip][:, [0, 2, 1]]
        out = {"P": P, "N": N, "I": I}
        if self.C: out["C"] = np.vstack(self.C)
        if self.UV: out["UV"] = np.vstack(self.UV)
        return out


def arc(cx, cy, r, a0, a1, n):
    t = np.radians(np.linspace(a0, a1, n))
    nrm = np.stack([np.cos(t), np.sin(t)], 1)
    return np.stack([cx + r * np.cos(t), cy + r * np.sin(t)], 1), nrm


def cat(*parts):
    return np.vstack([p[0] for p in parts]), np.vstack([p[1] for p in parts])


def d_shape(d):
    """Front outline of the body (flat top, round bottom) offset inward by d."""
    return cat(arc(W / 2 - RC, TOP - RC, RC - d, 90, 0, 14),
               arc(0, YC, W / 2 - d, 0, -180, 72),
               arc(-(W / 2 - RC), TOP - RC, RC - d, 180, 90, 14))


def rrect(cx, cy, hw, hh, r, d=0.0, n=10):
    return cat(arc(cx + hw - r, cy + hh - r, r - d, 90, 0, n),
               arc(cx + hw - r, cy - hh + r, r - d, 0, -90, n),
               arc(cx - hw + r, cy - hh + r, r - d, -90, -180, n),
               arc(cx - hw + r, cy + hh - r, r - d, 180, 90, n))


def stadium(L, Wd, n=16):
    r = Wd / 2; h = L / 2 - r
    return cat(arc(0, h, r, 0, 180, n), arc(0, -h, r, 180, 360, n))


def densify(p, step):
    out = []
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]
        k = max(1, int(np.ceil(np.linalg.norm(b - a) / step)))
        for t in np.arange(k) / k: out.append(a + (b - a) * t)
    return np.array(out)


def ring3(p2, z, n2=None, nz=0.0, nr=1.0):
    P = np.column_stack([p2, np.full(len(p2), z)])
    if n2 is None:
        N = np.tile([0, 0, np.sign(nz) or 1], (len(p2), 1))
    else:
        N = np.column_stack([n2 * nr, np.full(len(p2), nz)])
    return P, N


def profile_normals(pr):
    pr = np.asarray(pr, float); n = len(pr)
    t = np.zeros_like(pr)
    t[1:-1] = pr[2:] - pr[:-2]; t[0] = pr[1] - pr[0]; t[-1] = pr[-1] - pr[-2]
    nn = np.stack([-t[:, 1], t[:, 0]], 1)
    return nn / np.linalg.norm(nn, axis=1, keepdims=True)


def revolve(mb, prof, a0, a1, nseg, center, e1, e2, e3, color, caps=False):
    """prof: (r, h) points; revolve about axis e3 through center."""
    prof = np.asarray(prof, float); pn = profile_normals(prof)
    center, e1, e2, e3 = map(np.asarray, (center, e1, e2, e3))
    th = np.radians(np.linspace(a0, a1, nseg + 1))
    full = abs(a1 - a0) >= 359.999
    if full: th = th[:-1]
    rings = []
    for (r, h), (nr, nh) in zip(prof, pn):
        dirs = np.outer(np.cos(th), e1) + np.outer(np.sin(th), e2)
        rings.append((center + r * dirs + h * e3, nr * dirs + nh * e3))
    for k in range(len(rings) - 1):
        mb.strip(rings[k][0], rings[k][1], color, rings[k + 1][0],
                 rings[k + 1][1], color, closed=full)
    if caps and not full:
        for ang, sgn in ((th[0], -1), (th[-1], 1)):
            d = math.cos(ang) * e1 + math.sin(ang) * e2
            tan = -math.sin(ang) * e1 + math.cos(ang) * e2
            P = center + np.outer(prof[:, 0], d) + np.outer(prof[:, 1], e3)
            mb.fan(P, sgn * tan, color)


def flat_decal(mb, pts2, origin, eu, ev, normal, color):
    origin, eu, ev = map(np.asarray, (origin, eu, ev))
    P = origin + np.outer(pts2[:, 0], eu) + np.outer(pts2[:, 1], ev)
    mb.fan(P, np.asarray(normal, float), lin(color))


SPEAKER_HOLES = []
for sx in (-1, 1):                     # mirrored triangles: 3 / 2 / 1 holes
    for row, cols in enumerate(((23.0, 26.0, 29.0), (26.0, 29.0), (29.0,))):
        for cx in cols:
            SPEAKER_HOLES.append((sx * cx, -6.0 - 3.0 * row))
HOLE_R, HOLE_DEPTH = 0.75, 1.6


def front_cap_with_holes(mb, outline, cream):
    """Flat front face with real round speaker holes cut into it."""
    from scipy.spatial import Delaunay
    nh = 20
    pts = [outline]
    circ = [np.column_stack([hx + HOLE_R * np.cos(a), hy + HOLE_R * np.sin(a)])
            for hx, hy in SPEAKER_HOLES for a in [np.linspace(0, 2 * np.pi, nh, endpoint=False)]]
    halo = [np.column_stack([hx + (HOLE_R + 0.7) * np.cos(a), hy + (HOLE_R + 0.7) * np.sin(a)])
            for hx, hy in SPEAKER_HOLES for a in [np.linspace(0, 2 * np.pi, 10, endpoint=False)]]
    pts += circ + halo
    gx, gy = np.meshgrid(np.arange(-W / 2, W / 2, 2.5), np.arange(-H / 2, H / 2, 2.5))
    grid = np.column_stack([gx.ravel(), gy.ravel()])
    inner, _ = d_shape(RF + 1.2)
    from matplotlib.path import Path
    grid = grid[Path(inner).contains_points(grid)]
    hc = np.array(SPEAKER_HOLES)
    dmin = np.min(np.linalg.norm(grid[:, None] - hc[None], axis=2), axis=1)
    pts.append(grid[dmin > HOLE_R + 1.3])
    P2 = np.vstack(pts)
    tri = Delaunay(P2).simplices
    cen = P2[tri].mean(1)
    keep = np.min(np.linalg.norm(cen[:, None] - hc[None], axis=2), axis=1) > HOLE_R
    keep &= Path(outline).contains_points(cen, radius=1e-6) | Path(outline).contains_points(cen, radius=-1e-6)
    b = mb.verts(np.column_stack([P2, np.full(len(P2), FRONT)]), np.tile([0, 0, 1.0], (len(P2), 1)), cream)
    for t in tri[keep]:
        mb.tri(b + t[0], b + t[1], b + t[2])
    # hole walls and floor
    a = np.linspace(0, 2 * np.pi, nh, endpoint=False)
    rim, deep = lin("#B9AC9B"), lin(C_HOLE)
    for hx, hy in SPEAKER_HOLES:
        c2 = np.column_stack([hx + HOLE_R * np.cos(a), hy + HOLE_R * np.sin(a)])
        nin = np.column_stack([-np.cos(a), -np.sin(a), np.zeros(nh)])
        top = np.column_stack([c2, np.full(nh, FRONT)])
        bot = np.column_stack([c2, np.full(nh, FRONT - HOLE_DEPTH)])
        mb.strip(top, nin, rim, bot, nin, deep)
        mb.fan(bot, [0, 0, 1.0], lin("#2E2722"))


# ----------------------------------------------------------------- objects
def build_body():
    mb = MB(); cream, seam = lin(C_CREAM), lin(C_SEAM)
    prof = []  # (d, z, nr, nz, color)
    for a in np.linspace(-90, 0, 9):
        t = math.radians(a)
        prof.append((RF - RF * math.cos(t), -FRONT + RF + RF * math.sin(t),
                     math.cos(t), math.sin(t), cream))
    for z, c in ((0.85, cream), (0.85, seam), (1.15, seam), (1.15, cream)):
        prof.append((0.0, z, 1, 0, c))          # assembly seam line
    for a in np.linspace(0, 90, 9):
        t = math.radians(a)
        prof.append((RF - RF * math.cos(t), FRONT - RF + RF * math.sin(t),
                     math.cos(t), math.sin(t), cream))
    rings = []
    for d, z, nr, nz, c in prof:
        p2, n2 = d_shape(d)
        P, N = ring3(p2, z, n2, nz, nr)
        rings.append((P, N, c))
    for k in range(len(rings) - 1):
        mb.strip(rings[k][0], rings[k][1], rings[k][2],
                 rings[k + 1][0], rings[k + 1][1], rings[k + 1][2])
    p2, _ = d_shape(RF)
    front_cap_with_holes(mb, p2, cream)
    mb.fan(np.column_stack([p2, np.full(len(p2), -FRONT)]), [0, 0, -1], cream)

    # shadow under the d-pad (visible in the ring / select gap)
    flat_decal(mb, arc(0, 0, RING_RI + 0.3, 0, 360, 65)[0][:-1],
               (DPAD_CX, DPAD_CY, FRONT + 0.02), (1, 0, 0), (0, 1, 0), (0, 0, 1),
               C_DPAD_SHADOW)
    # power slider track (left side)
    py = TOP - PWR_Y_FROM_TOP
    # solid slider plate: stadium extruded out of the left wall with a soft edge
    tc = lin(C_TRACK); ex, ez, ey = np.array([-1.0, 0, 0]), np.array([0, 0, 1.0]), np.array([0, 1.0, 0])
    def trk(d, h, nr, nh):
        p, n = stadium(PWR_TRACK_L - 2 * d, PWR_TRACK_W - 2 * d, 16)
        P = np.array([-W / 2, py, 0]) + np.outer(p[:, 0], ez) + np.outer(p[:, 1], ey) + h * ex
        N = nr * (np.outer(n[:, 0], ez) + np.outer(n[:, 1], ey)) + nh * ex
        return P, N
    rings = [trk(0, -0.6, 1, 0), trk(0, PWR_PLATE - 0.3, 1, 0)]
    for a in np.linspace(0, 90, 5)[1:]:
        t = math.radians(a)
        rings.append(trk(0.3 - 0.3 * math.cos(t), PWR_PLATE - 0.3 + 0.3 * math.sin(t), math.cos(t), math.sin(t)))
    for k in range(len(rings) - 1):
        mb.strip(rings[k][0], rings[k][1], tc, rings[k + 1][0], rings[k + 1][1], tc)
    mb.fan(rings[-1][0], ex, tc)
    # volume dial slot (right side)
    dy = TOP - DIAL_Y_FROM_TOP
    chord = math.sqrt(DIAL_R ** 2 - (DIAL_R - DIAL_PROTRUDE) ** 2)
    slot = rrect(0, 0, DIAL_T / 2 + 0.7, chord + 0.8, 0.8, n=5)[0]
    flat_decal(mb, slot, (W / 2 + 0.03, dy, 0), (0, 0, 1), (0, 1, 0), (1, 0, 0), C_SLOT)
    # USB-C port, conformed to the round bottom
    R = W / 2
    for (L, Wd, c, off) in ((9.6, 3.6, C_USB_RIM, 0.03), (8.4, 2.4, C_USB_IN, 0.05)):
        s = densify(stadium(L, Wd, 10)[0][:, ::-1], 0.3)   # x = long, z = short
        def onc(p2):                                  # project onto round bottom
            ys = YC - np.sqrt((R + off) ** 2 - p2[:, 0] ** 2)
            P = np.column_stack([p2[:, 0], ys, p2[:, 1]])
            Nn = np.column_stack([p2[:, 0], ys - YC, np.zeros(len(p2))])
            return P, Nn
        prev = None
        for k in np.linspace(0, 1, 6)[1:]:
            P, Nn = onc(s * k)
            if prev is None:
                c0, n0 = onc(np.zeros((1, 2)))
                b = mb.verts(np.vstack([c0, P]), np.vstack([n0, Nn]), lin(c))
                for i in range(len(P)):
                    mb.tri(b, b + 1 + i, b + 1 + (i + 1) % len(P))
            else:
                mb.strip(prev[0], prev[1], lin(c), P, Nn, lin(c))
            prev = (P, Nn)
    return mb.build()


def build_bezel():
    mb = MB(); col = lin(C_BEZEL)
    z0, ztop = FRONT - 0.3, FRONT + BEZ_RAISE
    hw, hh = BEZ_W / 2, BEZ_H / 2
    out = lambda d: rrect(BEZ_CX, BEZ_CY, hw, hh, BEZ_R, d)
    rings = []
    R3 = lambda o, z, nr=1.0, nz=0.0: ring3(o[0], z, o[1], nz, nr)
    rings.append(R3(out(0), z0)); rings.append(R3(out(0), ztop - BEZ_FILLET))
    for a in np.linspace(0, 90, 6)[1:]:
        t = math.radians(a)
        d = BEZ_FILLET - BEZ_FILLET * math.cos(t)
        rings.append(R3(out(d), ztop - BEZ_FILLET + BEZ_FILLET * math.sin(t),
                        math.cos(t), math.sin(t)))
    for k in range(len(rings) - 1):
        mb.strip(rings[k][0], rings[k][1], col, rings[k + 1][0], rings[k + 1][1], col)
    # flat glass ring between bezel edge and the display opening
    pin, nin = rrect(BEZ_CX, BEZ_CY, hw - DISP_BORDER, hh - DISP_BORDER, DISP_R)
    Pout = np.column_stack([out(BEZ_FILLET)[0], np.full(len(pin), ztop)])
    Pin = np.column_stack([pin, np.full(len(pin), ztop)])
    up = np.tile([0, 0, 1.0], (len(pin), 1))
    mb.strip(Pout, up, col, Pin, up, col)
    # short inner wall down to the display surface
    zd = ztop - DISP_RECESS
    Nw = np.column_stack([-nin, np.zeros(len(nin))])
    mb.strip(Pin, Nw, col, np.column_stack([pin, np.full(len(pin), zd)]), Nw, col)
    return mb.build(offset=(BEZ_CX, BEZ_CY, FRONT))


def build_display():
    mb = MB()
    hw, hh = BEZ_W / 2 - DISP_BORDER, BEZ_H / 2 - DISP_BORDER
    zd = FRONT + BEZ_RAISE - DISP_RECESS
    p2, _ = rrect(BEZ_CX, BEZ_CY, hw, hh, DISP_R, n=12)
    P = np.column_stack([p2, np.full(len(p2), zd)])
    # glTF UV: (0,0) = top-left of the image, v grows downward
    uvfn = lambda A: np.column_stack([(A[:, 0] - (BEZ_CX - hw)) / (2 * hw),
                                      ((BEZ_CY + hh) - A[:, 1]) / (2 * hh)])
    mb.fan(P, np.array([0, 0, 1.0]), None, uvfn)
    return mb.build(offset=(BEZ_CX, BEZ_CY, zd)), (2 * hw, 2 * hh)


def ring_profile():
    z0, zt = FRONT - 1.2, FRONT + RING_H
    ri, ro, f = RING_RI, RING_RO, 0.9
    rm, half = (ri + ro) / 2, (ro - ri) / 2
    dome = lambda r: zt - 0.35 * ((r - rm) / half) ** 2
    pr = [(ri, z0)]
    za = dome(ri + f)
    for a in np.linspace(180, 90, 7):
        t = math.radians(a)
        pr.append((ri + f + f * math.cos(t), za - f + f * math.sin(t)))
    for r in np.linspace(ri + f, ro - f, 11)[1:-1]:
        pr.append((r, dome(r)))
    zb = dome(ro - f)
    for a in np.linspace(90, 0, 7):
        t = math.radians(a)
        pr.append((ro - f + f * math.cos(t), zb - f + f * math.sin(t)))
    pr.append((ro, z0))
    return pr, rm, zt


def build_dir_button(theta_c):
    mb = MB(); green = lin(C_GREEN)
    prof, rm, zt = ring_profile()
    # profile in (r, z_abs); revolve around dpad centre with h=z
    prof_rel = [(r, z) for r, z in prof]
    revolve(mb, prof_rel, theta_c - 45, theta_c + 45, 24, (DPAD_CX, DPAD_CY, 0),
            (1, 0, 0), (0, 1, 0), (0, 0, 1), green, caps=True)
    # arrow mark
    t = math.radians(theta_c)
    u = np.array([math.cos(t), math.sin(t)]); v = np.array([-u[1], u[0]])
    c = np.array([DPAD_CX, DPAD_CY]) + u * rm
    tri2 = np.array([c + u * 1.05, c - u * 0.65 + v * 1.15, c - u * 0.65 - v * 1.15])
    b = mb.verts(np.column_stack([tri2, np.full(3, zt + 0.05)]),
                 np.tile([0, 0, 1.0], (3, 1)), lin(C_ARROW))
    mb.tri(b, b + 1, b + 2)
    pivot = (DPAD_CX + rm * u[0], DPAD_CY + rm * u[1], zt)
    return mb.build(offset=pivot), pivot


def build_select():
    mb = MB(); green = lin(C_GREEN)
    z0, zt, f, r = FRONT - 1.2, FRONT + SEL_H, 1.0, SEL_R
    pr = []
    for rr in np.linspace(0, r - f, 10):
        pr.append((rr, zt - 0.25 * (rr / (r - f)) ** 2))
    za = pr[-1][1]
    for a in np.linspace(90, 0, 8)[1:]:
        t = math.radians(a)
        pr.append((r - f + f * math.cos(t), za - f + f * math.sin(t)))
    pr.append((r, z0))
    revolve(mb, pr, 0, 360, 72, (DPAD_CX, DPAD_CY, 0), (1, 0, 0), (0, 1, 0),
            (0, 0, 1), green)
    pivot = (DPAD_CX, DPAD_CY, zt)
    return mb.build(offset=pivot), pivot


def build_dial():
    mb = MB(); col = lin(C_ORANGE)
    cx = W / 2 - (DIAL_R - DIAL_PROTRUDE); cy = TOP - DIAL_Y_FROM_TOP
    S = 8; M = DIAL_TEETH * S
    phi = np.linspace(0, 2 * np.pi, M, endpoint=False)
    tph = (phi * DIAL_TEETH / (2 * np.pi)) % 1.0
    g = np.clip(1 - np.abs(tph - 0.5) / 0.22, 0, 1)
    r = DIAL_R - DIAL_TOOTH_DEPTH * g
    p2 = np.column_stack([r * np.cos(phi), r * np.sin(phi)])
    t2 = np.roll(p2, -1, 0) - np.roll(p2, 1, 0)
    n2 = np.column_stack([t2[:, 1], -t2[:, 0]])
    n2 /= np.linalg.norm(n2, axis=1, keepdims=True)
    ch = 0.6; hz = DIAL_T / 2
    inset = lambda k: p2 * ((r - k) / r)[:, None]
    rad = np.column_stack([np.cos(phi), np.sin(phi)])
    rings = []
    for z, k, nz, nr in ((-hz, ch, -0.7, 0.7), (-hz + ch, 0, 0, 1),
                         (hz - ch, 0, 0, 1), (hz, ch, 0.7, 0.7)):
        base = n2 if k == 0 else rad
        rings.append(ring3(inset(k), z, base, nz, nr))
    for k in range(3):
        mb.strip(rings[k][0], rings[k][1], col, rings[k + 1][0], rings[k + 1][1], col)
    for z, s in ((hz, 1), (-hz, -1)):
        mb.fan(np.column_stack([inset(ch), np.full(M, z)]), [0, 0, s], col)
    # centred at origin already -> pivot is the rotation axis centre
    return mb.build(), (cx, cy, 0.0)


def build_power():
    mb = MB(); col = lin(C_ORANGE)
    R, Hh, f = PWR_KNOB_R, PWR_KNOB_H, 0.7
    pr = [(0.0, Hh)]                       # cap centre -> rim -> side wall
    for a in np.linspace(90, 0, 7)[:-1]:
        t = math.radians(a)
        pr.append((R - f + f * math.cos(t), Hh - f + f * math.sin(t)))
    pr += [(R, Hh - f), (R, -0.6)]
    revolve(mb, pr, 0, 360, 48, (0, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), col)
    off_y = TOP - PWR_Y_FROM_TOP - PWR_TRAVEL
    return mb.build(), (-W / 2, off_y, 0.0)


def build_logo(logo_w, logo_h):
    mb = MB()
    hw, hd = logo_w / 2, logo_h / 2
    P = np.array([[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]])
    UV = np.array([[0, 0], [1, 0], [1, 1], [0, 1.0]])   # image top -> back edge
    b = mb.verts(P, np.tile([0, 1.0, 0], (4, 1)), None, UV)
    mb.tri(b, b + 2, b + 1); mb.tri(b, b + 3, b + 2)
    return mb.build(), (0.0, TOP + 0.03, 0.0)


def logo_png(path):
    im = Image.open(path).convert("RGBA")
    a = np.array(im)
    red = (a[..., 0] > 180) & (a[..., 1] < 120) & (a[..., 2] < 100)
    ys, xs = np.where(red)
    crop = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    tw = 1024; th = int(round(tw * crop.height / crop.width))
    crop = crop.resize((tw, th), Image.LANCZOS)
    buf = io.BytesIO(); crop.save(buf, "PNG")
    return buf.getvalue(), crop.width / crop.height


# ----------------------------------------------------------------- glTF writer
class GLTF:
    def __init__(self):
        self.bin = bytearray()
        self.j = {"asset": {"version": "2.0", "generator": "offlock_build.py"},
                  "scene": 0, "scenes": [{"name": "OFFLOCK", "nodes": [0]}],
                  "nodes": [], "meshes": [], "materials": [], "accessors": [],
                  "bufferViews": [], "buffers": []}

    def view(self, data, target=None):
        while len(self.bin) % 4: self.bin.append(0)
        off = len(self.bin); self.bin += data
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target: bv["target"] = target
        self.j["bufferViews"].append(bv)
        return len(self.j["bufferViews"]) - 1

    def acc(self, arr, typ, comp=5126, target=34962, minmax=False):
        arr = np.ascontiguousarray(arr)
        bv = self.view(arr.tobytes(), target)
        a = {"bufferView": bv, "componentType": comp, "count": int(arr.shape[0]),
             "type": typ}
        if minmax:
            a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        self.j["accessors"].append(a)
        return len(self.j["accessors"]) - 1

    def material(self, name, color_hex=None, rough=0.5, metal=0.0, tex=None,
                 alpha=None, extras=None):
        pbr = {"metallicFactor": metal, "roughnessFactor": rough}
        if color_hex is not None:
            pbr["baseColorFactor"] = list(lin(color_hex)) + [1.0]
        else:
            pbr["baseColorFactor"] = [1, 1, 1, 1]
        if tex is not None: pbr["baseColorTexture"] = {"index": tex}
        m = {"name": name, "pbrMetallicRoughness": pbr}
        if alpha: m.update(alpha)
        if extras: m["extras"] = extras
        self.j["materials"].append(m)
        return len(self.j["materials"]) - 1

    def mesh(self, name, g, mat):
        P = (g["P"] * MM).astype(np.float32)
        attrs = {"POSITION": self.acc(P, "VEC3", minmax=True),
                 "NORMAL": self.acc(g["N"].astype(np.float32), "VEC3")}
        if "C" in g:
            attrs["COLOR_0"] = self.acc(g["C"].astype(np.float32), "VEC3")
        if "UV" in g:
            attrs["TEXCOORD_0"] = self.acc(g["UV"].astype(np.float32), "VEC2")
        I = g["I"].reshape(-1)
        if P.shape[0] < 65536:
            ia = self.acc(I.astype(np.uint16), "SCALAR", 5123, 34963)
        else:
            ia = self.acc(I.astype(np.uint32), "SCALAR", 5125, 34963)
        self.j["meshes"].append({"name": name, "primitives": [
            {"attributes": attrs, "indices": ia, "material": mat}]})
        return len(self.j["meshes"]) - 1

    def node(self, name, mesh=None, t=(0, 0, 0), children=None, extras=None):
        n = {"name": name}
        if mesh is not None: n["mesh"] = mesh
        if any(t): n["translation"] = [float(v * MM) for v in t]
        if children: n["children"] = children
        if extras: n["extras"] = extras
        self.j["nodes"].append(n)
        return len(self.j["nodes"]) - 1

    def anim(self, name, node, path, times, values):
        ti = self.acc(np.array(times, np.float32).reshape(-1, 1), "SCALAR",
                      target=None, minmax=True)
        vi = self.acc(np.array(values, np.float32) * MM, "VEC3", target=None)
        self.j.setdefault("animations", []).append({
            "name": name,
            "samplers": [{"input": ti, "output": vi, "interpolation": "LINEAR"}],
            "channels": [{"sampler": 0, "target": {"node": node, "path": path}}]})

    def write(self, path):
        while len(self.bin) % 4: self.bin.append(0)
        self.j["buffers"] = [{"byteLength": len(self.bin)}]
        js = json.dumps(self.j, separators=(",", ":")).encode()
        js += b" " * ((4 - len(js) % 4) % 4)
        total = 12 + 8 + len(js) + 8 + len(self.bin)
        with open(path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, total))
            f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
            f.write(struct.pack("<II", len(self.bin), 0x004E4942)); f.write(self.bin)


def main(logo_path, out_path):
    g = GLTF()
    png, aspect = logo_png(logo_path)
    img_bv = g.view(png)
    g.j["images"] = [{"name": "OFFLOW_Logo", "bufferView": img_bv, "mimeType": "image/png"}]
    g.j["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}]
    g.j["textures"] = [{"sampler": 0, "source": 0}]

    m_body = g.material("Body_Material", None, rough=0.55)          # vertex colours
    m_bezel = g.material("Screen_Bezel_Material", C_BEZEL, rough=0.08)
    m_disp = g.material("Display_Material", "#000000", rough=1.0,
                        extras={"note": "replace with CanvasTexture (flipY=false)"})
    m_green = g.material("Button_Material", None, rough=0.6)        # vertex colours
    m_dial = g.material("Volume_Dial_Material", C_ORANGE, rough=0.5)
    m_pwr = g.material("Power_Button_Material", C_ORANGE, rough=0.5)
    m_logo = g.material("Logo_Material", None, rough=0.5, tex=0,
                        alpha={"alphaMode": "MASK", "alphaCutoff": 0.5})

    kids = []
    body = build_body()
    kids.append(g.node("Body", g.mesh("Body", body, m_body)))
    bez = build_bezel()
    kids.append(g.node("Screen_Bezel", g.mesh("Screen_Bezel", bez, m_bezel),
                       (BEZ_CX, BEZ_CY, FRONT)))
    disp, (dw, dh) = build_display()
    zd = FRONT + BEZ_RAISE - DISP_RECESS
    kids.append(g.node("Display", g.mesh("Display", disp, m_disp), (BEZ_CX, BEZ_CY, zd),
                       extras={"uv": "0..1, origin top-left (glTF), use texture.flipY=false",
                               "size_mm": [round(dw, 2), round(dh, 2)],
                               "aspect": round(dw / dh, 4)}))
    press = {"interactive": True, "type": "button", "press_axis_local": [0, 0, -1],
             "press_depth_m": PRESS_DEPTH * MM}
    btn_nodes = {}
    for name, th in (("Button_Up", 90), ("Button_Right", 0),
                     ("Button_Down", 270), ("Button_Left", 180)):
        geo, piv = build_dir_button(th)
        btn_nodes[name] = (g.node(name, g.mesh(name, geo, m_green), piv, extras=press), piv)
        kids.append(btn_nodes[name][0])
    geo, piv = build_select()
    btn_nodes["Button_Select"] = (g.node("Button_Select", g.mesh("Button_Select", geo, m_green),
                                         piv, extras=press), piv)
    kids.append(btn_nodes["Button_Select"][0])
    geo, piv = build_dial()
    kids.append(g.node("Volume_Dial", g.mesh("Volume_Dial", geo, m_dial), piv,
                       extras={"interactive": True, "type": "dial",
                               "rotation_axis_local": [0, 0, 1],
                               "function": "volume"}))
    geo, piv = build_power()
    on_y = piv[1] + 2 * PWR_TRAVEL
    pwr = g.node("Power_Button", g.mesh("Power_Button", geo, m_pwr), piv,
                 extras={"interactive": True, "type": "slide_toggle",
                         "slide_axis_local": [0, 1, 0],
                         "off_position_m": [v * MM for v in piv],
                         "on_position_m": [piv[0] * MM, on_y * MM, piv[2] * MM],
                         "default": "OFF"})
    kids.append(pwr)
    lh = LOGO_W / aspect
    geo, piv = build_logo(LOGO_W, lh)
    kids.append(g.node("Body_Logo", g.mesh("Body_Logo", geo, m_logo), piv))

    root = g.node("OFFLOCK_Root", children=kids,
                  extras={"front": "+Z", "up": "+Y", "right": "+X", "units": "meters"})
    # root must be node 0 for the scene: move it to the front
    nodes = g.j["nodes"]; ri = len(nodes) - 1
    order = [ri] + list(range(ri))
    remap = {old: new for new, old in enumerate(order)}
    g.j["nodes"] = [nodes[i] for i in order]
    for n in g.j["nodes"]:
        if "children" in n: n["children"] = [remap[c] for c in n["children"]]

    # press / toggle clips
    for name, (ni, p) in btn_nodes.items():
        p = np.array(p)
        g.anim(name + "_Press", remap[ni], "translation", [0, 0.06, 0.18],
               [p, p - [0, 0, PRESS_DEPTH], p])
    pn = remap[pwr]; off = np.array((-W / 2, TOP - PWR_Y_FROM_TOP - PWR_TRAVEL, 0))
    on = off + [0, 2 * PWR_TRAVEL, 0]
    g.anim("Power_On", pn, "translation", [0, 0.07, 0.12], [off, on + [0, 0.4, 0], on])
    g.anim("Power_Off", pn, "translation", [0, 0.07, 0.12], [on, off - [0, 0.4, 0], off])
    g.write(out_path)
    print("wrote", out_path, "display", round(dw, 2), "x", round(dh, 2), "mm, logo",
          LOGO_W, "x", round(lh, 2))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
