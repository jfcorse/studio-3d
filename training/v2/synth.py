# Générateur de plans synthétiques pour l'entraînement (NumPy + Pillow seulement).
# make_plan(seed, S) -> (image uint8 [3,S,S], masque uint8 [S,S]) ; bits du masque : 1 = mur, 2 = porte/fenêtre, 4 = intérieur des pièces.
# Plans rectilignes : pièces issues d'un découpage récursif, murs extérieurs épais et cloisons plus fines, portes (avec arc) et fenêtres,
# quatre styles de dessin (trait plein, double trait, hachuré, couleur), puis du « bruit de plan » : meubles, textes, cotes, escaliers, flou, JPEG.
import io, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

WORDS = ['Sejour', 'Salon', 'Cuisine', 'Chambre', 'Chambre 1', 'Chambre 2', 'Salle de bains', 'WC', 'Entree', 'Degagement',
         'Bureau', 'Cellier', 'Garage', 'Dressing', 'Buanderie', 'SdB', 'Couloir', 'Salle a manger', 'Palier']   # sans accents : la police par défaut de Pillow n'a pas tous les glyphes
_fonts = {}
def _font(sz):
    sz = max(6, int(sz))
    if sz not in _fonts:
        try: _fonts[sz] = ImageFont.load_default(size=sz)
        except TypeError: _fonts[sz] = ImageFont.load_default()
    return _fonts[sz]

def _split(rect, rng, depth, minside, out):
    x0, y0, x1, y1 = rect; w, h = x1 - x0, y1 - y0
    cand = [d for d, ok in (('v', w >= 2 * minside), ('h', h >= 2 * minside)) if ok]
    if not cand or depth <= 0 or (depth < 4 and rng.random() < 0.18):
        out.append(rect); return
    long = 'v' if w >= h else 'h'
    d = long if (long in cand and rng.random() < 0.75) else rng.choice(cand)
    if d == 'v':
        c = rng.randint(x0 + minside, x1 - minside); parts = [(x0, y0, c, y1), (c, y0, x1, y1)]
    else:
        c = rng.randint(y0 + minside, y1 - minside); parts = [(x0, y0, x1, c), (x0, c, x1, y1)]
    for p in parts: _split(p, rng, depth - 1, minside, out)

def _box(a, r, axis):   # somme glissante sur une fenêtre de 2r+1 (images intégrales : rapide quel que soit r)
    c = np.cumsum(np.pad(a.astype(np.int32), [(r + 1, r) if i == axis else (0, 0) for i in range(2)]), axis=axis)
    n = a.shape[axis]
    return np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=axis) - np.take(c, range(0, n), axis=axis)
def _dil(mask, r):   # dilatation carrée de rayon r (masque uint8 0/255)
    if r <= 0: return mask
    return ((_box(_box(mask > 0, r, 0), r, 1)) > 0).astype(np.uint8) * 255
def _ero(mask, r):
    if r <= 0: return mask
    w = (2 * r + 1) ** 2
    return ((_box(_box(mask > 0, r, 0), r, 1)) == w).astype(np.uint8) * 255

