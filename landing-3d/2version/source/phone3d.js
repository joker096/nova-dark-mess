/**
 * Mess&Anger — hero 3D phone.
 *
 * Self-contained: three.js + GLTFLoader + DRACOLoader are bundled into this file,
 * the Draco decoder is served from our own origin. No third-party CDN at runtime.
 *
 * Fixes over the previous build:
 *  - the hinge pose is driven by the `open` state (the model no longer flaps on its own);
 *  - per-pose bounds are measured on the *skinned* vertices, so the phone is framed
 *    and centred correctly in both the folded and unfolded poses;
 *  - the camera fits the current pose, so the phone is always well framed;
 *  - screen textures are redrawn at ~30fps instead of every frame;
 *  - rendering pauses when the hero is off-screen or the tab is hidden.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { createScreenCanvases } from './screens.js';

/* ------------------------------------------------------------------ *
 * Studio environment (port of three's RoomEnvironment)
 * ------------------------------------------------------------------ */
class RoomEnvironment extends THREE.Group {
  constructor() {
    super();
    this.name = 'RoomEnvironment';
    this.position.y = -3.5;

    const geometry = new THREE.BoxGeometry(5, 5, 5);
    geometry.deleteAttribute('uv');
    const material = new THREE.MeshStandardMaterial({ side: THREE.BackSide });
    const room = new THREE.Mesh(geometry, material);
    this.add(room);

    const rectLight = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    rectLight.visible = false;
    this.add(rectLight);

    const lights = [
      { pos: [0.418, 16.199, 0.3], scale: [31.713, 28.305, 28.591], intensity: 900, color: 0xffffff },
      { pos: [-0.757, 13.219, 0.717], scale: [31.713, 28.305, 28.591], intensity: 900, color: 0xffaeb4 }
    ];

    lights.forEach((l) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(l.scale[0], l.scale[1]),
        new THREE.MeshBasicMaterial({ color: l.color, transparent: true, opacity: l.intensity / 25500 })
      );
      mesh.position.set(...l.pos);
      mesh.rotation.x = -Math.PI / 2;
      this.add(mesh);
    });

    const instancedGeo = new THREE.InstancedBufferGeometry();
    instancedGeo.copy(new THREE.PlaneGeometry(1, 1));
    instancedGeo.instanceCount = 6;

    const instancedMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.02, side: THREE.DoubleSide
    });

    const dummy = new THREE.Object3D();
    const positions = [
      [-10.906, 2.009, 1.846], [-5.607, -0.754, -0.758], [6.167, 0.857, 7.803],
      [-2.017, 0.018, 6.124], [2.291, -0.756, -2.621], [-2.193, -0.369, -5.547]
    ];
    const rotations = [
      [0, -0.195, 0], [0, 0.994, 0], [0, 0.561, 0],
      [0, 0.333, 0], [0, -0.286, 0], [0, 0.516, 0]
    ];
    const scales = [
      [2.328, 7.905, 4.651], [1.97, 1.534, 3.955], [3.927, 6.285, 3.687],
      [2.002, 4.566, 2.064], [1.546, 1.552, 1.496], [3.875, 3.487, 2.986]
    ];

    const posArray = new Float32Array(6 * 3);
    const rotArray = new Float32Array(6 * 4);
    const scaleArray = new Float32Array(6 * 3);

    positions.forEach((p, i) => {
      posArray[i * 3 + 0] = p[0];
      posArray[i * 3 + 1] = p[1];
      posArray[i * 3 + 2] = p[2];
      dummy.rotation.set(...rotations[i]);
      dummy.updateMatrix();
      const quat = new THREE.Quaternion().setFromRotationMatrix(dummy.matrix);
      rotArray[i * 4 + 0] = quat.x;
      rotArray[i * 4 + 1] = quat.y;
      rotArray[i * 4 + 2] = quat.z;
      rotArray[i * 4 + 3] = quat.w;
      scaleArray[i * 3 + 0] = scales[i][0];
      scaleArray[i * 3 + 1] = scales[i][1];
      scaleArray[i * 3 + 2] = scales[i][2];
    });

    instancedGeo.setAttribute('instancePosition', new THREE.InstancedBufferAttribute(posArray, 3));
    instancedGeo.setAttribute('instanceQuaternion', new THREE.InstancedBufferAttribute(rotArray, 4));
    instancedGeo.setAttribute('instanceScale', new THREE.InstancedBufferAttribute(scaleArray, 3));

    this.add(new THREE.InstancedMesh(instancedGeo, instancedMat, 6));

    const emissiveMat = (intensity) => new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: intensity
    });

    const emissivePlanes = [
      { pos: [-16.116, 14.37, 8.208], scale: [0.1, 2.428, 2.739], intensity: 50 },
      { pos: [-16.109, 18.021, -8.207], scale: [0.1, 2.425, 2.751], intensity: 50 },
      { pos: [14.904, 12.198, -1.832], scale: [0.15, 4.265, 6.331], intensity: 17 },
      { pos: [-0.462, 8.89, 14.52], scale: [4.38, 5.441, 0.088], intensity: 43 },
      { pos: [3.235, 11.486, -12.541], scale: [2.5, 2, 0.1], intensity: 20 },
      { pos: [0, 20, 0], scale: [1, 0.1, 1], intensity: 100 }
    ];

    emissivePlanes.forEach((p) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(p.scale[0], p.scale[1]),
        emissiveMat(p.intensity / 200)
      );
      mesh.position.set(...p.pos);
      if (p.scale[2] !== 1) mesh.scale.z = p.scale[2];
      mesh.rotation.x = -Math.PI / 2;
      this.add(mesh);
    });
  }
}

