# %% [markdown]
# # Studio 3D — modèle de détection des murs, version 2 — 1/2 : préparation des données (CPU)
#
# Ce carnet **ne consomme pas le quota GPU** : il prépare les 4 600 plans de CubiCasa5k (proportions conservées, 640 × 640, murs et ouvertures
# fins conservés) et les enregistre dans le dossier de sortie. Le carnet 2/2 (entraînement, GPU) les reprend ensuite.
#
# **Réglages Kaggle (panneau de droite, *Session options*)** : **Accelerator = None** (CPU seulement), **Internet = On**.
# Puis *Save Version → Save & Run All (Commit)* : le calcul continue même navigateur fermé. Durée : environ 20 min de téléchargement et 20 à 40 min de préparation.
#
# À la fin, la sortie (*Output*) contient 4 fichiers `.npy` (environ 7,5 Go) et `meta.json`.
#
# Données : CubiCasa5k (licence CC BY-NC 4.0 : usage non commercial). Le modèle qui en dérive : usage personnel uniquement.

# %%
import os
os.makedirs('/kaggle/temp', exist_ok=True)
os.chdir('/kaggle/temp')
!pip -q install svgpathtools lmdb shapely opencv-python-headless
!git clone -q https://github.com/CubiCasa/CubiCasa5k.git || true
os.chdir('/kaggle/temp/CubiCasa5k')
print(os.getcwd(), os.cpu_count(), 'cœurs')

# %% [markdown]
# ## 1. Données (≈ 5 Go à télécharger)

# %%
import os
if not os.path.exists('data/cubicasa5k/train.txt'):
    !wget -q -c https://zenodo.org/record/2613548/files/cubicasa5k.zip -O cubicasa5k.zip
    !unzip -q -o cubicasa5k.zip -d data
    !rm -f cubicasa5k.zip
!ls data/cubicasa5k | head

# %% [markdown]
# ## 2. Correctif NumPy 2 et fonction de préparation
#
# Chaque plan est réduit pour que son grand côté fasse 640 px, **sans être déformé**, puis centré sur un fond blanc de 640 × 640. Les masques sont
# réduits par moyenne de surface (et non par « plus proche voisin ») : un mur de 3 px ne disparaît plus. Bits du masque : 1 = mur, 2 = porte/fenêtre, 4 = intérieur.

# %%
import importlib, time, numpy as np, torch, torch.nn.functional as F, json
from multiprocessing import Pool
f = 'floortrans/loaders/svg_utils.py'; t = open(f).read()
t = t.replace('X[i] = new_x', 'X[i] = np.asarray(new_x).item()').replace('Y[i] = new_y', 'Y[i] = np.asarray(new_y).item()')
open(f, 'w').write(t)
import floortrans.loaders.svg_utils as su, floortrans.loaders.house as hs, floortrans.loaders.svg_loader as sl
for m in (su, hs, sl): importlib.reload(m)   # dans cet ordre : house et svg_loader ont copié get_icon
from floortrans.loaders.svg_loader import FloorplanSVG
S = 640
DS = None
def init(txt):
    global DS
    torch.set_num_threads(1)
    DS = FloorplanSVG('data/cubicasa5k/', txt, format='txt', original_size=True)
def work(i):
    try:
        s = DS[i]; img = s['image'][None].float(); lab = s['label']
        H, W = img.shape[2:]; k = S / max(H, W); nh, nw = max(1, round(H * k)), max(1, round(W * k))
        im = F.interpolate(img, size=(nh, nw), mode='bilinear', align_corners=False, antialias=True)[0]
        im = ((im + 1) * 127.5).clamp(0, 255).byte().numpy()
        m = torch.stack([(lab[0] == 2).float(), ((lab[1] == 1) | (lab[1] == 2)).float(), (lab[0] >= 3).float()])[None]
        m = F.interpolate(m, size=(nh, nw), mode='area')[0].numpy()
        y = ((m[0] > 0.3) * 1 | (m[1] > 0.3) * 2 | (m[2] > 0.5) * 4).astype(np.uint8)
        X = np.full((3, S, S), 255, np.uint8); Y = np.zeros((S, S), np.uint8)
        oy, ox = (S - nh) // 2, (S - nw) // 2
        X[:, oy:oy + nh, ox:ox + nw] = im; Y[oy:oy + nh, ox:ox + nw] = y
        return i, X, Y
    except Exception as e:
        return i, None, repr(e)

def prepare(txt, name):
    n = len(open('data/cubicasa5k/' + txt).read().split())
    Xo = np.lib.format.open_memmap(f'/kaggle/working/{name}_X.npy', 'w+', np.uint8, (n, 3, S, S))
    Yo = np.lib.format.open_memmap(f'/kaggle/working/{name}_Y.npy', 'w+', np.uint8, (n, S, S))
    k = fails = 0; t0 = time.time()
    with Pool(max(1, (os.cpu_count() or 2)), initializer=init, initargs=(txt,)) as pool:
        for i, X, Y in pool.imap(work, range(n), chunksize=4):
            if X is None:
                fails += 1
                if fails <= 3: print('plan illisible', i, Y)
                continue
            Xo[k] = X; Yo[k] = Y; k += 1
            if k % 300 == 0: print(name, k, '/', n, int(time.time() - t0), 's')
    Xo.flush(); Yo.flush(); del Xo, Yo
    print(name, ':', k, 'plans,', fails, 'illisibles,', int(time.time() - t0), 's')
    return k
ntr = prepare('train.txt', 'cc_tr')
nva = prepare('val.txt', 'cc_va')
json.dump({'S': S, 'ntr': ntr, 'nva': nva}, open('/kaggle/working/meta.json', 'w'))
print('terminé :', ntr, 'plans d’entraînement,', nva, 'de validation')

# %% [markdown]
# ## 3. Contrôle rapide
# Affiche 4 plans (image et masques superposés : murs rouge, ouvertures bleu, intérieur vert). Les murs doivent suivre les traits épais, sans décalage.

# %%
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from IPython.display import Image, display
X = np.load('/kaggle/working/cc_tr_X.npy', mmap_mode='r'); Y = np.load('/kaggle/working/cc_tr_Y.npy', mmap_mode='r')
print('part moyenne (murs, ouvertures, intérieur) :', [round(float(((Y[:300] >> b) & 1).mean()), 4) for b in range(3)])
fig, ax = plt.subplots(2, 4, figsize=(20, 10))
for j, i in enumerate(np.random.RandomState(0).choice(len(X), 4, replace=False)):
    im = np.array(X[i]).transpose(1, 2, 0); y = np.array(Y[i]); ov = im.astype(float) / 255 * 0.5
    ov[..., 0] += (y & 1) * 0.8; ov[..., 2] += ((y >> 1) & 1) * 0.85; ov[..., 1] += ((y >> 2) & 1) * 0.3
    ax[0, j].imshow(im); ax[0, j].axis('off'); ax[1, j].imshow(np.clip(ov, 0, 1)); ax[1, j].axis('off')
plt.tight_layout(); plt.savefig('/kaggle/working/controle.png', dpi=55); display(Image('/kaggle/working/controle.png'))
