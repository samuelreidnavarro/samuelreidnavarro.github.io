"""python3 all.py: builds every thing into ../../stock.js and writes its number where the game loads it. Needs numpy scipy scikit-image trimesh embreex triangle shapely"""
from thing import *
import re, importlib
def everything():
    import donkey; T = dict(donkey=donkey.build, basket=donkey.basket, straps=donkey.straps)
    for m in ("vehicles", "shops", "presses", "others", "beasts", "hands"):
        if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), m + ".py")): T.update(importlib.import_module(m).ALL())
    return T
if __name__ == "__main__":
    D = os.path.dirname(os.path.abspath(__file__)) + "/../../"; only = sys.argv[1:]; P = {}
    for k, t in everything().items():
        if only and k not in only: continue
        P[k] = t().pack(); print(k, P[k][0]["t"], P[k][0]["lod"], len(P[k][1]))
    if only: ship(P, D + "../_part.js"); sys.exit()
    h = ship(P, D + "stock.js"); 
    for f in (D + "things.js", D + "../olival.html"): s = open(f).read(); open(f, "w").write(re.sub(r"stock\.js\?s=\w+", "stock.js?s=" + h, s))