/* ------------------------------------------------------------------ *
 * Pose measurement
 * ------------------------------------------------------------------ */

/**
 * Bounds of the model *as rendered* at a given animation time.
 *
 * three caches `SkinnedMesh.boundingBox` after the first computation, so the
 * cache has to be invalidated on every measurement — otherwise the second pose
 * silently reuses the first pose's numbers (this was the framing bug).
 */
function measureBounds(root, action, mixer, time) {
  action.time = time;
  action.paused = true;
  mixer.update(0);
  root.updateMatrixWorld(true);

  root.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.skeleton.update();
    o.boundingBox = null; // force a fresh, skinned measurement
  });

  const box = new THREE.Box3().setFromObject(root);
  return {
    center: box.getCenter(new THREE.Vector3()),
    size: box.getSize(new THREE.Vector3())
  };
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */
export async function init(canvas, options = {}) {
  const {
    model: modelUrl = '/assets/phone.glb',
    shots = {},
    open: initialOpen = 0,
    onReady
  } = options;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const pmrem = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = pmrem.texture;
  scene.environmentIntensity = 0.75;
  roomEnv.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });
  pmremGenerator.dispose();

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
  keyLight.position.set(2, 3, 4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffaeb4, 0.9);
  fillLight.position.set(-2.2, 1.2, -1.5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x7a5cff, 0.6);
  rimLight.position.set(2.4, -1, -1.8);
  scene.add(rimLight);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x08080c, 0.15));

  /* --- model ------------------------------------------------------ */
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(options.dracoPath || '/assets/draco/');
  dracoLoader.setDecoderConfig({ type: 'wasm' });
  dracoLoader.preload();
  loader.setDRACOLoader(dracoLoader);

  // Fetch the model with the same credentials mode as the page's
  // `<link rel="preload" as="fetch" crossorigin>` so the browser reuses that
  // response instead of downloading the model a second time.
  const modelRes = await fetch(modelUrl, { mode: 'cors', credentials: 'same-origin' });
  if (!modelRes.ok) throw new Error(`model request failed: ${modelRes.status} ${modelUrl}`);
  const modelBuffer = await modelRes.arrayBuffer();
  const gltf = await loader.parseAsync(modelBuffer, new URL('.', modelRes.url).href);
  const root = gltf.scene;

  /* --- screen materials ------------------------------------------- */
  const materials = {};
  root.traverse((node) => {
    if (!node.material) return;
    if (Array.isArray(node.material)) node.material.forEach((m) => { materials[m.name] = m; });
    else materials[node.material.name] = node.material;
  });

  const screenOuterMat = materials.C_NS_Screen_Outer;
  const screenInnerMat = materials.C_NS_Screen_Inner;

  // The artwork needs the real screenshots as decoded images.
  const shotImages = {};
  await Promise.all(
    Object.keys(shots).map(async (key) => {
      shotImages[key] = await new Promise((resolve) => {
        if (!shots[key]) { resolve(null); return; }
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = shots[key];
      });
    })
  );

  const screens = createScreenCanvases(shotImages);

  const texInner = new THREE.CanvasTexture(screens.inner);
  const texOuter = new THREE.CanvasTexture(screens.outer);
  [texInner, texOuter].forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  });

  if (screenOuterMat) {
    screenOuterMat.emissiveMap = texOuter;
    screenOuterMat.emissive.setRGB(1, 1, 1);
    screenOuterMat.emissiveIntensity = 1;
    screenOuterMat.toneMapped = false;
    screenOuterMat.clearcoat = 0;
    screenOuterMat.specularIntensity = 0.12;
    screenOuterMat.envMapIntensity = 0;
    screenOuterMat.needsUpdate = true;
  }
  if (screenInnerMat) {
    screenInnerMat.emissiveMap = texInner;
    screenInnerMat.emissive.setRGB(1, 1, 1);
    screenInnerMat.emissiveIntensity = 1;
    screenInnerMat.toneMapped = false;
    screenInnerMat.clearcoat = 0;
    screenInnerMat.specularIntensity = 0.12;
    screenInnerMat.envMapIntensity = 0;
    screenInnerMat.needsUpdate = true;
  }

  /* --- animation + pose table ------------------------------------- */
  const clip = gltf.animations[0];
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.play();
  action.paused = true;
  const duration = clip.duration;

  // The clip runs folded (t = duration) -> unfolded (t = 0).
  const POSE_SAMPLES = 16;
  const poses = [];
  for (let i = 0; i <= POSE_SAMPLES; i++) {
    const t = (i / POSE_SAMPLES) * duration;
    const b = measureBounds(root, action, mixer, t);
    poses.push({ t, center: b.center, size: b.size });
  }

  // Normalise so that the largest extent over the whole fold cycle is 1 unit.
  let maxDim = 0;
  for (const p of poses) {
    maxDim = Math.max(maxDim, p.size.x, p.size.y, p.size.z);
  }
  const modelScale = 1 / (maxDim || 1);
  root.scale.setScalar(modelScale);

  const pivot = new THREE.Group();
  pivot.add(root);
  scene.add(pivot);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 50);

  /* --- state ------------------------------------------------------ */
  const state = {
    open: initialOpen,
    target: initialOpen,
    rotY: 0,
    rotX: 0,
    tx: 0,
    ty: 0,
    yaw: 0,
    zoom: 1
  };

  let camDist = 2;
  let camDistTarget = 2;

  const tanFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const FRAME_W = 1.08; // frame width in normalised model units
  const FRAME_H = 0.8;  // frame height in normalised model units

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  /* --- pose interpolation ----------------------------------------- */
  const _center = new THREE.Vector3();

  function samplePose(t) {
    const clamped = THREE.MathUtils.clamp(t, 0, duration);
    let i = 0;
    while (i < poses.length - 2 && poses[i + 1].t < clamped) i++;
    const a = poses[i];
    const b = poses[Math.min(i + 1, poses.length - 1)];
    const span = b.t - a.t;
    const f = span > 1e-6 ? (clamped - a.t) / span : 0;
    _center.lerpVectors(a.center, b.center, f);
  }

  function applyPose(openAmount) {
    // open = 1 -> unfolded (t = 0); open = 0 -> folded (t = duration)
    const t = (1 - openAmount) * duration;
    samplePose(t);

    // centre the current pose on the pivot origin
    root.position.set(
      -_center.x * modelScale,
      -_center.y * modelScale,
      -_center.z * modelScale
    );

    // Fixed framing, same proportions the hero was designed around: the frame
    // is 1.08 x 0.8 world units, so the unfolded phone fills the width and the
    // folded one sits comfortably inside it. The model is normalised so its
    // widest pose is exactly 1 unit.
    const need = Math.max(
      (FRAME_H) / (2 * tanFov),
      (FRAME_W) / (2 * tanFov * Math.max(0.2, camera.aspect))
    );
    camDistTarget = need;
  }

  /* --- render loop ------------------------------------------------ */
  const clock = new THREE.Clock();
  // Wall-clock time for the on-screen artwork. It must not be tied to the frame
  // delta: on a slow device the delta is clamped and the artwork would freeze.
  const contentStart = performance.now();
  let elapsed = 0;
  let texAccum = 0;
  let visible = true;
  let running = false;
  let disposed = false;

  function drawScreens(time) {
    // `time` is wall-clock seconds since start
    if (state.open > 0.04) {
      screens.drawInner(time);
      texInner.needsUpdate = true;
    }
    if (state.open < 0.96) {
      screens.drawOuter(time);
      texOuter.needsUpdate = true;
    }
  }

  function frame() {
    if (disposed) return;
    requestAnimationFrame(frame);
    if (!running || document.hidden) return;

    const delta = Math.min(0.05, clock.getDelta());
    elapsed = (performance.now() - contentStart) / 1000;

    // smooth open/close
    state.open += (state.target - state.open) * Math.min(1, delta * 2.6);
    if (Math.abs(state.target - state.open) < 5e-4) state.open = state.target;

    // smooth tilt
    state.rotY += (state.tx * 0.55 - state.rotY) * 0.06;
    state.rotX += (state.ty * 0.25 - state.rotX) * 0.06;

    // the hinge follows the open state (the model never animates on its own)
    action.time = (1 - state.open) * duration;
    mixer.update(0);

    applyPose(state.open);

    pivot.position.y = Math.sin(elapsed * 1.1) * 0.012;
    pivot.rotation.y = state.yaw + state.rotY;
    pivot.rotation.x = state.rotX;

    // screen artwork at ~30fps — the model itself still renders every frame
    texAccum += delta;
    if (texAccum >= 1 / 30) {
      texAccum = 0;
      drawScreens(elapsed);
    }

    // damped camera distance so opening/closing never snaps
    camDist += (camDistTarget - camDist) * Math.min(1, delta * 4);
    camera.position.set(0, 0, camDist);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  function start() {
    if (running || disposed) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  // first frame — place the camera at the correct distance right away so the
  // phone never appears over-zoomed and then settles
  applyPose(state.open);
  camDist = camDistTarget;
  camera.position.set(0, 0, camDist);
  camera.lookAt(0, 0, 0);
  drawScreens(0);
  renderer.render(scene, camera);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !document.hidden) start(); else stop();
    }, { rootMargin: '120px' });
    io.observe(canvas);
  } else {
    visible = true;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (visible) start();
  });

  if (visible && !document.hidden) start();

  const api = {
    state,
    poses,
    modelScale,
    renderer,
    scene,
    camera,
    pivot,
    model: root,
    setOpen(v) { state.open = v; state.target = v; },
    openTo(v) { state.target = v; },
    setYaw(v) { state.yaw = v; },
    setTilt(x, y) { state.tx = x; state.ty = y; },
    /** jump straight to the current state (no camera easing) */
    snap() {
      state.open = state.target;
      applyPose(state.open);
      camDist = camDistTarget;
      camera.position.set(0, 0, camDist);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
    start,
    stop,
    dispose() {
      disposed = true;
      stop();
      window.removeEventListener('resize', resize);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      texInner.dispose();
      texOuter.dispose();
      dracoLoader.dispose();
    }
  };

  if (onReady) onReady(api);
  return api;
}
