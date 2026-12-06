/* ---------- Machine 02: Delta + Vision Sorting Cell (WO-003) ----------
   High-speed 3-axis parallel Delta robot with true analytical inverse kinematics,
   twin carbon-fiber parallelogram rods, vacuum end-effector, moving conveyor belt,
   GigE vision inspection arch + ring light + volumetric scan cone, NVIDIA Jetson
   edge-AI compute box, reject chute, and live simulated overhead vision HUD. */

import * as THREE from 'three';
import { addMesh, makeExplodable } from './engine.js';

export function buildDeltaVision(M) {
  const group = new THREE.Group();

  const BELT_Y = 0.74;
  const BELT_L = 3.2;
  const BELT_W = 0.56;
  const DELTA_TOP_Y = 2.02;

  /* ---- Extruded Aluminum Gantry Cell Frame ---- */
  const gantry = new THREE.Group();
  group.add(gantry);
  const GX = 0.78, GZ = 0.72, GH = 2.28;
  // 4 vertical corner extrusions + leveling feet
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(new THREE.BoxGeometry(0.06, GH, 0.06), M.aluminum, [sx * GX, GH / 2, sz * GZ], gantry);
      addMesh(new THREE.CylinderGeometry(0.05, 0.055, 0.03, 16), M.rubber, [sx * GX, 0.015, sz * GZ], gantry);
    }
  }
  // Top perimeter frame rails
  addMesh(new THREE.BoxGeometry(GX * 2 + 0.06, 0.06, 0.06), M.aluminum, [0, GH, GZ], gantry);
  addMesh(new THREE.BoxGeometry(GX * 2 + 0.06, 0.06, 0.06), M.aluminum, [0, GH, -GZ], gantry);
  addMesh(new THREE.BoxGeometry(0.06, 0.06, GZ * 2), M.aluminum, [GX, GH, 0], gantry);
  addMesh(new THREE.BoxGeometry(0.06, 0.06, GZ * 2), M.aluminum, [-GX, GH, 0], gantry);
  // Lower tie bars
  addMesh(new THREE.BoxGeometry(GX * 2, 0.05, 0.05), M.graphite, [0, 0.22, GZ], gantry);
  addMesh(new THREE.BoxGeometry(GX * 2, 0.05, 0.05), M.graphite, [0, 0.22, -GZ], gantry);
  // Cross support beams holding the Delta crown
  addMesh(new THREE.BoxGeometry(0.06, 0.06, GZ * 2), M.graphite, [0, DELTA_TOP_Y + 0.16, 0], gantry);
  addMesh(new THREE.BoxGeometry(GX * 2, 0.06, 0.06), M.graphite, [0, DELTA_TOP_Y + 0.16, 0], gantry);
  makeExplodable(gantry, new THREE.Vector3(0, 0, 0), {
    id: 'delta-frame',
    code: 'CELL-4040',
    nameKey: 'part.delta.frame',
    specKey: 'part.delta.frame.spec'
  });

  /* ---- Polycarbonate Safety Guard Panels (slide outward in Exploded View) ---- */
  const guardFront = new THREE.Group();
  guardFront.position.set(0, 1.38, GZ);
  group.add(guardFront);
  addMesh(new THREE.BoxGeometry(GX * 1.9, 1.48, 0.016), M.glass, [0, 0, 0], guardFront, { castShadow: false });
  addMesh(new THREE.BoxGeometry(GX * 1.92, 0.03, 0.03), M.orange, [0, 0.74, 0], guardFront);
  makeExplodable(guardFront, new THREE.Vector3(0, 0, 0.45), {
    id: 'delta-guard',
    code: 'SAFE-PC',
    nameKey: 'part.delta.guard',
    specKey: 'part.delta.guard.spec'
  });

  const guardBack = new THREE.Group();
  guardBack.position.set(0, 1.38, -GZ);
  group.add(guardBack);
  addMesh(new THREE.BoxGeometry(GX * 1.9, 1.48, 0.016), M.glass, [0, 0, 0], guardBack, { castShadow: false });
  addMesh(new THREE.BoxGeometry(GX * 1.92, 0.03, 0.03), M.orange, [0, 0.74, 0], guardBack);
  makeExplodable(guardBack, new THREE.Vector3(0, 0, -0.45), {
    id: 'delta-guard',
    code: 'SAFE-PC',
    nameKey: 'part.delta.guard',
    specKey: 'part.delta.guard.spec'
  });

  /* ---- NVIDIA Jetson Edge-AI Unit mounted on Gantry Side ---- */
  const jetsonBox = new THREE.Group();
  jetsonBox.position.set(-GX - 0.14, 1.52, 0.44);
  group.add(jetsonBox);
  addMesh(new THREE.BoxGeometry(0.2, 0.28, 0.24), M.castIron, [0, 0, 0], jetsonBox);
  // Extruded cooling fins
  for (let i = -3; i <= 3; i++) {
    addMesh(new THREE.BoxGeometry(0.22, 0.014, 0.22), M.graphite, [0, i * 0.034, 0], jetsonBox);
  }
  // Internal Jetson SoM PCB core (glows in X-Ray)
  addMesh(new THREE.BoxGeometry(0.11, 0.18, 0.15), M.greenGlow, [0, 0, 0], jetsonBox, { xrayCore: true });
  const jetsonLed = addMesh(new THREE.SphereGeometry(0.015, 10, 8), M.greenGlow.clone(), [-0.105, 0.09, 0.08], jetsonBox, { xrayCore: true });
  makeExplodable(jetsonBox, new THREE.Vector3(-0.46, 0.16, 0.24), {
    id: 'delta-jetson',
    code: 'AI-JETSON',
    nameKey: 'part.delta.jetson',
    specKey: 'part.delta.jetson.spec'
  });

  /* ---- Conveyor Belt Assembly ---- */
  const convGroup = new THREE.Group();
  group.add(convGroup);
  // Side rails
  addMesh(new THREE.BoxGeometry(BELT_L, 0.11, 0.045), M.aluminum, [0, BELT_Y - 0.055, BELT_W / 2 + 0.025], convGroup);
  addMesh(new THREE.BoxGeometry(BELT_L, 0.11, 0.045), M.aluminum, [0, BELT_Y - 0.055, -BELT_W / 2 - 0.025], convGroup);
  // Legs
  for (const lx of [-1.42, 1.42]) {
    for (const lz of [-BELT_W / 2 - 0.02, BELT_W / 2 + 0.02]) {
      addMesh(new THREE.BoxGeometry(0.05, BELT_Y - 0.1, 0.05), M.graphite, [lx, (BELT_Y - 0.1) / 2, lz], convGroup);
    }
    addMesh(new THREE.BoxGeometry(0.04, 0.04, BELT_W + 0.06), M.graphite, [lx, 0.24, 0], convGroup);
  }
  // Scrolling conveyor belt texture
  const bc = document.createElement('canvas');
  bc.width = 64; bc.height = 64;
  const bg = bc.getContext('2d');
  bg.fillStyle = '#1b2024'; bg.fillRect(0, 0, 64, 64);
  bg.fillStyle = '#283036'; bg.fillRect(0, 0, 8, 64);
  bg.fillStyle = '#232a30'; bg.fillRect(32, 0, 4, 64);
  const beltTex = new THREE.CanvasTexture(bc);
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set(22, 1);
  beltTex.colorSpace = THREE.SRGBColorSpace;
  const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.88, metalness: 0.08 });
  addMesh(new THREE.BoxGeometry(BELT_L, 0.032, BELT_W), beltMat, [0, BELT_Y - 0.016, 0], convGroup);

  // End rollers & drive motor
  const rollers = [];
  for (const rx of [-BELT_L / 2, BELT_L / 2]) {
    const r = addMesh(new THREE.CylinderGeometry(0.046, 0.046, BELT_W, 20), M.chrome, [rx, BELT_Y - 0.05, 0], convGroup, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
    rollers.push(r);
  }
  addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 18), M.graphite, [BELT_L / 2 - 0.05, BELT_Y - 0.08, -BELT_W / 2 - 0.16], convGroup, { rot: [Math.PI / 2, 0, 0] });
  makeExplodable(convGroup, new THREE.Vector3(0, -0.34, 0), {
    id: 'delta-conv',
    code: 'CONV-01',
    nameKey: 'part.delta.conv',
    specKey: 'part.delta.conv.spec'
  });

  /* ---- Reject / Sort Bin ---- */
  const rejectBin = new THREE.Group();
  rejectBin.position.set(0.24, 0, 0.56);
  group.add(rejectBin);
  addMesh(new THREE.BoxGeometry(0.42, 0.04, 0.34), M.castIron, [0, 0.36, 0], rejectBin);
  addMesh(new THREE.BoxGeometry(0.42, 0.24, 0.03), M.orangeDark, [0, 0.48, 0.16], rejectBin);
  addMesh(new THREE.BoxGeometry(0.42, 0.24, 0.03), M.orangeDark, [0, 0.48, -0.16], rejectBin);
  addMesh(new THREE.BoxGeometry(0.03, 0.24, 0.34), M.orangeDark, [0.2, 0.48, 0], rejectBin);
  addMesh(new THREE.BoxGeometry(0.03, 0.24, 0.34), M.orangeDark, [-0.2, 0.48, 0], rejectBin);
  addMesh(new THREE.BoxGeometry(0.06, 0.36, 0.06), M.graphite, [0, 0.18, 0], rejectBin);
  makeExplodable(rejectBin, new THREE.Vector3(0.18, -0.1, 0.42), {
    id: 'delta-bin',
    code: 'SORT-BIN',
    nameKey: 'part.delta.bin',
    specKey: 'part.delta.bin.spec'
  });

  /* ---- Overhead Vision Inspection Arch + Ring Light + Volumetric Scan Cone ---- */
  const CAM_X = -1.02;
  const visionArch = new THREE.Group();
  visionArch.position.set(CAM_X, 0, 0);
  group.add(visionArch);
  // Twin vertical arch brackets
  addMesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), M.aluminum, [0, BELT_Y + 0.32, BELT_W / 2 + 0.06], visionArch);
  addMesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), M.aluminum, [0, BELT_Y + 0.32, -BELT_W / 2 - 0.06], visionArch);
  addMesh(new THREE.BoxGeometry(0.06, 0.045, BELT_W + 0.16), M.aluminum, [0, BELT_Y + 0.68, 0], visionArch);
  // GigE Industrial Camera Body + C-Mount Lens
  addMesh(new THREE.BoxGeometry(0.11, 0.14, 0.11), M.castIron, [0, BELT_Y + 0.58, 0], visionArch);
  addMesh(new THREE.CylinderGeometry(0.036, 0.04, 0.09, 20), M.graphite, [0, BELT_Y + 0.48, 0], visionArch);
  addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 18), M.cyanGlow, [0, BELT_Y + 0.43, 0], visionArch, { xrayCore: true });
  // LED Ring Light
  const ringMat = M.cyanGlow.clone();
  addMesh(new THREE.TorusGeometry(0.095, 0.015, 12, 32), M.graphite, [0, BELT_Y + 0.41, 0], visionArch, { rot: [Math.PI / 2, 0, 0] });
  addMesh(new THREE.TorusGeometry(0.088, 0.01, 10, 32), ringMat, [0, BELT_Y + 0.398, 0], visionArch, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
  // Volumetric Scan Frustum Cone
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x4FD1E8,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const scanCone = addMesh(new THREE.ConeGeometry(0.28, 0.39, 4, 1, true), coneMat, [0, BELT_Y + 0.2, 0], visionArch, {
    rot: [0, Math.PI / 4, 0],
    castShadow: false,
    receiveShadow: false,
    xrayIgnore: true
  });
  makeExplodable(visionArch, new THREE.Vector3(-0.35, 0.42, 0), {
    id: 'delta-cam',
    code: 'CAM-GIGE',
    nameKey: 'part.delta.cam',
    specKey: 'part.delta.cam.spec'
  });

  /* ---- Delta Top Crown + 3 Servo Actuators ---- */
  const R_BASE = 0.32;
  const R_EFF = 0.12;
  const L_BICEP = 0.46;
  const L_FOREARM = 0.98;
  const ANGLES = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

  const deltaCrown = new THREE.Group();
  deltaCrown.position.set(0, DELTA_TOP_Y, 0);
  group.add(deltaCrown);
  addMesh(new THREE.CylinderGeometry(0.36, 0.38, 0.16, 6), M.castIron, [0, 0.08, 0], deltaCrown);
  addMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 6), M.orange, [0, 0.175, 0], deltaCrown);
  // Internal central PWM servo controller core (X-Ray visible)
  addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 18), M.copper, [0, 0.08, 0], deltaCrown, { xrayCore: true });
  makeExplodable(deltaCrown, new THREE.Vector3(0, 0.42, 0), {
    id: 'delta-crown',
    code: 'DLT-BASE',
    nameKey: 'part.delta.crown',
    specKey: 'part.delta.crown.spec'
  });

  // 3 Radial Servo Pods + Bicep Arms + Twin Parallelogram Carbon Forearms
  const armUnits = [];
  for (let i = 0; i < 3; i++) {
    const a = ANGLES[i];
    const cosA = Math.cos(a), sinA = Math.sin(a);

    // Servo pod (explodes radially outward along angle a)
    const servoPod = new THREE.Group();
    servoPod.position.set(cosA * R_BASE, DELTA_TOP_Y, sinA * R_BASE);
    servoPod.rotation.y = -a;
    group.add(servoPod);
    addMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.24, 18), M.graphite, [0, 0.04, 0], servoPod, { rot: [Math.PI / 2, 0, 0] });
    addMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 16), M.copper, [0, 0.04, 0], servoPod, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
    addMesh(new THREE.BoxGeometry(0.1, 0.12, 0.12), M.orange, [-0.04, 0.04, 0], servoPod);
    makeExplodable(servoPod, new THREE.Vector3(cosA * 0.42, 0.22, sinA * 0.42), {
      id: 'delta-servo',
      code: `SRV-M${i + 1}`,
      nameKey: 'part.delta.servo',
      specKey: 'part.delta.servo.spec'
    });

    // Bicep pivot at shoulder
    const bicepPivot = new THREE.Group();
    bicepPivot.position.set(cosA * R_BASE, DELTA_TOP_Y, sinA * R_BASE);
    bicepPivot.rotation.y = -a;
    group.add(bicepPivot);
    addMesh(new THREE.BoxGeometry(L_BICEP, 0.052, 0.07), M.orange, [L_BICEP / 2, 0, 0], bicepPivot);
    addMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 12), M.chrome, [L_BICEP, 0, 0], bicepPivot, { rot: [Math.PI / 2, 0, 0], xrayCore: true });

    // Twin parallel carbon rods (positioned dynamically between elbow and effector)
    const rodGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 10);
    const rodA = addMesh(rodGeo, M.carbon, [0, 0, 0], group);
    const rodB = addMesh(rodGeo, M.carbon, [0, 0, 0], group);
    rodA.userData.part = { id: 'delta-rods', code: 'CF-LINK', nameKey: 'part.delta.rods', specKey: 'part.delta.rods.spec' };
    rodB.userData.part = rodA.userData.part;

    armUnits.push({ a, cosA, sinA, bicepPivot, rodA, rodB, theta: 0 });
  }

  /* ---- Moving End-Effector Traveler Plate + Vacuum Suction Cup ---- */
  const effector = new THREE.Group();
  group.add(effector);
  addMesh(new THREE.CylinderGeometry(R_EFF, R_EFF * 0.9, 0.045, 6), M.aluminum, [0, 0, 0], effector);
  addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 16), M.chrome, [0, -0.09, 0], effector, { xrayCore: true });
  const vacRing = addMesh(new THREE.TorusGeometry(0.042, 0.01, 10, 20), M.cyanGlow.clone(), [0, -0.155, 0], effector, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
  addMesh(new THREE.CylinderGeometry(0.028, 0.045, 0.045, 18), M.rubber, [0, -0.17, 0], effector);
  makeExplodable(effector, new THREE.Vector3(0, -0.34, 0), {
    id: 'delta-eoat',
    code: 'VAC-EOAT',
    nameKey: 'part.delta.eoat',
    specKey: 'part.delta.eoat.spec'
  });

  /* ---- Analytical 3-Arm Delta Inverse Kinematics ---- */
  const upVec = new THREE.Vector3(0, 1, 0);
  const pElbow = new THREE.Vector3();
  const pEff = new THREE.Vector3();
  const dirVec = new THREE.Vector3();
  const tangVec = new THREE.Vector3();
  const midVec = new THREE.Vector3();
  const effPos = new THREE.Vector3(0, 1.06, 0);

  function solveDeltaIK(targetWorld) {
    const x0 = targetWorld.x;
    const y0 = targetWorld.y - DELTA_TOP_Y; // negative downward
    const z0 = targetWorld.z;

    for (const u of armUnits) {
      const localU = x0 * u.cosA + z0 * u.sinA;
      const localW = -x0 * u.sinA + z0 * u.cosA;

      const lfpSq = Math.max(0.04, L_FOREARM * L_FOREARM - localW * localW);
      const du = (localU + R_EFF) - R_BASE;
      const dy = y0;
      const d = Math.hypot(du, dy);

      const cosBeta = Math.max(-1, Math.min(1, (L_BICEP * L_BICEP + d * d - lfpSq) / (2 * L_BICEP * d)));
      const phi = Math.atan2(dy, du);
      const theta = phi + Math.acos(cosBeta);
      u.theta = theta;
      u.bicepPivot.rotation.z = theta;

      // Exact 3D endpoints of twin parallel rods
      const elbowU = R_BASE + L_BICEP * Math.cos(theta);
      const elbowY = DELTA_TOP_Y + L_BICEP * Math.sin(theta);

      pElbow.set(elbowU * u.cosA, elbowY, elbowU * u.sinA);
      pEff.set(targetWorld.x + R_EFF * u.cosA, targetWorld.y, targetWorld.z + R_EFF * u.sinA);
      tangVec.set(-u.sinA, 0, u.cosA).multiplyScalar(0.046);

      for (const [rod, sign] of [[u.rodA, 1], [u.rodB, -1]]) {
        const aPt = pElbow.clone().addScaledVector(tangVec, sign);
        const bPt = pEff.clone().addScaledVector(tangVec, sign);
        dirVec.subVectors(bPt, aPt);
        const len = dirVec.length();
        midVec.addVectors(aPt, bPt).multiplyScalar(0.5);
        rod.position.copy(midVec);
        rod.scale.set(1, len, 1);
        rod.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
      }
    }
  }

  /* ---- Conveyor Parts & Sorting State Machine ---- */
  const partGeoOk = new THREE.BoxGeometry(0.12, 0.06, 0.12);
  const partGeoDef = new THREE.BoxGeometry(0.12, 0.06, 0.12);
  const matPartOk = new THREE.MeshStandardMaterial({ color: 0xC6D1D8, roughness: 0.35, metalness: 0.65 });
  const matPartDef = new THREE.MeshStandardMaterial({ color: 0xFF5A2A, roughness: 0.4, metalness: 0.25 });

  const parts = [];
  let spawnTimer = 0;
  let conveyorSpeed = 0.42;
  let okCount = 14;
  let rejectCount = 4;
  let totalCycles = 4;
  let lastScan = { status: 'SCANNING', conf: 99.2, latencyMs: 11.2, flash: 0 };

  function spawnPart(forceDefect = false, startX = -BELT_L / 2 + 0.14) {
    const defect = forceDefect || Math.random() < 0.38;
    const mesh = new THREE.Mesh(defect ? partGeoDef : partGeoOk, defect ? matPartDef : matPartOk);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const zOff = (Math.random() - 0.5) * 0.22;
    mesh.position.set(startX, BELT_Y + 0.032, zOff);
    mesh.rotation.y = (Math.random() - 0.5) * 0.4;
    if (defect) {
      // Visual notch/mark on defect part
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.05), M.castIron);
      mark.position.set(0.02, 0.034, 0.01);
      mesh.add(mark);
    }
    group.add(mesh);
    parts.push({
      mesh,
      defect,
      scanned: startX > CAM_X,
      state: 'belt', // 'belt' | 'held' | 'falling'
      vy: 0
    });
  }

  // Seed initial parts on belt
  spawnPart(false, -1.35);
  spawnPart(true, -0.78);
  spawnPart(false, -0.2);

  // Delta pick state machine
  const HOME_POS = new THREE.Vector3(0, 1.18, 0);
  const BIN_DROP = new THREE.Vector3(0.24, 0.96, 0.56);
  let pickState = 'idle'; // 'idle' | 'approach' | 'lift' | 'transit' | 'return'
  let pickTimer = 0;
  let targetPart = null;
  const moveStart = HOME_POS.clone();

  function update(dt, ctx) {
    const t = performance.now() / 1000;
    const speed = conveyorSpeed;

    if (dt > 0) {
      // Scroll belt & spin rollers
      const dx = speed * dt;
      beltTex.offset.x -= dx * beltTex.repeat.x / BELT_L;
      rollers.forEach(r => { r.rotation.y -= dx / 0.046; });

      // Spawn new parts
      spawnTimer += dx;
      if (spawnTimer > 0.58) {
        spawnTimer = 0;
        spawnPart(false);
      }

      // Move parts on belt
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (p.state === 'belt') {
          p.mesh.position.x += dx;
          // Vision scan crossing CAM_X
          if (!p.scanned && p.mesh.position.x >= CAM_X) {
            p.scanned = true;
            lastScan.status = p.defect ? 'DEFECT' : 'PASS';
            lastScan.conf = p.defect ? (96.4 + Math.random() * 2.8) : (98.1 + Math.random() * 1.6);
            lastScan.latencyMs = 9.8 + Math.random() * 3.1;
            lastScan.flash = 1.0;
            if (!p.defect) okCount++;
          }
          if (p.mesh.position.x > BELT_L / 2 + 0.08) {
            group.remove(p.mesh);
            parts.splice(i, 1);
          }
        } else if (p.state === 'falling') {
          p.vy -= 9.5 * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.rotation.x += dt * 4;
          if (p.mesh.position.y < 0.44) {
            group.remove(p.mesh);
            parts.splice(i, 1);
          }
        }
      }

      // Vision scan light flash decay
      if (lastScan.flash > 0) lastScan.flash = Math.max(0, lastScan.flash - dt * 2.5);
      const isDefFlash = lastScan.status === 'DEFECT' && lastScan.flash > 0.15;
      coneMat.color.setHex(isDefFlash ? 0xFF5A2A : 0x4FD1E8);
      coneMat.opacity = 0.09 + lastScan.flash * 0.18;
      ringMat.emissive.setHex(isDefFlash ? 0xFF5A2A : 0x4FD1E8);
      jetsonLed.material.emissiveIntensity = 0.8 + Math.sin(t * 10) * 0.5;

      // Delta high-speed sorting state machine
      if (pickState === 'idle') {
        effPos.lerp(HOME_POS, Math.min(1, dt * 8));
        // Look for scanned defect part entering pick window [-0.36, 0.22]
        const cand = parts.find(p => p.state === 'belt' && p.defect && p.scanned && p.mesh.position.x > -0.34 && p.mesh.position.x < 0.24);
        if (cand) {
          targetPart = cand;
          pickState = 'approach';
          pickTimer = 0;
          moveStart.copy(effPos);
        }
      } else if (pickState === 'approach') {
        if (!targetPart || targetPart.state !== 'belt') {
          pickState = 'idle';
        } else {
          pickTimer += dt * 3.4;
          const u = Math.min(1, pickTimer);
          const s = u * u * (3 - 2 * u);
          const goal = new THREE.Vector3(targetPart.mesh.position.x + speed * 0.04, BELT_Y + 0.23, targetPart.mesh.position.z);
          effPos.lerpVectors(moveStart, goal, s);
          if (u >= 1) {
            targetPart.state = 'held';
            pickState = 'lift';
            pickTimer = 0;
            moveStart.copy(effPos);
          }
        }
      } else if (pickState === 'lift') {
        pickTimer += dt * 4.5;
        const u = Math.min(1, pickTimer);
        const goal = new THREE.Vector3(moveStart.x, 1.24, moveStart.z);
        effPos.lerpVectors(moveStart, goal, u * u * (3 - 2 * u));
        if (u >= 1) {
          pickState = 'transit';
          pickTimer = 0;
          moveStart.copy(effPos);
        }
      } else if (pickState === 'transit') {
        pickTimer += dt * 3.8;
        const u = Math.min(1, pickTimer);
        const s = u * u * (3 - 2 * u);
        effPos.lerpVectors(moveStart, BIN_DROP, s);
        effPos.y += Math.sin(u * Math.PI) * 0.14; // parabolic clearance arc
        if (u >= 1) {
          if (targetPart) {
            targetPart.state = 'falling';
            targetPart.vy = -0.4;
            targetPart = null;
          }
          rejectCount++;
          totalCycles++;
          pickState = 'return';
          pickTimer = 0;
          moveStart.copy(effPos);
        }
      } else if (pickState === 'return') {
        pickTimer += dt * 4.2;
        const u = Math.min(1, pickTimer);
        effPos.lerpVectors(moveStart, HOME_POS, u * u * (3 - 2 * u));
        if (u >= 1) pickState = 'idle';
      }

      if (targetPart && targetPart.state === 'held') {
        targetPart.mesh.position.set(effPos.x, effPos.y - 0.21, effPos.z);
      }
    }

    // Update effector resting position + solve closed-loop Delta IK
    effector.userData.dynamicRest = effPos.clone();
    if (ctx.exploded <= 0.001) effector.position.copy(effPos);
    const vacOn = targetPart && targetPart.state === 'held';
    vacRing.material.emissive.setHex(vacOn ? 0xFF7A1A : 0x4FD1E8);
    vacRing.material.emissiveIntensity = vacOn ? 1.8 : 0.6;

    solveDeltaIK(effPos);

    // Prepare compact vision telemetry snapshot for the live 2D camera feed canvas
    const fovParts = parts
      .filter(p => p.state === 'belt' && Math.abs(p.mesh.position.x - CAM_X) < 0.65)
      .map(p => ({
        rx: (p.mesh.position.x - CAM_X) / 0.65, // -1..1
        rz: p.mesh.position.z / (BELT_W * 0.5), // -1..1
        defect: p.defect,
        scanned: p.scanned
      }));

    return {
      okCount,
      rejectCount,
      ppm: Math.round(42 + conveyorSpeed * 68),
      conveyorSpeed,
      scan: { ...lastScan },
      vacuumOn: !!vacOn,
      pwmDuty: armUnits.map(u => Math.round(50 + (u.theta * 180 / Math.PI) * 0.55)),
      fovParts
    };
  }

  return {
    id: 'delta',
    group,
    cameras: {
      iso: { pos: new THREE.Vector3(2.95, 2.25, 3.1), target: new THREE.Vector3(-0.08, 1.12, 0.05) },
      front: { pos: new THREE.Vector3(-0.08, 1.25, 3.85), target: new THREE.Vector3(-0.08, 1.12, 0.05) },
      top: { pos: new THREE.Vector3(-0.08, 4.3, 0.65), target: new THREE.Vector3(-0.08, 0.9, 0.05) }
    },
    update,
    setConveyorSpeed(s) { conveyorSpeed = Math.max(0.15, Math.min(0.85, s)); },
    injectDefect() {
      spawnPart(true, -BELT_L / 2 + 0.14);
    }
  };
}

