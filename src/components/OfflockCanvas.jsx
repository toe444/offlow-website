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
  ctx.fillStyle = '#1b1a18';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal pixel scanlines + soft CRT phosphor vignette
  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }

  const setGlow = (color = 'rgba(250, 237, 216, 0.65)', blur = 20) => {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  };
  const clearGlow = () => {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  };

  // Boot splash briefly on power on
  if (state.booting) {
    setGlow('rgba(220, 88, 56, 0.7)', 28);
    ctx.fillStyle = '#dc5838';
    const bw = 580;
    const bh = 185;
    ctx.fillRect((w - bw) / 2, (h - bh) / 2 - 42, bw, bh);

    setGlow('rgba(250, 237, 216, 0.85)', 24);
    ctx.fillStyle = '#faedd8';
    ctx.font = '76px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFFLOW', w / 2, h / 2 - 38);

    setGlow('rgba(250, 237, 216, 0.5)', 14);
    ctx.fillStyle = '#faedd8';
    ctx.font = '28px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('LESS SCREEN, MORE DREAM', w / 2, h / 2 + 122);
    clearGlow();
    ctx.restore();
    return;
  }

  // Top Status Bar (speaker status + D-day)
  setGlow('rgba(250, 237, 216, 0.6)', 16);
  ctx.fillStyle = '#faedd8';
  ctx.font = '34px "Better VCR", "Silkscreen", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(state.soundPlaying ? 'SND ON' : 'SND OFF', 52, 74);

  ctx.textAlign = 'right';
  ctx.fillText(`D-${Math.max(0, 30 - state.challengeDays)}`, w - 52, 74);

  // Bottom Status Bar (horizontal rule + current auto date + battery icon)
  ctx.strokeStyle = 'rgba(250, 237, 216, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(52, h - 148);
  ctx.lineTo(w - 52, h - 148);
  ctx.stroke();

  ctx.fillStyle = '#faedd8';
  ctx.font = '36px "Better VCR", "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(getCurrentDateString(), 52, h - 74);

  // Pixel battery icon bottom right
  const batX = w - 158;
  const batY = h - 100;
  ctx.strokeStyle = '#faedd8';
  ctx.lineWidth = 6;
  ctx.strokeRect(batX, batY, 90, 50);
  ctx.fillRect(batX + 92, batY + 13, 12, 24);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(batX + 10 + i * 19, batY + 10, 13, 30);
  }

  // Center Area
  if (state.volumeOverlay) {
    // Temporary VOLUME overlay triggered by Volume_Dial
    ctx.textAlign = 'center';
    setGlow('rgba(220, 88, 56, 0.85)', 24);
    ctx.fillStyle = '#ff7b57';
    ctx.font = '50px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('VOLUME', w / 2, 245);

    setGlow('rgba(250, 237, 216, 0.9)', 28);
    ctx.fillStyle = '#faedd8';
    ctx.font = '118px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.volume}%`, w / 2, 430);

    // 10-segment pixel volume bar
    const barCount = 10;
    const segW = 72;
    const segGap = 16;
    const totalW = barCount * segW + (barCount - 1) * segGap;
    const startX = (w - totalW) / 2;
    const filled = Math.round(state.volume / 10);

    for (let i = 0; i < barCount; i++) {
      if (i < filled) {
        setGlow('rgba(220, 88, 56, 0.8)', 18);
        ctx.fillStyle = '#ff6b45';
      } else {
        clearGlow();
        ctx.fillStyle = 'rgba(250, 237, 216, 0.2)';
      }
      ctx.fillRect(startX + i * (segW + segGap), 570, segW, 78);
    }

    setGlow('rgba(250, 237, 216, 0.5)', 12);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.8)';
    ctx.font = '26px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('TURN DIAL TO ADJUST', w / 2, 738);
    clearGlow();
    ctx.restore();
    return;
  }

  if (state.screen === 'menu') {
    const n = OFFLOCK_MENUS.length;
    const slideOffset = animState.menuSlideOffset;
    const spacing = 365;

    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 150, w - 80, 660);
    ctx.clip();

    // Center glowing solid white surface (replaces outline box)
    setGlow('rgba(250, 237, 216, 0.45)', 26);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.2)';
    ctx.fillRect(w / 2 - 180, 240, 360, 344);

    for (let rel = -2; rel <= 2; rel++) {
      const idx = (state.menuIndex + rel + n * 4) % n;
      const item = OFFLOCK_MENUS[idx];
      const cx = w / 2 + (rel + slideOffset) * spacing;
      const distNorm = Math.min(1, Math.abs(rel + slideOffset));
      const iconScale = 1.78 - distNorm * 0.45;
      const alpha = 1 - distNorm * 0.52;

      ctx.save();
      ctx.globalAlpha = opacity * Math.max(0.28, alpha);
      if (distNorm < 0.2) setGlow('rgba(250, 237, 216, 0.75)', 22);
      else clearGlow();
      drawPixelIcon(ctx, item.id, cx, 412, iconScale, '#faedd8');
      ctx.restore();
    }

    // Selected feature name in uppercase with glow
    const active = OFFLOCK_MENUS[state.menuIndex];
    setGlow('rgba(250, 237, 216, 0.85)', 24);
    ctx.fillStyle = '#faedd8';
    ctx.font = '56px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(active.label, w / 2, 682);

    setGlow('rgba(250, 237, 216, 0.45)', 10);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('< > MOVE   SELECT', w / 2, 768);
    ctx.restore();
  } else if (state.screen === 'temp') {
    ctx.textAlign = 'center';
    setGlow('rgba(220, 88, 56, 0.85)', 22);
    ctx.fillStyle = '#ff7b57';
    ctx.font = '44px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('TEMPERATURE', w / 2, 200);

    setGlow('rgba(250, 237, 216, 0.9)', 28);
    ctx.fillStyle = '#faedd8';
    ctx.font = '132px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.targetTemp}°C`, w / 2, 395);

    setGlow('rgba(250, 237, 216, 0.55)', 14);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.85)';
    ctx.font = '32px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('CURRENT  35.5°C', w / 2, 528);

    const ratio = (state.targetTemp - 34) / 8;
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 6;
    ctx.strokeRect(170, 598, w - 340, 48);
    setGlow('rgba(220, 88, 56, 0.8)', 18);
    ctx.fillStyle = '#ff6b45';
    ctx.fillRect(178, 606, (w - 356) * ratio, 32);

    setGlow('rgba(250, 237, 216, 0.45)', 10);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('UP/DN ADJUST  ·  HOLD HOME', w / 2, 748);
  } else if (state.screen === 'massage') {
    ctx.textAlign = 'center';
    setGlow('rgba(220, 88, 56, 0.85)', 22);
    ctx.fillStyle = '#ff7b57';
    ctx.font = '44px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('MASSAGE', w / 2, 195);

    MASSAGE_LEVELS_EN.forEach((lvl, idx) => {
      const y = 310 + idx * 96;
      const isSel = idx === state.massageIdx;
      if (isSel) {
        setGlow('rgba(250, 237, 216, 0.85)', 24);
        ctx.fillStyle = '#faedd8';
        ctx.fillRect(240, y - 40, w - 480, 78);
        clearGlow();
        ctx.fillStyle = '#1b1a18';
      } else {
        setGlow('rgba(250, 237, 216, 0.35)', 10);
        ctx.fillStyle = 'rgba(250, 237, 216, 0.7)';
      }
      ctx.font = isSel
        ? '46px "Better VCR", "Silkscreen", monospace'
        : '36px "Better VCR", "Silkscreen", monospace';
      ctx.fillText(lvl, w / 2, y);
    });

    setGlow('rgba(250, 237, 216, 0.45)', 10);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('UP/DN LEVEL  ·  HOLD HOME', w / 2, 755);
  } else if (state.screen === 'detox') {
    ctx.textAlign = 'center';
    setGlow('rgba(220, 88, 56, 0.85)', 22);
    ctx.fillStyle = '#ff7b57';
    ctx.font = '44px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('DETOX MODE', w / 2, 200);

    setGlow(state.detoxOn ? 'rgba(184, 230, 196, 0.7)' : 'rgba(250, 237, 216, 0.4)', 24);
    ctx.fillStyle = state.detoxOn ? '#216a50' : 'rgba(250, 237, 216, 0.14)';
    ctx.fillRect(230, 315, w - 460, 175);

    setGlow('rgba(250, 237, 216, 0.9)', 24);
    ctx.fillStyle = '#faedd8';
    ctx.font = '74px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(state.detoxOn ? 'ON' : 'OFF', w / 2, 405);

    setGlow('rgba(250, 237, 216, 0.55)', 14);
    ctx.fillStyle = '#faedd8';
    ctx.font = '28px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(state.detoxOn ? 'SLEEP FOCUS ACTIVE' : 'STANDBY MODE', w / 2, 578);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('TOGGLE  ·  HOLD HOME', w / 2, 748);
  } else if (state.screen === 'challenge') {
    ctx.textAlign = 'center';
    setGlow('rgba(220, 88, 56, 0.85)', 22);
    ctx.fillStyle = '#ff7b57';
    ctx.font = '48px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('RANKING', w / 2, 185);

    // DEMO badge
    setGlow('rgba(250, 237, 216, 0.55)', 14);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.2)';
    ctx.fillRect(w - 224, 156, 142, 54);
    ctx.fillStyle = '#faedd8';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('DEMO', w - 153, 184);

    const rows = [
      ['1', 'MINA', '21D'],
      ['2', 'JUN', '18D'],
      ['3', 'SOO', '16D'],
    ];
    rows.forEach(([rank, name, days], i) => {
      const y = 300 + i * 84;
      setGlow(i === 0 ? 'rgba(220, 88, 56, 0.8)' : 'rgba(250, 237, 216, 0.6)', 16);
      ctx.fillStyle = i === 0 ? '#ff7b57' : '#faedd8';
      ctx.font = '42px "Better VCR", "Silkscreen", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(rank, 165, y);
      ctx.fillText(name, 275, y);
      ctx.textAlign = 'right';
      ctx.fillText(days, w - 165, y);
    });

    clearGlow();
    ctx.strokeStyle = 'rgba(250, 237, 216, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(145, 530);
    ctx.lineTo(w - 145, 530);
    ctx.stroke();

    // User's rank (solid glowing surface)
    setGlow('rgba(250, 237, 216, 0.8)', 22);
    ctx.fillStyle = '#faedd8';
    ctx.fillRect(145, 562, w - 290, 92);
    clearGlow();
    ctx.fillStyle = '#1b1a18';
    ctx.font = '42px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('YOU #7', 185, 610);
    ctx.textAlign = 'right';
    ctx.fillText(`${state.challengeDays}D`, w - 185, 610);

    ctx.textAlign = 'center';
    setGlow('rgba(250, 237, 216, 0.5)', 12);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.85)';
    ctx.font = '26px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.challengeDays} / 30 DAYS · STREAK 5D`, w / 2, 728);
  } else if (state.screen === 'sound') {
    ctx.textAlign = 'center';
    setGlow('rgba(220, 88, 56, 0.85)', 22);
    ctx.fillStyle = '#ff7b57';
    ctx.font = '44px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('WHITE NOISE', w / 2, 190);

    NOISE_ITEMS.forEach((tr, idx) => {
      const y = 300 + idx * 92;
      const isSel = idx === state.soundIdx;
      if (isSel) {
        setGlow('rgba(250, 237, 216, 0.85)', 24);
        ctx.fillStyle = '#faedd8';
        ctx.fillRect(145, y - 40, w - 290, 76);
        clearGlow();
        ctx.fillStyle = '#1b1a18';
      } else {
        setGlow('rgba(250, 237, 216, 0.3)', 10);
        ctx.fillStyle = 'rgba(250, 237, 216, 0.65)';
      }
      ctx.font = isSel
        ? '42px "Better VCR", "Silkscreen", monospace'
        : '34px "Better VCR", "Silkscreen", monospace';
      const prefix = isSel ? (state.soundPlaying ? '> ' : '|| ') : '';
      ctx.fillText(`${prefix}${tr.label}`, w / 2, y);
    });

    setGlow('rgba(250, 237, 216, 0.45)', 10);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.78)';
    ctx.font = '24px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('UP/DN TRACK · PLAY/STOP', w / 2, 752);
  }

  clearGlow();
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
    const buttonObjects = {};
    const buttonBaseZ = {};
    const buttonPressState = {};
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
      // Extra tactile press travel (-2.4mm) so button depression is unmistakably visible
      if (buttonObjects[ctrl]) {
        buttonPressState[ctrl] = { depth: 0.0024, hold: 0.08 };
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
        if (BUTTON_ANIM_MAP[ctrl]) {
          buttonObjects[ctrl] = obj;
          buttonBaseZ[ctrl] = obj.position.z;
          // Clone material per button so hover/click lights up its surface independently
          obj.traverse((child) => {
            if (child.isMesh && child.material) {
              child.material = child.material.clone();
            }
          });
        }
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

    let hoveredCtrl = null;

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
      hoveredCtrl = ctrl;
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
      hoveredCtrl = null;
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

      // Apply enhanced tactile press depth & solid white surface glow on hover/press
      Object.keys(buttonObjects).forEach((ctrl) => {
        const obj = buttonObjects[ctrl];
        const st = buttonPressState[ctrl];
        let targetEmissive = 0;
        if (st) {
          targetEmissive = 0.72;
          if (st.hold > 0) {
            st.hold -= dt;
          } else {
            st.depth *= Math.exp(-16 * dt);
          }
          if (st.depth < 0.00005 && st.hold <= 0) {
            obj.position.z = buttonBaseZ[ctrl];
            delete buttonPressState[ctrl];
          } else {
            obj.position.z = buttonBaseZ[ctrl] - st.depth;
          }
        } else if (hoveredCtrl === ctrl) {
          targetEmissive = 0.28;
        }
        obj.traverse((child) => {
          if (child.isMesh && child.material && child.material.emissive) {
            child.material.emissive.set('#ffffff');
            const cur = child.material.emissiveIntensity || 0;
            child.material.emissiveIntensity = cur + (targetEmissive - cur) * (1 - Math.exp(-14 * dt));
          }
        });
      });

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

      // Enhanced responsive hover tracking (sadok.mx feel) when ON & front view
      const allowTrack =
        phase === 'on' && vm === 'front' && !draggingDial && !activeButtonDown && mouseTrack.inside;
      const trackY = allowTrack ? THREE.MathUtils.clamp(mouseTrack.x, -1, 1) * 0.175 : 0; // ~10 deg
      const trackX = allowTrack ? THREE.MathUtils.clamp(-mouseTrack.y, -1, 1) * 0.135 : 0; // ~7.7 deg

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
