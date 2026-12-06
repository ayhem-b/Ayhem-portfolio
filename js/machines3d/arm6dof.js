/* ---------- Machine 01: 6-DOF Articulated Robot Arm (WO-004) ----------
   Industrial 6-axis articulated manipulator with true hierarchical forward
   kinematics (J1..J6), parallel servo gripper, 6-axis force/torque sensor ring,
   live TCP trajectory trace, transfer fixtures with active workpiece pick/place,
   internal harmonic-drive X-Ray cores, and axial Exploded View offsets. */

import * as THREE from 'three';
import { addMesh, makeExplodable } from './engine.js';

const DEG = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function buildArm6DOF(M) {
  const group = new THREE.Group();

  /* ---- Workstation fixtures (Station A pick & Station B place) ---- */
  const stationA = new THREE.Group();
  stationA.position.set(0.95, 0, 0.52);
  group.add(stationA);
  addMesh(new THREE.BoxGeometry(0.46, 0.52, 0.42), M.castIron, [0, 0.26, 0], stationA);
  addMesh(new THREE.BoxGeometry(0.5, 0.04, 0.46), M.aluminum, [0, 0.54, 0], stationA);
  // Fixture nest rails
  for (const s of [-0.11, 0.11]) {
    addMesh(new THREE.BoxGeometry(0.24, 0.04, 0.03), M.graphite, [0, 0.58, s], stationA);
  }
  addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), M.cyanGlow, [0.18, 0.57, 0.16], stationA, { xrayCore: true });
  makeExplodable(stationA, new THREE.Vector3(0.45, -0.05, 0.35), {
    id: 'arm-sta-a',
    code: 'FIX-A',
    nameKey: 'part.arm.fixA',
    specKey: 'part.arm.fixA.spec'
  });

  const stationB = new THREE.Group();
  stationB.position.set(0.95, 0, -0.52);
  group.add(stationB);
  addMesh(new THREE.BoxGeometry(0.46, 0.52, 0.42), M.castIron, [0, 0.26, 0], stationB);
  addMesh(new THREE.BoxGeometry(0.5, 0.04, 0.46), M.aluminum, [0, 0.54, 0], stationB);
  for (const s of [-0.11, 0.11]) {
    addMesh(new THREE.BoxGeometry(0.24, 0.04, 0.03), M.orangeDark, [0, 0.58, s], stationB);
  }
  addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), M.greenGlow, [0.18, 0.57, -0.16], stationB, { xrayCore: true });
  makeExplodable(stationB, new THREE.Vector3(0.45, -0.05, -0.35), {
    id: 'arm-sta-b',
    code: 'FIX-B',
    nameKey: 'part.arm.fixB',
    specKey: 'part.arm.fixB.spec'
  });

  // Workpiece billet (transfers between Station A, gripper, and Station B)
  const billet = new THREE.Group();
  addMesh(new THREE.BoxGeometry(0.13, 0.08, 0.13), M.chrome, [0, 0, 0], billet);
  addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.086, 18), M.cyanGlow, [0, 0, 0], billet, { xrayCore: true });
  group.add(billet);

  /* ---- Heavy Pedestal Base ---- */
  const baseGroup = new THREE.Group();
  group.add(baseGroup);
  addMesh(new THREE.CylinderGeometry(0.44, 0.48, 0.08, 32), M.castIron, [0, 0.04, 0], baseGroup);
  addMesh(new THREE.CylinderGeometry(0.32, 0.38, 0.34, 28), M.graphite, [0, 0.25, 0], baseGroup);
  // 8 anchor bolts around base flange
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), M.steel, [Math.cos(a) * 0.4, 0.095, Math.sin(a) * 0.4], baseGroup);
  }
  // Rear junction & power connector box
  addMesh(new THREE.BoxGeometry(0.22, 0.18, 0.16), M.castIron, [-0.36, 0.2, 0], baseGroup);
  addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 12), M.brass, [-0.47, 0.2, 0.04], baseGroup, { rot: [0, 0, Math.PI / 2], xrayCore: true });
  addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 12), M.brass, [-0.47, 0.2, -0.04], baseGroup, { rot: [0, 0, Math.PI / 2], xrayCore: true });
  // Internal J1 main bearing & harmonic drive core (glows in X-Ray)
  addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 24), M.copper, [0, 0.34, 0], baseGroup, { xrayCore: true });
  makeExplodable(baseGroup, new THREE.Vector3(0, -0.22, 0), {
    id: 'arm-base',
    code: 'J1-BASE',
    nameKey: 'part.arm.base',
    specKey: 'part.arm.base.spec'
  });

  /* ---- J1 Waist Turret (rotates around Y) ---- */
  const j1Pivot = new THREE.Group();
  j1Pivot.position.set(0, 0.44, 0);
  group.add(j1Pivot);

  const turretAsm = new THREE.Group();
  j1Pivot.add(turretAsm);
  addMesh(new THREE.CylinderGeometry(0.28, 0.3, 0.16, 28), M.orange, [0, 0.08, 0], turretAsm);
  // Twin shoulder cheek brackets
  addMesh(new THREE.BoxGeometry(0.32, 0.34, 0.09), M.orange, [0.04, 0.28, 0.15], turretAsm);
  addMesh(new THREE.BoxGeometry(0.32, 0.34, 0.09), M.orange, [0.04, 0.28, -0.15], turretAsm);
  // Rear counterbalance / servo housing
  addMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 22), M.graphite, [-0.17, 0.26, 0], turretAsm, { rot: [0, 0, Math.PI / 2] });
  addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 18), M.copper, [-0.15, 0.26, 0], turretAsm, { rot: [0, 0, Math.PI / 2], xrayCore: true });
  // Status ring on turret
  addMesh(new THREE.TorusGeometry(0.285, 0.012, 10, 36), M.cyanGlow, [0, 0.15, 0], turretAsm, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
  makeExplodable(turretAsm, new THREE.Vector3(0, 0.16, 0), {
    id: 'arm-j1',
    code: 'J1-WAIST',
    nameKey: 'part.arm.j1',
    specKey: 'part.arm.j1.spec'
  });

  /* ---- J2 Shoulder Pivot (rotates around Z) ---- */
  const j2Pivot = new THREE.Group();
  j2Pivot.position.set(0.08, 0.34, 0);
  j1Pivot.add(j2Pivot);

  // J2 servo drive cap (explodes laterally along Z)
  const j2ServoCap = new THREE.Group();
  j2Pivot.add(j2ServoCap);
  addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 24), M.castIron, [0, 0, 0], j2ServoCap, { rot: [Math.PI / 2, 0, 0] });
  addMesh(new THREE.CylinderGeometry(0.105, 0.105, 0.5, 22), M.steel, [0, 0, 0], j2ServoCap, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
  addMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 20), M.orangeDark, [0, 0, 0.23], j2ServoCap, { rot: [Math.PI / 2, 0, 0] });
  makeExplodable(j2ServoCap, new THREE.Vector3(0, 0, 0.36), {
    id: 'arm-j2',
    code: 'J2-DRV',
    nameKey: 'part.arm.j2',
    specKey: 'part.arm.j2.spec'
  });

  // Upper Arm Link (length L1 = 0.88 along +Y)
  const L1 = 0.88;
  const upperArm = new THREE.Group();
  j2Pivot.add(upperArm);
  // Twin structural beam cheeks + center spar
  addMesh(new THREE.BoxGeometry(0.19, L1, 0.16), M.orange, [0, L1 / 2, 0], upperArm);
  addMesh(new THREE.BoxGeometry(0.21, L1 * 0.72, 0.05), M.graphite, [0, L1 * 0.48, 0.08], upperArm);
  addMesh(new THREE.BoxGeometry(0.21, L1 * 0.72, 0.05), M.graphite, [0, L1 * 0.48, -0.08], upperArm);
  // Internal structural reinforcement rod & cable conduit (X-Ray visible)
  addMesh(new THREE.CylinderGeometry(0.032, 0.032, L1 * 0.9, 12), M.steel, [0, L1 / 2, 0], upperArm, { xrayCore: true });
  // Dress-pack corrugated cable tube along back of upper arm
  const cableUpper = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.06, 0.08),
    new THREE.Vector3(-0.18, L1 * 0.35, 0.11),
    new THREE.Vector3(-0.16, L1 * 0.72, 0.09),
    new THREE.Vector3(-0.1, L1 - 0.05, 0.06)
  ]);
  addMesh(new THREE.TubeGeometry(cableUpper, 18, 0.022, 8, false), M.rubber, [0, 0, 0], upperArm);
  makeExplodable(upperArm, new THREE.Vector3(-0.14, 0.24, 0), {
    id: 'arm-upper',
    code: 'LINK-1',
    nameKey: 'part.arm.upper',
    specKey: 'part.arm.upper.spec'
  });

  /* ---- J3 Elbow Pivot (rotates around Z) ---- */
  const j3Pivot = new THREE.Group();
  j3Pivot.position.set(0, L1, 0);
  j2Pivot.add(j3Pivot);

  const elbowHousing = new THREE.Group();
  j3Pivot.add(elbowHousing);
  addMesh(new THREE.CylinderGeometry(0.125, 0.125, 0.3, 24), M.castIron, [0, 0, 0], elbowHousing, { rot: [Math.PI / 2, 0, 0] });
  addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 18), M.copper, [0, 0, 0], elbowHousing, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
  // Rear J3 servo pod
  addMesh(new THREE.BoxGeometry(0.28, 0.19, 0.19), M.orange, [-0.14, 0.04, 0], elbowHousing);
  addMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 18), M.graphite, [-0.34, 0.04, 0], elbowHousing, { rot: [0, 0, Math.PI / 2] });
  makeExplodable(elbowHousing, new THREE.Vector3(-0.28, 0.22, -0.22), {
    id: 'arm-j3',
    code: 'J3-ELB',
    nameKey: 'part.arm.j3',
    specKey: 'part.arm.j3.spec'
  });

  /* ---- J4 Forearm Roll (rotates around X, extends along +X) ---- */
  const j4Pivot = new THREE.Group();
  j4Pivot.position.set(0.08, 0.05, 0);
  j3Pivot.add(j4Pivot);

  const L2 = 0.72;
  const forearmAsm = new THREE.Group();
  j4Pivot.add(forearmAsm);
  addMesh(new THREE.CylinderGeometry(0.078, 0.1, L2, 24), M.orange, [L2 / 2, 0, 0], forearmAsm, { rot: [0, 0, -Math.PI / 2] });
  addMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.08, 22), M.graphite, [0.16, 0, 0], forearmAsm, { rot: [0, 0, Math.PI / 2] });
  addMesh(new THREE.CylinderGeometry(0.036, 0.036, L2 * 0.94, 14), M.steel, [L2 / 2, 0, 0], forearmAsm, { rot: [0, 0, Math.PI / 2], xrayCore: true });
  makeExplodable(forearmAsm, new THREE.Vector3(0.28, 0.12, 0), {
    id: 'arm-j4',
    code: 'J4-ARM',
    nameKey: 'part.arm.j4',
    specKey: 'part.arm.j4.spec'
  });

  /* ---- J5 Wrist Pitch (rotates around Z) ---- */
  const j5Pivot = new THREE.Group();
  j5Pivot.position.set(L2, 0, 0);
  j4Pivot.add(j5Pivot);

  const wristFork = new THREE.Group();
  j5Pivot.add(wristFork);
  addMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.17, 20), M.graphite, [0, 0, 0], wristFork, { rot: [Math.PI / 2, 0, 0] });
  addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 16), M.copper, [0, 0, 0], wristFork, { rot: [Math.PI / 2, 0, 0], xrayCore: true });
  makeExplodable(wristFork, new THREE.Vector3(0.26, 0.08, 0.16), {
    id: 'arm-j5',
    code: 'J5-WRT',
    nameKey: 'part.arm.j5',
    specKey: 'part.arm.j5.spec'
  });

  /* ---- J6 Tool Flange + Force/Torque Sensor + Parallel Gripper ---- */
  const j6Pivot = new THREE.Group();
  j6Pivot.position.set(0.11, 0, 0);
  j5Pivot.add(j6Pivot);

  const ftSensor = new THREE.Group();
  j6Pivot.add(ftSensor);
  // 6-axis Force/Torque sensor collar (cyan instrumented ring)
  addMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 24), M.chrome, [0.02, 0, 0], ftSensor, { rot: [0, 0, Math.PI / 2] });
  addMesh(new THREE.TorusGeometry(0.07, 0.008, 10, 28), M.cyanGlow, [0.02, 0, 0], ftSensor, { rot: [0, Math.PI / 2, 0], xrayCore: true });
  makeExplodable(ftSensor, new THREE.Vector3(0.22, 0, 0), {
    id: 'arm-ft',
    code: 'FT-6AX',
    nameKey: 'part.arm.ft',
    specKey: 'part.arm.ft.spec'
  });

  // Gripper Body
  const gripperBody = new THREE.Group();
  gripperBody.position.set(0.08, 0, 0);
  j6Pivot.add(gripperBody);
  addMesh(new THREE.BoxGeometry(0.08, 0.09, 0.19), M.castIron, [0, 0, 0], gripperBody);
  addMesh(new THREE.BoxGeometry(0.04, 0.04, 0.17), M.steel, [0.03, 0, 0], gripperBody, { xrayCore: true });
  makeExplodable(gripperBody, new THREE.Vector3(0.36, 0, 0), {
    id: 'arm-grip',
    code: 'EOAT-01',
    nameKey: 'part.arm.grip',
    specKey: 'part.arm.grip.spec'
  });

  // Twin parallel servo fingers (dynamically driven by jawOpen)
  const fingerL = new THREE.Group();
  fingerL.position.set(0.08, 0, 0.065);
  gripperBody.add(fingerL);
  addMesh(new THREE.BoxGeometry(0.11, 0.036, 0.022), M.aluminum, [0.02, 0, 0], fingerL);
  addMesh(new THREE.BoxGeometry(0.045, 0.042, 0.012), M.orange, [0.055, 0, -0.014], fingerL);
  makeExplodable(fingerL, new THREE.Vector3(0.24, 0, 0.18), {
    id: 'arm-grip',
    code: 'EOAT-01',
    nameKey: 'part.arm.grip',
    specKey: 'part.arm.grip.spec'
  });

  const fingerR = new THREE.Group();
  fingerR.position.set(0.08, 0, -0.065);
  gripperBody.add(fingerR);
  addMesh(new THREE.BoxGeometry(0.11, 0.036, 0.022), M.aluminum, [0.02, 0, 0], fingerR);
  addMesh(new THREE.BoxGeometry(0.045, 0.042, 0.012), M.orange, [0.055, 0, 0.014], fingerR);
  makeExplodable(fingerR, new THREE.Vector3(0.24, 0, -0.18), {
    id: 'arm-grip',
    code: 'EOAT-01',
    nameKey: 'part.arm.grip',
    specKey: 'part.arm.grip.spec'
  });

  // TCP marker & live glowing trace line
  const tcpMarker = addMesh(new THREE.SphereGeometry(0.016, 12, 12), M.cyanGlow, [0.16, 0, 0], gripperBody, {
    castShadow: false,
    xrayCore: true
  });

  const TRAIL_LEN = 90;
  const trailPos = new Float32Array(TRAIL_LEN * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMat = new THREE.LineBasicMaterial({ color: 0x4FD1E8, transparent: true, opacity: 0.72 });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.frustumCulled = false;
  group.add(trailLine);
  let trailInitialized = false;

  /* ---- Motion programs & kinematics state ---- */
  let mode = 'pickplace'; // 'pickplace' | 'weld' | 'cobot'
  let speedOverride = 1.0;
  let forceLimit = 35; // N
  let phase = 0;
  let forceGripToggle = null; // null = auto, true = force closed, false = force open

  const joints = [0, 0, 0, 0, 0, 0]; // radians
  const tcpWorld = new THREE.Vector3();

  // Smoothstep helper
  const smooth = x => {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  // Keyframed poses for Pick & Place [j1, j2, j3, j4, j5, j6, gripperClosed(0..1), carrying(0|1)]
  const PP_KEYS = [
    { t: 0.00, j: [-29, -16, -54, 0, -20, 0],   grip: 0, carry: 0 }, // Above A
    { t: 0.12, j: [-29, -30, -52, 0, -8, 0],    grip: 0, carry: 0 }, // Descend A
    { t: 0.18, j: [-29, -30, -52, 0, -8, 0],    grip: 1, carry: 1 }, // Close on billet
    { t: 0.30, j: [-29, -10, -48, 0, -32, 0],   grip: 1, carry: 1 }, // Lift A
    { t: 0.46, j: [29, -10, -48, 0, -32, 90],   grip: 1, carry: 1 }, // Transit to B
    { t: 0.58, j: [29, -30, -52, 0, -8, 90],    grip: 1, carry: 1 }, // Descend B
    { t: 0.64, j: [29, -30, -52, 0, -8, 90],    grip: 0, carry: 0 }, // Release at B
    { t: 0.76, j: [29, -10, -48, 0, -32, 90],   grip: 0, carry: 0 }, // Lift B
    { t: 0.90, j: [-29, -16, -54, 0, -20, 0],   grip: 0, carry: 0 }, // Return above A
    { t: 1.00, j: [-29, -16, -54, 0, -20, 0],   grip: 0, carry: 0 }
  ];

  let billetAtB = false;

  function samplePickPlace(u) {
    let k0 = PP_KEYS[0], k1 = PP_KEYS[1];
    for (let i = 0; i < PP_KEYS.length - 1; i++) {
      if (u >= PP_KEYS[i].t && u <= PP_KEYS[i + 1].t) {
        k0 = PP_KEYS[i];
        k1 = PP_KEYS[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, k1.t - k0.t);
    const s = smooth((u - k0.t) / span);
    for (let i = 0; i < 6; i++) joints[i] = lerp(k0.j[i], k1.j[i], s) * DEG;
    const grip = lerp(k0.grip, k1.grip, s);
    const carrying = u >= 0.17 && u < 0.63;
    billetAtB = u >= 0.63 && u < 0.96;
    return { grip, carrying, forceN: carrying ? 14.2 + Math.sin(u * 40) * 1.1 : 1.4 };
  }

  function sampleWeld(t) {
    joints[0] = Math.sin(t * 0.7) * 42 * DEG;
    joints[1] = (-18 + Math.cos(t * 1.4) * 10) * DEG;
    joints[2] = (-46 + Math.sin(t * 1.4) * 12) * DEG;
    joints[3] = Math.sin(t * 0.7) * 28 * DEG;
    joints[4] = (-26 - Math.cos(t * 1.4) * 14) * DEG;
    joints[5] = (t * 65 % 360 - 180) * DEG;
    return { grip: 0.85, carrying: false, forceN: 6.8 + Math.abs(Math.sin(t * 3.1)) * 2.4 };
  }

  function sampleCobot(t) {
    // Gentle compliant handshake & safety speed-monitored sweep
    joints[0] = Math.sin(t * 0.45) * 32 * DEG;
    joints[1] = (-10 + Math.sin(t * 0.9) * 14) * DEG;
    joints[2] = (-38 + Math.cos(t * 0.9) * 16) * DEG;
    joints[3] = Math.cos(t * 0.45) * 20 * DEG;
    joints[4] = (-18 + Math.sin(t * 1.35) * 18) * DEG;
    joints[5] = Math.sin(t * 0.9) * 45 * DEG;
    const contactPulse = Math.max(0, Math.sin(t * 1.8));
    return { grip: 0.35 + contactPulse * 0.3, carrying: false, forceN: 3.2 + contactPulse * (forceLimit * 0.42) };
  }

  function resetTrail() {
    trailInitialized = false;
  }

  function update(dt, ctx) {
    const rate = mode === 'cobot' ? 0.65 : 1.0;
    phase += dt * speedOverride * rate;

    let res;
    if (mode === 'pickplace') {
      const cycleSec = 8.5;
      res = samplePickPlace((phase % cycleSec) / cycleSec);
    } else if (mode === 'weld') {
      res = sampleWeld(phase);
    } else {
      res = sampleCobot(phase);
    }

    const effectiveGrip = forceGripToggle === null ? res.grip : (forceGripToggle ? 1 : 0);

    // Apply joint rotations
    j1Pivot.rotation.y = joints[0];
    j2Pivot.rotation.z = joints[1];
    j3Pivot.rotation.z = joints[2];
    j4Pivot.rotation.x = joints[3];
    j5Pivot.rotation.z = joints[4];
    j6Pivot.rotation.x = joints[5];

    // Animate parallel gripper jaws via dynamicRest so Exploded View layers cleanly on top
    const jawZ = lerp(0.072, 0.044, effectiveGrip);
    fingerL.userData.dynamicRest = new THREE.Vector3(0.08, 0, jawZ);
    fingerR.userData.dynamicRest = new THREE.Vector3(0.08, 0, -jawZ);
    if (ctx.exploded <= 0.001) {
      fingerL.position.z = jawZ;
      fingerR.position.z = -jawZ;
    }

    // Update world matrices to position billet & TCP trail accurately
    group.updateMatrixWorld(true);
    tcpMarker.getWorldPosition(tcpWorld);

    if (mode === 'pickplace' && res.carrying && ctx.exploded < 0.08) {
      billet.position.copy(tcpWorld);
      billet.rotation.y = joints[0] + joints[5];
    } else if (billetAtB && mode === 'pickplace') {
      billet.position.set(stationB.position.x, 0.60, stationB.position.z);
      billet.rotation.set(0, 0, 0);
    } else {
      billet.position.set(stationA.position.x, 0.60, stationA.position.z);
      billet.rotation.set(0, 0, 0);
    }

    // Shift TCP trail buffer
    if (dt > 0 || !trailInitialized) {
      if (!trailInitialized) {
        for (let i = 0; i < TRAIL_LEN; i++) {
          trailPos[i * 3] = tcpWorld.x;
          trailPos[i * 3 + 1] = tcpWorld.y;
          trailPos[i * 3 + 2] = tcpWorld.z;
        }
        trailInitialized = true;
      } else {
        for (let i = TRAIL_LEN - 1; i > 0; i--) {
          trailPos[i * 3] = trailPos[(i - 1) * 3];
          trailPos[i * 3 + 1] = trailPos[(i - 1) * 3 + 1];
          trailPos[i * 3 + 2] = trailPos[(i - 1) * 3 + 2];
        }
        trailPos[0] = tcpWorld.x;
        trailPos[1] = tcpWorld.y;
        trailPos[2] = tcpWorld.z;
      }
      trailGeo.attributes.position.needsUpdate = true;
    }

    trailLine.visible = ctx.exploded < 0.15;

    return {
      mode,
      jointsDeg: joints.map(r => r * RAD2DEG),
      tcpMm: {
        x: Math.round(tcpWorld.x * 1000),
        y: Math.round(tcpWorld.z * 1000),
        z: Math.round(tcpWorld.y * 1000)
      },
      forceN: res.forceN,
      forceLimit,
      speedPct: Math.round(speedOverride * 100),
      gripperClosed: effectiveGrip > 0.55
    };
  }

  return {
    id: 'arm',
    group,
    cameras: {
      iso: { pos: new THREE.Vector3(2.85, 2.05, 2.95), target: new THREE.Vector3(0.32, 0.92, 0) },
      front: { pos: new THREE.Vector3(0.32, 1.15, 3.65), target: new THREE.Vector3(0.32, 0.92, 0) },
      top: { pos: new THREE.Vector3(0.32, 4.1, 0.8), target: new THREE.Vector3(0.32, 0.65, 0) }
    },
    update,
    setMode(m) {
      mode = m;
      forceGripToggle = null;
      resetTrail();
    },
    setSpeed(s) { speedOverride = Math.max(0.25, Math.min(1.6, s)); },
    toggleGripper() {
      forceGripToggle = forceGripToggle === null ? true : !forceGripToggle;
    }
  };
}
