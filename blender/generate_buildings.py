"""
Velocity Coast 3D — Procedural Blender 4.0+ Building Generator
--------------------------------------------------------------
Run headless to export real 3D architectural GLB assets (recessed windows,
extruded vertical mullions, corner pilasters, cantilevered floor ledges,
balcony slabs, stepped parapet crowns, and rooftop penthouses):

    blender --background --python blender/generate_buildings.py -- --out assets/models

Or open in Blender GUI to inspect, customize materials, and re-export.
"""

import os
import sys
import math
import bpy
import bmesh
from mathutils import Vector, Matrix


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(bm, center, size, mat_index=0):
    mat = Matrix.Translation(Vector(center)) @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = mat_index
    return ret["verts"]


def finalize_mesh(name, bm, materials):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    for m in materials:
        obj.data.materials.append(m)
    bpy.context.collection.objects.link(obj)
    for poly in obj.data.polygons:
        poly.use_smooth = False
    return obj


def build_modern_skyscraper(name, width=22.0, depth=18.0, height=78.0, floors=18):
    bm = bmesh.new()
    mat_core = make_pbr_mat(f"{name}_Wall", (0.14, 0.22, 0.34), metallic=0.15, roughness=0.58)
    mat_glass = make_pbr_mat(f"{name}_Glass", (0.18, 0.42, 0.62), metallic=0.72, roughness=0.12)
    mat_frame = make_pbr_mat(f"{name}_Mullion", (0.82, 0.86, 0.90), metallic=0.65, roughness=0.28)
    mat_accent = make_pbr_mat(f"{name}_Glow", (0.35, 0.78, 1.0), metallic=0.1, roughness=0.2,
                              emission=(0.35, 0.78, 1.0), emission_strength=2.4)
    mats = [mat_core, mat_glass, mat_frame, mat_accent]

    # Recessed glass inner core
    add_box(bm, (0, 0, height * 0.5), (width - 0.8, depth - 0.8, height), 1)
    # Structural dark lobby podium
    add_box(bm, (0, 0, 2.8), (width + 0.6, depth + 0.6, 5.6), 0)

    # 3D Corner pilasters (full height)
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(bm, (sx * (width * 0.5 - 0.35), sy * (depth * 0.5 - 0.35), height * 0.5),
                    (1.3, 1.3, height + 0.8), 2)

    # Vertical protruding fins on all 4 walls
    n_fins_x = max(3, int(width // 4.2))
    for i in range(1, n_fins_x):
        fx = -width * 0.5 + (width / n_fins_x) * i
        for sy in (-1, 1):
            add_box(bm, (fx, sy * (depth * 0.5 - 0.05), height * 0.5 + 2.8),
                    (0.36, 0.68, height - 5.6), 2)
    n_fins_y = max(3, int(depth // 4.2))
    for i in range(1, n_fins_y):
        fy = -depth * 0.5 + (depth / n_fins_y) * i
        for sx in (-1, 1):
            add_box(bm, (sx * (width * 0.5 - 0.05), fy, height * 0.5 + 2.8),
                    (0.68, 0.36, height - 5.6), 2)

    # Horizontal cantilevered floor spandrel slabs
    floor_h = (height - 5.6) / floors
    for f in range(floors + 1):
        z = 5.6 + f * floor_h
        is_belt = (f % 4 == 0)
        pad = 0.55 if is_belt else 0.18
        thick = 0.95 if is_belt else 0.48
        add_box(bm, (0, 0, z), (width + pad, depth + pad, thick), 0 if not is_belt else 2)

    # Parapet crown, glowing rim band & rooftop mechanical penthouse
    add_box(bm, (0, 0, height + 0.7), (width + 1.0, depth + 1.0, 1.4), 2)
    add_box(bm, (0, 0, height + 0.25), (width + 1.15, depth + 1.15, 0.36), 3)
    add_box(bm, (0, 0, height + 3.4), (width * 0.58, depth * 0.54, 4.6), 0)
    add_box(bm, (width * 0.16, -depth * 0.12, height + 9.2), (0.35, 0.35, 8.2), 2)

    return finalize_mesh(name, bm, mats)


def build_stepped_artdeco_tower(name, width=24.0, depth=20.0, height=64.0):
    bm = bmesh.new()
    mat_stone = make_pbr_mat(f"{name}_Limestone", (0.76, 0.72, 0.65), metallic=0.05, roughness=0.72)
    mat_glass = make_pbr_mat(f"{name}_Glass", (0.14, 0.20, 0.28), metallic=0.65, roughness=0.14)
    mat_brass = make_pbr_mat(f"{name}_Brass", (0.82, 0.64, 0.28), metallic=0.88, roughness=0.26)
    mats = [mat_stone, mat_glass, mat_brass]

    tiers = [
        (width, depth, height * 0.50, 0.0),
        (width * 0.72, depth * 0.72, height * 0.32, height * 0.50),
        (width * 0.44, depth * 0.44, height * 0.18, height * 0.82),
    ]
    for tw, td, th, z0 in tiers:
        add_box(bm, (0, 0, z0 + th * 0.5), (tw - 0.7, td - 0.7, th), 1)
        for sx in (-1, 1):
            for sy in (-1, 1):
                add_box(bm, (sx * tw * 0.5, sy * td * 0.5, z0 + th * 0.5), (1.4, 1.4, th + 0.4), 0)
        n_pil = max(3, int(tw // 3.8))
        for i in range(1, n_pil):
            px = -tw * 0.5 + (tw / n_pil) * i
            for sy in (-1, 1):
                add_box(bm, (px, sy * td * 0.5, z0 + th * 0.5), (0.65, 0.85, th), 0)
        # Crown cornice ledge
        add_box(bm, (0, 0, z0 + th + 0.35), (tw + 1.2, td + 1.2, 0.9), 2)

    # Art Deco spire needle
    add_box(bm, (0, 0, height + 6.5), (0.6, 0.6, 13.0), 2)
    return finalize_mesh(name, bm, mats)


def build_cantilevered_apartments(name, width=20.0, depth=14.0, floors=8):
    bm = bmesh.new()
    mat_plaster = make_pbr_mat(f"{name}_Plaster", (0.90, 0.89, 0.86), metallic=0.0, roughness=0.68)
    mat_glass = make_pbr_mat(f"{name}_Glass", (0.20, 0.34, 0.46), metallic=0.55, roughness=0.16)
    mat_wood = make_pbr_mat(f"{name}_Soffit", (0.58, 0.36, 0.20), metallic=0.0, roughness=0.72)
    mat_rail = make_pbr_mat(f"{name}_Rail", (0.24, 0.28, 0.34), metallic=0.75, roughness=0.35)
    mats = [mat_plaster, mat_glass, mat_wood, mat_rail]

    fh = 3.4
    total_h = floors * fh
    add_box(bm, (0, 0, total_h * 0.5), (width - 1.2, depth - 1.2, total_h), 1)
    for f in range(floors + 1):
        z = f * fh
        shift = 0.45 * math.sin(f * 0.9)
        add_box(bm, (shift, 0, z), (width + 0.8, depth + 1.8, 0.42), 0)
        if f > 0:
            add_box(bm, (shift, 0, z - 0.26), (width + 0.7, depth + 1.7, 0.14), 2)
            for sy in (-1, 1):
                add_box(bm, (shift, sy * (depth * 0.5 + 0.82), z + 0.62), (width + 0.7, 0.12, 0.88), 3)
    add_box(bm, (0, 0, total_h + 1.4), (width * 0.45, depth * 0.45, 2.4), 0)
    return finalize_mesh(name, bm, mats)


def export_glb(obj, out_dir):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    path = os.path.join(out_dir, f"{obj.name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"Exported {path}")


def main():
    out_dir = os.path.join(os.getcwd(), "assets", "models")
    if "--" in sys.argv:
        args = sys.argv[sys.argv.index("--") + 1:]
        if "--out" in args:
            out_dir = args[args.index("--out") + 1]
    os.makedirs(out_dir, exist_ok=True)

    clear_scene()
    objs = [
        build_modern_skyscraper("modern_skyscraper_3d"),
        build_stepped_artdeco_tower("artdeco_tower_3d"),
        build_cantilevered_apartments("cantilevered_apartments_3d"),
    ]
    for obj in objs:
        export_glb(obj, out_dir)


if __name__ == "__main__":
    main()
