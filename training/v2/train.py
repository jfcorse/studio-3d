# %% [markdown]
# # Studio 3D — modèle de détection des murs, version 2 — 2/2 : entraînement (GPU)
#
# **Avant de lancer** : ce carnet reprend la sortie du carnet 1/2 (préparation des données). Dans le panneau de droite :
# 1. *Input → Add Input → Your Work (ou Notebook Output Files)* → choisir le carnet **« Studio 3D — v2 — 1/2 préparation »** (celui qui a fini son *Save & Run All*).
# 2. *Session options* : **Accelerator = GPU T4 x2**, **Internet = On**.
# 3. *Run All* (ou *Save Version → Save & Run All (Commit)* : le calcul continue navigateur fermé).
#
# **Durée** : environ 3 h au total (≈ 10 min de préparation + `TRAIN_MINUTES` d'entraînement + export). Le quota GPU est consommé pendant toute la durée.
# Pour vérifier d'abord que tout fonctionne (≈ 5 min), mettre `QUICK = True` dans la cellule suivante.
#
# **Résultat** : `murs.onnx` (un seul fichier, entrée 1×3×640×640 pixels 0..255), à déposer dans le dossier `Plan/`.

# %%
QUICK = False          # True : essai rapide de quelques minutes pour vérifier que tout marche (le modèle obtenu est sans valeur)
TRAIN_MINUTES = 150    # durée de l'entraînement proprement dit (le taux d'apprentissage suit cette durée)
BATCH = 16
CROP = 512             # taille des morceaux d'apprentissage tirés des plans 640 × 640
BASE = 24              # largeur du modèle (24 → environ 4,4 millions de paramètres)
PEAK_LR = 8e-4
N_SYN, N_SYN_VAL = 3000, 150   # plans synthétiques d'entraînement / de validation
P_SYN = 0.35           # part des plans synthétiques dans chaque lot
STEPS_PER_EVAL = 200
if QUICK: TRAIN_MINUTES, N_SYN, N_SYN_VAL, STEPS_PER_EVAL = 2.5, 60, 20, 25

# %%
!pip -q install onnx onnxruntime
import os, glob, json, time, math, random, copy, threading, queue
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
dev = 'cuda' if torch.cuda.is_available() else 'cpu'
NG = torch.cuda.device_count()
print('torch', torch.__version__, '| GPU :', [torch.cuda.get_device_name(i) for i in range(NG)] or 'aucun (très lent !)')

# %% [markdown]
# ## 1. Données
# Plans CubiCasa5k préparés par le carnet 1/2 + plans synthétiques générés ici (traits nets, cloisons fines, portes et fenêtres variées).

# %%
found = glob.glob('/kaggle/input/**/meta.json', recursive=True) + glob.glob('/kaggle/working/meta.json')
assert found, "meta.json introuvable : ajoute la sortie du carnet 1/2 comme « Input » (voir l'en-tête du carnet)"
D = os.path.dirname(found[0]); meta = json.load(open(found[0])); S = meta['S']
print('données :', D, meta)
Xtr_cc = np.load(D + '/cc_tr_X.npy', mmap_mode='r'); Ytr_cc = np.load(D + '/cc_tr_Y.npy', mmap_mode='r')
Xva_cc = np.load(D + '/cc_va_X.npy', mmap_mode='r'); Yva_cc = np.load(D + '/cc_va_Y.npy', mmap_mode='r')
ntr, nva = (120, 30) if QUICK else (meta['ntr'], meta['nva'])   # lignes réellement remplies (les plans illisibles laissent des lignes vides à la fin)
Xtr_cc, Ytr_cc, Xva_cc, Yva_cc = Xtr_cc[:ntr], Ytr_cc[:ntr], Xva_cc[:nva], Yva_cc[:nva]
print('CubiCasa :', len(Xtr_cc), 'entraînement,', len(Xva_cc), 'validation')

# %%
import synth
from multiprocessing import Pool
def gen(n, seed0):
    X = np.zeros((n, 3, S, S), np.uint8); Y = np.zeros((n, S, S), np.uint8); t = time.time()
    with Pool(min(4, os.cpu_count() or 1)) as p:
        for k, (x, y) in enumerate(p.imap(synth.make_plan, range(seed0, seed0 + n), chunksize=8)):
            X[k] = x; Y[k] = y
    print('%d plans synthétiques en %d s' % (n, time.time() - t)); return X, Y
