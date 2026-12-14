import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export default function FlowrollCanvas() {
  const mountRef = useRef(null);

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
    // Fixed elevated 3/4 view matching the original FLOWROLL presentation angle (closer for larger presence)
    camera.position.set(0, 1.25, 4.35);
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
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Warm cozy lighting (soft bedroom mood lamp feel)
    const hemiLight = new THREE.HemisphereLight('#fff4e3', '#e5ccb0', 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffedd4', 1.75);
    keyLight.position.set(2.4, 5.2, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 6;
    scene.add(keyLight);

    const warmMoodLight = new THREE.PointLight('#ffd2a1', 2.2, 9, 1.6);
    warmMoodLight.position.set(-1.6, 1.8, 2.6);
    scene.add(warmMoodLight);

    const rimLight = new THREE.DirectionalLight('#ffe4c4', 0.5);
    rimLight.position.set(-2.5, 2.5, -3.5);
    scene.add(rimLight);

    // Subtle soft ground shadow receiver + ambient contact shadow
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.ShadowMaterial({ color: '#44281f', opacity: 0.14 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.78;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Soft radial contact shadow underneath the pillow for gentle grounding
    const gradCanvas = document.createElement('canvas');
    gradCanvas.width = 256;
    gradCanvas.height = 256;
    const gctx = gradCanvas.getContext('2d');
    const grad = gctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(68, 40, 31, 0.22)');
    grad.addColorStop(0.55, 'rgba(68, 40, 31, 0.08)');
    grad.addColorStop(1, 'rgba(68, 40, 31, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 256, 256);
    const contactTex = new THREE.CanvasTexture(gradCanvas);
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.85),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.rotation.z = 0.56;
    contactPlane.position.y = -0.77;
    scene.add(contactPlane);

    // Fixed orientation group
    const pivot = new THREE.Group();
    pivot.rotation.set(0.24, -0.58, -0.22);
    scene.add(pivot);

    // Inner bounce group so squash/stretch happens along world vertical & radial axes cleanly
    const bounceGroup = new THREE.Group();
    scene.add(bounceGroup);
    bounceGroup.add(pivot);

    const balloonMeshes = [];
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
          child.castShadow = true;
          child.receiveShadow = true;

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
            if (m.isMeshPhongMaterial) {
              m.shininess = 8;
              m.specular.set('#2b1c14');
              m.emissive.set('#26150a');
              m.emissiveIntensity = 0.08;
            }
            m.needsUpdate = true;
          });

          const geo = child.geometry;
          const posAttr = geo.attributes.position;
          posAttr.setUsage(THREE.DynamicDrawUsage);
          if (!geo.attributes.normal) geo.computeVertexNormals();
          const normAttr = geo.attributes.normal;

          balloonMeshes.push({
            posAttr,
            count: posAttr.count,
            restPos: Float32Array.from(posAttr.array),
            restNorm: Float32Array.from(normAttr.array),
            settled: true,
          });
          pickMeshes.push(child);
        });

        modelLoaded = true;
      });
    });

    // Balloon bounce spring physics (triggered on click) + mouse-follow rotation
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const mouseFollow = { x: 0, y: 0, inside: false };
    const baseRot = { x: 0.24, y: -0.58, z: -0.22 };

    // Spring state for squash/stretch & bounce + balloon inflation pulse
    let squashVal = 0; // negative = squashed down, positive = stretched up
    let squashVel = 0;
    let inflateVal = 0; // positive = balloon puff along normals
    let inflateVel = 0;
    let hopY = 0;
    let hopVel = 0;

    const triggerBalloonBounce = () => {
      // Snappy compression then chewy elastic balloon pop in place
      squashVal = -0.22;
      squashVel = 2.6;
      inflateVal = -0.03;
      inflateVel = 1.65;
      hopY = -0.08;
      hopVel = 2.2;
    };

    const dom = renderer.domElement;

    const onPointerMove = (e) => {
      const rect = dom.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mouseFollow.x = nx;
      mouseFollow.y = ny;
      mouseFollow.inside = true;
      if (!modelLoaded) return;
      pointerNdc.set(nx, ny);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = raycaster.intersectObjects(pickMeshes, false).length > 0;
      dom.style.cursor = hit ? 'pointer' : 'default';
    };

    const onPointerLeave = () => {
      mouseFollow.inside = false;
      dom.style.cursor = 'default';
    };

    const onPointerDown = (e) => {
      if (!modelLoaded) return;
      const rect = dom.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.intersectObjects(pickMeshes, false).length > 0) {
        triggerBalloonBounce();
      }
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let isVisible = true;
    let lastTime = performance.now();

    const animate = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      // Damped harmonic springs for chewy balloon feel
      const kSquash = 180;
      const dSquash = 10.5;
      squashVel += (-kSquash * squashVal - dSquash * squashVel) * dt;
      squashVal += squashVel * dt;

      const kInflate = 150;
      const dInflate = 9.2;
      inflateVel += (-kInflate * inflateVal - dInflate * inflateVel) * dt;
      inflateVal += inflateVel * dt;

      const kHop = 140;
      const dHop = 11.0;
      hopVel += (-kHop * hopY - dHop * hopVel) * dt;
      hopY += hopVel * dt;

      // Volume-preserving squash & stretch on bounceGroup
      const sy = Math.max(0.75, 1 + squashVal);
      const sxz = 1 / Math.sqrt(sy);
      bounceGroup.scale.set(sxz, sy, sxz);
      bounceGroup.position.y = Math.max(-0.1, hopY);

      // Smooth mouse-follow rotation around fixed base angle
      const targetRotY = baseRot.y + (mouseFollow.inside ? THREE.MathUtils.clamp(mouseFollow.x, -1, 1) * 0.28 : 0);
      const targetRotX = baseRot.x + (mouseFollow.inside ? THREE.MathUtils.clamp(-mouseFollow.y, -1, 1) * 0.18 : 0);
      const rotLerp = 1 - Math.exp(-6.5 * dt);
      pivot.rotation.y += (targetRotY - pivot.rotation.y) * rotLerp;
      pivot.rotation.x += (targetRotX - pivot.rotation.x) * rotLerp;

      // Subtle contact shadow response to bounce height
      const shadowScale = 1 - Math.max(0, bounceGroup.position.y) * 0.45 + Math.max(0, -squashVal) * 0.35;
      contactPlane.scale.set(shadowScale, shadowScale, 1);
      contactPlane.material.opacity = Math.max(0.55, 1 - Math.max(0, bounceGroup.position.y) * 0.8);

      // Vertex normal balloon inflation pulse
      const isInflating = Math.abs(inflateVal) > 0.0005 || Math.abs(inflateVel) > 0.002;
      if (modelLoaded && isInflating) {
        // Local scale in OBJ is millimetres (~0.009 normalized)
        const puff = inflateVal * 8.5;
        for (let m = 0; m < balloonMeshes.length; m++) {
          const bm = balloonMeshes[m];
          const { posAttr, count, restPos, restNorm } = bm;
          const out = posAttr.array;
          for (let i = 0; i < count * 3; i += 3) {
            out[i] = restPos[i] + restNorm[i] * puff;
            out[i + 1] = restPos[i + 1] + restNorm[i + 1] * puff;
            out[i + 2] = restPos[i + 2] + restNorm[i + 2] * puff;
          }
          posAttr.needsUpdate = true;
          bm.settled = false;
        }
      } else if (modelLoaded) {
        for (let m = 0; m < balloonMeshes.length; m++) {
          const bm = balloonMeshes[m];
          if (!bm.settled) {
            bm.posAttr.array.set(bm.restPos);
            bm.posAttr.needsUpdate = true;
            bm.settled = true;
          }
        }
      }

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId) {
          lastTime = performance.now();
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
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      contactTex.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, []);

  return <div ref={mountRef} className="flowroll-canvas-mount" aria-label="FLOWROLL 3D 인터랙티브 베개" />;
}
