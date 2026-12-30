"""python -m carlab.preview <car> [views] [--open] : quick studio renders for reviewing a car."""
import importlib
import sys
import time

from . import bl
from .body import Car

L_ = 2.56
VIEWS = {
    "f34": ((-3.6, -3.4, 1.35), (1.15, 0, 0.55), 58, None),
    "r34": ((6.4, -3.3, 1.45), (1.45, 0, 0.60), 58, None),
    "side": ((1.28, -9, 0.70), (1.28, 0, 0.70), 50, 5.0),
    "front": ((-9, 0, 0.70), (0, 0, 0.70), 50, 2.6),
    "rear": ((12, 0, 0.70), (0, 0, 0.70), 50, 2.6),
    "top": ((1.28, 0.001, 9), (1.28, 0, 0), 50, 5.2),
    "in": ((1.75, 0.36, 1.12), (0.2, 0.30, 0.80), 20, None),
    "inside": ((2.6, -2.6, 1.7), (1.3, 0.2, 0.7), 45, None),
    "wheel": ((L_ + 1.0, -2.2, 0.5), (L_, -0.7, 0.31), 60, None),
    "tail": ((5.2, -2.2, 0.95), (3.3, -0.62, 0.68), 70, None),
    "f": ((-3.0, -1.6, 0.9), (-0.5, -0.1, 0.5), 50, None),
    "bay": ((-1.8, -1.4, 2.0), (0.0, 0, 0.7), 45, None),
}


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    out = next((x[6:] for x in sys.argv if x.startswith("--out=")), "/tmp")
    amt = 1.0 if "--open" in sys.argv else 0.0
    t = time.time()
    S = importlib.import_module(f"carlab.cars.{a[0]}").SPEC
    car = Car(S, 0.024 if "--fast" in sys.argv else None).build()
    print(f"built in {time.time()-t:.1f}s, tris", sum(len(p.mesh.F) for p in car.parts))
    bl.reset()
    bl.assemble(car, amt, [n.name for n in car.nodes.values() if n.extras.get("kind") == "option" and not n.extras.get("stock")])
    if hasattr(car, "preview_props"):
        car.preview_props(bl)
    bl.studio((800, 450), 10)
    for v in (a[1].split(",") if len(a) > 1 else ["f34", "r34", "side", "front"]):
        e, tg, ln, orth = VIEWS[v]
        bl.quiet(bl.shoot, f"{out}/{a[0]}_{v}.png", e, tg, ln, orth)
    print(f"done {time.time()-t:.1f}s")


main()
