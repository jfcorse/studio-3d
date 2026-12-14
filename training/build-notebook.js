// génère entrainement-murs.ipynb (Colab) et entrainement-murs-kaggle.ipynb : node training/build-notebook.js
const fs=require('fs');
const md=t=>({cell_type:'markdown',metadata:{},source:t.split('\n').map((l,i,a)=>i<a.length-1?l+'\n':l)});
const code=t=>({cell_type:'code',metadata:{},execution_count:null,outputs:[],source:t.split('\n').map((l,i,a)=>i<a.length-1?l+'\n':l)});
const build=K=>{ const W=K?'/kaggle/working/':'', T=K?'/kaggle/temp/':''; return [
md(`# Studio 3D — entraînement du modèle de détection des murs

Ce carnet entraîne un petit réseau (U-Net, ~2 M de paramètres) qui lit l'image d'un plan et dessine 3 masques : **murs**, **portes/fenêtres**, **intérieur des pièces**. Il l'exporte en \`murs.onnx\` (environ 8 Mo), que l'application Studio 3D utilise **hors ligne**.

${K?`**Avant de commencer (Kaggle)** : dans le panneau de droite, *Session options* : **Accelerator = GPU T4 x2**, **Internet = On** (demande un compte validé par téléphone). Puis *Run All*. Compter ~30 min de téléchargement, ~45 min de préparation et ~30 min d'entraînement. Pour que le calcul continue même navigateur fermé : *Save Version → Save & Run All (Commit)*.`:`**Avant de commencer** : menu *Exécution → Modifier le type d'exécution → GPU (T4)*. Puis *Exécution → Tout exécuter*. Compter ~15 min de téléchargement/préparation et ~30 min d'entraînement.`}

Données : CubiCasa5k (5 000 plans annotés, licence CC BY-NC 4.0 : usage non commercial). Le fichier \`murs.onnx\` produit en dérive : usage personnel uniquement.`),
code(`!nvidia-smi -L
!pip -q install onnx onnxscript onnxruntime svgpathtools lmdb shapely opencv-python-headless
${K?`import os; os.makedirs('/kaggle/temp',exist_ok=True)   # gros fichiers : /kaggle/temp (non conservé, sans limite des 20 Go)
%cd /kaggle/temp
!git clone -q https://github.com/CubiCasa/CubiCasa5k.git || true
%cd CubiCasa5k`:`!git clone -q https://github.com/CubiCasa/CubiCasa5k.git
%cd CubiCasa5k`}`),
md(`## 1. Données (≈ 5 Go à télécharger)`),
code(`import os
if not os.path.exists('data/cubicasa5k/train.txt'):
    !wget -q -c https://zenodo.org/record/2613548/files/cubicasa5k.zip -O cubicasa5k.zip
    !unzip -q -o cubicasa5k.zip -d data
!ls data/cubicasa5k | head`),
md(`## 2. Préparation : plans réduits à 512×512 et masques

Classes CubiCasa : pièces (\`2\` = mur, \`0\`/\`1\` = fond/extérieur, le reste = pièces) et icônes (\`1\` = fenêtre, \`2\` = porte).`),
code(`# correctif : le code de CubiCasa (écrit pour NumPy 1) échoue sous NumPy 2 sur 4 lignes
import importlib
f='floortrans/loaders/svg_utils.py'; t=open(f).read()
t=t.replace('X[i] = new_x','X[i] = np.asarray(new_x).item()').replace('Y[i] = new_y','Y[i] = np.asarray(new_y).item()')
open(f,'w').write(t)
import floortrans.loaders.svg_utils as su, floortrans.loaders.house as hs, floortrans.loaders.svg_loader as sl
for m in (su,hs,sl): importlib.reload(m)   # dans cet ordre : house et svg_loader ont copié get_icon
import traceback, numpy as np, torch, torch.nn.functional as F, random, time
from floortrans.loaders.svg_loader import FloorplanSVG
S=512
def prepare(txt, limit):
    ds=FloorplanSVG('data/cubicasa5k/', txt, format='txt', original_size=True)
    n=min(limit,len(ds)); X=np.zeros((n,3,S,S),np.uint8); Y=np.zeros((n,3,S,S),np.uint8); k=0; fails=0; t=time.time()
    for i in range(len(ds)):
        if k>=n: break
        try:
            s=ds[i]; img=s['image'][None].float(); lab=s['label']
            rooms=lab[0][None,None].float(); icons=lab[1][None,None].float()
            img=F.interpolate(img,size=(S,S),mode='bilinear',align_corners=False)
            rooms=F.interpolate(rooms,size=(S,S),mode='nearest')[0,0]; icons=F.interpolate(icons,size=(S,S),mode='nearest')[0,0]
        except Exception as e:
            fails+=1
            if fails<=2: traceback.print_exc()
            if fails>=5 and k==0: raise RuntimeError("5 plans de suite illisibles : envoyer erreur ci-dessus")
            continue
        X[k]=((img[0]+1)*127.5).clamp(0,255).byte().numpy()
        Y[k,0]=(rooms==2).numpy(); Y[k,1]=((icons==1)|(icons==2)).numpy(); Y[k,2]=(rooms>=3).numpy()
        k+=1
        if k%200==0: print(k,'/',n,int(time.time()-t),'s')
    return X[:k],Y[:k]
import os
P='${T}prep.npz'
if os.path.exists(P):
    d=np.load(P); Xtr,Ytr,Xva,Yva=d['Xtr'],d['Ytr'],d['Xva'],d['Yva']; print('préparation retrouvée dans',P)
else:
    Xtr,Ytr=prepare('train.txt',3000)
    Xva,Yva=prepare('val.txt',200)
    np.savez(P,Xtr=Xtr,Ytr=Ytr,Xva=Xva,Yva=Yva); print('sauvegardé dans',P)
print(Xtr.shape,Xva.shape, 'part de murs: %.3f'%Ytr[:,0].mean())`),
md(`## 2 bis. Contrôle des masques (à regarder avant de lancer l'entraînement)

Affiche 4 plans d'entraînement : image, puis masques **murs** (rouge), **ouvertures** (bleu) et **intérieur** (vert) superposés. Les murs rouges doivent suivre exactement les traits épais du plan, sans décalage ni rotation. Si ce n'est pas le cas, **arrêter ici** et m'envoyer la capture.`),
code(`import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from IPython.display import Image, display
print('part moyenne par masque (murs, ouvertures, intérieur) :',Ytr.mean((0,2,3)).round(4),'| validation :',Yva.mean((0,2,3)).round(4))
print('plans sans aucun mur :',int((Ytr[:,0].sum((1,2))==0).sum()),'/',len(Ytr))
fig,ax=plt.subplots(2,4,figsize=(20,10))
for j,i in enumerate(np.random.RandomState(0).choice(len(Xtr),4,replace=False)):
    im=Xtr[i].transpose(1,2,0); ov=im.astype(float)/255*0.5
    for c,col in enumerate([(1,0,0),(0,0.3,1),(0,0.8,0)]):
        m=Ytr[i,c][...,None]*np.array(col)[None,None,:]*(0.9 if c<2 else 0.35); ov=np.clip(ov+m,0,1)
    ax[0,j].imshow(im); ax[0,j].set_title('plan %d'%i); ax[0,j].axis('off')
    ax[1,j].imshow(ov); ax[1,j].set_title('murs rouge / ouvertures bleu / intérieur vert'); ax[1,j].axis('off')
plt.tight_layout(); plt.savefig('controle-masques.png',dpi=60); display(Image('controle-masques.png'))
# contrôle chiffré : les murs doivent être plus sombres que le reste du plan
g=Xtr[:200].mean(1); w=Ytr[:200,0]>0
print('luminosité moyenne : sur les murs %.0f | hors murs %.0f (les murs sont en général plus sombres)'%(g[w].mean(),g[~w].mean()))`),
md(`## 3. Modèle et entraînement`),
code(`import torch, numpy as np, random
import torch.nn as nn, torch.nn.functional as F
def blk(i,o): return nn.Sequential(nn.Conv2d(i,o,3,padding=1,bias=False),nn.BatchNorm2d(o),nn.ReLU(True),nn.Conv2d(o,o,3,padding=1,bias=False),nn.BatchNorm2d(o),nn.ReLU(True))
class UNet(nn.Module):
    def __init__(s,c=16):
        super().__init__()
        s.e1,s.e2,s.e3,s.e4,s.b=blk(3,c),blk(c,2*c),blk(2*c,4*c),blk(4*c,8*c),blk(8*c,16*c)
        s.u4,s.d4=nn.ConvTranspose2d(16*c,8*c,2,2),blk(16*c,8*c)
        s.u3,s.d3=nn.ConvTranspose2d(8*c,4*c,2,2),blk(8*c,4*c)
        s.u2,s.d2=nn.ConvTranspose2d(4*c,2*c,2,2),blk(4*c,2*c)
        s.u1,s.d1=nn.ConvTranspose2d(2*c,c,2,2),blk(2*c,c)
        s.out=nn.Conv2d(c,3,1); s.p=nn.MaxPool2d(2)
    def forward(s,x,logits=False):
        x=x/127.5-1                      # entrée : pixels 0..255 (RVB), normalisés dans le modèle
        a=s.e1(x); b=s.e2(s.p(a)); c=s.e3(s.p(b)); d=s.e4(s.p(c)); m=s.b(s.p(d))
        d=s.d4(torch.cat([s.u4(m),d],1)); c=s.d3(torch.cat([s.u3(d),c],1)); b=s.d2(torch.cat([s.u2(c),b],1)); a=s.d1(torch.cat([s.u1(b),a],1))
        o=s.out(a)
        return o if logits else torch.sigmoid(o)   # 3 masques : murs, ouvertures, intérieur (logits=True : entraînement stable en fp16)
dev='cuda' if torch.cuda.is_available() else 'cpu'
net=UNet().to(dev); print(sum(p.numel() for p in net.parameters())/1e6,'M de paramètres')
opt=torch.optim.AdamW(net.parameters(),5e-4,weight_decay=1e-4)
EP=25; sched=torch.optim.lr_scheduler.OneCycleLR(opt,5e-4,total_steps=EP*((len(Xtr)+7)//8),pct_start=0.2)
def dice(p,y): i=(p*y).sum((2,3)); return 1-((2*i+1)/(p.sum((2,3))+y.sum((2,3))+1)).mean()
def aug(x,y):
    if random.random()<.5: x,y=x.flip(3),y.flip(3)
    if random.random()<.5: x,y=x.flip(2),y.flip(2)
    k=random.randint(0,3); x,y=torch.rot90(x,k,(2,3)),torch.rot90(y,k,(2,3))
    if random.random()<.3: x=255-x                      # plans en négatif / contrastes variés
    if random.random()<.3: g=x.mean(1,keepdim=True); x=g.expand_as(x)   # plans en niveaux de gris
    return x,y
scaler=torch.cuda.amp.GradScaler(enabled=dev=='cuda'); best=-1
for ep in range(EP):
    net.train(); idx=np.random.permutation(len(Xtr)); tl=0
    for i in range(0,len(idx),8):
        b=idx[i:i+8]; x=torch.from_numpy(Xtr[b]).float().to(dev); y=torch.from_numpy(Ytr[b]).float().to(dev); x,y=aug(x,y)
        with torch.autocast(dev,enabled=dev=='cuda'):
            z=net(x,logits=True)
        z=z.float(); p=torch.sigmoid(z); loss=F.binary_cross_entropy_with_logits(z,y)+dice(p,y)
        opt.zero_grad(); scaler.scale(loss).backward(); scaler.unscale_(opt); nn.utils.clip_grad_norm_(net.parameters(),1.0); scaler.step(opt); scaler.update(); sched.step(); tl+=loss.item()
    net.eval(); vl=0; iou=np.zeros(3)
    with torch.no_grad():
        for i in range(0,len(Xva),8):
            x=torch.from_numpy(Xva[i:i+8]).float().to(dev); y=torch.from_numpy(Yva[i:i+8]).float().to(dev); z=net(x,logits=True); p=torch.sigmoid(z)
            vl+=(F.binary_cross_entropy_with_logits(z,y)+dice(p,y)).item()*len(x)
            q=(p>.5).float(); iou+=(((q*y).sum((0,2,3)))/((q+y).clamp(0,1).sum((0,2,3))+1)).cpu().numpy()*len(x)
    vl/=len(Xva); iou/=len(Xva)
    print(f'époque {ep+1}/{EP}  perte {tl/(len(idx)/8):.3f}  validation {vl:.3f}  IoU murs {iou[0]:.2f} ouvertures {iou[1]:.2f} intérieur {iou[2]:.2f}')
    if iou[0]>best: best=iou[0]; torch.save(net.state_dict(),'${W}best.pt')`),
md(`## 4. Export ONNX et contrôle

Entrée \`input\` : image RVB 512×512, valeurs 0..255 (float32). Sortie \`output\` : 3 masques entre 0 et 1 (murs, ouvertures, intérieur des pièces).`),
code(`net.load_state_dict(torch.load('${W}best.pt')); net.eval().cpu()
torch.onnx.export(net,torch.zeros(1,3,S,S),'${W}murs.onnx',input_names=['input'],output_names=['output'],opset_version=12,do_constant_folding=True)
import onnxruntime as ort, os
sess=ort.InferenceSession('${W}murs.onnx'); o=sess.run(None,{'input':Xva[:1].astype(np.float32)})[0]
print('taille : %.1f Mo'%(os.path.getsize('${W}murs.onnx')/1e6),'| sortie',o.shape,'| écart avec PyTorch',float(np.abs(o-net(torch.from_numpy(Xva[:1]).float()).detach().numpy()).max()))
${K?`print('Fichier prêt : ${W}murs.onnx  → à télécharger : panneau de droite, Output (ou onglet Output après un Save Version)')`:`from google.colab import files
files.download('murs.onnx')`}`),
md(`## 5. Et ensuite

Le fichier \`murs.onnx\` téléchargé est à déposer dans \`g:\\Logiciel plan 3D\\Plan\\\` : Claude l'intègre à l'application (onnxruntime-web) et le compare à la détection actuelle sur vos plans.`)
]; };
const meta=K=>K?{kernelspec:{name:'python3',display_name:'Python 3',language:'python'}}:{accelerator:'GPU',colab:{provenance:[]},kernelspec:{name:'python3',display_name:'Python 3'}};
for(const [K,f] of [[false,'entrainement-murs.ipynb'],[true,'entrainement-murs-kaggle.ipynb']]){
  const cells=build(K);
  fs.writeFileSync(__dirname+'/'+f,JSON.stringify({cells,metadata:meta(K),nbformat:4,nbformat_minor:K?5:0},null,1));
  console.log('ok',f,cells.length,'cellules');
}
