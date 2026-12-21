"""Opt-in Physika rigid-body fixture. Run with Python, not Blender's Python."""
import argparse
from importlib.metadata import version
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
args = parser.parse_args()
if version("physika") != "0.3.0":
    raise SystemExit("This fixture is pinned to Physika 0.3.0")
out = args.output.resolve()
out.mkdir()

# Import only after checking the installed version. Do not install a Blender extension.
from physika import Material, Scene

scene = Scene(fps=30, substeps=12, iterations=24)
scene.box("Table", (5, 4, .24), static=True, position=(0, 0, -.12))
scene.sphere("Ball", .24, position=(0, 0, 1.42), mass=1,
             material=Material(friction=.7, restitution=0))
take = scene.bake(out/"ball.vsim", frames=42, threads=2)
ticks = list(take.ticks())
assert ticks == list(range(42))
assert take.fps == 30

initial = take.poses(0)
active = [i for i, (p, _) in initial.items() if abs(p[2]-1.42)<.01]
assert len(active) == 1, "Expected one sphere above the table"
key = active[0]
bottoms = [float(take.poses(f)[key][0][2])-.24 for f in ticks]
assert all(math.isfinite(z) for z in bottoms)
contact = next(f for f in ticks if bottoms[f]<.035)
assert 8 <= contact <= 25, "Unreasonable first contact"
assert min(bottoms) > -.035, "Unexpected table penetration"
assert abs(bottoms[-1]) < .035, "Sphere did not settle near the table"
take.export(out/"ball.glb")
with (out/"contact.json").open("x", encoding="utf-8") as dest:
    json.dump({"engine":"Physika 0.3.0 standalone", "fps":30, "first_contact_tick":contact,
               "guflix_contact_frame":contact, "bottoms_z":bottoms}, dest, indent=2)
print("Physika first visible contact candidate:",contact)
