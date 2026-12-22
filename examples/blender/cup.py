"""Original GUFLIX physical contact fixture. Run only as a Blender Python script."""
import argparse
import json
from pathlib import Path
import sys

import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("--frames", action="store_true", help="Render the full main camera PNG sequence")
parser.add_argument("--physika", action="store_true", help="Use the reviewed Physika 0.3.0 extension already installed in Blender user_default")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
output = args.output.resolve()
output.mkdir()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 42
scene.render.fps = 30
scene.render.resolution_x, scene.render.resolution_y = 480, 270
scene.render.engine = "CYCLES"
scene.cycles.device, scene.cycles.samples = "CPU", 4
scene.cycles.use_denoising = False
scene.render.threads_mode, scene.render.threads = "FIXED", 4
scene.render.image_settings.file_format = "PNG"
scene.world = bpy.data.worlds.new("Neutral studio")
scene.world.color = (.18, .18, .18)

def material(name, color):
    value = bpy.data.materials.new(name)
    value.diffuse_color = (*color, 1)
    value.use_nodes = True
    value.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (*color, 1)
    return value

def rigid(obj, active, shape):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.rigidbody.object_add()
    rb = obj.rigid_body
    rb.type = "ACTIVE" if active else "PASSIVE"
    rb.collision_shape = shape
    rb.use_margin, rb.collision_margin = True, .001
    rb.friction = .7
    rb.restitution = .02

orange = material("Orange ceramic", (.94, .21, .035))
slate = material("Slate", (.045, .08, .12))
white = material("Light ceramic", (.85, .75, .48))
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -.12))
table = bpy.context.object
table.name = "Table"
table.dimensions = (5, 4, .24)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
table.data.materials.append(slate)
rigid(table, False, "BOX")

bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.24, depth=.46, location=(0, 0, 1.42))
cup = bpy.context.object
cup.name = "Cup collision body"
cup.data.materials.append(orange)
rigid(cup, True, "CYLINDER")
cup.rigid_body.kinematic = True
cup.keyframe_insert(data_path="rigid_body.kinematic", frame=8)
cup.rigid_body.kinematic = False
cup.keyframe_insert(data_path="rigid_body.kinematic", frame=9)
bpy.ops.mesh.primitive_torus_add(major_radius=.214, minor_radius=.022)
rim = bpy.context.object
rim.name = "Decorative rim"
rim.parent, rim.location = cup, (0, 0, .23)
rim.data.materials.append(white)

def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()

def camera(name, location):
    bpy.ops.object.camera_add(location=location)
    view = bpy.context.object
    view.name = name
    aim(view, (0, 0, .82))
    view.data.type, view.data.ortho_scale = "ORTHO", 4.0
    return view

main = camera("Main", (3.2, -5.5, 2.8))
side = camera("Side", (5.6, .9, 1.5))
for location, energy, size in [((1,-3,5),520,4),((-4,2,3),380,3)]:
    bpy.ops.object.light_add(type="AREA",location=location)
    lamp=bpy.context.object
    lamp.data.energy, lamp.data.size = energy, size
    aim(lamp,(0,0,.5))
scene.camera = main
world = scene.rigidbody_world
world.substeps_per_frame, world.solver_iterations = 12, 24
world.point_cache.frame_start, world.point_cache.frame_end = 1, 42
scene.frame_set(1)

engine = "Blender rigid body (Bullet)"
if args.physika:
    import tomllib
    assert bpy.app.version >= (4, 5, 0), "Physika needs Blender 4.5 or newer"
    bpy.ops.preferences.addon_enable(module="bl_ext.user_default.physika")
    from physika import _addon, bake
    manifest = Path(_addon.__file__).with_name("blender_manifest.toml")
    assert tomllib.loads(manifest.read_text(encoding="utf-8"))["version"] == "0.3.0", "Expected reviewed Physika 0.3.0"
    bpy.ops.wm.save_as_mainfile(filepath=str(output / "authored-cup.blend"))
    bake(scene)
    assert world.point_cache.is_baked, "Physika did not apply a rigid cache"
    engine = "Physika Blender extension 0.3.0"

samples, transforms = {}, {}
for frame in range(scene.frame_start, scene.frame_end+1):
    scene.frame_set(frame)
    obj = cup.evaluated_get(bpy.context.evaluated_depsgraph_get())
    transforms[frame] = obj.matrix_world.copy()
    samples[frame] = {
        "center_z": obj.matrix_world.translation.z,
        "bottom_z": min((obj.matrix_world @ v.co).z for v in obj.data.vertices),
    }
contact = next(f for f,p in samples.items() if f>=9 and p["bottom_z"]<.035)
assert all(abs(samples[f]["center_z"]-1.42)<.01 for f in range(1,9)), "Hold slipped"
assert 15 <= contact <= 30, "Unreasonable contact frame"
assert min(p["bottom_z"] for p in samples.values()) > -.025, "Fixture penetrated table"
assert abs(samples[42]["bottom_z"]) < .035, "Fixture did not settle on table"

# Convert the simulation to explicit poses so reverse viewing does not rely on Bullet's cache.
bpy.context.view_layer.objects.active = cup
bpy.ops.rigidbody.object_remove()
cup.animation_data_clear()
cup.rotation_mode = "QUATERNION"
for frame, pose in transforms.items():
    cup.location, cup.rotation_quaternion, cup.scale = pose.decompose()
    for channel in ("location", "rotation_quaternion", "scale"):
        cup.keyframe_insert(data_path=channel, frame=frame)

for frame in reversed(range(scene.frame_start, scene.frame_end+1)):
    scene.frame_set(frame)
    pose = cup.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world
    assert all(abs(a-b)<.01 for row, target in zip(pose, transforms[frame])
               for a,b in zip(row,target)), "Keyed motion diverged on reverse seek"

# Compare the keyed result against the sequential simulation at every rendered frame.
def render(view, frame, filename):
    scene.frame_set(frame)
    obj = cup.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert abs(obj.matrix_world.translation.z-samples[frame]["center_z"])<.01, "Review diverged from trace"
    scene.camera,scene.render.filepath=view,str(output/filename)
    bpy.ops.render.render(write_still=True)

for view in (main,side):
    for label,frame in (("hold",8),("contact",contact),("settle",42)):
        render(view,frame,view.name.lower()+"-"+label+".png")
if args.frames:
    for frame in range(1,43):
        render(main,frame,"frame-%04d.png" % frame)

with (output/"contact.json").open("x",encoding="utf-8") as file:
    json.dump({"blender":bpy.app.version_string,"engine":engine,
               "fps":30,"release_frame":9,"contact_frame":contact,
               "guflix_contact_frame":contact-1,"samples":samples},file,indent=2)