Xtr_sy, Ytr_sy = gen(N_SYN, 1000)
Xva_sy, Yva_sy = gen(N_SYN_VAL, 900000)

# %% [markdown]
# Contrôle : quelques plans réels et synthétiques avec leurs masques (murs rouge, ouvertures bleu, intérieur vert).

# %%
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from IPython.display import Image as IPImage, display
def overlay(x, y):
    im = np.array(x).transpose(1, 2, 0); ov = im.astype(float) / 255 * 0.5; y = np.array(y)
    ov[..., 0] += (y & 1) * 0.8; ov[..., 2] += ((y >> 1) & 1) * 0.85; ov[..., 1] += ((y >> 2) & 1) * 0.3
    return np.clip(ov, 0, 1)
fig, ax = plt.subplots(2, 4, figsize=(20, 10))
for j, (X, Y, i) in enumerate([(Xtr_cc, Ytr_cc, 3 % len(Xtr_cc)), (Xtr_cc, Ytr_cc, 77 % len(Xtr_cc)), (Xtr_sy, Ytr_sy, 1), (Xtr_sy, Ytr_sy, 2)]):
    ax[0, j].imshow(np.array(X[i]).transpose(1, 2, 0)); ax[0, j].axis('off'); ax[1, j].imshow(overlay(X[i], Y[i])); ax[1, j].axis('off')
plt.tight_layout(); plt.savefig('/kaggle/working/controle-donnees.png', dpi=50); display(IPImage('/kaggle/working/controle-donnees.png'))

# %% [markdown]
# ## 2. Modèle, augmentations, perte

