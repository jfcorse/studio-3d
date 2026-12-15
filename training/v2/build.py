# Convertit les sources « percent » (# %% ) en carnets Jupyter : python build.py
import json, re, sys, os
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.dirname(here)
def cells(src):
    parts = re.split(r'(?m)^# %%(?: \[markdown\])?[ \t]*$', src); heads = re.findall(r'(?m)^# %%( \[markdown\])?[ \t]*$', src)
    res = []
    for h, p in zip(heads, parts[1:]):
        p = p.strip('\n')
        if h:
            p = '\n'.join(l[2:] if l.startswith('# ') else l.lstrip('#') for l in p.split('\n')); res.append(('markdown', p))
        else: res.append(('code', p))
    return res
def nb(cs, extra_before=None):
    out_cells = []
    for kind, text in cs:
        if kind == 'code' and extra_before and extra_before[0] in text:
            out_cells.append(('code', extra_before[1]))
        out_cells.append((kind, text))
    cl = []
    for kind, text in out_cells:
        lines = text.split('\n'); lines = [l + '\n' for l in lines[:-1]] + [lines[-1]]
        c = {'cell_type': kind, 'metadata': {}, 'source': lines}
        if kind == 'code': c['execution_count'] = None; c['outputs'] = []
        cl.append(c)
    return {'cells': cl, 'metadata': {'kernelspec': {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'}, 'language_info': {'name': 'python'}}, 'nbformat': 4, 'nbformat_minor': 5}
def write(name, n):
    p = os.path.join(out, name); json.dump(n, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(p, len(n['cells']), 'cellules')
    for i, c in enumerate(n['cells']):   # contrôle de syntaxe des cellules de code (lignes magiques retirées)
        if c['cell_type'] != 'code': continue
        src = ''.join(c['source'])
        if src.startswith('%%writefile'): continue
        src = '\n'.join(l[:len(l)-len(l.lstrip())] + 'pass' if l.lstrip().startswith(('!', '%')) else l for l in src.split('\n'))
        try: compile(src, name + ' cellule %d' % i, 'exec')
        except SyntaxError as e: print('ERREUR de syntaxe', name, i, e); sys.exit(1)
write('entrainement-v2-1-preparation.ipynb', nb(cells(open(os.path.join(here, 'prep.py'), encoding='utf8').read())))
synth = open(os.path.join(here, 'synth.py'), encoding='utf8').read().rstrip('\n')
write('entrainement-v2-2-entrainement.ipynb', nb(cells(open(os.path.join(here, 'train.py'), encoding='utf8').read()), ('import synth', '%%writefile synth.py\n' + synth)))
