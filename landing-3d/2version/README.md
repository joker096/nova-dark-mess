# Mess&Anger landing — 3D hero: what was broken and what changed

The 3D phone in the hero section was rewritten as a "smaller, CDN-based" module
(`phone3d.min.js` + `phone-draco.glb` loaded from `esm.sh` / `gstatic.com`).
That rewrite broke the hero in several independent ways. This package contains
the repaired landing plus the source of the new renderer.

```
site/       deployable static site (drop-in replacement for the old one)
source/     source of the new 3D module + the build script
```

---

## 1. What was actually broken

### 1.1 The phone was framed wrong and drifted off-centre
The camera framed a fixed 1.08 × 0.8 unit region, but the model was centred using
bounding boxes that **excluded every skinned mesh** (`!o.isSkinnedMesh`). The
phone's screens are skinned, so the computed centre never matched the geometry
that was actually drawn. Result: the phone sat ~9–13 % off-centre and looked
cropped at any moment other than the two extreme poses.

### 1.2 The hinge was animated by two different clocks
The rewritten module called `mixer.update(delta)` every frame *and* positioned
the model from the `open` state. The two were never synchronised, so the phone
flapped open/closed on its own while the centring compensation chased a
different pose.

### 1.3 The bounds of the second pose were stale
`Box3.setFromObject()` caches `SkinnedMesh.boundingBox` after the first
measurement. The second pose therefore silently reused the first pose's numbers,
so "folded" and "unfolded" were measured with the same geometry.

### 1.4 The screen artwork was swapped and replaced
The rewrite attached the **1580 × 1110** canvas to `C_NS_Screen_Outer` and the
**616 × 896** canvas to `C_NS_Screen_Inner`. In the original renderer it is the
other way round. Consequences on screen:

* the big unfolded display showed a *portrait* canvas stretched across it, so the
  artwork ran past the edges of the phone;
* the cover display showed the landscape chat canvas squeezed into a narrow
  phone.

The original lock screen ("Разверните, чтобы прочитать") was replaced by a
12-word seed screen, and the six-scene showcase that cycles across the unfolded
display (chat → mesh radar → 12-word seed → channel → premium → real
screenshots, with cross-fades) was reduced to one static frame.

### 1.5 The artwork lost its localisation
The original renderer read `window.__T`, the per-locale translation table that
every non-Russian page already defines. The rewrite hard-coded Russian strings,
so the 3D screens stayed Russian on `/en/`, `/de/`, `/zh/`, …

### 1.6 Two hard third-party dependencies
`https://esm.sh/three@0.165.0` and `https://www.gstatic.com/draco/…` were
required at runtime. Both are unreachable or heavily throttled from Russia, and
in a sandbox/CI environment — when either fails, `import()` rejects and the hero
silently falls back to the CSS phone, i.e. "the 3D does not work at all".

esm.sh also served **two separate copies of three.js** (the core module and the
loaders resolved to different URLs), which three.js itself warns about:

```
WARNING: Multiple instances of Three.js being imported.
```

### 1.7 It never stopped working
* the screen textures (1580 × 1110 + 616 × 896 canvases) were redrawn and
  re-uploaded on **every** frame instead of ~30 fps;
* there was no `IntersectionObserver`, so the render loop kept running with the
  hero scrolled out of view;
* the artwork animation was driven by the frame delta, which is clamped to 50 ms
  — on a slow device the on-screen animation ran in slow motion;
* the model was preloaded with `as="fetch" crossorigin` but requested through
  three.js' XHR loader (same-origin mode), so the browser downloaded the
  1.2 MB model **twice** — the preload never matched.

---

## 2. What the new renderer does

* **Self-contained.** three.js, `GLTFLoader`, `DRACOLoader` and the Draco
  decoder are bundled/served from our own origin. No third-party request at
  runtime — the hero works fully offline and is not affected by CDN blocking.
* **Correct framing.** The pose table is measured on the *deformed* vertices of
  the skinned screens (the three.js bbox cache is invalidated before every
  measurement), the model is normalised over the whole fold cycle, and each pose
  is centred on its own true centre. The phone is now pixel-centred at every
  moment of the animation.
* **One clock.** The hinge time is derived from the `open` state; the mixer is
  never advanced independently.
* **Original artwork restored**, including the six-scene showcase on the
  unfolded display, the lock screen on the cover display, the cross-fades, and
  the `window.__T` localisation.
* **Battery friendly.** ~30 fps texture updates, rendering pauses when the hero
  leaves the viewport or the tab is hidden, DPR capped at 2.
* **Graceful degradation.** The existing guards are kept: `prefers-reduced-motion`
  (static, already-open phone), save-data / 2G, `deviceMemory <= 1`, no WebGL.
  Add `?3d=force` to the URL to bypass the device checks while testing.
* The model is now the **Draco-compressed** `phone.<hash>.glb` (1.23 MB instead
  of 2.08 MB) and the decoder is served from `/assets/draco-<hash>/`.
* The model is fetched with `mode: 'cors'` so it matches the page's preload —
  exactly **one** request for the model, no double download.

### Asset changes

| old | new |
| --- | --- |
| `assets/phone3d.4b85fda5.js` (691 KB) | `assets/phone3d.<hash>.js` (587 KB, 152 KB gzip) |
| `assets/phone.54ea98b2.glb` (2.08 MB) | `assets/phone.<hash>.glb` (1.23 MB, Draco) |
| – | `assets/draco-<hash>/{draco_wasm_wrapper.js,draco_decoder.wasm}` |

All eight locale pages (`/`, `/en/`, `/de/`, `/fr/`, `/es/`, `/zh/`, `/ja/`,
`/ko/`) were patched identically.

---

## 3. Working on the renderer

`source/phone3d.js` — the renderer (ES module, three.js is imported normally).
`source/screens.js` — the screen artwork, ported verbatim from the original
renderer; `inner` is the big unfolded display (1580 × 1110), `outer` is the
cover display (616 × 896).

```
npm i three@0.165.0 esbuild
npx esbuild src/phone3d.js --bundle --format=esm --target=es2020 \
      --minify --legal-comments=none --outfile=dist/phone3d.js
python3 build_site.py     # hashes the assets, patches every locale, rebuilds site/
```

`build_site.py` expects the original landing in `work/landing/` and the Draco
model in `attachments/…/phone-draco.glb`; adjust the two constants at the top.
