import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MASSAGE_LEVELS, SOUND_TRACKS } from '../data/content';

const MENU_ITEMS = [
  { id: 'temp', label: '온도 조절', short: 'TEMP' },
  { id: 'massage', label: '에어셀 안마', short: 'MASSAGE' },
  { id: 'sound', label: '백색소음', short: 'SOUND' },
  { id: 'detox', label: '디톡스 모드', short: 'DETOX' },
  { id: 'challenge', label: '나의 챌린지', short: 'CHALLENGE' },
];

// Normalized model coordinates (after centering & scaling height to 2.85 units)
// Front body surface sits near z = 0.441; recessed display sits at z = 0.422
const MODEL_LAYOUT = {
  screen: { x: -0.052, y: 0.515, z: 0.424, w: 1.36, h: 1.04 },
  power: { x: -0.86, y: 0.42, z: 0.05, w: 0.24, h: 0.44, d: 0.28 },
  dial: { x: 0.88, y: 0.46, z: 0.02, w: 0.26, h: 0.58, d: 0.34 },
  dpadUp: { x: -0.032, y: -0.35, z: 0.46, w: 0.34, h: 0.24, d: 0.16 },
  dpadDown: { x: -0.032, y: -0.85, z: 0.46, w: 0.34, h: 0.24, d: 0.16 },
  dpadLeft: { x: -0.302, y: -0.60, z: 0.46, w: 0.24, h: 0.34, d: 0.16 },
  dpadRight: { x: 0.238, y: -0.60, z: 0.46, w: 0.24, h: 0.34, d: 0.16 },
  dpadCenter: { x: -0.032, y: -0.60, z: 0.48, w: 0.32, h: 0.32, d: 0.18 },
};

