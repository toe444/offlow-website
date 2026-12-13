import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const OFFLOCK_MENUS = [
  { id: 'temp', label: 'TEMPERATURE' },
  { id: 'massage', label: 'MASSAGE' },
  { id: 'detox', label: 'DETOX' },
  { id: 'challenge', label: 'CHALLENGE' },
  { id: 'sound', label: 'WHITE NOISE' },
];

export const NOISE_ITEMS = [
  { id: 'rain', label: 'RAIN' },
  { id: 'wave', label: 'WAVE' },
  { id: 'wind', label: 'WIND' },
  { id: 'white', label: 'WHITE NOISE' },
];

export const MASSAGE_LEVELS_EN = ['OFF', 'LOW', 'MED', 'HIGH'];

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function getCurrentDateString() {
  const d = new Date();
  const m = MONTHS[d.getMonth()];
  const day = String(d.getDate()).padStart(2, '0');
  return `${m} ${day}`;
}

function drawPixelIcon(ctx, id, cx, cy, scale, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (id === 'temp') {
    // Pixel thermometer
    ctx.fillRect(-10, -44, 20, 56);
    ctx.fillRect(-18, 4, 36, 36);
    ctx.fillStyle = '#dc5838';
    ctx.fillRect(-10, 12, 20, 20);
    ctx.fillRect(-4, -22, 8, 36);
  } else if (id === 'massage') {
    // Pixel sleeping bed + Zzz (matches OFFLOCK UI.png)
    ctx.fillRect(-46, 8, 92, 18);
    ctx.fillRect(-46, -12, 24, 20);
    ctx.fillRect(-14, -4, 56, 12);
    ctx.font = '20px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Z', 16, -24);
    ctx.font = '15px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('Z', 34, -38);
  } else if (id === 'detox') {
    // Pixel Bluetooth / Shield disconnect symbol
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(0, 40);
    ctx.lineTo(24, 18);
    ctx.lineTo(-22, -18);
    ctx.moveTo(-22, 18);
    ctx.lineTo(24, -18);
    ctx.lineTo(0, -40);
    ctx.stroke();
  } else if (id === 'challenge') {
    // Pixel trophy (matches OFFLOCK UI.png)
    ctx.fillRect(-26, -34, 52, 34);
    ctx.fillRect(-38, -28, 12, 18);
    ctx.fillRect(26, -28, 12, 18);
    ctx.fillRect(-8, 0, 16, 22);
    ctx.fillRect(-24, 22, 48, 12);
  } else if (id === 'sound') {
    // Pixel speaker + waves
    ctx.fillRect(-38, -14, 18, 28);
    ctx.beginPath();
    ctx.moveTo(-20, -14);
    ctx.lineTo(6, -34);
    ctx.lineTo(6, 34);
    ctx.lineTo(-20, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(18, -12, 6, 24);
    ctx.fillRect(30, -24, 6, 48);
  }
  ctx.restore();
}

