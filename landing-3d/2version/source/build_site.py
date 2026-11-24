#!/usr/bin/env python3
"""Assemble the fixed landing: bundle the 3D module, hash assets, patch every locale."""
import hashlib, os, re, shutil, subprocess, sys

SRC = "/workspace/build-src"
LANDING = "/workspace/work/landing"          # pristine copy from the zip
OUT = "/workspace/site"
ATTACH_GLTF = "/workspace/attachments/b3dbe965da88c80c/phone-draco.glb"
THREE = f"{SRC}/node_modules/three/examples/jsm/libs/draco"

def sha8(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()[:8]

def sh(*cmd):
    print("  $", " ".join(cmd))
    subprocess.run(cmd, check=True, cwd=SRC)

# ---------------------------------------------------------------- build
print("[1/6] bundle 3d module")
sh("npx", "esbuild", "src/phone3d.js", "--bundle", "--format=esm", "--target=es2020",
   "--minify", "--legal-comments=none", "--outfile=dist/phone3d.js")

print("[2/6] stage site")
if os.path.exists(OUT):
    shutil.rmtree(OUT)
shutil.copytree(LANDING, OUT)

assets = os.path.join(OUT, "assets")
# drop the old 3D bundle + meshopt model (superseded)
for old in ("phone3d.4b85fda5.js", "phone.54ea98b2.glb"):
    p = os.path.join(assets, old)
    if os.path.exists(p):
        os.remove(p)

# ---------------------------------------------------------------- assets
print("[3/6] publish assets")
mod_src = os.path.join(SRC, "dist", "phone3d.js")
mod_hash = sha8(mod_src)
mod_name = f"phone3d.{mod_hash}.js"
shutil.copy(mod_src, os.path.join(assets, mod_name))

glb_hash = sha8(ATTACH_GLTF)
glb_name = f"phone.{glb_hash}.glb"
shutil.copy(ATTACH_GLTF, os.path.join(assets, glb_name))

# draco decoder, served from our own origin (no gstatic dependency)
draco_dir = f"draco-{sha8(os.path.join(THREE, 'draco_decoder.wasm'))}"
draco_path = os.path.join(assets, draco_dir)
os.makedirs(draco_path, exist_ok=True)
for f in ("draco_wasm_wrapper.js", "draco_decoder.wasm"):
    shutil.copy(os.path.join(THREE, f), os.path.join(draco_path, f))

print(f"      {mod_name}  ({os.path.getsize(mod_src)/1024:.0f} KB)")
print(f"      {glb_name}  ({os.path.getsize(ATTACH_GLTF)/1024/1024:.2f} MB)")
print(f"      {draco_dir}/  (draco decoder)")

# ---------------------------------------------------------------- html
print("[4/6] patch html")
OLD_MOD = "/assets/phone3d.4b85fda5.js"
OLD_GLB = "/assets/phone.54ea98b2.glb"

locales = ["index.html"] + [f"{d}/index.html" for d in
                           ("en", "de", "fr", "es", "zh", "ja", "ko")]
patched = 0
for loc in locales:
    path = os.path.join(OUT, loc)
    if not os.path.exists(path):
        print("      !! missing", loc)
        continue
    html = open(path, encoding="utf-8").read()
    before = html

    html = html.replace(
        f'<link rel="modulepreload" href="{OLD_MOD}" as="script" crossorigin>',
        f'<link rel="modulepreload" href="/assets/{mod_name}" as="script" crossorigin>\n'
        f'<link rel="preload" href="/assets/{glb_name}" as="fetch" type="model/gltf-binary" crossorigin>'
    )
    html = html.replace(f"import('{OLD_MOD}')", f"import('/assets/{mod_name}')")
    html = html.replace(
        f"m.init(cv, {{model:'{OLD_GLB}',",
        f"m.init(cv, {{model:'/assets/{glb_name}', dracoPath:'/assets/{draco_dir}/',"
    )

    if html == before:
        print("      !! no change:", loc)
    open(path, "w", encoding="utf-8").write(html)
    patched += 1
print(f"      patched {patched}/{len(locales)} pages")

# ---------------------------------------------------------------- headers
print("[5/6] headers")
hp = os.path.join(OUT, "_headers")
headers = open(hp, encoding="utf-8").read()
# `/assets/*` already covers /assets/draco-*/ — nothing to add.
open(hp, "w", encoding="utf-8").write(headers)

# ---------------------------------------------------------------- verify
print("[6/6] verify")
bad = []
for loc in locales:
    html = open(os.path.join(OUT, loc), encoding="utf-8").read()
    for token in (OLD_MOD, OLD_GLB, "esm.sh", "gstatic.com", "phone3d.min.js"):
        if token in html:
            bad.append((loc, token))
print("      stale references:", bad or "none")
print("      site:", OUT)
print("      total size: %.2f MB" % (
    sum(os.path.getsize(os.path.join(r, f))
        for r, _, fs in os.walk(OUT) for f in fs) / 1024 / 1024))
