/* ---------- Machine 03: Material Tensile Testing Rig + Live HMI (WO-002) ----------
   Faithful 3D twin of Ayhem's built & commissioned universal tensile machine:
   - Welded steel base frame + under-deck gearbox/drive + 4 leveling feet
   - Twin outer chrome guide columns + twin inner rotating threaded leadscrews
   - Fixed top crossbeam with 10 kN S-beam load cell + upper pneumatic wedge grip
   - Moving crosshead with flanged ball nuts + lower pneumatic wedge grip + blue air lines
   - Deformable dog-bone specimen (elastic elongation -> plastic necking -> fracture snap!)
   - RAL-7035 industrial control cabinet with LIVE-RENDERED 3D HMI CanvasTexture,
     R/A/G pilot buttons, and internal PLC/DIN-rail hardware revealed in Exploded & X-Ray modes. */

import * as THREE from 'three';
import { addMesh, makeExplodable } from './engine.js';

export const MATERIALS_SPEC = {
  steel: {
    id: 'steel',
    label: 'STEEL S235',
    color: 0x9CA7AE,
    metalness: 0.86,
    roughness: 0.28,
    utsKn: 8.4,
    yieldKn: 5.9,
    yieldMm: 2.2,
    utsMm: 9.8,
    fractureMm: 14.5,
    areaMm2: 18.0
  },
  alu: {
    id: 'alu',
    label: 'AL 6061-T6',
    color: 0xD4DDE2,
    metalness: 0.9,
    roughness: 0.22,
    utsKn: 5.6,
    yieldKn: 4.5,
    yieldMm: 1.9,
    utsMm: 6.4,
    fractureMm: 9.8,
    areaMm2: 18.0
  },
  hdpe: {
    id: 'hdpe',
    label: 'HDPE POLY',
    color: 0xE6ECEF,
    metalness: 0.06,
    roughness: 0.58,
    utsKn: 2.35,
    yieldKn: 1.95,
    yieldMm: 3.4,
    utsMm: 11.0,
    fractureMm: 18.5,
    areaMm2: 24.0
  }
};

function computeForceKn(mm, spec) {
  if (mm <= 0) return 0;
  if (mm <= spec.yieldMm) {
    // Linear elastic region
    return (mm / spec.yieldMm) * spec.yieldKn;
  }
  if (mm <= spec.utsMm) {
    // Strain hardening curve up to UTS
    const u = (mm - spec.yieldMm) / (spec.utsMm - spec.yieldMm);
    return spec.yieldKn + (spec.utsKn - spec.yieldKn) * Math.sin(u * Math.PI * 0.5);
  }
  if (mm < spec.fractureMm) {
    // Necking drop before fracture
    const u = (mm - spec.utsMm) / (spec.fractureMm - spec.utsMm);
    return spec.utsKn * (1 - 0.24 * u * u);
  }
  return 0;
}

