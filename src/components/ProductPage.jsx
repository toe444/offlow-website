import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Check, ChevronDown, Film, Minus, Plus, RotateCw, ShoppingBag } from 'lucide-react';
import { FLOWROLL_REVIEWS, FLOWROLL_SPECS } from '../data/content';
import './ProductPage.css';

function FlowrollOrbitViewer() {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, el.clientWidth / el.clientHeight, 0.1, 50);
    camera.position.set(1.6, 1.35, 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.12;
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.0;
    controls.maxDistance = 7.5;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Same warm cozy lighting used on the main FLOWROLL page
    scene.add(new THREE.HemisphereLight('#fff4e3', '#e5ccb0', 1.15));
    const keyLight = new THREE.DirectionalLight('#ffedd4', 1.75);
    keyLight.position.set(2.4, 5.2, 3.2);
    scene.add(keyLight);

    const warmMoodLight = new THREE.PointLight('#ffd2a1', 2.2, 9, 1.6);
    warmMoodLight.position.set(-1.6, 1.8, 2.6);
    scene.add(warmMoodLight);

    const rimLight = new THREE.DirectionalLight('#ffe4c4', 0.5);
    rimLight.position.set(-2.5, 2.5, -3.5);
    scene.add(rimLight);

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

        obj.scale.setScalar(scale);
        obj.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        const maxAniso = renderer.capabilities.getMaxAnisotropy();
        obj.traverse((child) => {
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
            if (m.isMeshPhongMaterial) {
              m.shininess = 8;
              m.specular.set('#2b1c14');
              m.emissive.set('#26150a');
              m.emissiveIntensity = 0.08;
            }
            m.needsUpdate = true;
          });
        });
        scene.add(obj);
      });
    });

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="product-orbit-canvas" data-lenis-prevent />;
}

function OfflockOrbitViewer() {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, el.clientWidth / el.clientHeight, 0.1, 50);
    camera.position.set(1.6, 0.8, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    el.appendChild(renderer.domElement);

    // PBR GLB needs an environment map to render faithfully (no extra meshes)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 6.5;

    scene.add(new THREE.AmbientLight('#ffffff', 0.15));
    const key = new THREE.DirectionalLight('#ffffff', 1.0);
    key.position.set(4, 5, 5);
    scene.add(key);

    const loader = new GLTFLoader();
    loader.load('/OFFLOCK.glb', (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 2.6 / (size.y || 1);
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      scene.add(model);
    });

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="product-orbit-canvas" />;
}

const FLOWROLL_DETAILS = [
  {
    title: '편안함을 닮은 곡선',
    desc: '부드러운 원통형 실루엣과 자연스럽게 이어지는 곡면. 머리가 안정적으로 안착하는 오목한 중심부와 양측의 볼륨이 포근하게 감싸는 휴식 경험을 제공합니다.',
    slot: '원통형 인체공학 실루엣 디테일',
  },
  {
    title: '손끝에서 느껴지는 포근함',
    desc: '부드러운 패브릭의 촉감과 따뜻한 레트로 스트라이프 패턴을 통해 침실에 자연스럽게 어우러지는 편안함을 담았습니다.',
    slot: '패브릭 & 레트로 스트라이프 디테일',
  },
  {
    title: '접촉 없이 시작되는 휴식',
    desc: '블루투스 근접 감지 기술을 활용한 태그리스 취침 모드로 별도의 태그 접촉 없이 지정된 SNS 앱의 사용을 제한할 수 있도록 설계했습니다.',
    slot: '태그리스 취침 모드 작동 영상 영역',
  },
  {
    title: '하루의 긴장을 내려놓는 시간',
    desc: '베개 내부의 에어셀이 부드럽게 팽창하고 수축하며 목과 어깨 주변을 편안하게 이완할 수 있도록 돕습니다.',
    slot: '에어셀 안마 작동 영상 영역',
  },
  {
    title: '나에게 맞는 수면 환경',
    desc: '온도 조절과 다양한 사운드를 통해 취향에 맞는 편안한 취침 환경을 만들어보세요.',
    slot: '온도 조절 및 백색소음 시연 영역',
  },
  {
    title: '스마트폰 없이도 간편하게',
    desc: 'OFFLOCK 전용 리모컨을 통해 스마트폰을 다시 켜지 않고도 주요 수면 기능을 조작할 수 있습니다.',
    slot: 'OFFLOCK 연동 조작 안내 영역',
  },
];