function drawRetroDisplay(canvas, state) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  if (!state.powerOn) {
    // Powered off dark glass
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1a1918');
    grad.addColorStop(1, '#11100f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(250, 237, 216, 0.06)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    return;
  }

  // Powered on retro dark charcoal LCD
  ctx.fillStyle = '#252422';
  ctx.fillRect(0, 0, w, h);

  // Subtle scanline texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  // Boot screen
  if (state.booting) {
    ctx.fillStyle = '#dc5838';
    const boxW = 240;
    const boxH = 74;
    ctx.beginPath();
    ctx.roundRect((w - boxW) / 2, (h - boxH) / 2 - 10, boxW, boxH, 12);
    ctx.fill();

    ctx.fillStyle = '#faedd8';
    ctx.font = 'bold 34px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFFLOW', w / 2, h / 2 - 10);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.72)';
    ctx.font = '14px "Pretendard Variable", sans-serif';
    ctx.fillText('Less Screen, More Dream.', w / 2, h / 2 + 56);
    return;
  }

  // Top Status Bar (matches OFFLOCK UI.png)
  ctx.fillStyle = '#faedd8';
  ctx.font = '14px "Better VCR", "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.soundPlaying ? '♪ ON' : '♪ OFF', 24, 30);

  ctx.textAlign = 'right';
  ctx.fillText(`D-${30 - state.challengeDays}`, w - 24, 30);

  // Bottom Status Bar
  ctx.strokeStyle = 'rgba(250, 237, 216, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, h - 56);
  ctx.lineTo(w - 24, h - 56);
  ctx.stroke();

  ctx.fillStyle = '#faedd8';
  ctx.font = '13px "Better VCR", "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(state.screen === 'menu' ? 'OFFLOCK' : '◀ BACK', 24, h - 28);

  // Battery icon on bottom right
  ctx.strokeStyle = '#faedd8';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 64, h - 38, 36, 18);
  ctx.fillRect(w - 28, h - 33, 4, 8);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(w - 60 + i * 8, h - 34, 5, 10);
  }

  // Main Screen Content
  if (state.screen === 'menu') {
    const active = MENU_ITEMS[state.menuIndex];
    const prev = MENU_ITEMS[(state.menuIndex - 1 + MENU_ITEMS.length) % MENU_ITEMS.length];
    const next = MENU_ITEMS[(state.menuIndex + 1) % MENU_ITEMS.length];

    // Left / Right previews
    ctx.fillStyle = 'rgba(250, 237, 216, 0.45)';
    ctx.font = '11px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(prev.short, 84, 185);
    ctx.fillText(next.short, w - 84, 185);

    // Center highlighted frame (matches OFFLOCK UI.png)
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 3;
    ctx.strokeRect(w / 2 - 86, 98, 172, 134);

    // Pixel icon inside center frame
    ctx.fillStyle = '#faedd8';
    if (active.id === 'temp') {
      ctx.fillRect(w / 2 - 8, 126, 16, 48);
      ctx.beginPath();
      ctx.arc(w / 2, 182, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc5838';
      ctx.beginPath();
      ctx.arc(w / 2, 182, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (active.id === 'massage') {
      ctx.fillRect(w / 2 - 34, 158, 68, 14);
      ctx.fillRect(w / 2 - 34, 140, 20, 16);
      ctx.font = 'bold 15px "Better VCR", "Silkscreen", monospace';
      ctx.fillText('Z z', w / 2 + 20, 132);
    } else if (active.id === 'sound') {
      ctx.fillRect(w / 2 - 22, 150, 14, 24);
      ctx.beginPath();
      ctx.moveTo(w / 2 - 8, 150);
      ctx.lineTo(w / 2 + 12, 134);
      ctx.lineTo(w / 2 + 12, 190);
      ctx.lineTo(w / 2 - 8, 174);
      ctx.closePath();
      ctx.fill();
    } else if (active.id === 'detox') {
      ctx.beginPath();
      ctx.arc(w / 2, 162, 24, 0.35, Math.PI * 1.75);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#faedd8';
      ctx.stroke();
    } else {
      // Trophy
      ctx.fillRect(w / 2 - 20, 132, 40, 26);
      ctx.fillRect(w / 2 - 6, 158, 12, 18);
      ctx.fillRect(w / 2 - 18, 176, 36, 8);
    }

    ctx.fillStyle = '#faedd8';
    ctx.font = 'bold 18px "Pretendard Variable", sans-serif';
    ctx.fillText(active.label, w / 2, 268);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '13px "Pretendard Variable", sans-serif';
    ctx.fillText('▲ ▼ 메뉴 이동 · ● 선택', w / 2, 306);
  } else if (state.screen === 'temp') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = 'bold 16px "Pretendard Variable", sans-serif';
    ctx.fillText('온도 조절', w / 2, 86);

    ctx.fillStyle = '#faedd8';
    ctx.font = '46px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.targetTemp}°C`, w / 2, 166);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.72)';
    ctx.font = '15px "Pretendard Variable", sans-serif';
    ctx.fillText(`현재 베개 온도  35.5°C`, w / 2, 226);

    // Temp bar
    const ratio = (state.targetTemp - 34) / 8;
    ctx.strokeStyle = 'rgba(250, 237, 216, 0.5)';
    ctx.strokeRect(72, 258, w - 144, 16);
    ctx.fillStyle = '#dc5838';
    ctx.fillRect(74, 260, (w - 148) * ratio, 12);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '13px "Pretendard Variable", sans-serif';
    ctx.fillText('◀ ▶ 온도 조절 (34~42°C)', w / 2, 306);
  } else if (state.screen === 'massage') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = 'bold 16px "Pretendard Variable", sans-serif';
    ctx.fillText('에어셀 안마', w / 2, 86);

    MASSAGE_LEVELS.forEach((lvl, idx) => {
      const y = 134 + idx * 38;
      const isSel = idx === state.massageIdx;
      if (isSel) {
        ctx.fillStyle = '#faedd8';
        ctx.fillRect(88, y - 16, w - 176, 30);
        ctx.fillStyle = '#252422';
      } else {
        ctx.fillStyle = 'rgba(250, 237, 216, 0.7)';
      }
      ctx.font = isSel ? 'bold 17px "Pretendard Variable", sans-serif' : '15px "Pretendard Variable", sans-serif';
      ctx.fillText(lvl, w / 2, y);
    });

    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '13px "Pretendard Variable", sans-serif';
    ctx.fillText('◀ ▶ 강도 변경 · ● 확정', w / 2, 312);
  } else if (state.screen === 'sound') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = 'bold 16px "Pretendard Variable", sans-serif';
    ctx.fillText('백색소음', w / 2, 84);

    SOUND_TRACKS.forEach((tr, idx) => {
      const y = 128 + idx * 36;
      const isSel = idx === state.soundIdx;
      if (isSel) {
        ctx.strokeStyle = '#faedd8';
        ctx.lineWidth = 2;
        ctx.strokeRect(72, y - 15, w - 144, 28);
      }
      ctx.fillStyle = isSel ? '#faedd8' : 'rgba(250, 237, 216, 0.55)';
      ctx.font = isSel ? 'bold 16px "Pretendard Variable", sans-serif' : '14px "Pretendard Variable", sans-serif';
      ctx.fillText(`${isSel ? (state.soundPlaying ? '▶ ' : '❚❚ ') : ''}${tr.label}`, w / 2, y);
    });

    // volume bar (left / right buttons)
    ctx.fillStyle = 'rgba(250, 237, 216, 0.7)';
    ctx.font = '11px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('VOL', 72, 286);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i < state.volume ? '#dc5838' : 'rgba(250, 237, 216, 0.22)';
      ctx.fillRect(116 + i * 32, 276, 24, 14);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(250, 237, 216, 0.65)';
    ctx.font = '13px "Pretendard Variable", sans-serif';
    ctx.fillText('◀ ▶ 볼륨 · 다이얼 사운드 · ● 재생/정지', w / 2, 316);
  } else if (state.screen === 'detox') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc5838';
    ctx.font = 'bold 16px "Pretendard Variable", sans-serif';
    ctx.fillText('디톡스 모드', w / 2, 88);

    ctx.fillStyle = state.detoxOn ? '#216a50' : 'rgba(250, 237, 216, 0.14)';
    ctx.fillRect(108, 134, w - 216, 64);
    ctx.strokeStyle = '#faedd8';
    ctx.lineWidth = 2;
    ctx.strokeRect(108, 134, w - 216, 64);

    ctx.fillStyle = '#faedd8';
    ctx.font = 'bold 26px "Pretendard Variable", sans-serif';
    ctx.fillText(state.detoxOn ? '활성화' : '비활성화', w / 2, 166);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.75)';
    ctx.font = '14px "Pretendard Variable", sans-serif';
    ctx.fillText(
      state.detoxOn ? '근접 시 SNS 알림을 조용히 차단합니다.' : '대기 상태입니다.',
      w / 2,
      238
    );
    ctx.fillStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.font = '13px "Pretendard Variable", sans-serif';
    ctx.fillText('◀ ▶ 또는 ● 버튼으로 전환', w / 2, 306);
  } else if (state.screen === 'challenge') {
    // LEADERBOARD (demo data, pixel style, inside the product display)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#dc5838';
    ctx.font = '20px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('RANKING', w / 2, 76);

    // DEMO tag
    ctx.strokeStyle = 'rgba(250, 237, 216, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w - 96, 64, 58, 22);
    ctx.fillStyle = 'rgba(250, 237, 216, 0.8)';
    ctx.font = '10px "Better VCR", "Silkscreen", monospace';
    ctx.fillText('DEMO', w - 67, 76);

    const rows = [
      ['1', 'MINA', '21D'],
      ['2', 'JUN', '18D'],
      ['3', 'SOO', '16D'],
    ];
    rows.forEach(([rank, name, days], i) => {
      const y = 124 + i * 36;
      ctx.fillStyle = i === 0 ? '#dc5838' : '#faedd8';
      ctx.font = '18px "Better VCR", "Silkscreen", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(rank, 84, y);
      ctx.fillText(name, 130, y);
      ctx.textAlign = 'right';
      ctx.fillText(days, w - 84, y);
    });

    ctx.strokeStyle = 'rgba(250, 237, 216, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 226);
    ctx.lineTo(w - 72, 226);
    ctx.stroke();

    // user's own rank
    ctx.strokeStyle = '#faedd8';
    ctx.strokeRect(72, 242, w - 144, 38);
    ctx.fillStyle = '#faedd8';
    ctx.font = '18px "Better VCR", "Silkscreen", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('YOU #7', 88, 262);
    ctx.textAlign = 'right';
    ctx.fillText(`${state.challengeDays}D`, w - 88, 262);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(250, 237, 216, 0.75)';
    ctx.font = '12px "Better VCR", "Silkscreen", monospace';
    ctx.fillText(`${state.challengeDays} / 30 DAYS  STREAK 5D`, w / 2, 302);

    ctx.fillStyle = 'rgba(250, 237, 216, 0.55)';
    ctx.font = '12px "Pretendard Variable", sans-serif';
    ctx.fillText('● 홈으로 · 예시 데이터', w / 2, 324);
  }
}