def make_plan(seed, S=640):
    rng = random.Random(seed); nr = np.random.default_rng(seed)
    # --- emprise et découpage en pièces ---
    bw = int(rng.uniform(0.5, 0.94) * S); bh = int(min(S * 0.94, bw * rng.uniform(0.55, 1.45)))
    x0 = rng.randint(max(2, int(0.02 * S)), max(3, S - bw - 2)); y0 = rng.randint(max(2, int(0.02 * S)), max(3, S - bh - 2))
    ppm = bw / rng.uniform(7, 16)                                   # pixels par mètre
    minside = int(max(14, rng.uniform(1.8, 2.6) * ppm))
    leaves = []; _split((x0, y0, x0 + bw, y0 + bh), rng, rng.randint(2, 4), minside, leaves)
    for _ in range(rng.choice([0, 0, 1, 2])):                       # coins retirés : plans en L ou en U
        if len(leaves) <= 3: break
        corner = rng.choice([(x0, y0), (x0 + bw, y0), (x0, y0 + bh), (x0 + bw, y0 + bh)])
        c = [l for l in leaves if (l[0] == corner[0] or l[2] == corner[0]) and (l[1] == corner[1] or l[3] == corner[1])]
        if c: leaves.remove(c[0])
    lab = np.zeros((S, S), np.int16)                                # numéro de pièce par pixel (0 = dehors)
    for i, (a, b, c, d) in enumerate(leaves): lab[b:d, a:c] = i + 1
    # --- murs : frontières entre pièces (cloisons) et avec l'extérieur (murs porteurs), épaissies ---
    diffh = np.zeros((S, S), bool); diffv = np.zeros((S, S), bool)
    diffh[:, 1:] = lab[:, 1:] != lab[:, :-1]; diffv[1:, :] = lab[1:, :] != lab[:-1, :]
    both = lab > 0
    edge = diffh | diffv
    nb = np.zeros((S, S), bool); nb[:, 1:] |= (lab[:, :-1] == 0); nb[:, :-1] |= (lab[:, 1:] == 0); nb[1:, :] |= (lab[:-1, :] == 0); nb[:-1, :] |= (lab[1:, :] == 0)
    ext = edge & nb; inte = edge & ~nb
    te = max(4, int(rng.uniform(0.17, 0.30) * ppm)); ti = max(2, int(rng.uniform(0.07, 0.15) * ppm))
    ext_u8 = (ext * 255).astype(np.uint8); int_u8 = (inte * 255).astype(np.uint8)
    wall = (_dil(ext_u8, te // 2) | _dil(int_u8, ti // 2)) > 0
    # --- ouvertures ---
    opens = np.zeros((S, S), bool); marks = []                      # marks : (type, cx, cy, horizontal, largeur, épaisseur)
    placed = []
    def edge_try(a, b, c, d, side):
        horiz = side in ('t', 'b'); L = (c - a) if horiz else (d - b)
        if L < 1.5 * ppm: return
        if rng.random() > 0.8: return
        pos = rng.uniform(0.3 * ppm + 0.5 * ppm, L - 0.8 * ppm)
        if pos <= 0.5 * ppm or pos >= L - 0.5 * ppm: return
        if horiz: cx, cy = a + pos, (b if side == 't' else d)
        else: cx, cy = (a if side == 'l' else c), b + pos
        ox, oy = {'t': (0, -1), 'b': (0, 1), 'l': (-1, 0), 'r': (1, 0)}[side]
        px, py = int(cx + ox * (te // 2 + 3)), int(cy + oy * (te // 2 + 3))
        outside = not (0 <= px < S and 0 <= py < S) or lab[py, px] == 0
        for q in placed:
            if abs(q[0] - cx) + abs(q[1] - cy) < 1.1 * ppm: return
        t = te if outside else ti
        if outside: kind = 'window' if rng.random() < 0.75 else 'door'
        else: kind = 'door' if rng.random() < 0.85 else 'opening'
        w = rng.uniform(0.8, 1.0) * ppm if kind == 'door' else (rng.uniform(0.9, 1.8) * ppm if kind == 'window' else rng.uniform(1.4, 2.3) * ppm)
        placed.append((cx, cy)); marks.append((kind, cx, cy, horiz, w, t, side))
        if horiz: opens[int(cy - t / 2 - 1):int(cy + t / 2 + 2), int(cx - w / 2):int(cx + w / 2) + 1] = True
        else: opens[int(cy - w / 2):int(cy + w / 2) + 1, int(cx - t / 2 - 1):int(cx + t / 2 + 2)] = True
    for (a, b, c, d) in leaves:
        for side in 'tblr': edge_try(a, b, c, d, side)
    opens &= wall
    rooms = both & ~wall
    # --- dessin ---
    style = rng.choice(['solid', 'solid', 'hollow', 'hatch', 'color'])
    bg = (255, 255, 255) if rng.random() < 0.85 else tuple(rng.randint(235, 252) for _ in range(3))
    img = np.empty((S, S, 3), np.uint8); img[:] = bg
    ink = rng.randint(0, 70)
    wcol = (ink, ink, ink)
    if style == 'color':
        pal = [(220, 236, 248), (251, 230, 204), (232, 244, 224), (246, 224, 236), (240, 240, 214), (224, 230, 246)]
        for i in range(len(leaves)): img[(lab == i + 1)] = rng.choice(pal)
        g = rng.randint(110, 150); wcol = (g, g + 6, g + 14)
    if style in ('solid', 'color'): img[wall] = wcol
    elif style == 'hollow':
        outline = wall & ~(_ero((wall * 255).astype(np.uint8), 1 + (rng.random() < 0.4)) > 0); img[outline] = wcol
    else:
        yy, xx = np.mgrid[0:S, 0:S]; hatch = ((xx + yy) // 4) % 2 == 0
        outline = wall & ~(_ero((wall * 255).astype(np.uint8), 1) > 0); img[wall & hatch] = wcol; img[outline] = wcol
    for i in range(len(leaves)):
        pass
    img[opens] = bg if style != 'color' else (255, 255, 255)
    pil = Image.fromarray(img); dr = ImageDraw.Draw(pil)
    lc = (ink, ink, ink)
    for kind, cx, cy, horiz, w, t, side in marks:                   # symboles des ouvertures
        if kind == 'door':
            sgn = 1 if rng.random() < 0.5 else -1; r = int(w)
            if horiz:
                hx = cx - w / 2 if sgn > 0 else cx + w / 2; dy = -1 if side == 't' else 1
                dr.line([(hx, cy), (hx, cy + dy * w)], fill=lc, width=1)
                bb = [hx - r, cy - r, hx + r, cy + r]; st, en = (0, 90) if (dy > 0) == (sgn > 0) else (90, 180)
                if dy < 0: st, en = (270, 360) if sgn > 0 else (180, 270)
                dr.arc(bb, st, en, fill=lc, width=1)
            else:
                hy = cy - w / 2 if sgn > 0 else cy + w / 2; dx = -1 if side == 'l' else 1
                dr.line([(cx, hy), (cx + dx * w, hy)], fill=lc, width=1)
                bb = [cx - r, hy - r, cx + r, hy + r]; st, en = (0, 90) if dx > 0 else (90, 180)
                if sgn < 0: st, en = (270, 360) if dx > 0 else (180, 270)
                dr.arc(bb, st, en, fill=lc, width=1)
        elif kind == 'window':
            for k in (-1, 0, 1):
                o = k * t / 3
                if horiz: dr.line([(cx - w / 2, cy + o), (cx + w / 2, cy + o)], fill=lc, width=1)
                else: dr.line([(cx + o, cy - w / 2), (cx + o, cy + w / 2)], fill=lc, width=1)
    # meubles, textes, cotes, escaliers
    for i, (a, b, c, d) in enumerate(leaves):
        pad = te + 4
        iw, ih = c - a - 2 * pad, d - b - 2 * pad
        if iw < 25 or ih < 25: continue
        for _ in range(rng.choice([0, 1, 2, 3])):
            fw, fh = rng.uniform(0.15, 0.5) * iw, rng.uniform(0.1, 0.4) * ih
            fx, fy = a + pad + rng.uniform(0, iw - fw), b + pad + rng.uniform(0, ih - fh)
            col = rng.randint(90, 170); wd = rng.choice([1, 1, 1, 2, 3]) if style != 'hollow' else 1
            if rng.random() < 0.8: dr.rectangle([fx, fy, fx + fw, fy + fh], outline=(col, col, col), width=wd)
            else: dr.ellipse([fx, fy, fx + min(fw, fh), fy + min(fw, fh)], outline=(col, col, col), width=wd)
        if iw > 90 and ih > 40 and rng.random() < 0.7:
            fs = rng.uniform(8, 14); txt = rng.choice(WORDS)
            dr.text(((a + c) / 2, (b + d) / 2), txt, fill=(60, 60, 60), font=_font(fs), anchor='mm')
            if rng.random() < 0.6: dr.text(((a + c) / 2, (b + d) / 2 + fs * 1.3), '%.1f m2' % ((c - a) * (d - b) / ppm / ppm), fill=(90, 90, 90), font=_font(fs * 0.85), anchor='mm')
        if rng.random() < 0.1 and iw > 60 and ih > 60:             # escalier : série de traits parallèles
            sx, sy = a + pad + 4, b + pad + 4; n = rng.randint(6, 12)
            for k in range(n): dr.line([(sx, sy + k * 5), (sx + 0.5 * ppm * 1.0 + 10, sy + k * 5)], fill=(110, 110, 110), width=1)
    if rng.random() < 0.8:                                          # cotes extérieures
        off = rng.randint(14, 28); col = (80, 80, 80)
        for (p, q) in ((((x0, y0 - off), (x0 + bw, y0 - off))), ((x0 - off, y0), (x0 - off, y0 + bh))):
            dr.line([p, q], fill=col, width=1)
            for e in (p, q): dr.line([(e[0] - 3, e[1] - 3), (e[0] + 3, e[1] + 3)], fill=col, width=1)
            mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
            dr.text((mx, my - 7 if p[1] == q[1] else my), '%.2f' % (math.hypot(q[0] - p[0], q[1] - p[1]) / ppm), fill=col, font=_font(9), anchor='mm')
    # --- dégradations ---
    if rng.random() < 0.5: pil = pil.filter(ImageFilter.GaussianBlur(rng.uniform(0.3, 1.1)))
    arr = np.asarray(pil).astype(np.float32)
    if rng.random() < 0.7: arr += nr.normal(0, rng.uniform(1, 8), arr.shape)
    arr = (arr - 128) * rng.uniform(0.75, 1.15) + 128 + rng.uniform(-15, 15)
    if rng.random() < 0.08: arr = 255 - arr                         # plans en négatif
    pil = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    if rng.random() < 0.6:
        buf = io.BytesIO(); pil.save(buf, 'JPEG', quality=rng.randint(35, 90)); pil = Image.open(buf).convert('RGB')
    Y = (wall.astype(np.uint8) * 1) | (opens.astype(np.uint8) * 2) | (rooms.astype(np.uint8) * 4)
    return np.asarray(pil).transpose(2, 0, 1).copy(), Y

if __name__ == '__main__':
    import sys, time
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 8; t = time.time()
    tiles = []
    for s in range(n):
        x, y = make_plan(s)
        ov = x.transpose(1, 2, 0).astype(np.float32) * 0.5
        ov[..., 0] += (y & 1) * 200; ov[..., 2] += ((y >> 1) & 1) * 220; ov[..., 1] += ((y >> 2) & 1) * 70
        tiles.append(np.concatenate([x.transpose(1, 2, 0), np.clip(ov, 0, 255).astype(np.uint8)], 0))
    print('%.0f ms par plan' % ((time.time() - t) / n * 1000))
    Image.fromarray(np.concatenate(tiles, 1)).save(sys.argv[2] if len(sys.argv) > 2 else 'synth-apercu.png')