function drawDisplay(canvas, state, animState) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width; // 1163
  const h = canvas.height; // 1000

  // Always start with pure black screen (OFF base)
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  const opacity = animState.screenOpacity;
  if (opacity <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = opacity;

  // Dark charcoal retro LCD background matching OFFLOCK UI.png
  ctx.fillStyle = '#242321';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal pixel scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }

  // Boot splash briefly on power on
  if (state.booting) {
    ctx.fillStyle = '#dc5838';
    const bw = 500;
    const bh = 160;
    ctx.fillRect((w - bw) / 2, (h - bh) / 2 - 40, bw, bh);

    ctx.fillStyle = '#faedd8';
    ctx.font = '68px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFFLOW', w / 2, h / 2 - 38);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '26px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('LESS SCREEN, MORE DREAM', w / 2, h / 2 + 108);
    ctx.restore();
    return;
  }

  // Top Status Bar (speaker status + D-day)
  ctx.fillStyle = '#faedd8';
  ctx.font = '32px "Better VCR", "Silkscreen", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(state.soundPlaying ? 'SND ON' : 'SND OFF', 54, 72);

  ctx.textAlign = 'right';
  ctx.fillText(`D-${Math.max(0, 30 - state.challengeDays)}`, w - 54, 72);

  // Bottom Status Bar (horizontal rule + current auto date + battery icon)
  ctx.strokeStyle = 'rgba(250, 237, 216, 0.8)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(54, h - 144);
  ctx.lineTo(w - 54, h - 144);
  ctx.stroke();

  ctx.fillStyle = '#faedd8';
  ctx.font = '34px "Better VCR", "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(getCurrentDateString(), 54, h - 72);

  // Pixel battery icon bottom right
  const batX = w - 154;
  const batY = h - 98;
  ctx.strokeStyle = '#faedd8';
  ctx.lineWidth = 6;
  ctx.strokeRect(batX, batY, 86, 48);
  ctx.fillRect(batX + 88, batY + 12, 12, 24);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(batX + 10 + i * 18, batY + 10, 12, 28);
  }

  // Center Area
  if (state.volumeOverlay) {
    // Temporary VOLUME overlay triggered by Volume_Dial
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = '44px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('VOLUME', w / 2, 250);

    ctx.fillStyle = '#faedd8';
    ctx.font = '104px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.volume}%`, w / 2, 430);

    // 10-segment pixel volume bar
    const barCount = 10;
    const segW = 68;
    const segGap = 16;
    const totalW = barCount * segW + (barCount - 1) * segGap;
    const startX = (w - totalW) / 2;
    const filled = Math.round(state.volume / 10);

    for (let i = 0; i < barCount; i++) {
      ctx.fillStyle = i < filled ? '#dc5838' : 'rgba(250, 237, 216, 0.2)';
      ctx.fillRect(startX + i * (segW + segGap), 570, segW, 74);
    }

    ctx.fillStyle = 'rgba(250, 237, 216, 0.65)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('TURN DIAL TO ADJUST', w / 2, 735);
    ctx.restore();
    return;
  }

  if (state.screen === 'menu') {
    const n = OFFLOCK_MENUS.length;
    const slideOffset = animState.menuSlideOffset; // smoothly animates toward 0
    const spacing = 365;

    ctx.save();
    // Clip menu strip cleanly inside screen bounds
    ctx.beginPath();
    ctx.rect(40, 150, w - 80, 640);
    ctx.clip();

    // Draw visible items (-2..+2 around current index)
    for (let rel = -2; rel <= 2; rel++) {
      const idx = (state.menuIndex + rel + n * 4) % n;
      const item = OFFLOCK_MENUS[idx];
      const cx = w / 2 + (rel + slideOffset) * spacing;
      const distNorm = Math.min(1, Math.abs(rel + slideOffset));
      const iconScale = 1.68 - distNorm * 0.45;
      const alpha = 1 - distNorm * 0.52;

      ctx.save();
      ctx.globalAlpha = opacity * Math.max(0.25, alpha);
      drawPixelIcon(ctx, item.id, cx, 420, iconScale, '#faedd8');
      ctx.restore();
    }

    // Center white pixel selection frame (matches OFFLOCK UI.png)
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 8;
    ctx.strokeRect(w / 2 - 175, 250, 350, 340);

    // Selected feature name in uppercase below center frame
    const active = OFFLOCK_MENUS[state.menuIndex];
    ctx.fillStyle = '#faedd8';
    ctx.font = '46px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(active.label, w / 2, 682);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '22px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('< > MOVE   ● SELECT', w / 2, 765);
    ctx.restore();
  } else if (state.screen === 'temp') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = '38px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('TEMPERATURE', w / 2, 200);

    ctx.fillStyle = '#faedd8';
    ctx.font = '122px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.targetTemp}°C`, w / 2, 395);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '28px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('CURRENT  35.5°C', w / 2, 525);

    const ratio = (state.targetTemp - 34) / 8;
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 5;
    ctx.strokeRect(180, 600, w - 360, 44);
    ctx.fillStyle = '#dc5838';
    ctx.fillRect(188, 608, (w - 376) * ratio, 28);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '22px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('UP/DN ADJUST  ·  HOLD ● HOME', w / 2, 745);
  } else if (state.screen === 'massage') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = '38px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('MASSAGE', w / 2, 195);

    MASSAGE_LEVELS_EN.forEach((lvl, idx) => {
      const y = 310 + idx * 96;
      const isSel = idx === state.massageIdx;
      if (isSel) {
        ctx.fillStyle = '#faedd8';
        ctx.fillRect(260, y - 38, w - 520, 72);
        ctx.fillStyle = '#242321';
      } else {
        ctx.fillStyle = 'rgba(250, 237, 216, 0.65)';
      }
      ctx.font = isSel
        ? '42px "Better VCR", "Silkscreen", monospace'
        : '34px "Better VCR", "Silkscreen", monospace';
      ctx.fillText(lvl, w / 2, y);
    });

    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '22px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('UP/DN LEVEL  ·  HOLD ● HOME', w / 2, 755);
  } else if (state.screen === 'detox') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = '38px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('DETOX MODE', w / 2, 200);

    ctx.fillStyle = state.detoxOn ? '#216a50' : 'rgba(250, 237, 216, 0.12)';
    ctx.fillRect(240, 320, w - 480, 165);
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 6;
    ctx.strokeRect(240, 320, w - 480, 165);

    ctx.fillStyle = '#faedd8';
    ctx.font = '64px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(state.detoxOn ? 'ON' : 'OFF', w / 2, 405);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(state.detoxOn ? 'SLEEP FOCUS ACTIVE' : 'STANDBY MODE', w / 2, 575);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.58)';
    ctx.font = '22px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('● TOGGLE  ·  HOLD ● HOME', w / 2, 745);
  } else if (state.screen === 'challenge') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = '44px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('RANKING', w / 2, 185);

    // DEMO badge
    ctx.strokeStyle = 'rgba(250, 237, 216, 0.7)';
    ctx.lineWidth = 4;
    ctx.strokeRect(w - 220, 156, 136, 52);
    ctx.fillStyle = '#faedd8';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('DEMO', w - 152, 184);

    const rows = [
      ['1', 'MINA', '21D'],
      ['2', 'JUN', '18D'],
      ['3', 'SOO', '16D'],
    ];
    rows.forEach(([rank, name, days], i) => {
      const y = 300 + i * 84;
      ctx.fillStyle = i === 0 ? '#dc5838' : '#faedd8';
      ctx.font = '40px "Better VCR", "Silkscreen", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(rank, 175, y);
      ctx.fillText(name, 280, y);
      ctx.textAlign = 'right';
      ctx.fillText(days, w - 175, y);
    });

    ctx.strokeStyle = 'rgba(250, 237, 216, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(150, 530);
    ctx.lineTo(w - 150, 530);
    ctx.stroke();

    // User's rank
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 5;
    ctx.strokeRect(150, 565, w - 300, 88);
    ctx.fillStyle = '#faedd8';
    ctx.font = '40px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('YOU #7', 190, 610);
    ctx.textAlign = 'right';
    ctx.fillText(`${state.challengeDays}D`, w - 190, 610);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(250, 237, 216, 0.75)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.challengeDays} / 30 DAYS · STREAK 5D`, w / 2, 725);
  } else if (state.screen === 'sound') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = '38px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('WHITE NOISE', w / 2, 190);

    NOISE_ITEMS.forEach((tr, idx) => {
      const y = 300 + idx * 92;
      const isSel = idx === state.soundIdx;
      if (isSel) {
        ctx.strokeStyle = '#faedd8';
        ctx.lineWidth = 6;
        ctx.strokeRect(160, y - 38, w - 320, 72);
      }
      ctx.fillStyle = isSel ? '#faedd8' : 'rgba(250, 237, 216, 0.55)';
      ctx.font = isSel
        ? '38px "Better VCR", "Silkscreen", monospace'
        : '32px "Better VCR", "Silkscreen", monospace';
      const prefix = isSel ? (state.soundPlaying ? '▶ ' : '❚❚ ') : '';
      ctx.fillText(`${prefix}${tr.label}`, w / 2, y);
    });

    ctx.fillStyle = 'rgba(250, 237, 216, 0.65)';
    ctx.font = '22px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('UP/DN TRACK · ● PLAY/STOP', w / 2, 750);
  }

  ctx.restore();
}

const BUTTON_ANIM_MAP = {
  up: 'Button_Up_Press',
  down: 'Button_Down_Press',
  left: 'Button_Left_Press',
  right: 'Button_Right_Press',
  select: 'Button_Select_Press',
};

const NODE_TO_CONTROL = {
  Button_Up: 'up',
  Button_Down: 'down',
  Button_Left: 'left',
  Button_Right: 'right',
  Button_Select: 'select',
  Volume_Dial: 'dial',
  Power_Button: 'power',
};

export default function OfflockCanvas({
  state,
  powerPhase, // 'off' | 'turning_on' | 'on' | 'turning_off'
  viewMode, // 'front' | 'dial' | 'power'
  onAction,
  onVolumeDelta,
  onHoverHint,
  onPowerAnchor,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef(state);
  const powerPhaseRef = useRef(powerPhase);
  const viewModeRef = useRef(viewMode);
  const onActionRef = useRef(onAction);
  const onVolumeDeltaRef = useRef(onVolumeDelta);
  const onHoverHintRef = useRef(onHoverHint);
  const onPowerAnchorRef = useRef(onPowerAnchor);

  const dispCanvasRef = useRef(null);
  const screenTextureRef = useRef(null);
  const animStateRef = useRef({
    screenOpacity: 0,
    menuSlideOffset: 0,
    prevMenuIndex: state.menuIndex,
  });
  const actionsRef = useRef({});
  const powerButtonRef = useRef(null);

  // Detect menu index change to kick off horizontal slide animation
  if (state.menuIndex !== animStateRef.current.prevMenuIndex) {
    const n = OFFLOCK_MENUS.length;
    const prev = animStateRef.current.prevMenuIndex;
    let diff = state.menuIndex - prev;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    animStateRef.current.menuSlideOffset = diff > 0 ? 1 : -1;
    animStateRef.current.prevMenuIndex = state.menuIndex;
  }

  stateRef.current = state;
  powerPhaseRef.current = powerPhase;
  viewModeRef.current = viewMode;
  onActionRef.current = onAction;
  onVolumeDeltaRef.current = onVolumeDelta;
  onHoverHintRef.current = onHoverHint;
  onPowerAnchorRef.current = onPowerAnchor;

  // Trigger Power_On / Power_Off GLB animation when powerPhase transitions
  useEffect(() => {
    const actions = actionsRef.current;
    if (powerPhase === 'turning_on' && actions.Power_On) {
      actions.Power_Off?.stop();
      actions.Power_On.reset();
      actions.Power_On.setLoop(THREE.LoopOnce, 1);
      actions.Power_On.clampWhenFinished = true;
      actions.Power_On.play();
    } else if (powerPhase === 'turning_off' && actions.Power_Off) {
      actions.Power_On?.stop();
      actions.Power_Off.reset();
      actions.Power_Off.setLoop(THREE.LoopOnce, 1);
      actions.Power_Off.clampWhenFinished = true;
      actions.Power_Off.play();
    }
  }, [powerPhase]);

  // Redraw display whenever React UI state changes
  useEffect(() => {
    if (dispCanvasRef.current && screenTextureRef.current) {
      drawDisplay(dispCanvasRef.current, state, animStateRef.current);
      screenTextureRef.current.needsUpdate = true;
    }
  }, [state]);

  // Ensure Better VCR font triggers a crisp redraw once loaded
  useEffect(() => {
    let alive = true;
    Promise.all([
      document.fonts.load('40px "Better VCR"'),
      document.fonts.load('40px "Silkscreen"'),
    ])
      .catch(() => {})
      .then(() => {
        if (!alive || !dispCanvasRef.current || !screenTextureRef.current) return;
        drawDisplay(dispCanvasRef.current, stateRef.current, animStateRef.current);
        screenTextureRef.current.needsUpdate = true;
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    // Low FOV (28deg) avoids perspective distortion and keeps true product proportions
    const camera = new THREE.PerspectiveCamera(
      28,
      container.clientWidth / container.clientHeight,
      0.01,
      20
    );
    camera.position.set(0, 0, 0.65);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.85;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight('#fff8ed', '#1b4f3c', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5e6', 1.25);
    keyLight.position.set(1.2, 1.8, 2.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#faedd8', 0.45);
    rimLight.position.set(-1.5, 0.8, -1.2);
    scene.add(rimLight);

    // Outer rig controls whole-product rotation, float, and mouse tracking (never conflicts with AnimationMixer)
    const rigGroup = new THREE.Group();
    // Initial angle: +35deg around Y brings -X (left Power_Button) cleanly toward camera (+Z)
    rigGroup.rotation.y = 0.62;
    scene.add(rigGroup);

    // Display CanvasTexture (1163 x 1000 exact 1.1626 aspect ratio)
    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = 1163;
    dispCanvas.height = 1000;
    dispCanvasRef.current = dispCanvas;

    const screenTexture = new THREE.CanvasTexture(dispCanvas);
    screenTexture.flipY = false;
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.minFilter = THREE.LinearFilter;
    screenTexture.magFilter = THREE.NearestFilter;
    screenTexture.generateMipmaps = false;
    screenTextureRef.current = screenTexture;

    drawDisplay(dispCanvas, stateRef.current, animStateRef.current);
    screenTexture.needsUpdate = true;

    let mixer = null;
    let volumeDialObj = null;
    const directPickObjects = [];
    const helperPickObjects = [];
    const modelSize = new THREE.Vector3(0.076, 0.116, 0.028);

    const playButtonClip = (ctrl) => {
      const clipName = BUTTON_ANIM_MAP[ctrl];
      const action = clipName ? actionsRef.current[clipName] : null;
      if (action) {
        action.stop();
        action.reset();
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = false;
        action.play();
      }
    };

    const loader = new GLTFLoader();
    loader.load('/OFFLOCK.glb', (gltf) => {
      const root = gltf.scene.getObjectByName('OFFLOCK_Root') || gltf.scene;

      // Center model bounding box precisely at rigGroup origin without altering scale/aspect
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      box.getSize(modelSize);
      const center = box.getCenter(new THREE.Vector3());
      gltf.scene.position.sub(center);
      rigGroup.add(gltf.scene);

      // Attach CanvasTexture directly to the real Display mesh's material (never modify transform/UV)
      const displayObj = root.getObjectByName('Display');
      if (displayObj && displayObj.isMesh) {
        displayObj.material = new THREE.MeshBasicMaterial({
          map: screenTexture,
          toneMapped: false,
        });
      }

      // Register separated interactive objects + generous child hit-padding volumes for effortless clicking
      Object.entries(NODE_TO_CONTROL).forEach(([nodeName, ctrl]) => {
        const obj = root.getObjectByName(nodeName);
        if (!obj) return;

        obj.traverse((child) => {
          if (child.isMesh) {
            child.userData.controlName = ctrl;
            directPickObjects.push(child);
          }
        });

        if (ctrl === 'dial') volumeDialObj = obj;
        if (ctrl === 'power') {
          powerButtonRef.current = obj;
          // Ensure initial OFF position from userData if present
          if (Array.isArray(obj.userData?.off_position_m) && powerPhaseRef.current === 'off') {
            obj.position.fromArray(obj.userData.off_position_m);
          }
        }

        // Compute local bounding box of the interactive mesh and add a generous invisible raycast helper child
        if (obj.isMesh && obj.geometry) {
          obj.geometry.computeBoundingBox();
          const lb = obj.geometry.boundingBox;
          if (lb) {
            const s = new THREE.Vector3();
            const c = new THREE.Vector3();
            lb.getSize(s);
            lb.getCenter(c);
            const pad = ctrl === 'power' ? 2.6 : ctrl === 'dial' ? 2.0 : 1.45;
            const minThick = ctrl === 'power' ? 0.018 : ctrl === 'dial' ? 0.014 : 0.008;
            const helperGeo = new THREE.BoxGeometry(
              Math.max(s.x * pad, minThick),
              Math.max(s.y * pad, minThick),
              Math.max(s.z * pad, minThick)
            );
            const helperMat = new THREE.MeshBasicMaterial({
              transparent: true,
              opacity: 0,
              depthWrite: false,
              colorWrite: false,
            });
            const helperMesh = new THREE.Mesh(helperGeo, helperMat);
            helperMesh.position.copy(c);
            helperMesh.userData.controlName = ctrl;
            obj.add(helperMesh);
            helperPickObjects.push(helperMesh);
          }
        }
      });

      // Setup AnimationMixer for GLB clips (Power_On, Power_Off, Button_*_Press)
      mixer = new THREE.AnimationMixer(gltf.scene);
      const map = {};
      gltf.animations.forEach((clip) => {
        map[clip.name] = mixer.clipAction(clip);
      });
      actionsRef.current = map;
    });

    // Interaction state (Raycasting, Dial Drag/Wheel, Long-press HOME, Mouse Tracking)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const mouseTrack = { x: 0, y: 0, inside: false };

    let draggingDial = false;
    let dialLastY = 0;
    let dialPixelAccum = 0;
    let activeButtonDown = null;
    let longPressTimer = null;
    let longPressFired = false;

    const pickControl = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const isOff = powerPhaseRef.current === 'off';
      const isBusy =
        powerPhaseRef.current === 'turning_on' || powerPhaseRef.current === 'turning_off';
      if (isBusy) return null;

      // Priority 1: actual separated GLB meshes
      const directHits = raycaster.intersectObjects(directPickObjects, false);
      for (const h of directHits) {
        const ctrl = h.object.userData.controlName;
        if (isOff && ctrl !== 'power') continue;
        return ctrl;
      }

      // Priority 2: generous invisible padding around separated buttons/power/dial
      const helperHits = raycaster.intersectObjects(helperPickObjects, false);
      for (const h of helperHits) {
        const ctrl = h.object.userData.controlName;
        if (isOff && ctrl !== 'power') continue;
        return ctrl;
      }

      return null;
    };

    const dom = renderer.domElement;

    const clearLongPress = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };

    const onPointerMove = (e) => {
      const rect = dom.getBoundingClientRect();
      mouseTrack.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseTrack.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mouseTrack.inside = true;

      if (draggingDial) {
        const dy = e.clientY - dialLastY;
        dialLastY = e.clientY;
        // Dragging up increases volume & rotates dial around local Z
        if (volumeDialObj) {
          volumeDialObj.rotation.z += dy * 0.018;
        }
        dialPixelAccum -= dy;
        const stepPx = 10;
        if (Math.abs(dialPixelAccum) >= stepPx) {
          const steps = Math.trunc(dialPixelAccum / stepPx);
          dialPixelAccum -= steps * stepPx;
          onVolumeDeltaRef.current(steps * 5);
        }
        dom.style.cursor = 'ns-resize';
        return;
      }

      const ctrl = pickControl(e.clientX, e.clientY);
      dom.style.cursor = ctrl === 'dial' ? 'ns-resize' : ctrl ? 'pointer' : 'default';
      onHoverHintRef.current(ctrl);
    };

    const onPointerDown = (e) => {
      const ctrl = pickControl(e.clientX, e.clientY);
      if (!ctrl) return;

      if (ctrl === 'power') {
        onActionRef.current('power');
        return;
      }

      if (powerPhaseRef.current !== 'on') return;

      if (ctrl === 'dial') {
        draggingDial = true;
        dialLastY = e.clientY;
        dialPixelAccum = 0;
        dom.setPointerCapture?.(e.pointerId);
        dom.style.cursor = 'ns-resize';
        return;
      }

      // Direction buttons & Select button
      playButtonClip(ctrl);
      activeButtonDown = ctrl;

      if (ctrl === 'select') {
        longPressFired = false;
        clearLongPress();
        longPressTimer = setTimeout(() => {
          longPressFired = true;
          onActionRef.current('home');
        }, 520);
      } else {
        onActionRef.current(ctrl);
      }
    };

    const onPointerUp = (e) => {
      if (draggingDial) {
        draggingDial = false;
        if (dom.hasPointerCapture?.(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
        dom.style.cursor = 'default';
      }

      if (activeButtonDown === 'select') {
        clearLongPress();
        if (!longPressFired) {
          onActionRef.current('select');
        }
        longPressFired = false;
      }
      activeButtonDown = null;
    };

    const onPointerLeave = () => {
      mouseTrack.inside = false;
      if (!draggingDial) {
        onHoverHintRef.current(null);
      }
      clearLongPress();
      activeButtonDown = null;
    };

    const onWheel = (e) => {
      if (powerPhaseRef.current !== 'on') return;
      const ctrl = pickControl(e.clientX, e.clientY);
      if (ctrl !== 'dial') return;

      // Intercept wheel only when directly over Volume_Dial
      e.preventDefault();
      e.stopPropagation();
      const dir = e.deltaY < 0 ? 1 : -1;
      if (volumeDialObj) {
        volumeDialObj.rotation.z -= dir * 0.24;
      }
      onVolumeDeltaRef.current(dir * 5);
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Helper: compute ideal camera Z so model fills targetRatio of viewport height without clipping
    const computeCameraDist = (fillRatio) => {
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const halfTanY = Math.tan(vFovRad / 2);
      const distY = modelSize.y / fillRatio / (2 * halfTanY);

      const halfTanX = halfTanY * camera.aspect;
      // Keep horizontal safety margin without shrinking desktop vertical fill
      const effectiveW = Math.max(modelSize.x, modelSize.z) * 1.12;
      const distX = effectiveW / 0.88 / (2 * halfTanX);

      return Math.max(distY, distX);
    };

    const clock = new THREE.Clock();
    let rafId = 0;
    let isVisible = true;
    const anchorWorld = new THREE.Vector3();
    let lastAnchorX = -999;
    let lastAnchorY = -999;

    const animate = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      if (mixer) mixer.update(dt);

      const phase = powerPhaseRef.current;
      const vm = viewModeRef.current;
      const anim = animStateRef.current;

      // Determine target rotation & zoom ratio
      let targetRotY = 0.62; // ~35.5 deg showing left Power_Button
      let targetRotX = 0.04;
      let fillRatio = 0.78; // 75~80% of viewport height when OFF

      if (phase === 'turning_on' || phase === 'on') {
        if (vm === 'dial') {
          targetRotY = -0.92; // ~53 deg showing right Volume_Dial + Display
          targetRotX = 0.02;
          fillRatio = 0.81;
        } else if (vm === 'power') {
          targetRotY = 0.72; // ~41 deg showing left Power_Button
          targetRotX = 0.03;
          fillRatio = 0.8;
        } else {
          targetRotY = 0;
          targetRotX = 0;
          fillRatio = 0.87; // 85~90% of viewport height when ON front
        }
      } else if (phase === 'turning_off') {
        targetRotY = 0.62;
        targetRotX = 0.04;
        fillRatio = 0.78;
      }

      // Mouse tracking only when ON, front view, and not actively pressing/dragging
      const allowTrack =
        phase === 'on' && vm === 'front' && !draggingDial && !activeButtonDown && mouseTrack.inside;
      const trackY = allowTrack ? THREE.MathUtils.clamp(mouseTrack.x, -1, 1) * 0.072 : 0; // ~4.1 deg
      const trackX = allowTrack ? THREE.MathUtils.clamp(-mouseTrack.y, -1, 1) * 0.06 : 0; // ~3.4 deg

      // Very gentle idle float when OFF (and ultra subtle when ON)
      const floatAmp = phase === 'off' ? 0.0014 : 0.0004;
      const targetFloatY = Math.sin(elapsed * 1.15) * floatAmp;

      // Smooth damped interpolation (~0.9-1.1s natural ease)
      const rotLerp = 1 - Math.exp(-5.2 * dt);
      const camLerp = 1 - Math.exp(-4.8 * dt);

      rigGroup.rotation.y += (targetRotY + trackY - rigGroup.rotation.y) * rotLerp;
      rigGroup.rotation.x += (targetRotX + trackX - rigGroup.rotation.x) * rotLerp;
      rigGroup.rotation.z *= 1 - rotLerp;
      rigGroup.position.y += (targetFloatY - rigGroup.position.y) * rotLerp;

      const targetCamZ = computeCameraDist(fillRatio);
      camera.position.z += (targetCamZ - camera.position.z) * camLerp;

      // Display opacity & horizontal menu slide animation
      let needsRedraw = false;
      const targetOpacity =
        phase === 'on'
          ? 1
          : phase === 'turning_on' && Math.abs(rigGroup.rotation.y) < 0.24
          ? 1
          : 0;
      if (Math.abs(targetOpacity - anim.screenOpacity) > 0.004) {
        anim.screenOpacity += (targetOpacity - anim.screenOpacity) * (1 - Math.exp(-8 * dt));
        needsRedraw = true;
      } else if (anim.screenOpacity !== targetOpacity) {
        anim.screenOpacity = targetOpacity;
        needsRedraw = true;
      }

      if (Math.abs(anim.menuSlideOffset) > 0.004) {
        anim.menuSlideOffset *= Math.exp(-12 * dt);
        needsRedraw = true;
      } else if (anim.menuSlideOffset !== 0) {
        anim.menuSlideOffset = 0;
        needsRedraw = true;
      }

      if (needsRedraw && dispCanvasRef.current && screenTextureRef.current) {
        drawDisplay(dispCanvasRef.current, stateRef.current, anim);
        screenTextureRef.current.needsUpdate = true;
      }

      renderer.render(scene, camera);

      // Project Power_Button world position to 2D canvas % for accurate callout placement
      if (powerButtonRef.current && onPowerAnchorRef.current) {
        powerButtonRef.current.getWorldPosition(anchorWorld);
        anchorWorld.project(camera);
        const sx = (anchorWorld.x * 0.5 + 0.5) * 100;
        const sy = (-anchorWorld.y * 0.5 + 0.5) * 100;
        if (Math.abs(sx - lastAnchorX) > 0.15 || Math.abs(sy - lastAnchorY) > 0.15) {
          lastAnchorX = sx;
          lastAnchorY = sy;
          onPowerAnchorRef.current({ x: sx, y: sy });
        }
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId) {
          clock.getDelta();
          animate();
        }
      },
      { rootMargin: '150px 0px' }
    );
    io.observe(container);
    animate();

    return () => {
      io.disconnect();
      cancelAnimationFrame(rafId);
      clearLongPress();
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      screenTexture.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, []);

  return <div ref={mountRef} className="offlock-canvas-mount" />;
}