export default function OfflockCanvas({ state, viewMode, onAction, onHoverHint }) {
  const mountRef = useRef(null);
  const stateRef = useRef(state);
  const viewModeRef = useRef(viewMode);
  const onActionRef = useRef(onAction);
  const onHoverHintRef = useRef(onHoverHint);
  const displayCanvasRef = useRef(null);
  const screenTextureRef = useRef(null);
  const pulseRef = useRef(0);

  stateRef.current = state;
  viewModeRef.current = viewMode;
  onActionRef.current = onAction;
  onHoverHintRef.current = onHoverHint;

  // Redraw display CanvasTexture whenever state changes
  useEffect(() => {
    if (displayCanvasRef.current) {
      drawRetroDisplay(displayCanvasRef.current, state);
      if (screenTextureRef.current) {
        screenTextureRef.current.needsUpdate = true;
      }
    }
  }, [state]);

  // pixel / UI fonts load lazily: redraw the display once they are ready
  useEffect(() => {
    let alive = true;
    Promise.all([
      document.fonts.load('20px "Better VCR"'),
      document.fonts.load('20px "Silkscreen"'),
      document.fonts.load('16px "Pretendard Variable"'),
    ])
      .catch(() => {})
      .then(() => {
        if (!alive || !displayCanvasRef.current) return;
        drawRetroDisplay(displayCanvasRef.current, stateRef.current);
        if (screenTextureRef.current) screenTextureRef.current.needsUpdate = true;
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(0, 0.08, 5.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // neutral tone mapping keeps the original baked colours of the GLB
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // The GLB is a PBR material (metallicFactor 1 + normal map). Without an
    // environment map metallic areas render dark/wrong and the normal-mapped
    // speaker holes look distorted, so image-based lighting is required.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 1.0;
    pmrem.dispose();

    // gentle key light only (no extra fill/rim colour casts)
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.1);
    keyLight.position.set(3.0, 4.0, 5.0);
    scene.add(keyLight);

    // Root pivot for OFFLOCK
    const pivot = new THREE.Group();
    scene.add(pivot);

    // Display CanvasTexture
    const dispCanvas = document.createElement('canvas');
    dispCanvas.width = 512;
    dispCanvas.height = 408;
    displayCanvasRef.current = dispCanvas;
    drawRetroDisplay(dispCanvas, stateRef.current);

    const screenTexture = new THREE.CanvasTexture(dispCanvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTextureRef.current = screenTexture;

    // Rounded rectangle alpha mask so screen fits physical bezel cleanly
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = 512;
    maskCanvas.height = 408;
    const mctx = maskCanvas.getContext('2d');
    mctx.fillStyle = '#000000';
    mctx.fillRect(0, 0, 512, 408);
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.roundRect(4, 4, 504, 400, 34);
    mctx.fill();
    const alphaMask = new THREE.CanvasTexture(maskCanvas);

    const screenGeo = new THREE.PlaneGeometry(MODEL_LAYOUT.screen.w, MODEL_LAYOUT.screen.h);
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTexture,
      alphaMap: alphaMask,
      transparent: true,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(
      MODEL_LAYOUT.screen.x,
      MODEL_LAYOUT.screen.y,
      MODEL_LAYOUT.screen.z
    );
    pivot.add(screenMesh);

    // Interactive hitboxes (invisible: never rendered, raycast only).
    // The GLB is one merged mesh, so buttons cannot be moved individually;
    // clicks are mapped to part positions instead.
    // (the earlier extra slider-knob mesh was removed so only the original model shows)
    const hitboxes = [];
    const addHitbox = (name, cfg) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d),
        new THREE.MeshBasicMaterial({
          color: '#dc5838',
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        })
      );
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.visible = false;
      mesh.userData.controlName = name;
      pivot.add(mesh);
      hitboxes.push(mesh);
    };

    addHitbox('power', MODEL_LAYOUT.power);
    addHitbox('dial', MODEL_LAYOUT.dial);
    addHitbox('up', MODEL_LAYOUT.dpadUp);
    addHitbox('down', MODEL_LAYOUT.dpadDown);
    addHitbox('left', MODEL_LAYOUT.dpadLeft);
    addHitbox('right', MODEL_LAYOUT.dpadRight);
    addHitbox('center', MODEL_LAYOUT.dpadCenter);

    // Load OFFLOCK.glb
    const loader = new GLTFLoader();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    loader.load('/OFFLOCK.glb', (gltf) => {
      const model = gltf.scene;

      // keep the original geometry/material/UV/normals; only sharpen sampling
      model.traverse((obj) => {
        if (!obj.isMesh) return;
        const m = obj.material;
        ['map', 'normalMap', 'metalnessMap', 'roughnessMap'].forEach((k) => {
          if (m[k]) {
            m[k].anisotropy = maxAniso;
            m[k].needsUpdate = true;
          }
        });
      });

      // Measure raw bounding box
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      // Normalize height to 2.85 units and center at origin
      const maxH = size.y || 1;
      const scale = 2.85 / maxH;
      model.scale.setScalar(scale);

      // Recenter after scaling
      model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

      // Wrap in alignment group to face +Z cleanly
      // vizcom_node_0 has a ~15.4deg rotation around Y; counter-rotate slightly so front faces +Z
      const alignGroup = new THREE.Group();
      alignGroup.rotation.y = -Math.PI / 2 + 0.268;
      alignGroup.add(model);
      pivot.add(alignGroup);
    });

    // Raycaster & pointer interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let draggingDial = false;
    let dialStartY = 0;
    let dialAccum = 0;

    const getControlAtPointer = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitboxes, false);
      return hits.length > 0 ? hits[0].object.userData.controlName : null;
    };

    const onPointerMove = (e) => {
      if (draggingDial) {
        const dy = e.clientY - dialStartY;
        if (Math.abs(dy - dialAccum) > 22) {
          const dir = dy > dialAccum ? 1 : -1;
          dialAccum = dy;
          pulseRef.current = 1;
          onActionRef.current('dial', dir);
        }
        return;
      }
      const ctrl = getControlAtPointer(e.clientX, e.clientY);
      renderer.domElement.style.cursor = ctrl ? 'pointer' : 'default';
      onHoverHintRef.current(ctrl);
    };

    const onPointerDown = (e) => {
      const ctrl = getControlAtPointer(e.clientX, e.clientY);
      if (!ctrl) return;
      if (ctrl === 'dial') {
        draggingDial = true;
        dialStartY = e.clientY;
        dialAccum = 0;
        pulseRef.current = 1;
        onActionRef.current('dial', 1);
        return;
      }
      pulseRef.current = 1;
      onActionRef.current(ctrl);
    };

    const onPointerUp = () => {
      draggingDial = false;
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Animation Loop — only render while the canvas is near/in the viewport
    let rafId = 0;
    let isVisible = true;
    const clock = new THREE.Clock();

    const animate = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const s = stateRef.current;
      const vm = viewModeRef.current;

      // Target rotation & zoom (Ref 6 oblique -> Ref 7 zoomed front)
      let targetRotY = 0.56; // Initial oblique showing left power slider
      let targetRotX = 0.08;
      let targetCamZ = 5.6;

      if (s.powerOn) {
        if (vm === 'dial') {
          targetRotY = -0.62; // Show right orange dial
          targetRotX = 0.05;
          targetCamZ = 5.1;
        } else {
          targetRotY = 0;
          targetRotX = 0;
          targetCamZ = 4.55; // Zoomed front view
        }
      }

      // Subtle floating when idle
      const floatY = Math.sin(t * 1.15) * (s.powerOn ? 0.025 : 0.055);
      const floatRot = Math.sin(t * 0.7) * 0.025;

      // Tactile press pulse
      pulseRef.current *= 0.84;
      const pressZ = -pulseRef.current * 0.045;

      pivot.rotation.y += (targetRotY + floatRot - pivot.rotation.y) * 0.08;
      pivot.rotation.x += (targetRotX - pivot.rotation.x) * 0.08;
      pivot.position.y += (floatY - pivot.position.y) * 0.08;
      pivot.position.z += (pressZ - pivot.position.z) * 0.25;

      camera.position.z += (targetCamZ - camera.position.z) * 0.07;

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId) {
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      envTexture.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="offlock-canvas-mount" />;
}
