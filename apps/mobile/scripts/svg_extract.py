import re, json, sys, math
import xml.etree.ElementTree as ET
from pathlib import Path
SVG_NS = '{http://www.w3.org/2000/svg}'
import os
# Dossier des plans SVG du Mega Serena (MSE-*.svg), non versionnés : variable MSE_SVG_DIR,
# sinon le dossier « Documents » voisin du dépôt.
DOCS = Path(os.environ.get('MSE_SVG_DIR') or Path(__file__).resolve().parents[4] / 'Documents')

def mul(a, b):  # a * b, matrices as (a,b,c,d,e,f)
    return (a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1], a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
            a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5])
def parse_transform(t):
    m = (1,0,0,1,0,0)
    if not t: return m
    for name, args in re.findall(r'(\w+)\s*\(([^)]*)\)', t):
        v = [float(x) for x in re.split(r'[ ,]+', args.strip()) if x]
        if name == 'matrix': m = mul(m, tuple(v))
        elif name == 'translate': m = mul(m, (1,0,0,1,v[0], v[1] if len(v) > 1 else 0))
        elif name == 'scale': m = mul(m, (v[0], 0, 0, v[1] if len(v) > 1 else v[0], 0, 0))
    return m
def apply(m, x, y): return (m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5])

TOK = re.compile(r'[MmLlHhVvCcSsQqTtZzAa]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?')
def flatten_path(d):
    toks = TOK.findall(d); i = 0; cmd = None
    cur = (0.0, 0.0); start = cur; pts = []; last_c = None
    def num():
        nonlocal i; v = float(toks[i]); i += 1; return v
    while i < len(toks):
        if re.match(r'[A-Za-z]', toks[i]): cmd = toks[i]; i += 1
        elif cmd is None: break
        rel = cmd.islower(); C = cmd.upper(); ox, oy = cur if rel else (0, 0)
        if C == 'Z':
            cur = start; pts.append(cur); cmd = None; continue
        if C == 'M':
            x, y = num()+ox, num()+oy; cur = start = (x, y); pts.append(cur); cmd = 'l' if rel else 'L'; continue
        if C == 'L':
            x, y = num()+ox, num()+oy; cur = (x, y); pts.append(cur); continue
        if C == 'H':
            x = num() + (cur[0] if rel else 0); cur = (x, cur[1]); pts.append(cur); continue
        if C == 'V':
            y = num() + (cur[1] if rel else 0); cur = (cur[0], y); pts.append(cur); continue
        if C == 'C':
            p = [num() for _ in range(6)]
            c1 = (p[0]+ox, p[1]+oy); c2 = (p[2]+ox, p[3]+oy); e = (p[4]+ox, p[5]+oy)
            for k in range(1, 9):
                t = k/8; mt = 1-t
                pts.append((mt**3*cur[0]+3*mt*mt*t*c1[0]+3*mt*t*t*c2[0]+t**3*e[0], mt**3*cur[1]+3*mt*mt*t*c1[1]+3*mt*t*t*c2[1]+t**3*e[1]))
            last_c = c2; cur = e; continue
        if C == 'S':
            p = [num() for _ in range(4)]
            c1 = (2*cur[0]-last_c[0], 2*cur[1]-last_c[1]) if last_c else cur
            c2 = (p[0]+ox, p[1]+oy); e = (p[2]+ox, p[3]+oy)
            for k in range(1, 9):
                t = k/8; mt = 1-t
                pts.append((mt**3*cur[0]+3*mt*mt*t*c1[0]+3*mt*t*t*c2[0]+t**3*e[0], mt**3*cur[1]+3*mt*mt*t*c1[1]+3*mt*t*t*c2[1]+t**3*e[1]))
            last_c = c2; cur = e; continue
        if C == 'Q':
            p = [num() for _ in range(4)]
            c = (p[0]+ox, p[1]+oy); e = (p[2]+ox, p[3]+oy)
            for k in range(1, 9):
                t = k/8; mt = 1-t
                pts.append((mt*mt*cur[0]+2*mt*t*c[0]+t*t*e[0], mt*mt*cur[1]+2*mt*t*c[1]+t*t*e[1]))
            cur = e; continue
        if C == 'A':  # arc: approximate as straight segment to endpoint
            for _ in range(5): num()
            x, y = num()+ox, num()+oy; cur = (x, y); pts.append(cur); continue
        raise ValueError('unsupported ' + cmd)
    return pts

def walk(el, m, out, ancestors):
    t = parse_transform(el.get('transform'))
    m = mul(m, t)
    out.append((el, m, ancestors))
    for ch in el:
        walk(ch, m, out, ancestors + [el.get('id') or ''])

def extract(path):
    root = ET.parse(path).getroot()
    items = []
    walk(root, (1,0,0,1,0,0), items, [])
    return items

def tag(el): return el.tag.replace(SVG_NS, '')

if __name__ == '__main__':
    for name in sys.argv[1:]:
        items = extract(DOCS / name)
        print('==', name)
        for el, m, anc in items:
            if tag(el) == 'path' and el.get('id') and re.search(r'demarcation|verre|haute|path6762|path67', el.get('id')):
                pts = [apply(m, x, y) for x, y in flatten_path(el.get('d', ''))]
                if not pts: continue
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                print(f"  path {el.get('id')}: n={len(pts)} x[{min(xs):.1f},{max(xs):.1f}] y[{min(ys):.1f},{max(ys):.1f}]")
            if tag(el) == 'rect' and el.get('id', '').endswith('-2') and el.get('id', '').startswith('_'):
                x = float(el.get('x')); y = float(el.get('y'))
                px, py = apply(m, x, y)
                print(f"  rect {el.get('id')} at ({px:.1f},{py:.1f}) w={el.get('width')}")
            if tag(el) == 'text' and el.get('id', '').startswith('text'):
                print(f"  text {el.text} at ({apply(m,0,0)[0]:.1f},{apply(m,0,0)[1]:.1f})") if False else None
    print('done')
