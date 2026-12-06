/* ---------- 3D Industrial Machines Bay Controller ----------
   Connects the Three.js studio engine with the 3 switchable machines
   (6-DOF Arm, Delta + Vision Cell, Tensile Rig + Live HMI), Exploded View,
   CAD X-Ray inspection mode, Part Inspector HUD, and adaptive Live HMI console. */

import { createMachineEngine, createStudioMaterials } from './engine.js';
import { buildArm6DOF } from './arm6dof.js';
import { buildDeltaVision, renderVisionHud } from './deltaVision.js';
import { buildTensileRig, renderTensileChart } from './tensileRig.js';

const viewport = document.getElementById('m3dViewport');
if (viewport) initMachines3D();

function t(key, fallback = '') {
  if (typeof I18N !== 'undefined' && I18N && typeof I18N.t === 'function') {
    const v = I18N.t(key);
    if (v != null) return v;
  }
  return fallback || key;
}

function initMachines3D() {
  const partCard = document.getElementById('m3dPartCard');
  const partCode = document.getElementById('m3dPartCode');
  const partName = document.getElementById('m3dPartName');
  const partSpec = document.getElementById('m3dPartSpec');
  const partClose = document.getElementById('m3dPartClose');
  const badgeMode = document.getElementById('m3dBadgeMode');
  const badgeCode = document.getElementById('m3dBadgeCode');

  let currentPart = null;
  let activeId = 'arm';
  let uiThrottle = 0;

  function renderPartCard(part) {
    currentPart = part;
    if (!partCard) return;
    if (!part) {
      partCard.hidden = true;
      return;
    }
    partCode.textContent = part.code;
    partName.innerHTML = t(part.nameKey, part.code);
    partSpec.innerHTML = t(part.specKey, '');
    partCard.hidden = false;
  }

  if (partClose) partClose.addEventListener('click', () => renderPartCard(null));

  const engine = createMachineEngine(viewport, {
    onPartSelect: renderPartCard,
    onTelemetry: (id, tel) => {
      uiThrottle++;
      if (uiThrottle % 2 !== 0) return; // ~30Hz DOM/canvas telemetry updates
      updateHmiDom(id, tel);
    }
  });

  if (!engine) {
    viewport.classList.add('m3d-nogl');
    viewport.innerHTML = `<p class="mono" data-i18n="m3d.nogl">${t('m3d.nogl', 'WebGL is unavailable in this browser.')}</p>`;
    return;
  }

  // Build & register all 3 industrial machines sharing studio PBR materials
  const mats = createStudioMaterials();
  const arm = buildArm6DOF(mats);
  const delta = buildDeltaVision(mats);
  const tensile = buildTensileRig(mats);

  engine.register('arm', arm);
  engine.register('delta', delta);
  engine.register('tensile', tensile);

  const MACHINE_META = {
    arm: { wo: 'WO-004 // 6-DOF ARM' },
    delta: { wo: 'WO-003 // DELTA + VISION' },
    tensile: { wo: 'WO-002 // TENSILE RIG' }
  };

  /* ---- Machine Tabs & HMI Panes ---- */
  const tabBtns = document.querySelectorAll('[data-machine-tab]');
  const hmiPanes = document.querySelectorAll('[data-hmi-pane]');

  function selectMachine(id, instantCam = false) {
    if (!MACHINE_META[id]) return;
    activeId = id;
    engine.selectMachine(id, instantCam);
    tabBtns.forEach(b => {
      const on = b.dataset.machineTab === id;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.classList.toggle('active', on);
    });
    hmiPanes.forEach(p => {
      p.hidden = p.dataset.hmiPane !== id;
    });
    if (badgeCode) badgeCode.textContent = MACHINE_META[id].wo;
    updateModeBadge();
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => selectMachine(btn.dataset.machineTab));
  });

  /* ---- Mode Controls: Exploded View, CAD X-Ray, Play/Pause, Camera Presets ---- */
  const btnExplode = document.getElementById('m3dExplodeBtn');
  const rngExplode = document.getElementById('m3dExplodeRange');
  const lblExplode = document.getElementById('m3dExplodeVal');
  const btnXray = document.getElementById('m3dXrayBtn');
  const btnPlay = document.getElementById('m3dPlayBtn');

  function setExplodeUI(val) {
    const clamped = Math.max(0, Math.min(1, val));
    engine.setExplode(clamped);
    const pct = Math.round(clamped * 100);
    if (rngExplode) rngExplode.value = String(pct);
    if (lblExplode) lblExplode.textContent = `${pct}%`;
    if (btnExplode) {
      btnExplode.setAttribute('aria-pressed', clamped > 0.05 ? 'true' : 'false');
      btnExplode.classList.toggle('is-active', clamped > 0.05);
    }
    updateModeBadge();
  }

  function setXrayUI(on) {
    engine.setXray(on);
    if (btnXray) {
      btnXray.setAttribute('aria-pressed', on ? 'true' : 'false');
      btnXray.classList.toggle('is-active', on);
    }
    viewport.classList.toggle('is-xray', on);
    updateModeBadge();
  }

  function setPlayUI(on) {
    engine.setPlaying(on);
    if (btnPlay) {
      btnPlay.setAttribute('aria-pressed', on ? 'true' : 'false');
      btnPlay.classList.toggle('is-active', !on);
      const span = btnPlay.querySelector('[data-play-label]');
      if (span) {
        span.dataset.i18n = on ? 'm3d.pause' : 'm3d.play';
        span.innerHTML = t(span.dataset.i18n, on ? 'Pause' : 'Run');
      }
    }
    updateModeBadge();
  }

  function updateModeBadge() {
    if (!badgeMode) return;
    const tags = [];
    if (engine.getXray()) tags.push('CAD X-RAY');
    if (engine.getExplode() > 0.05) tags.push(`EXPLODED ${Math.round(engine.getExplode() * 100)}%`);
    if (!tags.length) tags.push(engine.getPlaying() ? 'LIVE RUN' : 'PAUSED');
    badgeMode.textContent = tags.join(' · ');
    badgeMode.classList.toggle('is-xray', engine.getXray());
    badgeMode.classList.toggle('is-exploded', engine.getExplode() > 0.05 && !engine.getXray());
  }

  if (btnExplode) {
    btnExplode.addEventListener('click', () => {
      setExplodeUI(engine.getExplode() > 0.1 ? 0 : 1);
    });
  }
  if (rngExplode) {
    rngExplode.addEventListener('input', () => {
      setExplodeUI(Number(rngExplode.value) / 100);
    });
  }
  if (btnXray) {
    btnXray.addEventListener('click', () => setXrayUI(!engine.getXray()));
  }
  if (btnPlay) {
    btnPlay.addEventListener('click', () => setPlayUI(!engine.getPlaying()));
  }

  document.querySelectorAll('[data-cam-preset]').forEach(b => {
    b.addEventListener('click', () => engine.setCameraPreset(b.dataset.camPreset));
  });

  /* ---- Machine-Specific Interactive HMI Controls ---- */
  // 1) 6-DOF Arm controls
  document.querySelectorAll('[data-arm-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      arm.setMode(btn.dataset.armMode);
      document.querySelectorAll('[data-arm-mode]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });
  const armSpeed = document.getElementById('armSpeed');
  const armSpeedVal = document.getElementById('armSpeedVal');
  if (armSpeed) {
    armSpeed.addEventListener('input', () => {
      arm.setSpeed(Number(armSpeed.value) / 100);
      if (armSpeedVal) armSpeedVal.textContent = `${armSpeed.value}%`;
    });
  }
  const armGripBtn = document.getElementById('armGripBtn');
  if (armGripBtn) armGripBtn.addEventListener('click', () => arm.toggleGripper());

  // 2) Delta + Vision controls
  const deltaSpeed = document.getElementById('deltaSpeed');
  const deltaSpeedVal = document.getElementById('deltaSpeedVal');
  if (deltaSpeed) {
    deltaSpeed.addEventListener('input', () => {
      delta.setConveyorSpeed(Number(deltaSpeed.value) / 100);
      if (deltaSpeedVal) deltaSpeedVal.textContent = `${(Number(deltaSpeed.value) / 100).toFixed(2)} m/s`;
    });
  }
  const deltaDefectBtn = document.getElementById('deltaDefectBtn');
  if (deltaDefectBtn) deltaDefectBtn.addEventListener('click', () => delta.injectDefect());

  // 3) Tensile Rig + Live HMI controls
  document.querySelectorAll('[data-ten-mat]').forEach(btn => {
    btn.addEventListener('click', () => {
      tensile.setMaterial(btn.dataset.tenMat);
      document.querySelectorAll('[data-ten-mat]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });
  const tenNewBtn = document.getElementById('tenNewBtn');
  if (tenNewBtn) tenNewBtn.addEventListener('click', () => tensile.startNewTest());
  const tenEstopBtn = document.getElementById('tenEstopBtn');
  if (tenEstopBtn) {
    tenEstopBtn.addEventListener('click', () => {
      tensile.toggleEstop();
      tenEstopBtn.classList.toggle('is-active');
    });
  }

  /* ---- Deep links from Project Log cards ("Inspect in 3D") ---- */
  document.querySelectorAll('[data-open-machine]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const targetId = btn.dataset.openMachine;
      selectMachine(targetId, false);
      const sec = document.getElementById('machines3d');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ---- Live Telemetry DOM & Canvas Updater ---- */
  const visionCanvas = document.getElementById('deltaVisionCanvas');
  const tensileCanvas = document.getElementById('tensileChartCanvas');

  // Cached DOM refs for fast zero-layout-thrash telemetry updates
  const armJointEls = [1, 2, 3, 4, 5, 6].map(n => ({
    val: document.getElementById(`armJ${n}Val`),
    bar: document.getElementById(`armJ${n}Bar`)
  }));
  const armTcpEl = document.getElementById('armTcpVal');
  const armForceEl = document.getElementById('armForceVal');
  const armGripState = document.getElementById('armGripState');

  const dOkEl = document.getElementById('deltaOkVal');
  const dRejEl = document.getElementById('deltaRejVal');
  const dPpmEl = document.getElementById('deltaPpmVal');
  const dPwmEl = document.getElementById('deltaPwmVal');
  const dVacEl = document.getElementById('deltaVacVal');

  const tForceEl = document.getElementById('tenForceVal');
  const tElongEl = document.getElementById('tenElongVal');
  const tStressEl = document.getElementById('tenStressVal');
  const tPeakEl = document.getElementById('tenPeakVal');
  const tStateEl = document.getElementById('tenStateVal');

  function updateHmiDom(id, tel) {
    if (id === 'arm') {
      tel.jointsDeg.forEach((deg, idx) => {
        const el = armJointEls[idx];
        if (!el) return;
        if (el.val) el.val.textContent = `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`;
        if (el.bar) {
          const pct = Math.max(4, Math.min(100, ((deg + 120) / 240) * 100));
          el.bar.style.width = `${pct}%`;
        }
      });
      if (armTcpEl) armTcpEl.textContent = `X:${tel.tcpMm.x}  Y:${tel.tcpMm.y}  Z:${tel.tcpMm.z}`;
      if (armForceEl) armForceEl.textContent = `${tel.forceN.toFixed(1)} / ${tel.forceLimit} N`;
      if (armGripState) {
        armGripState.textContent = tel.gripperClosed ? 'CLAMPED' : 'OPEN';
        armGripState.classList.toggle('on', tel.gripperClosed);
      }
    } else if (id === 'delta') {
      renderVisionHud(visionCanvas, tel);
      if (dOkEl) dOkEl.textContent = String(tel.okCount);
      if (dRejEl) dRejEl.textContent = String(tel.rejectCount);
      if (dPpmEl) dPpmEl.textContent = `${tel.ppm} PPM`;
      if (dPwmEl) dPwmEl.textContent = tel.pwmDuty.map(v => `${v}%`).join(' · ');
      if (dVacEl) {
        dVacEl.textContent = tel.vacuumOn ? 'VAC ON' : 'STANDBY';
        dVacEl.classList.toggle('on', tel.vacuumOn);
      }
    } else if (id === 'tensile') {
      renderTensileChart(tensileCanvas, tel);
      if (tForceEl) tForceEl.textContent = `${tel.forceKn.toFixed(2)} kN`;
      if (tElongEl) tElongEl.textContent = `${tel.elongMm.toFixed(2)} mm`;
      if (tStressEl) tStressEl.textContent = `${tel.stressMpa.toFixed(0)} MPa`;
      if (tPeakEl) tPeakEl.textContent = `${tel.peakKn.toFixed(2)} kN`;
      if (tStateEl) {
        tStateEl.textContent = tel.state;
        tStateEl.dataset.state = tel.state;
      }
      if (tenEstopBtn) tenEstopBtn.classList.toggle('is-active', tel.state === 'ESTOPPED');
    }
  }

  /* ---- Keyboard shortcuts (ignored while typing in form inputs) ---- */
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '1') selectMachine('arm');
    else if (e.key === '2') selectMachine('delta');
    else if (e.key === '3') selectMachine('tensile');
    else if (e.key === 'e' || e.key === 'E') setExplodeUI(engine.getExplode() > 0.1 ? 0 : 1);
    else if (e.key === 'x' || e.key === 'X') setXrayUI(!engine.getXray());
    else if (e.key === 'r' || e.key === 'R') engine.setCameraPreset('iso');
  });

  // Re-translate visible part callout on language switch
  document.addEventListener('langchange', () => {
    if (currentPart) renderPartCard(currentPart);
    setPlayUI(engine.getPlaying());
  });

  // Respect prefers-reduced-motion on initial load (still interactive when user clicks Run)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  selectMachine('arm', true);
  setPlayUI(!reduce);
  viewport.classList.add('ready');
}
