import re, json, sys, math
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svg_extract import extract, tag, flatten_path, apply, DOCS
from pathlib import Path
S = 0.0195          # échelle : 1 unité SVG -> 1 unité 3D (navire ~33 m)
Y0, X0 = 1748.0, 163.0   # poupe (y max) et axe central (x)
def to_world(x, y): return ((Y0 - y) * S - 16.6, (x - X0) * S)  # (longueur, largeur)
def simplify(points, tol=0.04):
    # Retire les points trop proches du précédent sans jamais sauter un coin : garder un
    # point sur deux supprimait le coin arrière tribord et le contour se refermait en
    # diagonale, ce qui ne laissait qu'un demi-plancher à chaque pont.
    kept = []
    for p in points:
        if not kept or math.dist(p, kept[-1]) >= tol: kept.append(p)
    if len(kept) > 2 and math.dist(kept[0], kept[-1]) < tol: kept[-1] = kept[0]
    return kept
decks = {'7': 'MSE-DECK-7.svg', '8': 'MSE-DECK-8_2.svg', '11': 'MSE-DECK-11_2.svg'}
out = {}
for deck, name in decks.items():
    items = extract(DOCS / name)
    outline = None; cabins = []
    for el, m, anc in items:
        i = el.get('id') or ''
        if tag(el) == 'path' and i == 'path6762' and outline is None:
            pts = [apply(m, x, y) for x, y in flatten_path(el.get('d', ''))]
            outline = [[round(v, 2) for v in p] for p in simplify([to_world(*p) for p in pts])]
        m_id = re.fullmatch(r'_(\d{4})-2', i)
        if tag(el) == 'rect' and m_id:
            x = float(el.get('x')); y = float(el.get('y')); w = float(el.get('width')); h = float(el.get('height'))
            cx, cy = apply(m, x + w / 2, y + h / 2)
            wl, wz = to_world(cx, cy)
            cabins.append({'id': m_id.group(1), 'x': round(wl, 2), 'z': round(wz, 2), 'w': round(w * abs(m[0]) * S, 2), 'h': round(h * abs(m[3]) * S, 2)})
    out[deck] = {'outline': outline, 'cabins': cabins}
    print(deck, 'outline pts', len(outline or []), 'cabins', len(cabins))
# Coque vue de dessus (MSE-Background.svg, même repère que les ponts) : proportions ~5,7:1 comme le navire réel (175,4 m x 30,8 m).
hull = None
for el, m, anc in extract(DOCS / 'MSE-Background.svg'):
    if tag(el) == 'path' and el.get('id') == 'path6378':
        pts = [apply(m, x, y) for x, y in flatten_path(el.get('d', ''))]
        # Un point sur deux suffit ici : les quatre coins de la coque restent dans le contour.
        hull = [[round(v, 2) for v in to_world(*p)] for p in pts[::2]]
print('hull pts', len(hull))
ts = "// Généré par apps/mobile/scripts/build_svg_decks.py à partir des plans SVG fournis. Ne pas éditer à la main.\n"
ts += "export const svgDecks: Record<string, { outline: [number, number][]; cabins: { id: string; x: number; z: number; w: number; h: number }[] }> = "
ts += json.dumps(out, separators=(',', ':')) + ";\n"
ts += "export const svgHull: [number, number][] = " + json.dumps(hull, separators=(',', ':')) + ";\n"
dest = Path(__file__).resolve().parents[1] / 'src/features/reservation/boat/svg-decks.generated.ts'
dest.write_text(ts, encoding='utf-8')
print('wrote', dest, len(ts))