const FLOWROLL_QNA = [
  {
    q: '태그리스 취침 모드는 별도의 NFC 태그 접촉이 필요한가요?',
    a: '아니요. 별도의 태그 접촉 없이 Bluetooth Low Energy 근접 감지를 기반으로 작동하도록 설계되었습니다. 다만 실제 앱 차단 기능은 모바일 운영체제(iOS/Android)의 지원 범위 및 권한 정책에 따라 달라질 수 있습니다.',
  },
  {
    q: 'OFFLOCK 리모컨 없이 스마트폰만으로도 조작할 수 있나요?',
    a: '네, 전용 앱과 OFFLOCK 리모컨 모두를 통해 온도 조절, 에어셀 안마, 백색소음 기능을 설정할 수 있습니다. 잠들기 전 스마트폰을 다시 켜지 않고 조작하고 싶을 때 OFFLOCK 리모컨을 활용하시면 편리합니다.',
  },
  {
    q: '외부 패브릭 커버는 어떻게 관리하나요?',
    a: '부드러운 린넨 감성의 외부 패브릭은 마른 천이나 부드러운 브러시로 가볍게 닦아 관리해 주세요. 내부 전자 모듈 보호를 위해 세탁기 사용 및 물 침수는 피해 주세요.',
  },
  {
    q: '온도 조절과 에어셀 안마를 동시에 사용할 수 있나요?',
    a: '네, 원하는 온도와 에어셀 강도(LOW/MED/HIGH), 백색소음을 함께 조합해 나만의 취침 루틴으로 설정할 수 있습니다.',
  },
];

