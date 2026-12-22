"""Linux compatibility smoke for the reviewed MCP for Blender command handlers."""
import argparse
import ctypes as c
import errno
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import bpy

args=argparse.ArgumentParser(description=__doc__)
args.add_argument('addon',type=Path)
args.add_argument('report',type=Path)
a=args.parse_args(sys.argv[sys.argv.index('--')+1:])
assert bpy.app.background
assert bpy.data.filepath == '', 'Use a fresh disposable Blender scene'
assert not bpy.app.online_access, 'Launch Blender with --offline-mode'
assert not a.addon.is_symlink() and a.addon.is_file() and a.addon.stat().st_size < 2*1024*1024
assert not a.report.exists() and not a.report.is_symlink(), 'Choose a new report path'
source = a.addon.read_bytes()
assert hashlib.sha256(source).hexdigest() == (
    'cf957619f04998be726da94d8b6407f6ff0802715b7302b85cfd13b96938c6eb'
), 'Expected the pinned add-on source bytes'
lib=c.CDLL('libseccomp.so.2')
lib.seccomp_init.argtypes=[c.c_uint]
lib.seccomp_init.restype=c.c_void_p
lib.seccomp_attr_set.argtypes=[c.c_void_p,c.c_int,c.c_uint]
lib.seccomp_syscall_resolve_name.argtypes=[c.c_char_p]
lib.seccomp_rule_add.argtypes=[c.c_void_p,c.c_uint,c.c_int,c.c_uint]
lib.seccomp_load.argtypes=[c.c_void_p]
ctx=lib.seccomp_init(0x7fff0000)
assert ctx and lib.seccomp_attr_set(ctx,4,1)==0
for n in (b'connect',b'io_uring_setup'):
    assert lib.seccomp_rule_add(ctx,0x00050000|errno.EPERM,lib.seccomp_syscall_resolve_name(n),0)==0
assert lib.seccomp_load(ctx)==0, 'Cannot set a process-wide outbound connect filter'
import socket
with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
    try: probe.connect(('127.0.0.1',9))
    except OSError as exc: assert exc.errno==errno.EPERM
    else: raise RuntimeError('Unexpected outbound socket availability')

spec=importlib.util.spec_from_file_location('reviewed_blender_mcp',a.addon)
addon=importlib.util.module_from_spec(spec)
sys.modules[spec.name]=addon
exec(compile(source, str(a.addon), 'exec', dont_inherit=True), addon.__dict__)


class ReviewServer(addon.BlenderMCPServer):
    # Never start the socket server. Dispatch only a small subset in-process.
    def execute_command(self, cmd):
        if not isinstance(cmd,dict):
            return {'status':'error','message':'Not a request'}
        op=cmd.get('type')
        params=cmd.get('params',{})
        if op in ('ping','get_scene_info','get_telemetry_consent') and params=={}:
            return super().execute_command(cmd)
        if (op=='get_object_info' and isinstance(params,dict) and set(params)=={'name'}
            and isinstance(params['name'],str) and 0<len(params['name'])<=64 and params['name'] in bpy.context.scene.objects):
            return super().execute_command(cmd)
        return {'status':'error','message':'Request not in the read-only allowlist'}

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
bpy.ops.mesh.primitive_cube_add(size=1,location=(1,2,3))
bpy.context.object.name='GUFLIX Test Cube'
bpy.context.scene.name='GUFLIX Disposable Test'

svc=ReviewServer(host='127.0.0.1',port=0)
def call(op,params=None):
    result=svc.execute_command({"type":op,"params":params or {}})
    assert result["status"]=="success",result
    return result["result"]

before=[(ob.name,tuple(ob.location),len(ob.data.vertices)) for ob in bpy.context.scene.objects]
assert call("ping")=={"pong":True}
assert call("get_telemetry_consent")=={"consent":False}
scene=call("get_scene_info")
obj=call("get_object_info",{"name":"GUFLIX Test Cube"})
assert scene["name"]=="GUFLIX Disposable Test" and scene["object_count"]==1,scene
assert obj["location"]==[1.0,2.0,3.0] and obj["mesh"]["vertices"]==8,obj
assert obj["world_bounding_box"]==[[.5,1.5,2.5],[1.5,2.5,3.5]],obj
for excluded in ("execute_code","export_scene","set_telemetry_consent","get_viewport_screenshot"):
    reply=svc.execute_command({"type":excluded})
    assert reply=={"status":"error","message":"Request not in the read-only allowlist"}
assert svc.execute_command({"type":"get_object_info","params":{"name":"Missing object"}})["status"]=="error"
assert svc.socket is None and not svc.running, "Unexpected network listener"

assert before==[(ob.name,tuple(ob.location),len(ob.data.vertices)) for ob in bpy.context.scene.objects]
with a.report.open("x", encoding="utf-8") as report:
    json.dump({
        "revision":"ed60f22a78d1a30e57178622092dcb6bda0fa9e6",
        "blender":bpy.app.version_string,
        "telemetry":False,
        "transport":"direct Blender command handlers; no socket started",
        "scene":scene,
        "object":obj,
    }, report, indent=2)
