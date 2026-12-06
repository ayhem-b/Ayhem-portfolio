/* ---------- 3D Industrial Machines Engine ----------
   Shared Three.js studio stage supporting:
   - Studio PMREM reflections + crisp directional shadows
   - Multi-machine hot-switching with tailored camera presets
   - Smooth Exploded View interpolation with CAD assembly alignment lines
   - CAD X-Ray mode (blueprint translucent shells + EdgesGeometry contours + glowing internal cores)
   - Interactive raycast part hover & click inspection
   - Dark / Light portfolio theme synchronization
   - Visibility-aware render loop (pauses when off-screen or hidden) */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

export function createStudioMaterials() {
  const std = (color, opts = {}) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.35,
    ...opts
  });

  return {
    orange: std(0xFF7A1A, { roughness: 0.34, metalness: 0.28 }),
    orangeDark: std(0xD25808, { roughness: 0.42, metalness: 0.35 }),
    graphite: std(0x232A2F, { roughness: 0.52, metalness: 0.48 }),
    castIron: std(0x171C20, { roughness: 0.62, metalness: 0.55 }),
    steel: std(0x8E9BA3, { roughness: 0.28, metalness: 0.85 }),
    chrome: std(0xDCE4E8, { roughness: 0.14, metalness: 0.96 }),
    aluminum: std(0xB8C2C8, { roughness: 0.32, metalness: 0.78 }),
    brass: std(0xC99E42, { roughness: 0.28, metalness: 0.86 }),
    copper: std(0xC46A3C, { roughness: 0.3, metalness: 0.88 }),
    carbon: std(0x1E2226, { roughness: 0.38, metalness: 0.25 }),
    rubber: std(0x1A1E21, { roughness: 0.88, metalness: 0.05 }),
    cabinet: std(0xCFD4D6, { roughness: 0.46, metalness: 0.18 }),
    cabinetDark: std(0x3A434A, { roughness: 0.5, metalness: 0.35 }),
    blueTube: std(0x2B8CD6, { roughness: 0.36, metalness: 0.1 }),
    cyanGlow: new THREE.MeshStandardMaterial({
      color: 0x4FD1E8,
      emissive: 0x4FD1E8,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.2
    }),
    orangeGlow: new THREE.MeshStandardMaterial({
      color: 0xFF7A1A,
      emissive: 0xFF7A1A,
      emissiveIntensity: 1.0,
      roughness: 0.3,
      metalness: 0.2
    }),
    greenGlow: new THREE.MeshStandardMaterial({
      color: 0x5FD98A,
      emissive: 0x5FD98A,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.1
    }),
    redGlow: new THREE.MeshStandardMaterial({
      color: 0xF04438,
      emissive: 0xF04438,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.1
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x9ADCEB,
      transparent: true,
      opacity: 0.16,
      roughness: 0.12,
      metalness: 0.05,
      depthWrite: false
    })
  };
}

export function addMesh(geo, mat, pos = [0, 0, 0], parent = null, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  m.castShadow = opts.castShadow !== false;
  m.receiveShadow = opts.receiveShadow !== false;
  if (opts.xrayCore) m.userData.xrayCore = true;
  if (opts.xrayIgnore) m.userData.xrayIgnore = true;
  if (opts.part) m.userData.part = opts.part;
  if (parent) parent.add(m);
  return m;
}

/**
 * Registers an object (Group or Mesh) as an explodable sub-assembly.
 * Stores its resting position and an explosion offset vector in local parent space.
 */
export function makeExplodable(obj, offsetVec, partMeta = null) {
  obj.userData.explodeRest = obj.position.clone();
  obj.userData.explodeOffset = offsetVec.clone();
  obj.userData.isExplodable = true;
  if (partMeta) {
    obj.userData.part = partMeta;
    obj.traverse(ch => {
      if (ch.isMesh && !ch.userData.part) ch.userData.part = partMeta;
    });
  }
  return obj;
}

