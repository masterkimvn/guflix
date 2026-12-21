"""Review the GLB from rigiddrop.py in Blender without the Physika add-on."""
import argparse
import json
from pathlib import Path
import sys

import bpy

parser = argparse.ArgumentParser()
parser.add_argument("fixture", type=Path)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
folder = args.fixture.resolve()
report = json.loads((folder/"contact.json").read_text(encoding="utf-8"))
assert report["engine"] == "Physika 0.3.0 standalone" and report["fps"] == 30
bottoms = report["bottoms_z"]
assert len(bottoms) == 42
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=str(folder/"ball.glb"))
balls = [obj for obj in scene.objects if obj.type == "MESH" and obj.name.startswith("Ball_")]
assert len(balls) == 1
ball = balls[0]
# Blender and GUFLIX tests use a zero-based clock here so the glTF key at time 0 stays frame 0.
for f in list(range(42)) + [0, report["first_contact_tick"], 41, 1]:
    scene.frame_set(f)
    obj = ball.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert abs(obj.matrix_world.translation.z-.24-bottoms[f]) < .003, "GLB playback differs at frame %s" % f
print("Blender GLB replay matched 42 Physika ticks and reverse seeks")
