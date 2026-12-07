import React, { useEffect, useRef, useState } from 'react';
import './FooterSection.css';

export default function FooterSection({
  onNavigateSection,
  onOpenShop,
  onOpenModal,
}) {
  const footerRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer
      ref={footerRef}
      className={`site-footer ${visible ? 'is-visible' : ''}`}
    >
      <div className="site-footer__top">
        <div className="site-footer__message">
          <p className="site-footer__headline">
            오늘의 연결은 여기까지.
            <br />
            이제, 나를 위한 시간.
          </p>
          <p className="site-footer__slogan">Less Screen, More Dream.</p>
        </div>

        <div className="site-footer__mega-logo">
          <span className="offlow-logo-wrap site-footer__mega-box">
            <img
              src="/OFFLOW_Logo.png.png"
              alt="OFFLOW 공식 로고"
              className="offlow-logo-img"
            />
          </span>
        </div>
      </div>

      {/* 4-column Menu with thin vertical dividers (Ref 1 KENSHO) */}
      <div className="site-footer__columns">
        <div className="site-footer__col">
          <h4 className="site-footer__col-title">Explore — 둘러보기</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigateSection('hero')}>
                홈
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigateSection('brand')}>
                브랜드 소개
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigateSection('flowroll')}>
                제품 소개
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigateSection('offlock')}>
                리모컨 체험
              </button>
            </li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4 className="site-footer__col-title">Products — 제품</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onOpenShop('flowroll')}>
                FLOWROLL
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenShop('offlock')}>
                OFFLOCK
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenShop('flowroll')}>
                제품 구매
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenModal('guide')}>
                사용 가이드
              </button>
            </li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4 className="site-footer__col-title">Lifestyle — 라이프스타일</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigateSection('brand')}>
                디지털 웰니스
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigateSection('flowroll')}>
                수면 루틴
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigateSection('offlock')}>
                디톡스 챌린지
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigateSection('brand')}>
                브랜드 스토리
              </button>
            </li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4 className="site-footer__col-title">Support — 고객 지원</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onOpenModal('faq')}>
                자주 묻는 질문
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenModal('care')}>
                제품 관리
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenModal('shipping')}>
                배송 및 교환
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenModal('contact')}>
                문의하기
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="site-footer__bottom">
        <span>© 2026 OFFLOW. All rights reserved.</span>
        <span className="site-footer__note">
          본 웹사이트는 수면 라이프스타일 제품 디자인 콘셉트 프로젝트입니다.
        </span>
        <div className="site-footer__legal">
          <button type="button" onClick={() => onOpenModal('privacy')}>
            개인정보 처리방침
          </button>
          <span aria-hidden="true">|</span>
          <button type="button" onClick={() => onOpenModal('terms')}>
            이용약관
          </button>
        </div>
      </div>
    </footer>
  );
}