export function buildTensileRig(M) {
  const group = new THREE.Group();
  const RIG_X = -0.32;

  /* ---- Threaded Leadscrew Texture ---- */
  const tc = document.createElement('canvas');
  tc.width = 64; tc.height = 128;
  const tg = tc.getContext('2d');
  tg.fillStyle = '#8b969e'; tg.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) {
    tg.fillStyle = '#3b4348'; tg.fillRect(0, y, 64, 3);
    tg.fillStyle = '#cfd7dc'; tg.fillRect(0, y + 3, 64, 2);
  }
  const screwTex = new THREE.CanvasTexture(tc);
  screwTex.wrapS = screwTex.wrapT = THREE.RepeatWrapping;
  screwTex.repeat.set(1, 14);
  screwTex.colorSpace = THREE.SRGBColorSpace;
  const screwMat = new THREE.MeshStandardMaterial({ map: screwTex, roughness: 0.34, metalness: 0.85 });

  /* ---- Heavy Matte-Black Welded Steel Base Table ---- */
  const baseGroup = new THREE.Group();
  baseGroup.position.set(RIG_X, 0, 0);
  group.add(baseGroup);
  // Top deck plate & welded skirt
  addMesh(new THREE.BoxGeometry(1.36, 0.14, 0.56), M.castIron, [0, 0.25, 0], baseGroup);
  // 4 welded legs + leveling feet
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.23, 0.23]) {
      addMesh(new THREE.BoxGeometry(0.06, 0.19, 0.06), M.castIron, [sx, 0.1, sz], baseGroup);
      addMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.025, 16), M.rubber, [sx, 0.012, sz], baseGroup);
    }
  }
  // Under-deck synchronous drive motor & belt transmission (X-Ray visible)
  addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 20), M.graphite, [0.42, 0.42, -0.14], baseGroup);
  addMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 16), M.copper, [0.42, 0.42, -0.14], baseGroup, { xrayCore: true });
  addMesh(new THREE.BoxGeometry(0.68, 0.05, 0.12), M.brass, [0, 0.24, 0], baseGroup, { xrayCore: true });
  // Leadscrew base thrust bearings
  for (const sx of [-0.29, 0.29]) {
    addMesh(new THREE.BoxGeometry(0.12, 0.05, 0.12), M.steel, [sx, 0.34, 0], baseGroup);
  }
  makeExplodable(baseGroup, new THREE.Vector3(0, -0.26, 0), {
    id: 'ten-base',
    code: 'FRM-BASE',
    nameKey: 'part.ten.base',
    specKey: 'part.ten.base.spec'
  });

  /* ---- Columns Assembly (2 Outer Chrome Guides + 2 Inner Rotating Leadscrews) ---- */
  const COL_H = 1.72;
  const COL_Y = 0.32 + COL_H / 2;
  const colsGroup = new THREE.Group();
  colsGroup.position.set(RIG_X, 0, 0);
  group.add(colsGroup);

  for (const sx of [-0.52, 0.52]) {
    addMesh(new THREE.CylinderGeometry(0.036, 0.036, COL_H, 20), M.chrome, [sx, COL_Y, 0], colsGroup);
    addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 18), M.graphite, [sx, 0.34, 0], colsGroup);
  }
  // Limit switch brackets mounted on right outer column (just like the real photo)
  for (const ly of [0.68, 1.38]) {
    addMesh(new THREE.BoxGeometry(0.11, 0.045, 0.06), M.cabinet, [0.58, ly, 0.02], colsGroup);
    addMesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), M.orangeGlow, [0.55, ly, 0.055], colsGroup, { xrayCore: true });
  }
  makeExplodable(colsGroup, new THREE.Vector3(0, 0, -0.26), {
    id: 'ten-cols',
    code: 'COL-4X',
    nameKey: 'part.ten.cols',
    specKey: 'part.ten.cols.spec'
  });

  // Rotating leadscrews (separate explodable group so they lift coaxially!)
  const screwsGroup = new THREE.Group();
  screwsGroup.position.set(RIG_X, 0, 0);
  group.add(screwsGroup);
  const screwMeshes = [];
  for (const sx of [-0.29, 0.29]) {
    const s = addMesh(new THREE.CylinderGeometry(0.03, 0.03, COL_H, 20), screwMat, [sx, COL_Y, 0], screwsGroup, { xrayCore: true });
    screwMeshes.push(s);
  }
  makeExplodable(screwsGroup, new THREE.Vector3(0, 0.18, 0.22), {
    id: 'ten-screws',
    code: 'BALL-2X',
    nameKey: 'part.ten.screws',
    specKey: 'part.ten.screws.spec'
  });

  /* ---- Fixed Top Crossbeam + S-Beam Load Cell + Upper Wedge Grip ---- */
  const topBeam = new THREE.Group();
  topBeam.position.set(RIG_X, 2.08, 0);
  group.add(topBeam);
  addMesh(new THREE.BoxGeometry(1.38, 0.14, 0.28), M.castIron, [0, 0, 0], topBeam);
  addMesh(new THREE.BoxGeometry(1.42, 0.025, 0.3), M.orange, [0, 0.075, 0], topBeam);
  // Top anchor bolts
  for (const sx of [-0.52, -0.29, 0.29, 0.52]) {
    addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 6), M.steel, [sx, 0.095, 0], topBeam);
  }
  makeExplodable(topBeam, new THREE.Vector3(0, 0.25, 0), {
    id: 'ten-top',
    code: 'BEAM-TOP',
    nameKey: 'part.ten.top',
    specKey: 'part.ten.top.spec'
  });

  // S-Beam Load Cell (instrumented strain bridge)
  const loadCell = new THREE.Group();
  loadCell.position.set(RIG_X, 1.91, 0);
  group.add(loadCell);
  addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 14), M.chrome, [0, 0.07, 0], loadCell);
  addMesh(new THREE.BoxGeometry(0.085, 0.11, 0.055), M.chrome, [0, 0, 0], loadCell);
  const strainGlowMat = M.cyanGlow.clone();
  addMesh(new THREE.BoxGeometry(0.09, 0.026, 0.06), strainGlowMat, [0, 0, 0], loadCell, { xrayCore: true });
  addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 14), M.chrome, [0, -0.07, 0], loadCell);
  makeExplodable(loadCell, new THREE.Vector3(0, 0.24, 0.28), {
    id: 'ten-lc',
    code: 'LC-10KN',
    nameKey: 'part.ten.lc',
    specKey: 'part.ten.lc.spec'
  });

  // Upper Pneumatic Wedge Grip
  const upperGrip = new THREE.Group();
  upperGrip.position.set(RIG_X, 1.66, 0);
  group.add(upperGrip);
  addMesh(new THREE.BoxGeometry(0.16, 0.18, 0.12), M.aluminum, [0, 0.02, 0], upperGrip);
  addMesh(new THREE.BoxGeometry(0.05, 0.12, 0.09), M.graphite, [-0.04, -0.08, 0], upperGrip);
  addMesh(new THREE.BoxGeometry(0.05, 0.12, 0.09), M.graphite, [0.04, -0.08, 0], upperGrip);
  addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 14), M.chrome, [0, 0.14, 0], upperGrip);
  // Blue pneumatic hose curving behind upper grip
  const hoseUp = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.04, -0.03),
    new THREE.Vector3(-0.22, 0.12, -0.14),
    new THREE.Vector3(-0.46, 0.24, -0.1)
  ]);
  addMesh(new THREE.TubeGeometry(hoseUp, 14, 0.011, 8, false), M.blueTube, [0, 0, 0], upperGrip);
  makeExplodable(upperGrip, new THREE.Vector3(0, 0.14, 0.2), {
    id: 'ten-grip',
    code: 'GRIP-PN',
    nameKey: 'part.ten.grip',
    specKey: 'part.ten.grip.spec'
  });

  /* ---- Moving Crosshead + Lower Wedge Grip ---- */
  const CROSSHEAD_HOME_Y = 1.06;
  const crosshead = new THREE.Group();
  crosshead.position.set(RIG_X, CROSSHEAD_HOME_Y, 0);
  group.add(crosshead);
  addMesh(new THREE.BoxGeometry(1.26, 0.11, 0.26), M.castIron, [0, 0, 0], crosshead);
  // Twin bronze/brass flanged ball nuts on inner leadscrews
  for (const sx of [-0.29, 0.29]) {
    addMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.16, 18), M.brass, [sx, 0.01, 0], crosshead, { xrayCore: true });
  }
  // Outer bronze linear bushings on guide columns
  for (const sx of [-0.52, 0.52]) {
    addMesh(new THREE.CylinderGeometry(0.056, 0.056, 0.15, 18), M.graphite, [sx, 0, 0], crosshead);
  }
  // Lower Pneumatic Wedge Grip mounted atop moving crosshead
  addMesh(new THREE.BoxGeometry(0.16, 0.18, 0.12), M.aluminum, [0, 0.16, 0], crosshead);
  addMesh(new THREE.BoxGeometry(0.05, 0.12, 0.09), M.graphite, [-0.04, 0.24, 0], crosshead);
  addMesh(new THREE.BoxGeometry(0.05, 0.12, 0.09), M.graphite, [0.04, 0.24, 0], crosshead);
  // Blue pneumatic hose loop
  const hoseLo = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.16, -0.04),
    new THREE.Vector3(-0.34, 0.18, -0.16),
    new THREE.Vector3(-0.5, -0.18, -0.12)
  ]);
  addMesh(new THREE.TubeGeometry(hoseLo, 14, 0.011, 8, false), M.blueTube, [0, 0, 0], crosshead);
  makeExplodable(crosshead, new THREE.Vector3(0, -0.16, 0.26), {
    id: 'ten-cross',
    code: 'XHEAD-01',
    nameKey: 'part.ten.cross',
    specKey: 'part.ten.cross.spec'
  });

  /* ---- Deformable Dog-Bone Specimen (splits into upper & lower halves at fracture!) ---- */
  const specMat = new THREE.MeshStandardMaterial({
    color: MATERIALS_SPEC.steel.color,
    metalness: MATERIALS_SPEC.steel.metalness,
    roughness: MATERIALS_SPEC.steel.roughness
  });
  const specUpper = new THREE.Group();
  const specLower = new THREE.Group();
  group.add(specUpper, specLower);

  // Upper half: tab + gauge half + tapered neck cone
  addMesh(new THREE.BoxGeometry(0.046, 0.07, 0.018), specMat, [0, 0.09, 0], specUpper);
  const gaugeUp = addMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 16), specMat, [0, 0, 0], specUpper);
  // Lower half
  addMesh(new THREE.BoxGeometry(0.046, 0.07, 0.018), specMat, [0, -0.09, 0], specLower);
  const gaugeLo = addMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 16), specMat, [0, 0, 0], specLower);

  const specPartMeta = { id: 'ten-spec', code: 'ISO-527', nameKey: 'part.ten.spec', specKey: 'part.ten.spec.spec' };
  specUpper.traverse(c => { if (c.isMesh) c.userData.part = specPartMeta; });
  specLower.traverse(c => { if (c.isMesh) c.userData.part = specPartMeta; });

  /* ---- RAL-7035 Industrial Control Cabinet + LIVE 3D HMI CanvasTexture ---- */
  const cabGroup = new THREE.Group();
  cabGroup.position.set(0.92, 0, 0.22);
  cabGroup.rotation.y = -0.34;
  group.add(cabGroup);

  // Pedestal stand + main enclosure body
  addMesh(new THREE.BoxGeometry(0.56, 0.72, 0.44), M.graphite, [0, 0.36, 0], cabGroup);
  addMesh(new THREE.BoxGeometry(0.66, 0.38, 0.52), M.cabinet, [0, 0.9, 0], cabGroup);

  // Internal PLC DIN rail + Coolmay/Mitsubishi CPU + 24V PSU + Analog Amplifier (exposed in Exploded & X-Ray!)
  const cabInternals = new THREE.Group();
  cabInternals.position.set(0, 0.92, 0);
  cabGroup.add(cabInternals);
  addMesh(new THREE.BoxGeometry(0.52, 0.04, 0.04), M.steel, [0, 0, -0.06], cabInternals, { xrayCore: true });
  addMesh(new THREE.BoxGeometry(0.18, 0.14, 0.12), M.graphite, [-0.14, 0.02, -0.04], cabInternals, { xrayCore: true }); // PLC CPU
  addMesh(new THREE.BoxGeometry(0.1, 0.14, 0.12), M.orangeDark, [0.04, 0.02, -0.04], cabInternals, { xrayCore: true }); // Load cell amp
  addMesh(new THREE.BoxGeometry(0.11, 0.14, 0.12), M.steel, [0.18, 0.02, -0.04], cabInternals, { xrayCore: true }); // 24V PSU
  makeExplodable(cabInternals, new THREE.Vector3(0, 0.14, 0), {
    id: 'ten-plc',
    code: 'PLC-FX3U',
    nameKey: 'part.ten.plc',
    specKey: 'part.ten.plc.spec'
  });

  // Top Control Console Lid with LIVE 3D HMI Screen + Digital Meter + R/A/G Pilot Buttons (explodes upward!)
  const cabLid = new THREE.Group();
  cabLid.position.set(0, 1.1, 0);
  cabGroup.add(cabLid);
  addMesh(new THREE.BoxGeometry(0.68, 0.032, 0.54), M.cabinet, [0, 0, 0], cabLid);

  // Live 3D HMI CanvasTexture mounted flush on the cabinet bezel
  const hmiCanvas = document.createElement('canvas');
  hmiCanvas.width = 320;
  hmiCanvas.height = 200;
  const hmiTex = new THREE.CanvasTexture(hmiCanvas);
  hmiTex.colorSpace = THREE.SRGBColorSpace;
  addMesh(new THREE.BoxGeometry(0.32, 0.024, 0.22), M.castIron, [0.08, 0.02, -0.04], cabLid);
  const hmiScreen = addMesh(
    new THREE.PlaneGeometry(0.285, 0.18),
    new THREE.MeshBasicMaterial({ map: hmiTex }),
    [0.08, 0.034, -0.04],
    cabLid,
    { rot: [-Math.PI / 2, 0, 0], castShadow: false, xrayIgnore: true }
  );
  hmiScreen.userData.part = { id: 'ten-hmi', code: 'HMI-7IN', nameKey: 'part.ten.hmi', specKey: 'part.ten.hmi.spec' };

  // Digital Load Meter bezel
  addMesh(new THREE.BoxGeometry(0.11, 0.022, 0.075), M.castIron, [-0.17, 0.02, -0.07], cabLid);
  addMesh(new THREE.BoxGeometry(0.08, 0.024, 0.04), M.redGlow, [-0.17, 0.022, -0.07], cabLid, { xrayCore: true });

  // Red / Amber / Green pilot pushbuttons (exact triad from Ayhem's photo!)
  const btnRed = addMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 16), M.redGlow, [-0.21, 0.024, 0.13], cabLid);
  const btnAmb = addMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 16), M.orangeGlow, [-0.12, 0.024, 0.13], cabLid);
  const btnGrn = addMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 16), M.greenGlow, [-0.03, 0.024, 0.13], cabLid);
  // Key switch
  addMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.035, 16), M.chrome, [0.16, 0.026, 0.13], cabLid);
  makeExplodable(cabLid, new THREE.Vector3(0.16, 0.36, 0.22), {
    id: 'ten-hmi',
    code: 'HMI-7IN',
    nameKey: 'part.ten.hmi',
    specKey: 'part.ten.hmi.spec'
  });

  // Umbilical conduit cable connecting cabinet to tensile rig base
  const umbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 0.72, 0.15),
    new THREE.Vector3(0.45, 0.22, 0.12),
    new THREE.Vector3(0.28, 0.22, 0.02)
  ]);
  addMesh(new THREE.TubeGeometry(umbCurve, 16, 0.02, 8, false), M.rubber, [0, 0, 0], group);

  /* ---- Tensile Test Physics State Machine ---- */
  let matKey = 'steel';
  let spec = MATERIALS_SPEC[matKey];
  let testState = 'LOADING'; // 'LOADING' | 'YIELD' | 'NECKING' | 'FRACTURE' | 'RETURN' | 'ESTOPPED'
  let elongMm = 0;
  let peakKn = 0;
  let holdTimer = 0;
  let curvePts = [{ mm: 0, kn: 0 }];
  let hmiTick = 0;

  function applySpecimenMaterial() {
    spec = MATERIALS_SPEC[matKey];
    specMat.color.setHex(spec.color);
    specMat.metalness = spec.metalness;
    specMat.roughness = spec.roughness;
  }

  function startNewTest() {
    elongMm = 0;
    peakKn = 0;
    holdTimer = 0;
    curvePts = [{ mm: 0, kn: 0 }];
    testState = 'LOADING';
  }

  function draw3dHmiCanvas(forceKn) {
    const g = hmiCanvas.getContext('2d');
    g.fillStyle = '#0D1418';
    g.fillRect(0, 0, 320, 200);
    // Top bar
    g.fillStyle = '#18232A';
    g.fillRect(0, 0, 320, 26);
    g.fillStyle = '#FF7A1A';
    g.font = '700 11px "IBM Plex Mono", monospace';
    g.fillText('AYHEM TENSILE HMI v2.4', 10, 17);
    g.fillStyle = testState === 'FRACTURE' || testState === 'ESTOPPED' ? '#F04438' : '#5FD98A';
    g.fillText(testState, 232, 17);

    // Mini curve plot
    const px = 14, py = 38, pw = 188, ph = 142;
    g.fillStyle = '#121A1F';
    g.fillRect(px, py, pw, ph);
    g.strokeStyle = '#25333B';
    g.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(px, py + (ph * i) / 4);
      g.lineTo(px + pw, py + (ph * i) / 4);
      g.stroke();
    }
    if (curvePts.length > 1) {
      g.strokeStyle = '#4FD1E8';
      g.lineWidth = 2.2;
      g.beginPath();
      const maxM = spec.fractureMm * 1.08;
      const maxK = spec.utsKn * 1.15;
      curvePts.forEach((pt, idx) => {
        const cx = px + (pt.mm / maxM) * pw;
        const cy = py + ph - (pt.kn / maxK) * ph;
        if (idx === 0) g.moveTo(cx, cy);
        else g.lineTo(cx, cy);
      });
      g.stroke();
    }

    // Right readouts on 3D HMI screen
    g.fillStyle = '#8FA0A8';
    g.font = '500 10px "IBM Plex Mono", monospace';
    g.fillText('LOAD (kN)', 214, 52);
    g.fillStyle = '#EAF0F2';
    g.font = '700 22px "IBM Plex Mono", monospace';
    g.fillText(forceKn.toFixed(2), 214, 78);

    g.fillStyle = '#8FA0A8';
    g.font = '500 10px "IBM Plex Mono", monospace';
    g.fillText('ELONG (mm)', 214, 108);
    g.fillStyle = '#4FD1E8';
    g.font = '700 18px "IBM Plex Mono", monospace';
    g.fillText(elongMm.toFixed(2), 214, 130);

    g.fillStyle = '#8FA0A8';
    g.font = '500 10px "IBM Plex Mono", monospace';
    g.fillText('PEAK UTS', 214, 156);
    g.fillStyle = '#FF7A1A';
    g.font = '700 16px "IBM Plex Mono", monospace';
    g.fillText(`${peakKn.toFixed(2)} kN`, 214, 176);

    hmiTex.needsUpdate = true;
  }

  function update(dt, ctx) {
    let forceKn = 0;

    if (dt > 0 && testState !== 'ESTOPPED') {
      if (testState === 'LOADING' || testState === 'YIELD' || testState === 'NECKING') {
        const pullRate = spec.fractureMm / 9.2; // ~9.2s per complete pull test
        elongMm += pullRate * dt;

        // Rotate twin leadscrews proportionally to crosshead travel
        screwMeshes.forEach(s => { s.rotation.y += dt * 7.5; });
        screwTex.offset.y -= dt * 0.45;

        if (elongMm >= spec.fractureMm) {
          elongMm = spec.fractureMm;
          forceKn = 0;
          curvePts.push({ mm: elongMm, kn: 0 });
          testState = 'FRACTURE';
          holdTimer = 0;
        } else {
          forceKn = computeForceKn(elongMm, spec);
          if (forceKn > peakKn) peakKn = forceKn;
          if (elongMm > spec.utsMm) testState = 'NECKING';
          else if (elongMm > spec.yieldMm) testState = 'YIELD';
          else testState = 'LOADING';

          const last = curvePts[curvePts.length - 1];
          if (!last || elongMm - last.mm > 0.16) {
            curvePts.push({ mm: elongMm, kn: forceKn });
          }
        }
      } else if (testState === 'FRACTURE') {
        forceKn = 0;
        holdTimer += dt;
        if (holdTimer > 2.6) {
          testState = 'RETURN';
        }
      } else if (testState === 'RETURN') {
        elongMm = Math.max(0, elongMm - (spec.fractureMm / 2.0) * dt);
        screwMeshes.forEach(s => { s.rotation.y -= dt * 15; });
        screwTex.offset.y += dt * 0.9;
        if (elongMm <= 0.01) {
          startNewTest();
        }
      }
    } else if (testState === 'ESTOPPED') {
      forceKn = elongMm < spec.fractureMm ? computeForceKn(elongMm, spec) : 0;
    } else {
      forceKn = testState === 'FRACTURE' ? 0 : computeForceKn(elongMm, spec);
    }

    // Move crosshead physically downward with elongation
    const travelM = (elongMm / 20.0) * 0.22; // amplified cleanly for visual clarity
    const crossY = CROSSHEAD_HOME_Y - travelM;
    crosshead.userData.dynamicRest = new THREE.Vector3(RIG_X, crossY, 0);
    if (ctx.exploded <= 0.001) crosshead.position.y = crossY;

    // Deform & split dog-bone specimen between upper grip (y=1.55) and lower grip (crossY + 0.30)
    const topAnchor = 1.56;
    const botAnchor = crossY + 0.30;
    const span = Math.max(0.18, topAnchor - botAnchor);
    const fractured = testState === 'FRACTURE' || testState === 'RETURN';

    // Necking ratio during plastic zone
    const neckFrac = elongMm > spec.yieldMm
      ? Math.min(1, (elongMm - spec.yieldMm) / (spec.fractureMm - spec.yieldMm))
      : 0;
    const radialScale = 1 - neckFrac * 0.38;

    const ex = ctx.exploded;
    if (!fractured) {
      const halfSpan = span * 0.5;
      const midY = (topAnchor + botAnchor) * 0.5;
      specUpper.position.set(RIG_X, midY + halfSpan * 0.5 + ex * 0.14, ex * 0.22);
      specLower.position.set(RIG_X, midY - halfSpan * 0.5 - ex * 0.14, ex * 0.22);
      gaugeUp.scale.set(radialScale, halfSpan / 0.14, radialScale);
      gaugeLo.scale.set(radialScale, halfSpan / 0.14, radialScale);
    } else {
      // Snap gap right in the center!
      const gap = testState === 'FRACTURE' ? 0.055 : 0.03;
      const pieceLen = Math.max(0.08, (span - gap) * 0.44);
      specUpper.position.set(RIG_X, topAnchor - pieceLen * 0.65 + ex * 0.14, ex * 0.22);
      specLower.position.set(RIG_X, botAnchor + pieceLen * 0.65 - ex * 0.14, ex * 0.22);
      gaugeUp.scale.set(0.62, pieceLen / 0.14, 0.62);
      gaugeLo.scale.set(0.62, pieceLen / 0.14, 0.62);
    }

    // Load cell strain glow intensity reacts to live force!
    const loadNorm = Math.min(1, forceKn / spec.utsKn);
    strainGlowMat.emissive.setHex(testState === 'NECKING' ? 0xFF7A1A : testState === 'FRACTURE' ? 0xF04438 : 0x4FD1E8);
    strainGlowMat.emissiveIntensity = 0.5 + loadNorm * 1.6;

    // Pilot button emissive states
    btnGrn.material.emissiveIntensity = (testState === 'LOADING' || testState === 'YIELD') ? 1.5 : 0.25;
    btnAmb.material.emissiveIntensity = (testState === 'NECKING' || testState === 'RETURN') ? 1.5 : 0.25;
    btnRed.material.emissiveIntensity = (testState === 'FRACTURE' || testState === 'ESTOPPED') ? 1.7 : 0.25;

    // Refresh 3D HMI CanvasTexture smoothly (every ~3rd frame to stay ultra fast)
    hmiTick++;
    if (hmiTick % 3 === 0) draw3dHmiCanvas(forceKn);

    const stressMpa = (forceKn * 1000) / spec.areaMm2;

    return {
      material: matKey,
      materialLabel: spec.label,
      state: testState,
      forceKn,
      elongMm,
      stressMpa,
      peakKn,
      utsKn: spec.utsKn,
      yieldKn: spec.yieldKn,
      yieldMm: spec.yieldMm,
      fractureMm: spec.fractureMm,
      curvePts
    };
  }

  return {
    id: 'tensile',
    group,
    cameras: {
      iso: { pos: new THREE.Vector3(2.85, 2.05, 3.75), target: new THREE.Vector3(0.08, 1.18, 0.06) },
      front: { pos: new THREE.Vector3(0.08, 1.18, 4.15), target: new THREE.Vector3(0.08, 1.18, 0.06) },
      top: { pos: new THREE.Vector3(0.08, 4.2, 1.1), target: new THREE.Vector3(0.08, 0.9, 0.06) }
    },
    update,
    setMaterial(key) {
      if (!MATERIALS_SPEC[key]) return;
      matKey = key;
      applySpecimenMaterial();
      startNewTest();
    },
    startNewTest,
    toggleEstop() {
      testState = testState === 'ESTOPPED' ? 'LOADING' : 'ESTOPPED';
    }
  };
}