export function createMachineEngine(host, callbacks = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  /* ---- procedural studio environment map for realistic metallic reflections ---- */
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x161D22);
    const addPanel = (color, intensity, pos, size, rot = [0, 0, 0]) => {
      const p = new THREE.Mesh(
        new THREE.PlaneGeometry(size[0], size[1]),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
      );
      p.position.set(...pos);
      p.rotation.set(...rot);
      envScene.add(p);
    };
    addPanel(0xFFF6EA, 3.0, [0, 7, 1], [10, 6], [Math.PI / 2, 0, 0]);       // overhead softbox
    addPanel(0x6CE0F5, 2.2, [-7, 3, -4], [7, 5], [0, Math.PI / 3, 0]);     // cyan CAD rim
    addPanel(0xFF9C52, 1.8, [7, 2.5, 4], [6, 4], [0, -Math.PI / 3, 0]);    // warm industrial fill
    addPanel(0x283238, 1.0, [0, -5, 0], [14, 14], [-Math.PI / 2, 0, 0]);   // floor bounce
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  } catch (e) {
    // Graceful fallback to direct studio lights if a browser restricts float FBOs.
  }

  const camera = new THREE.PerspectiveCamera(40, 1, 0.08, 60);
  camera.position.set(3.2, 2.3, 3.8);

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.07;
  orbit.minDistance = 1.4;
  orbit.maxDistance = 11.5;
  orbit.maxPolarAngle = Math.PI * 0.49;

  /* ---- studio lighting ---- */
  const hemi = new THREE.HemisphereLight(0xEAF4FA, 0x263038, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xFFF7ED, 2.1);
  keyLight.position.set(4.5, 7.5, 4.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
  Object.assign(keyLight.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 22 });
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x4FD1E8, 0.9);
  rimLight.position.set(-5.0, 3.6, -4.2);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xFF7A1A, 0.35);
  fillLight.position.set(3.0, 1.8, -4.0);
  scene.add(fillLight);

  /* ---- calibration turntable floor ---- */
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x161C20, roughness: 0.86, metalness: 0.14 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gridMajor = new THREE.GridHelper(18, 36, 0x2F3B42, 0x20292E);
  gridMajor.position.y = 0.002;
  gridMajor.material.transparent = true;
  gridMajor.material.opacity = 0.5;
  scene.add(gridMajor);

  // Machined floor calibration ring + crosshairs
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xFF7A1A, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const calRing = new THREE.Mesh(new THREE.RingGeometry(1.78, 1.81, 72), ringMat);
  calRing.rotation.x = -Math.PI / 2;
  calRing.position.y = 0.005;
  scene.add(calRing);

  const calRingInner = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.195, 64),
    new THREE.MeshBasicMaterial({ color: 0x4FD1E8, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  calRingInner.rotation.x = -Math.PI / 2;
  calRingInner.position.y = 0.005;
  scene.add(calRingInner);

  /* ---- CAD X-Ray shared materials ---- */
  const xrayShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x4FD1E8,
    emissive: 0x0A3945,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.14,
    roughness: 0.2,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const xrayCoreMat = new THREE.MeshStandardMaterial({
    color: 0xFF7A1A,
    emissive: 0xFF7A1A,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.35
  });

  const xrayEdgeMat = new THREE.LineBasicMaterial({
    color: 0x5CE1F6,
    transparent: true,
    opacity: 0.68
  });

  const xrayCoreEdgeMat = new THREE.LineBasicMaterial({
    color: 0xFFA24C,
    transparent: true,
    opacity: 0.9
  });

  const highlightMat = new THREE.MeshStandardMaterial({
    color: 0x4FD1E8,
    emissive: 0x4FD1E8,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.3
  });

  /* ---- machine registry & state ---- */
  const machines = new Map();
  let activeId = null;
  let activeMachine = null;

  let playing = true;
  let xrayEnabled = false;
  let targetExplode = 0;
  let currentExplode = 0;

  // Smooth camera transition
  let camAnim = null;
  function animateCamera(pos, target, duration = 0.65) {
    camAnim = {
      startPos: camera.position.clone(),
      endPos: pos.clone(),
      startTarget: orbit.target.clone(),
      endTarget: target.clone(),
      t: 0,
      duration
    };
  }
  orbit.addEventListener('start', () => { camAnim = null; });

  /* ---- Assembly alignment leader lines for Exploded View ---- */
  const explodeLinesMat = new THREE.LineBasicMaterial({
    color: 0xFF7A1A,
    transparent: true,
    opacity: 0
  });
  let explodeLineSegments = null;
  let explodeLinePairs = []; // { obj, worldRest, worldCurr }

  function prepareMachineForModes(machine) {
    const root = machine.group;
    const explodables = [];
    const xrayEntries = [];
    const pickables = [];

    root.traverse(obj => {
      if (obj.userData.isExplodable) {
        explodables.push(obj);
      }
      if (obj.isMesh) {
        if (obj.userData.part) pickables.push(obj);
        if (!obj.userData.xrayIgnore) {
          obj.userData.origMaterial = obj.material;
          obj.userData.origCastShadow = obj.castShadow;
          let edgeLine = null;
          try {
            const edgesGeo = new THREE.EdgesGeometry(obj.geometry, 24);
            edgeLine = new THREE.LineSegments(edgesGeo, obj.userData.xrayCore ? xrayCoreEdgeMat : xrayEdgeMat);
            edgeLine.visible = false;
            edgeLine.raycast = () => {};
            obj.add(edgeLine);
          } catch (e) {}
          xrayEntries.push({ mesh: obj, edgeLine });
        }
      }
    });

    machine._explodables = explodables;
    machine._xrayEntries = xrayEntries;
    machine._pickables = pickables;
  }

  function rebuildExplodeLines(machine) {
    if (explodeLineSegments) {
      scene.remove(explodeLineSegments);
      explodeLineSegments.geometry.dispose();
      explodeLineSegments = null;
    }
    const list = machine._explodables || [];
    explodeLinePairs = list;
    if (!list.length) return;
    const positions = new Float32Array(list.length * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    explodeLineSegments = new THREE.LineSegments(geo, explodeLinesMat);
    explodeLineSegments.frustumCulled = false;
    explodeLineSegments.raycast = () => {};
    scene.add(explodeLineSegments);
  }

  function applyXrayToMachine(machine, enabled) {
    if (!machine || !machine._xrayEntries) return;
    for (const entry of machine._xrayEntries) {
      const m = entry.mesh;
      if (enabled) {
        m.material = m.userData.xrayCore ? xrayCoreMat : xrayShellMat;
        m.castShadow = false;
        if (entry.edgeLine) entry.edgeLine.visible = true;
      } else {
        m.material = m.userData.origMaterial;
        m.castShadow = m.userData.origCastShadow;
        if (entry.edgeLine) entry.edgeLine.visible = false;
      }
    }
    // Restore selection highlight if any
    if (selectedPartObj && !enabled) applyPartHighlight(selectedPartObj, true);
  }

  /* ---- Part raycast inspection ---- */
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let hoveredMesh = null;
  let selectedPartObj = null;
  let downPos = { x: 0, y: 0 };

  function applyPartHighlight(partMeta, on) {
    if (!activeMachine || xrayEnabled) return;
    for (const m of activeMachine._pickables) {
      if (m.userData.part && m.userData.part.id === partMeta.id) {
        if (on) {
          m.material = highlightMat;
        } else {
          m.material = m.userData.origMaterial;
        }
      }
    }
  }

  function pickPart(e) {
    if (!activeMachine) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(activeMachine._pickables, false);
    return hits.length ? hits[0].object : null;
  }

  renderer.domElement.addEventListener('pointerdown', e => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', e => {
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist > 6) return; // was orbit drag
    const hit = pickPart(e);
    if (selectedPartObj) {
      applyPartHighlight(selectedPartObj, false);
      selectedPartObj = null;
    }
    if (hit && hit.userData.part) {
      selectedPartObj = hit.userData.part;
      applyPartHighlight(selectedPartObj, true);
      if (callbacks.onPartSelect) callbacks.onPartSelect(selectedPartObj);
    } else {
      if (callbacks.onPartSelect) callbacks.onPartSelect(null);
    }
  });

  renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const hit = pickPart(e);
    hoveredMesh = hit;
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  });

  /* ---- Theme synchronization ---- */
  function applyTheme() {
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    const bgHex = light ? 0xECE7DF : 0x101518;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 9.5, 22);
    floorMat.color.setHex(light ? 0xDFD9CE : 0x151B1F);
    gridMajor.material.opacity = light ? 0.32 : 0.5;
    calRing.material.color.setHex(light ? 0xB94D09 : 0xFF7A1A);
    calRingInner.material.color.setHex(light ? 0x086878 : 0x4FD1E8);
    xrayShellMat.color.setHex(light ? 0x086878 : 0x4FD1E8);
    xrayShellMat.emissive.setHex(light ? 0x063842 : 0x0A3945);
    xrayShellMat.opacity = light ? 0.16 : 0.14;
    xrayEdgeMat.color.setHex(light ? 0x0A6F80 : 0x5CE1F6);
    xrayCoreMat.color.setHex(light ? 0xD25208 : 0xFF7A1A);
    xrayCoreMat.emissive.setHex(light ? 0xC44906 : 0xFF7A1A);
    hemi.intensity = light ? 1.15 : 0.85;
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  /* ---- Resize & visibility ---- */
  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight || 480;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 52 : camera.aspect < 1.35 ? 44 : 38;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  window.addEventListener('load', resize);
  resize();

  let onScreen = true;
  let running = false;
  const clock = new THREE.Clock();

  function startLoop() {
    if (running) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(tick);
  }

  new IntersectionObserver(entries => {
    onScreen = entries[0].isIntersecting;
    if (onScreen) startLoop();
  }, { threshold: 0.05 }).observe(host);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && onScreen) startLoop();
  });

  /* ---- Main animation loop ---- */
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  function tick() {
    if (!onScreen || document.hidden) {
      running = false;
      return;
    }
    requestAnimationFrame(tick);

    const dt = Math.min(clock.getDelta(), 0.05);

    // Smooth explode interpolation
    currentExplode += (targetExplode - currentExplode) * Math.min(1, dt * 8.5);
    if (Math.abs(targetExplode - currentExplode) < 0.0008) currentExplode = targetExplode;

    if (activeMachine) {
      // Update machine simulation first (resting kinematic positions)
      const telemetry = activeMachine.update(playing ? dt : 0, {
        playing,
        exploded: currentExplode,
        xray: xrayEnabled
      });

      // Apply exploded offsets on top of animated positions
      if (activeMachine._explodables) {
        for (const obj of activeMachine._explodables) {
          const rest = obj.userData.dynamicRest || obj.userData.explodeRest;
          const off = obj.userData.explodeOffset;
          if (currentExplode > 0.0005) {
            obj.position.set(
              rest.x + off.x * currentExplode,
              rest.y + off.y * currentExplode,
              rest.z + off.z * currentExplode
            );
          } else {
            obj.position.copy(rest);
          }
        }
      }

      // Update CAD assembly leader lines when exploded
      if (explodeLineSegments) {
        const showLines = currentExplode > 0.025;
        explodeLineSegments.visible = showLines;
        if (showLines) {
          explodeLinesMat.opacity = Math.min(0.65, currentExplode * 0.85);
          activeMachine.group.updateMatrixWorld(true);
          const posAttr = explodeLineSegments.geometry.attributes.position;
          for (let i = 0; i < explodeLinePairs.length; i++) {
            const obj = explodeLinePairs[i];
            const rest = obj.userData.dynamicRest || obj.userData.explodeRest;
            tmpA.copy(rest);
            tmpB.copy(obj.position);
            if (obj.parent) {
              obj.parent.localToWorld(tmpA);
              obj.parent.localToWorld(tmpB);
            }
            posAttr.setXYZ(i * 2, tmpA.x, tmpA.y, tmpA.z);
            posAttr.setXYZ(i * 2 + 1, tmpB.x, tmpB.y, tmpB.z);
          }
          posAttr.needsUpdate = true;
        }
      }

      if (callbacks.onTelemetry && telemetry) {
        callbacks.onTelemetry(activeId, telemetry);
      }
    }

    // Smooth camera preset transition
    if (camAnim) {
      camAnim.t += dt / camAnim.duration;
      const u = Math.min(1, camAnim.t);
      const ease = 1 - Math.pow(1 - u, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      orbit.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      if (u >= 1) camAnim = null;
    }

    orbit.update();
    renderer.render(scene, camera);
  }

  /* ---- Public Engine API ---- */
  return {
    register(id, machine) {
      prepareMachineForModes(machine);
      machine.group.visible = false;
      scene.add(machine.group);
      machines.set(id, machine);
    },

    selectMachine(id, instantCam = false) {
      if (!machines.has(id)) return;
      if (selectedPartObj) {
        applyPartHighlight(selectedPartObj, false);
        selectedPartObj = null;
        if (callbacks.onPartSelect) callbacks.onPartSelect(null);
      }
      if (activeMachine) {
        applyXrayToMachine(activeMachine, false);
        activeMachine.group.visible = false;
      }
      activeId = id;
      activeMachine = machines.get(id);
      activeMachine.group.visible = true;
      rebuildExplodeLines(activeMachine);
      if (xrayEnabled) applyXrayToMachine(activeMachine, true);

      const preset = activeMachine.cameras.iso;
      if (instantCam) {
        camera.position.copy(preset.pos);
        orbit.target.copy(preset.target);
        orbit.update();
      } else {
        animateCamera(preset.pos, preset.target, 0.7);
      }
      startLoop();
    },

    setCameraPreset(name) {
      if (!activeMachine) return;
      const preset = activeMachine.cameras[name] || activeMachine.cameras.iso;
      animateCamera(preset.pos, preset.target, 0.6);
    },

    setXray(enabled) {
      xrayEnabled = !!enabled;
      if (activeMachine) applyXrayToMachine(activeMachine, xrayEnabled);
    },

    getXray() { return xrayEnabled; },

    setExplode(value) {
      targetExplode = Math.max(0, Math.min(1, value));
    },

    getExplode() { return targetExplode; },

    setPlaying(p) { playing = !!p; },
    getPlaying() { return playing; },

    getActiveMachine() { return activeMachine; },
    getMachine(id) { return machines.get(id); },

    start: startLoop
  };
}