/**
 * Draws the simulated live GigE Vision + Jetson VLA camera feed into a 2D canvas.
 */
export function renderVisionHud(canvas, tel) {
  if (!canvas || !tel) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  // Dark sensor background
  ctx.fillStyle = '#0B1014';
  ctx.fillRect(0, 0, w, h);

  // Subtle conveyor belt rails
  ctx.fillStyle = '#151D22';
  ctx.fillRect(0, 18, w, h - 36);
  ctx.strokeStyle = 'rgba(79,209,232,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 18); ctx.lineTo(w, 18);
  ctx.moveTo(0, h - 18); ctx.lineTo(w, h - 18);
  ctx.stroke();

  // Center scan ROI box
  ctx.strokeStyle = 'rgba(79,209,232,0.45)';
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(w * 0.34, 10, w * 0.32, h - 20);
  ctx.setLineDash([]);

  // Center scan crosshair
  ctx.strokeStyle = 'rgba(79,209,232,0.22)';
  ctx.beginPath();
  ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
  ctx.stroke();

  // Draw parts passing through camera FOV
  for (const p of tel.fovParts || []) {
    const px = w * 0.5 + p.rx * (w * 0.44);
    const py = h * 0.5 + p.rz * (h * 0.28);
    const sz = 24;

    ctx.fillStyle = p.defect ? 'rgba(255,90,42,0.75)' : 'rgba(195,212,222,0.78)';
    ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);

    // Detection bounding box + label
    if (Math.abs(p.rx) < 0.55) {
      const col = p.defect ? '#FF7A1A' : '#5FD98A';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px - sz / 2 - 5, py - sz / 2 - 5, sz + 10, sz + 10);

      ctx.fillStyle = col;
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.fillText(p.defect ? 'DEFECT 98%' : 'PASS 99%', px - sz / 2 - 5, py - sz / 2 - 8);
    }
  }

  // Camera HUD corners
  ctx.fillStyle = '#4FD1E8';
  ctx.font = '500 9px "IBM Plex Mono", monospace';
  ctx.fillText('CAM01 · 120 FPS', 6, 12);
  ctx.fillStyle = '#8FA0A8';
  ctx.fillText(`JETSON ${tel.scan.latencyMs.toFixed(1)}ms`, w - 82, 12);
  ctx.fillStyle = tel.scan.status === 'DEFECT' ? '#FF7A1A' : '#5FD98A';
  ctx.fillText(`VLA: ${tel.scan.status}`, 6, h - 5);
}