# %%
def blk(i, o): return nn.Sequential(nn.Conv2d(i, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(True), nn.Conv2d(o, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(True))
class UNet(nn.Module):
    def __init__(s, c=16):
        super().__init__()
        s.e1, s.e2, s.e3, s.e4, s.b = blk(3, c), blk(c, 2 * c), blk(2 * c, 4 * c), blk(4 * c, 8 * c), blk(8 * c, 16 * c)
        s.u4, s.d4 = nn.ConvTranspose2d(16 * c, 8 * c, 2, 2), blk(16 * c, 8 * c)
        s.u3, s.d3 = nn.ConvTranspose2d(8 * c, 4 * c, 2, 2), blk(8 * c, 4 * c)
        s.u2, s.d2 = nn.ConvTranspose2d(4 * c, 2 * c, 2, 2), blk(4 * c, 2 * c)
        s.u1, s.d1 = nn.ConvTranspose2d(2 * c, c, 2, 2), blk(2 * c, c)
        s.out = nn.Conv2d(c, 3, 1); s.p = nn.MaxPool2d(2)
    def forward(s, x, logits=False):
        x = x / 127.5 - 1                      # entrée : pixels 0..255 (RVB), normalisés dans le modèle
        a = s.e1(x); b = s.e2(s.p(a)); c = s.e3(s.p(b)); d = s.e4(s.p(c)); m = s.b(s.p(d))
        d = s.d4(torch.cat([s.u4(m), d], 1)); c = s.d3(torch.cat([s.u3(d), c], 1)); b = s.d2(torch.cat([s.u2(c), b], 1)); a = s.d1(torch.cat([s.u1(b), a], 1))
        o = s.out(a)
        return o if logits else torch.sigmoid(o)   # 3 masques : murs, ouvertures, intérieur
net = UNet(BASE).to(dev)
print(round(sum(p.numel() for p in net.parameters()) / 1e6, 2), 'M de paramètres')
trainer = nn.DataParallel(net) if NG > 1 else net
ema = copy.deepcopy(net).eval()
for p in ema.parameters(): p.requires_grad_(False)
def ema_update(n_step):
    d = min(0.999, (1 + n_step) / (10 + n_step))
    ep = list(ema.parameters()); mp = [p.detach() for p in net.parameters()]
    torch._foreach_mul_(ep, d); torch._foreach_add_(ep, mp, alpha=1 - d)
    for be, b in zip(ema.buffers(), net.buffers()): be.copy_(b)

def unpack(y):   # (B,H,W) uint8 bitmask -> (B,3,H,W) float 0/1
    return torch.stack([(y & 1), (y >> 1) & 1, (y >> 2) & 1], 1).float()

def augment(xb, yb):
    """xb (B,3,S,S) uint8 et yb (B,S,S) uint8 sur GPU -> morceaux CROP x CROP augmentés (x float 0..255, y float 0/1)."""
    B = xb.shape[0]; x = xb.float(); y = unpack(yb)
    s = random.uniform(0.8, 1.4); n = int(round(S * s))
    x = F.interpolate(x, size=(n, n), mode='bilinear', align_corners=False); y = (F.interpolate(y, size=(n, n), mode='bilinear', align_corners=False) > 0.5).float()
    xs, ys = [], []
    for i in range(B):
        oy, ox = random.randint(0, n - CROP), random.randint(0, n - CROP)
        a, b = x[i, :, oy:oy + CROP, ox:ox + CROP], y[i, :, oy:oy + CROP, ox:ox + CROP]
        if random.random() < .5: a, b = a.flip(2), b.flip(2)
        if random.random() < .5: a, b = a.flip(1), b.flip(1)
        k = random.randint(0, 3)
        if k: a, b = torch.rot90(a, k, (1, 2)), torch.rot90(b, k, (1, 2))
        xs.append(a); ys.append(b)
    x = torch.stack(xs); y = torch.stack(ys)
    r = lambda: torch.rand(B, 1, 1, 1, device=x.device)
    x = torch.where(r() < .15, 255 - x, x)                                        # plans en négatif
    x = torch.where(r() < .30, x.mean(1, keepdim=True).expand_as(x), x)           # niveaux de gris
    x = torch.where(r() < .60, (x - 128) * (0.6 + 0.7 * r()) + 128 + (r() - .5) * 60, x)   # contraste, luminosité
    x = torch.where(r() < .25, F.avg_pool2d(x, 3, 1, 1, count_include_pad=False), x)       # flou léger
    low = F.interpolate(F.interpolate(x, scale_factor=0.5, mode='area'), size=x.shape[2:], mode='bilinear', align_corners=False)
    x = torch.where(r() < .25, low, x)                                            # image de basse résolution
    x = x + torch.randn_like(x) * (r() < .4).float() * 12 * r()                   # bruit
    return x.clamp(0, 255), y

PW = torch.tensor([1.5, 3.0, 1.0], device=dev).view(1, 3, 1, 1)   # les murs fins et surtout les ouvertures sont rares : poids plus forts
DW = torch.tensor([1.0, 1.5, 0.5], device=dev)
def loss_fn(lg, y):
    lg = lg.float(); bce = F.binary_cross_entropy_with_logits(lg, y, pos_weight=PW)
    p = torch.sigmoid(lg); i = (p * y).sum((2, 3)); d = (1 - (2 * i + 1) / (p.sum((2, 3)) + y.sum((2, 3)) + 1)).mean(0)
    return bce + (d * DW).sum() / DW.sum()

# %% [markdown]
# ## 3. Évaluation (sur les plans de validation, avec les poids lissés « EMA »)

# %%
T_WALL = [0.2, 0.25, 0.3, 0.35, 0.4, 0.5]; T_OPEN = [0.3, 0.4, 0.5, 0.6]; T_ROOM = [0.5]
@torch.no_grad()
def evaluate(model, X, Y, bs=8):
    model.eval(); I = {k: np.zeros(len(t)) for k, t in (('w', T_WALL), ('o', T_OPEN), ('r', T_ROOM))}; U = {k: np.zeros(len(v)) for k, v in I.items()}
    for s in range(0, len(X), bs):
        x = torch.from_numpy(np.ascontiguousarray(X[s:s + bs])).to(dev).float(); y = unpack(torch.from_numpy(np.ascontiguousarray(Y[s:s + bs])).to(dev)) > 0.5
        with torch.autocast('cuda', enabled=dev == 'cuda'): p = model(x)
        p = p.float()
        for ch, k, T in ((0, 'w', T_WALL), (1, 'o', T_OPEN), (2, 'r', T_ROOM)):
            for j, t in enumerate(T):
                q = p[:, ch] > t; g = y[:, ch]
                I[k][j] += (q & g).sum().item(); U[k][j] += (q | g).sum().item()
    return {k: I[k] / np.maximum(U[k], 1) for k in I}
def summary(r):   # IoU aux seuils de référence : murs 0.3, ouvertures 0.5, intérieur 0.5
    return r['w'][T_WALL.index(0.3)], r['o'][T_OPEN.index(0.5)], r['r'][0]
def score(model):
    a = evaluate(model, Xva_cc, Yva_cc); b = evaluate(model, Xva_sy, Yva_sy)
    sa, sb = summary(a), summary(b)
    return 0.7 * (sa[0] + sa[1]) / 2 + 0.3 * (sb[0] + sb[1]) / 2, sa, sb

# %% [markdown]
# ## 4. Entraînement
# Le taux d'apprentissage suit le temps écoulé (montée courte puis descente en cosinus jusqu'à `TRAIN_MINUTES`). Toutes les 200 étapes, on évalue le modèle lissé
# et on garde le meilleur. Colonnes : IoU murs / ouvertures / intérieur sur les plans réels (CC) puis synthétiques (syn).

# %%
def producer(q, stop):
    nc, ns = len(Xtr_cc), len(Xtr_sy)
    while not stop.is_set():
        xs, ys = [], []
        for _ in range(BATCH):
            if random.random() < P_SYN: j = random.randrange(ns); xs.append(Xtr_sy[j]); ys.append(Ytr_sy[j])
            else: j = random.randrange(nc); xs.append(np.asarray(Xtr_cc[j])); ys.append(np.asarray(Ytr_cc[j]))
        bx, by = torch.from_numpy(np.stack(xs)), torch.from_numpy(np.stack(ys))
        q.put((bx.pin_memory(), by.pin_memory()) if dev == 'cuda' else (bx, by))
q = queue.Queue(maxsize=4); stop = threading.Event()
for _ in range(2): threading.Thread(target=producer, args=(q, stop), daemon=True).start()

opt = torch.optim.AdamW(net.parameters(), PEAK_LR, weight_decay=1e-4)
try: scaler = torch.amp.GradScaler('cuda', enabled=dev == 'cuda')
except Exception: scaler = torch.cuda.amp.GradScaler(enabled=dev == 'cuda')
def lr_at(frac): return PEAK_LR * frac / 0.03 if frac < 0.03 else PEAK_LR * (0.02 + 0.98 * 0.5 * (1 + math.cos(math.pi * (frac - 0.03) / 0.97)))
best, hist, step, t0, run = -1, [], 0, time.time(), []
def checkpoint():
    global best
    sc, a, b = score(ema)
    el = (time.time() - t0) / 60
    print('%5.1f min | étape %5d | perte %.3f | CC %.3f / %.3f / %.3f | syn %.3f / %.3f / %.3f | score %.3f %s' % (
        el, step, np.mean(run[-STEPS_PER_EVAL:]), *a, *b, sc, '  ← meilleur' if sc > best else ''))
    if sc > best: best = sc; torch.save(ema.state_dict(), '/kaggle/working/best.pt')
    hist.append((step, sc))
while True:
    frac = (time.time() - t0) / 60 / TRAIN_MINUTES
    if frac >= 1: break
    for g in opt.param_groups: g['lr'] = lr_at(frac)
    xb, yb = q.get(); xb, yb = xb.to(dev, non_blocking=True), yb.to(dev, non_blocking=True)
    x, y = augment(xb, yb)
    trainer.train()
    with torch.autocast('cuda', enabled=dev == 'cuda'): lg = trainer(x, logits=True)
    loss = loss_fn(lg, y)
    opt.zero_grad(set_to_none=True); scaler.scale(loss).backward(); scaler.unscale_(opt)
    nn.utils.clip_grad_norm_(net.parameters(), 5.0); scaler.step(opt); scaler.update()
    step += 1; ema_update(step); run.append(loss.item() if step % 10 == 0 else (run[-1] if run else 1.0))
    if step % STEPS_PER_EVAL == 0: checkpoint()
stop.set()
checkpoint()
print('terminé : %d étapes en %.0f min (%.1f étapes/s) ; meilleur score %.3f' % (step, (time.time() - t0) / 60, step / (time.time() - t0), best))

# %% [markdown]
# ## 5. Choix des seuils
# Le tableau donne l'IoU selon le seuil de décision. Les valeurs retenues par l'application (`ML.wall`, `ML.open`) seront réglées d'après ces lignes.

# %%
ema.load_state_dict(torch.load('/kaggle/working/best.pt', map_location=dev))
for nom, X, Y in (('CubiCasa (validation)', Xva_cc, Yva_cc), ('synthétiques (validation)', Xva_sy, Yva_sy)):
    r = evaluate(ema, X, Y); print(nom)
    print('  murs        seuil', T_WALL, '→ IoU', np.round(r['w'], 3))
    print('  ouvertures  seuil', T_OPEN, '→ IoU', np.round(r['o'], 3))
    print('  intérieur   seuil', T_ROOM, '→ IoU', np.round(r['r'], 3))
import matplotlib.pyplot as plt
fig, ax = plt.subplots(3, 4, figsize=(20, 15)); ema.eval()
for j, i in enumerate(np.random.RandomState(1).choice(len(Xva_cc), 4, replace=False)):
    x = torch.from_numpy(np.ascontiguousarray(Xva_cc[i:i + 1])).to(dev).float()
    with torch.no_grad(): p = ema(x)[0].float().cpu().numpy()
    pred = ((p[0] > .3) * 1 | (p[1] > .5) * 2 | (p[2] > .5) * 4).astype(np.uint8)
    ax[0, j].imshow(np.array(Xva_cc[i]).transpose(1, 2, 0)); ax[1, j].imshow(overlay(Xva_cc[i], Yva_cc[i])); ax[2, j].imshow(overlay(Xva_cc[i], pred))
    for k in range(3): ax[k, j].axis('off')
ax[0, 0].set_title('plan'); ax[1, 0].set_title('attendu'); ax[2, 0].set_title('prédit')
plt.tight_layout(); plt.savefig('/kaggle/working/controle-predictions.png', dpi=45); display(IPImage('/kaggle/working/controle-predictions.png'))

# %% [markdown]
# ## 6. Export `murs.onnx` (un seul fichier)

# %%
import onnx, onnxruntime as ort
m = copy.deepcopy(ema).cpu().float().eval()
dummy = torch.rand(1, 3, S, S) * 255
raw = '/kaggle/working/murs_raw.onnx'
try: torch.onnx.export(m, dummy, raw, input_names=['input'], output_names=['output'], opset_version=17, dynamo=False)
except TypeError: torch.onnx.export(m, dummy, raw, input_names=['input'], output_names=['output'], opset_version=17)
mod = onnx.load(raw)   # recharge aussi d'éventuelles données externes
onnx.save(mod, '/kaggle/working/murs.onnx', save_as_external_data=False)
for f in glob.glob('/kaggle/working/murs_raw*'): os.remove(f)
print('murs.onnx :', round(os.path.getsize('/kaggle/working/murs.onnx') / 1e6, 1), 'Mo ; fichiers :', sorted(os.listdir('/kaggle/working')))
sess = ort.InferenceSession('/kaggle/working/murs.onnx', providers=['CPUExecutionProvider'])
xv = np.ascontiguousarray(Xva_cc[0:1]).astype(np.float32)
t = time.time(); o = sess.run(None, {'input': xv})[0]; dt = time.time() - t
with torch.no_grad(): ref = m(torch.from_numpy(xv)).numpy()
print('écart max ONNX / PyTorch : %.5f | forme %s | %.1f s pour un plan sur ce processeur' % (np.abs(o - ref).max(), o.shape, dt))
print('→ télécharger /kaggle/working/murs.onnx (onglet Output) et le déposer dans le dossier Plan/ ; indiquer aussi les lignes de seuils ci-dessus.')