/**
 * Draws the live WinForms-style Stress-Strain Curve into the docked 2D HMI canvas.
 */
export function renderTensileChart(canvas, tel) {
  if (!canvas || !tel) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  const light = document.documentElement.getAttribute('data-theme') === 'light';
  ctx.fillStyle = light ? '#F6F3EE' : '#0D1317';
  ctx.fillRect(0, 0, w, h);

  const padL = 34, padR = 12, padT = 16, padB = 22;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  // Grid lines
  ctx.strokeStyle = light ? 'rgba(27,32,36,0.12)' : 'rgba(79,209,232,0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gy = padT + (ph * i) / 4;
    ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + pw, gy); ctx.stroke();
    const gx = padL + (pw * i) / 4;
    ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, padT + ph); ctx.stroke();
  }

  // Axes
  ctx.strokeStyle = light ? '#55636B' : '#3C4850';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph);
  ctx.stroke();

  const maxM = tel.fractureMm * 1.08;
  const maxK = tel.utsKn * 1.18;

  // Axis labels
  ctx.fillStyle = light ? '#55636B' : '#7E909A';
  ctx.font = '500 9px "IBM Plex Mono", monospace';
  ctx.fillText(`${maxK.toFixed(1)}kN`, 2, padT + 6);
  ctx.fillText('0', 22, padT + ph + 3);
  ctx.fillText(`${tel.fractureMm.toFixed(0)}mm`, padL + pw - 26, h - 6);
  ctx.fillText('ELONG (mm)', padL + 4, h - 6);

  // Yield reference dashed line
  const yYield = padT + ph - (tel.yieldKn / maxK) * ph;
  ctx.strokeStyle = light ? 'rgba(185,77,9,0.45)' : 'rgba(255,122,26,0.4)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(padL, yYield); ctx.lineTo(padL + pw, yYield); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = light ? '#B94D09' : '#FF7A1A';
  ctx.fillText('Rp0.2', padL + pw - 30, yYield - 3);

  // Plot curve
  const pts = tel.curvePts || [];
  if (pts.length > 1) {
    // Subtle area fill under curve
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const cx = padL + (pt.mm / maxM) * pw;
      const cy = padT + ph - (pt.kn / maxK) * ph;
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    const lastPt = pts[pts.length - 1];
    ctx.lineTo(padL + (lastPt.mm / maxM) * pw, padT + ph);
    ctx.lineTo(padL, padT + ph);
    ctx.closePath();
    ctx.fillStyle = light ? 'rgba(8,104,120,0.12)' : 'rgba(79,209,232,0.12)';
    ctx.fill();

    // Main curve stroke
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const cx = padL + (pt.mm / maxM) * pw;
      const cy = padT + ph - (pt.kn / maxK) * ph;
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.strokeStyle = light ? '#086878' : '#4FD1E8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Live cursor dot
    const lx = padL + (lastPt.mm / maxM) * pw;
    const ly = padT + ph - (lastPt.kn / maxK) * ph;
    ctx.fillStyle = tel.state === 'FRACTURE' ? '#F04438' : '#FF7A1A';
    ctx.beginPath(); ctx.arc(lx, ly, 3.6, 0, Math.PI * 2); ctx.fill();
  }
}
