"""Optimize VespaSprint_Pride.glb for real-time single-file WebGL deck.

Run:
  /Users/leejast/.local/bin/blender --background --python tools/optimize-vespa-glb.py -- \
    /Users/leejast/.gemini/antigravity/scratch/vespa-studio-ios/assets/glb/VespaSprint_Pride.glb \
    /tmp/hero_vespa_raw.glb
"""
import sys
import bpy
from mathutils import Vector

argv = sys.argv
if "--" in argv:
    argv = argv[argv.index("--") + 1:]
SRC = argv[0] if len(argv) > 0 else "/Users/leejast/.gemini/antigravity/scratch/vespa-studio-ios/assets/glb/VespaSprint_Pride.glb"
DST = argv[1] if len(argv) > 1 else "/tmp/hero_vespa_raw.glb"

# Reset scene completely
bpy.ops.wm.read_factory_settings(use_empty=True)

# Import source GLB
bpy.ops.import_scene.gltf(filepath=SRC)

def get_world_origin(name):
    obj = bpy.data.objects.get(name)
    if obj is None:
        return None
    return obj.matrix_world.translation.copy()

wheel_front_origin = get_world_origin("Wheel_Front")
wheel_rear_origin = get_world_origin("Wheel_Rear")
print(f"[opt] wheel_front_origin={wheel_front_origin} wheel_rear_origin={wheel_rear_origin}")

# Collect all mesh objects
all_meshes = [o for o in bpy.data.objects if o.type == "MESH"]
print(f"[opt] imported meshes={len(all_meshes)}")

def tri_count(obj):
    if obj.type != "MESH" or not obj.data:
        return 0
    return sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)

print(f"[opt] imported tris={sum(tri_count(o) for o in all_meshes)}")

# Ensure every mesh has unique single-user data and bake world transforms cleanly
bpy.ops.object.select_all(action="DESELECT")
for obj in all_meshes:
    if obj.data.users > 1:
        obj.data = obj.data.copy()

# Clear parent keeping world transform for all meshes
for obj in all_meshes:
    mw = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = mw

# Delete all empty/non-mesh helper objects
for obj in list(bpy.data.objects):
    if obj.type != "MESH":
        bpy.data.objects.remove(obj, do_unlink=True)

# Apply scale/rotation only if safe, actually joining handles transforms automatically when we keep meshes in world space
# First clone/isolate live materials for Caliper_BremboRed_Body and Ohlins springs
def clone_single_material(obj_names, new_mat_name):
    first_mat = None
    for name in obj_names:
        o = bpy.data.objects.get(name)
        if not o or not o.data.materials:
            continue
        if first_mat is None:
            first_mat = o.data.materials[0].copy()
            first_mat.name = new_mat_name
        o.data.materials[0] = first_mat
    return first_mat

clone_single_material(["Caliper_BremboRed_Body"], "Mat_Caliper_Live")
clone_single_material(["Shock_Ohlins_Front_Spring", "Shock_Ohlins_RearL_Spring"], "Mat_Ohlins_Live")

# Ensure Exhaust_Akra_Can_Sleeve and EndCap share dedicated editable materials (leave carbon intact)
ex_sleeve = bpy.data.objects.get("Exhaust_Akra_Can_Sleeve")
ex_cap = bpy.data.objects.get("Exhaust_Akra_Can_EndCap")
if ex_sleeve and ex_sleeve.data.materials:
    ex_mat = ex_sleeve.data.materials[0].copy()
    ex_mat.name = "Mat_Exhaust_Live"
    ex_sleeve.data.materials[0] = ex_mat
    if ex_cap and ex_cap.data.materials:
        ex_cap.data.materials[0] = ex_mat

# Helper: classify mesh into target group name
def group_for(obj):
    n = obj.name
    if n.startswith("Wheel_Front") or n.startswith("Disc_GoldWave"):
        return "Wheel_Front"
    if n.startswith("Wheel_Rear"):
        return "Wheel_Rear"
    if n in ("Sprint_Monocoque", "Legshield_Shell"):
        return "Body_Primary"
    if n in ("Front_Fender", "Horncast_Tie", "Sprint_HeadsetCowl", "Floorboard_Pan", "Legshield_InnerApron", "Sprint_NeckCollar"):
        return "Body_Secondary"
    if n in ("Sprint_Saddle", "Sprint_SaddlePiping", "Sprint_SaddleStrap"):
        return "Saddle_Group"
    if n == "Caliper_BremboRed_Body":
        return "Caliper_Body"
    if n in ("Shock_Ohlins_Front_Spring", "Shock_Ohlins_RearL_Spring"):
        return "Ohlins_Spring"
    if n in ("Exhaust_Akra_Can_Sleeve", "Exhaust_Akra_Can_EndCap"):
        return "Exhaust_Can"
    if n == "LicensePlate_Card":
        return "LicensePlate_Card"
    if n == "Flag_Cloth":
        return "Flag_Cloth"
    if n in ("Flag_Pole", "Flag_Finial", "Flag_Ring_1125", "Flag_Ring_1355") or n.startswith("Flag_Rack"):
        return "Flag_Hardware"
    if n.startswith("Sprint_Headlight") or n.startswith("Sprint_LEDProjector"):
        return "Headlight_Hex"
    if n == "Sprint_TaillightLens":
        return "Taillight_Lens"
    if n.startswith("Windshield_Smoke"):
        return "Windshield_Smoke"
    if n.startswith("Underglow_Strip"):
        return "Underglow_Strips"
    if n == "Sprint_GrabRail":
        return "GrabRail_GTS"
    # Group all remaining static meshes by their primary material
    mat_name = obj.data.materials[0].name if obj.data.materials and obj.data.materials[0] else "Default"
    safe = mat_name.replace("Mat_", "Static_")
    return safe

