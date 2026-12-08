import React from 'react';
import { X } from 'lucide-react';

const MODAL_CONTENT = {
  guide: {
    title: '사용 가이드',
    body: 'FLOWROLL 베개는 전용 앱 또는 OFFLOCK 리모컨과 Bluetooth Low Energy로 연결됩니다. 취침 전 전원 슬라이더를 올려 온도·에어셀·백색소음을 설정하고 편안한 휴식을 시작해 보세요.',
  },
  faq: {
    title: '자주 묻는 질문',
    body: 'Q. 태그리스 취침 모드는 NFC 태그가 필요한가요?\nA. 아니요. 별도의 태그 접촉 없이 블루투스 근접 감지를 통해 작동하며, 실제 앱 차단 기능은 모바일 운영체제의 지원 범위와 권한에 따라 달라질 수 있습니다.',
  },
  care: {
    title: '제품 관리 안내',
    body: '외부 패브릭은 부드러운 마른 천으로 가볍게 닦아 관리해 주세요. 내부 전자 모듈 보호를 위해 세탁기 사용 및 침수는 피해 주세요.',
  },
  shipping: {
    title: '배송 및 교환 안내',
    body: '본 웹사이트는 OFFLOW 수면 라이프스타일 제품 디자인 콘셉트 프로젝트 시연용으로, 실제 판매 및 배송은 진행되지 않습니다.',
  },
  contact: {
    title: '문의하기',
    body: 'OFFLOW 브랜드 및 제품 디자인 콘셉트에 관한 문의는 프로젝트 발표 채널을 통해 전달해 주세요.',
  },
  privacy: {
    title: '개인정보 처리방침',
    body: '본 시연용 웹사이트는 사용자의 개인정보를 수집하거나 외부 서버로 전송하지 않습니다.',
  },
  terms: {
    title: '이용약관',
    body: '본 웹사이트는 수면 라이프스타일 제품 디자인 콘셉트 프로젝트로 제작되었으며, 모든 구매 및 리모컨 기능은 체험용 시뮬레이션입니다.',
  },
};

export default function InfoModal({ modalKey, onClose }) {
  if (!modalKey || !MODAL_CONTENT[modalKey]) return null;
  const info = MODAL_CONTENT[modalKey];

  return (
    <div className="demo-modal-backdrop" onClick={onClose}>
      <div
        className="demo-modal"
        data-lenis-prevent
        style={{ textAlign: 'left', position: 'relative' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          style={{ position: 'absolute', top: 18, right: 18 }}
        >
          <X size={18} />
        </button>
        <h3>{info.title}</h3>
        <p style={{ whiteSpace: 'pre-line', marginBottom: 0 }}>{info.body}</p>
      </div>
    </div>
  );
}
