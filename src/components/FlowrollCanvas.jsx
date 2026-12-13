import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export default function FlowrollCanvas({ onQuickClick }) {
  const mountRef = useRef(null);
  const onQuickClickRef = useRef(onQuickClick);
  onQuickClickRef.current = onQuickClick;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      30,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    // Fixed elevated 3/4 view matching the original FLOWROLL presentation angle
    camera.position.set(0, 1.35, 5.25);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight('#fff8ee', 1.35);
    keyLight.position.set(3.2, 4.8, 4.0);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#faedd8', 0.55);
    fillLight.position.set(-3.5, 1.5, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffe4cc', 0.45);
    rimLight.position.set(0, 3.0, -4.0);
    scene.add(rimLight);

    // Fixed orientation group
    const pivot = new THREE.Group();
    // Side-elevated angle matching FLOWROLL.png (angled slightly right-down, viewed from above)
    pivot.rotation.set(0.24, -0.58, -0.22);
    scene.add(pivot);

    const softMeshes = [];
    const pickMeshes = [];
    let modelLoaded = false;

    const mtlLoader = new MTLLoader();
    mtlLoader.setPath('/FLOWROLL/');
    mtlLoader.setResourcePath('/FLOWROLL/');
    mtlLoader.load('Striped_Neck_Pillow.mtl', (materials) => {
      materials.preload();

      const objLoader = new OBJLoader();
      objLoader.setMaterials(materials);
      objLoader.setPath('/FLOWROLL/');
      objLoader.load('Striped_Neck_Pillow.obj', (obj) => {
        // OBJ is X = length, Z = up -> rotate so Z-up becomes Y-up
        obj.rotation.x = -Math.PI / 2;
        obj.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.85 / maxDim;

        const normGroup = new THREE.Group();
        obj.scale.setScalar(scale);
        obj.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        normGroup.add(obj);
        pivot.add(normGroup);

        const maxAniso = renderer.capabilities.getMaxAnisotropy();
        normGroup.traverse((child) => {
          if (!child.isMesh) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (!m) return;
            if (m.map) {
              m.map.colorSpace = THREE.SRGBColorSpace;
              m.map.anisotropy = maxAniso;
              m.map.needsUpdate = true;
            }
            if (m.normalMap) {
              m.normalMap.anisotropy = maxAniso;
              m.normalMap.needsUpdate = true;
            }
            // Keep warm matte linen fabric feel
            if (m.isMeshPhongMaterial) {
              m.shininess = 6;
              m.specular.set('#1a1410');
            }
            m.needsUpdate = true;
          });

          const geo = child.geometry;
          const posAttr = geo.attributes.position;
          posAttr.setUsage(THREE.DynamicDrawUsage);
          if (!geo.attributes.normal) geo.computeVertexNormals();
          const normAttr = geo.attributes.normal;
          normAttr.setUsage(THREE.DynamicDrawUsage);

          const count = posAttr.count;
          const restPos = Float32Array.from(posAttr.array);
          const restNorm = Float32Array.from(normAttr.array);
          const disp = new Float32Array(count * 3);
          const vel = new Float32Array(count * 3);

          softMeshes.push({
            mesh: child,
            geo,
            posAttr,
            normAttr,
            count,
            restPos,
            restNorm,
            disp,
            vel,
            active: false,
          });
          pickMeshes.push(child);
        });

        modelLoaded = true;
      });
    });

    // Pointer & soft slime/jelly proximity tracking
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const camDir = new THREE.Vector3();
    const centerPlane = new THREE.Plane();
    const planeHit = new THREE.Vector3();
    const localPoint = new THREE.Vector3();
    const localDir = new THREE.Vector3();
    const invMatrix = new THREE.Matrix4();
    const invNormalMat = new THREE.Matrix3();

    let pointerInside = false;
    let pointerDown = false;
    let downInfo = null;

    // Smoothed world-space hover/poke target
    const activeTargetWorld = new THREE.Vector3();
    const activeDirWorld = new THREE.Vector3();
    let activeStrength = 0;

    const updatePointer = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerInside = true;
    };

    const onPointerDown = (e) => {
      updatePointer(e);
      pointerDown = true;
      downInfo = { x: e.clientX, y: e.clientY, t: performance.now() };
    };

    const onPointerMove = (e) => {
      updatePointer(e);
    };

    const onPointerUp = (e) => {
      if (pointerDown && downInfo && onQuickClickRef.current) {
        const dist = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y);
        const dt = performance.now() - downInfo.t;
        if (dist < 6 && dt < 220) {
          // Only trigger quick click if actually clicking on the pillow
          raycaster.setFromCamera(pointerNdc, camera);
          if (raycaster.intersectObjects(pickMeshes, false).length > 0) {
            onQuickClickRef.current();
          }
        }
      }
      pointerDown = false;
      downInfo = null;
    };

    const onPointerLeave = () => {
      pointerInside = false;
      pointerDown = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Soft-body simulation parameters (inspired by krisyangdev/jelly)
    const POKE_RADIUS = 0.68;
    const STIFFNESS = 0.16;
    const DAMPING = 0.80;

    let rafId = 0;
    let isVisible = true;
    const tmpV = new THREE.Vector3();

    const animate = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      if (modelLoaded) {
        let targetStrength = 0;

        if (pointerInside) {
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(pickMeshes, false);

          if (hits.length > 0) {
            const h = hits[0];
            activeTargetWorld.copy(h.point);
            if (h.face) {
              activeDirWorld
                .copy(h.face.normal)
                .transformDirection(h.object.matrixWorld)
                .negate();
            } else {
              activeDirWorld.copy(raycaster.ray.direction);
            }
            targetStrength = pointerDown ? 0.25 : 0.145;
            dom.style.cursor = 'pointer';
          } else {
            // Proximity check: even when the cursor comes close to the pillow silhouette,
            // smoothly indent the nearest edge like soft slime/memory foam
            camera.getWorldDirection(camDir);
            centerPlane.setFromNormalAndCoplanarPoint(camDir.clone().negate(), pivot.position);
            if (raycaster.ray.intersectPlane(centerPlane, planeHit)) {
              const distFromCenter = planeHit.distanceTo(pivot.position);
              if (distFromCenter < 1.85) {
                const prox = Math.max(0, 1 - Math.max(0, distFromCenter - 1.1) / 0.75);
                activeTargetWorld.copy(planeHit);
                activeDirWorld.copy(raycaster.ray.direction);
                targetStrength = (pointerDown ? 0.19 : 0.11) * prox;
              }
            }
            dom.style.cursor = 'default';
          }
        } else {
          dom.style.cursor = 'default';
        }

        activeStrength += (targetStrength - activeStrength) * 0.22;

        for (let m = 0; m < softMeshes.length; m++) {
          const sm = softMeshes[m];
          const shouldCompute = activeStrength > 0.002 || sm.active;
          if (!shouldCompute) continue;

          invMatrix.copy(sm.mesh.matrixWorld).invert();
          localPoint.copy(activeTargetWorld).applyMatrix4(invMatrix);
          invNormalMat.setFromMatrix4(invMatrix);
          localDir.copy(activeDirWorld).applyMatrix3(invNormalMat).normalize();

          // Adjust poke radius into object local scale (~millimetres in OBJ)
          const objScale = sm.mesh.matrixWorld.getMaxScaleOnAxis() || 1;
          const localR = POKE_RADIUS / objScale;
          const localDepth = activeStrength / objScale;

          const { count, restPos, restNorm, disp, vel, posAttr } = sm;
          const out = posAttr.array;
          let maxMotion = 0;

          for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const rx = restPos[i3];
            const ry = restPos[i3 + 1];
            const rz = restPos[i3 + 2];

            let tx = 0;
            let ty = 0;
            let tz = 0;

            if (activeStrength > 0.002) {
              const dx = rx - localPoint.x;
              const dy = ry - localPoint.y;
              const dz = rz - localPoint.z;
              const d2 = dx * dx + dy * dy + dz * dz;

              if (d2 < localR * localR) {
                const d = Math.sqrt(d2);
                const u = d / localR;
                const t = 1 - u;
                // Smoothstep falloff matching krisyangdev/jelly poke()
                const f = t * t * (3 - 2 * t);

                // Push inward along normal/pointer direction + subtle rim bulge
                const push = -localDepth * f;
                const bulge = u > 0.48 ? localDepth * 0.18 * Math.sin(((u - 0.48) / 0.52) * Math.PI) : 0;

                const nx = restNorm[i3];
                const ny = restNorm[i3 + 1];
                const nz = restNorm[i3 + 2];

                // Combine inward surface normal with cursor press direction
                const px = nx * 0.72 - localDir.x * 0.28;
                const py = ny * 0.72 - localDir.y * 0.28;
                const pz = nz * 0.72 - localDir.z * 0.28;
                const plen = Math.hypot(px, py, pz) || 1;

                const net = push + bulge;
                tx = (px / plen) * net;
                ty = (py / plen) * net;
                tz = (pz / plen) * net;
              }
            }

            // Spring-damper integration (squishy elastic rebound)
            const vx = (vel[i3] + (tx - disp[i3]) * STIFFNESS) * DAMPING;
            const vy = (vel[i3 + 1] + (ty - disp[i3 + 1]) * STIFFNESS) * DAMPING;
            const vz = (vel[i3 + 2] + (tz - disp[i3 + 2]) * STIFFNESS) * DAMPING;

            vel[i3] = vx;
            vel[i3 + 1] = vy;
            vel[i3 + 2] = vz;

            disp[i3] += vx;
            disp[i3 + 1] += vy;
            disp[i3 + 2] += vz;

            out[i3] = rx + disp[i3];
            out[i3 + 1] = ry + disp[i3 + 1];
            out[i3 + 2] = rz + disp[i3 + 2];

            const mMag = Math.abs(disp[i3]) + Math.abs(disp[i3 + 1]) + Math.abs(disp[i3 + 2]) +
              Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
            if (mMag > maxMotion) maxMotion = mMag;
          }

          posAttr.needsUpdate = true;
          if (maxMotion > 0.0005) {
            sm.geo.computeVertexNormals();
            sm.active = true;
          } else {
            // Restore exact clean rest normals once settled
            sm.normAttr.array.set(sm.restNorm);
            sm.normAttr.needsUpdate = true;
            sm.active = false;
          }
        }
      }

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId) animate();
      },
      { rootMargin: '150px 0px' }
    );
    io.observe(container);
    animate();

    return () => {
      io.disconnect();
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      envTexture.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, []);

  return <div ref={mountRef} className="flowroll-canvas-mount" aria-label="FLOWROLL 3D 인터랙티브 모델" />;
}