# Build buckets
buckets = {}
for obj in list(bpy.data.objects):
    if obj.type != "MESH":
        continue
    g = group_for(obj)
    buckets.setdefault(g, []).append(obj)

def set_origin_world(obj, target_world):
    # Shift vertex data so object origin sits at target_world without moving vertices
    local_delta = obj.matrix_world.inverted() @ target_world
    for v in obj.data.vertices:
        v.co -= local_delta
    obj.data.update()
    obj.location = target_world

def join_bucket(name, objs):
    if not objs:
        return None
    if len(objs) == 1:
        obj = objs[0]
        obj.name = name
        if obj.data:
            obj.data.name = name
        return obj
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    if joined.data:
        joined.data.name = name
    return joined

# Ensure transforms are applied nicely on meshes before joining (except wheels which we re-center after)
joined_objs = {}
for gname, objs in sorted(buckets.items()):
    # Keep object smooth/normals intact during join
    jo = join_bucket(gname, objs)
    if jo:
        joined_objs[gname] = jo

# Fix origins for rotating wheels and clean world origin on others
for gname, jo in joined_objs.items():
    bpy.ops.object.select_all(action="DESELECT")
    jo.select_set(True)
    bpy.context.view_layer.objects.active = jo
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if gname == "Wheel_Front" and wheel_front_origin is not None:
        set_origin_world(jo, wheel_front_origin)
    elif gname == "Wheel_Rear" and wheel_rear_origin is not None:
        set_origin_world(jo, wheel_rear_origin)
    elif gname == "Saddle_Group":
        # Center origin at saddle bottom-center for clean 946 lift/scale
        bb = [jo.matrix_world @ Vector(c) for c in jo.bound_box]
        cx = sum(v.x for v in bb) / 8.0
        cy = sum(v.y for v in bb) / 8.0
        cz = min(v.z for v in bb)
        set_origin_world(jo, Vector((cx, cy, cz)))

# Check total triangles and apply gentle decimate only to heavy non-hero static meshes if needed
total_tris = sum(tri_count(o) for o in joined_objs.values())
print(f"[opt] after join: meshes={len(joined_objs)} tris={total_tris}")

PROTECTED = {
    "Flag_Cloth", "LicensePlate_Card", "Caliper_Body",
    "Taillight_Lens", "Headlight_Hex", "Underglow_Strips",
    "Static_Badge", "Static_Gauge_Dial", "Static_Mirror_Glass", "Static_LED_Amber",
}
TARGET_MAX = 47000
if total_tris > TARGET_MAX:
    # Gently decimate high-poly curved shells while preserving smooth shading & silhouettes
    ratios = {
        "Body_Primary": 0.48,
        "Body_Secondary": 0.48,
        "Windshield_Smoke": 0.25,
        "Wheel_Front": 0.45,
        "Wheel_Rear": 0.45,
        "Saddle_Group": 0.55,
        "Ohlins_Spring": 0.50,
        "Exhaust_Can": 0.70,
    }
    heavy = sorted(
        [(tri_count(o), name, o) for name, o in joined_objs.items() if name not in PROTECTED and tri_count(o) > 1200],
        reverse=True,
    )
    for t, name, o in heavy:
        cur_total = sum(tri_count(x) for x in joined_objs.values())
        if cur_total <= TARGET_MAX:
            break
        ratio = ratios.get(name, 0.42)
        mod = o.modifiers.new(name="Decimate", type="DECIMATE")
        mod.ratio = ratio
        mod.use_collapse_triangulate = False
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
        print(f"[opt] decimated {name}: {t} -> {tri_count(o)} (ratio={ratio})")

final_tris = sum(tri_count(o) for o in joined_objs.values())
print(f"[opt] final: meshes={len(joined_objs)} tris={final_tris}")
for name in sorted(joined_objs.keys()):
    o = joined_objs[name]
    mats = [m.name if m else "None" for m in o.data.materials]
    print(f"  {name:28s} | tris={tri_count(o):6d} | loc=({o.location.x:+.3f},{o.location.y:+.3f},{o.location.z:+.3f}) | mats={mats}")

# Export clean standard glTF 2.0 binary (no Draco - offline deck has no WASM decoder)
bpy.ops.export_scene.gltf(
    filepath=DST,
    export_format="GLB",
    export_yup=True,
    export_apply=False,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_draco_mesh_compression_enable=False,
)
print(f"[opt] exported {DST}")