export default function ProductPage({
  activeTab,
  onSwitchTab,
  onAddToCart,
  onGoExperience,
}) {
  const [quantity, setQuantity] = useState(1);
  const [flowrollGallery, setFlowrollGallery] = useState('3d'); // 3d | main | curve | pattern
  const [offlockMedia, setOfflockMedia] = useState('3d'); // 3d | image
  const [openQaIdx, setOpenQaIdx] = useState(0);
  const [orderDone, setOrderDone] = useState(false);

  const handleBuyDemo = () => {
    setOrderDone(true);
  };

  return (
    <main className="product-page" data-nav-theme="light">
      <div className="product-page__container">
        {/* Top Bar (back button now lives in the header) */}
        <div className="product-page__topbar">
          <div className="product-switcher" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'flowroll'}
              className={`product-switch-btn ${activeTab === 'flowroll' ? 'is-active' : ''}`}
              onClick={() => onSwitchTab('flowroll')}
            >
              FLOWROLL
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'offlock'}
              className={`product-switch-btn ${activeTab === 'offlock' ? 'is-active' : ''}`}
              onClick={() => onSwitchTab('offlock')}
            >
              OFFLOCK
            </button>
          </div>
        </div>

        {activeTab === 'flowroll' ? (
          <>
            {/* FLOWROLL Purchase Hero */}
            <section className="product-hero">
              <div className="product-gallery">
                <div className={`product-gallery__stage ${flowrollGallery === '3d' ? 'is-3d' : ''}`}>
                  {flowrollGallery === '3d' ? (
                    <>
                      <FlowrollOrbitViewer />
                      <span className="orbit-hint is-light">
                        <RotateCw size={13} /> 드래그하여 360° 회전 · 스크롤로 확대/축소
                      </span>
                    </>
                  ) : (
                    <img
                      src="/FLOWROLL.png"
                      alt="FLOWROLL 스마트 수면 베개"
                      className={`product-gallery__img view-${flowrollGallery}`}
                    />
                  )}
                </div>
                <div className="product-gallery__thumbs">
                  <button
                    type="button"
                    className={`product-thumb ${flowrollGallery === '3d' ? 'is-active' : ''}`}
                    onClick={() => setFlowrollGallery('3d')}
                  >
                    3D 모델 (360°)
                  </button>
                  <button
                    type="button"
                    className={`product-thumb ${flowrollGallery === 'main' ? 'is-active' : ''}`}
                    onClick={() => setFlowrollGallery('main')}
                  >
                    대표 이미지
                  </button>
                  <button
                    type="button"
                    className={`product-thumb ${flowrollGallery === 'curve' ? 'is-active' : ''}`}
                    onClick={() => setFlowrollGallery('curve')}
                  >
                    곡선 실루엣 확대
                  </button>
                  <button
                    type="button"
                    className={`product-thumb ${flowrollGallery === 'pattern' ? 'is-active' : ''}`}
                    onClick={() => setFlowrollGallery('pattern')}
                  >
                    스트라이프 · 밴드 스타일
                  </button>
                </div>
              </div>

              <div className="product-info">
                <p className="product-info__eyebrow">OFFLOW SMART SLEEP PILLOW</p>
                <h1 className="product-info__title">FLOWROLL</h1>
                <p className="product-info__subtitle">플로우롤 스마트 수면 베개</p>
                <p className="product-info__price">400,000원</p>

                <p className="product-info__desc">
                  하루의 끝을 감싸는 편안함.
                  <br />
                  태그리스 취침 모드와 에어셀 안마, 온도 조절, 백색소음을 하나의 수면 루틴으로 연결한 스마트 수면 베개입니다.
                </p>

                <div className="product-option">
                  <span className="product-option__label">색상</span>
                  <div className="product-color-chip">
                    <span className="swatch-group">
                      <span style={{ background: '#faedd8' }} />
                      <span style={{ background: '#dc5838' }} />
                      <span style={{ background: '#216a50' }} />
                    </span>
                    <div>
                      <strong>Retro Stripe — 레트로 스트라이프</strong>
                      <small>아이보리 베이스, 오렌지 스트라이프, 딥그린 포인트</small>
                    </div>
                  </div>
                </div>

                <div className="product-option">
                  <span className="product-option__label">수량</span>
                  <div className="product-qty">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="수량 감소"
                    >
                      <Minus size={14} />
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="수량 증가"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div className="product-actions">
                  <button
                    type="button"
                    className="product-btn-primary"
                    onClick={handleBuyDemo}
                  >
                    구매하기
                  </button>
                  <button
                    type="button"
                    className="product-btn-secondary"
                    onClick={() =>
                      onAddToCart({
                        id: 'flowroll',
                        name: 'FLOWROLL 플로우롤 스마트 수면 베개',
                        color: 'Retro Stripe',
                        price: 400000,
                        quantity,
                        image: '/FLOWROLL.png',
                      })
                    }
                  >
                    <ShoppingBag size={16} />
                    <span>장바구니</span>
                  </button>
                </div>

                <p className="product-demo-notice">
                  ※ 본 구매 및 장바구니 기능은 디자인 프로젝트 시연용이며 실제 결제가 발생하지 않습니다.
                  <br />※ 실제 앱 차단 기능은 모바일 운영체제의 지원 범위와 권한에 따라 달라질 수 있습니다.
                </p>
              </div>
            </section>

            {/* Detailed Story Blocks */}
            <section className="product-details">
              <h2 className="product-section-title">제품 상세 설명</h2>
              <div className="product-details__grid">
                {FLOWROLL_DETAILS.map((item, i) => (
                  <article key={item.title} className="product-detail-row">
                    <div className="product-detail-row__copy">
                      <span className="product-detail-row__num">0{i + 1}</span>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                    <div className="product-detail-row__media">
                      <Film size={16} />
                      <span>{item.slot}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Specifications */}
            <section className="product-specs">
              <h2 className="product-section-title">상품 사양</h2>
              <div className="product-specs__table">
                {FLOWROLL_SPECS.map((spec) => (
                  <div key={spec.label} className="product-spec-row">
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </div>
            </section>

            {/* Reviews */}
            <section className="product-reviews">
              <div className="product-section-head">
                <h2 className="product-section-title">사용자 리뷰</h2>
                <span className="product-section-note">
                  제품 콘셉트를 기반으로 작성된 가상 사용자 리뷰입니다.
                </span>
              </div>
              <div className="product-reviews__grid">
                {FLOWROLL_REVIEWS.map((rev) => (
                  <article key={rev.id} className="product-review-item">
                    <div className="product-review-item__top">
                      <span className="product-review-item__stars">{rev.rating}</span>
                      <span className="product-review-item__author">{rev.author}</span>
                    </div>
                    <h3>{rev.quote}</h3>
                    <p>{rev.body}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* Q&A */}
            <section className="product-qna">
              <h2 className="product-section-title">Q&amp;A</h2>
              <div className="product-qna__list">
                {FLOWROLL_QNA.map((item, idx) => {
                  const isOpen = openQaIdx === idx;
                  return (
                    <div key={item.q} className={`product-qna-item ${isOpen ? 'is-open' : ''}`}>
                      <button
                        type="button"
                        className="product-qna-item__q"
                        onClick={() => setOpenQaIdx(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                      >
                        <span>
                          <strong>Q.</strong> {item.q}
                        </span>
                        <ChevronDown size={18} className="product-qna-item__icon" />
                      </button>
                      {isOpen && (
                        <div className="product-qna-item__a">
                          <strong>A.</strong> {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          /* OFFLOCK Detail Page */
          <section className="product-hero">
            <div className="product-gallery">
              <div className="product-gallery__stage is-green">
                {offlockMedia === '3d' ? (
                  <>
                    <OfflockOrbitViewer />
                    <span className="orbit-hint">
                      <RotateCw size={13} /> 드래그하여 360° 회전해 보세요
                    </span>
                  </>
                ) : (
                  <img
                    src="/OFFLOCK UI.png"
                    alt="OFFLOCK 오프락 스마트 수면 리모컨"
                    className="product-gallery__img"
                  />
                )}
              </div>
              <div className="product-gallery__thumbs">
                <button
                  type="button"
                  className={`product-thumb ${offlockMedia === '3d' ? 'is-active' : ''}`}
                  onClick={() => setOfflockMedia('3d')}
                >
                  3D 모델 회전 보기
                </button>
                <button
                  type="button"
                  className={`product-thumb ${offlockMedia === 'image' ? 'is-active' : ''}`}
                  onClick={() => setOfflockMedia('image')}
                >
                  제품 이미지 보기
                </button>
              </div>
            </div>

            <div className="product-info">
              <p className="product-info__eyebrow">OFFLOW SMART SLEEP REMOTE</p>
              <h1 className="product-info__title">OFFLOCK</h1>
              <p className="product-info__subtitle">오프락 스마트 수면 리모컨</p>
              <p className="product-info__price-tbd">가격 및 구성 여부 추후 확정</p>

              <p className="product-info__desc">
                스마트폰을 내려놓은 후에도 나만의 수면 환경을 간편하게 설정할 수 있는 FLOWROLL 전용 리모컨입니다.
                <br />
                레트로 MP3 플레이어에서 영감을 얻은 형태와 물리적인 버튼, 회전 다이얼을 통해 아날로그적인 조작 경험을 제공합니다.
              </p>

              <div className="offlock-detail-list">
                <h3>주요 기능</h3>
                <ul>
                  <li>베개 온도 조절</li>
                  <li>에어셀 안마 강도 설정</li>
                  <li>백색소음 재생 및 변경</li>
                  <li>디톡스 모드 설정</li>
                  <li>챌린지 진행 상황 확인</li>
                  <li>USB-C 충전</li>
                </ul>
              </div>

              <div className="offlock-design-note">
                <h3>손끝에서 시작되는 휴식</h3>
                <p>
                  부드러운 곡선의 아이보리 본체, 그린 컬러의 방향 버튼, 오렌지 컬러의 전원 버튼과 회전 다이얼.
                  익숙한 아날로그 조작 방식으로 스마트폰 없이도 편안하게 수면 환경을 설정할 수 있도록 디자인했습니다.
                </p>
              </div>

              <div className="product-actions">
                <button
                  type="button"
                  className="product-btn-primary"
                  onClick={onGoExperience}
                >
                  3D 리모컨 직접 체험하기
                </button>
              </div>

              <p className="product-demo-notice">
                ※ 리모컨의 별도 판매 가격 및 베개 구매 시 포함 여부는 아직 확정되지 않았습니다.
              </p>
            </div>
          </section>
        )}
      </div>

      {/* Demo Purchase Completion Modal */}
      {orderDone && (
        <div className="demo-modal-backdrop" role="dialog" aria-modal="true">
          <div className="demo-modal">
            <div className="demo-modal__icon">
              <Check size={24} />
            </div>
            <h3>시연용 주문이 접수되었습니다</h3>
            <p>
              FLOWROLL 플로우롤 스마트 수면 베개 ({quantity}개 · {(400000 * quantity).toLocaleString()}원)
              <br />
              본 결제는 디자인 프로젝트 시연용으로 실제 결제가 진행되지 않습니다.
            </p>
            <button
              type="button"
              className="product-btn-primary"
              onClick={() => setOrderDone(false)}
            >
              확인
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
