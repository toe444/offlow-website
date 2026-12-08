import React, { useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import './CartDrawer.css';

export default function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}) {
  const [checkedOut, setCheckedOut] = useState(false);

  if (!open) return null;

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="cart-backdrop" onClick={onClose}>
      <aside
        className="cart-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="장바구니"
      >
        <div className="cart-drawer__head">
          <h2>장바구니</h2>
          <button type="button" onClick={onClose} aria-label="장바구니 닫기">
            <X size={20} />
          </button>
        </div>

        <div className="cart-drawer__body" data-lenis-prevent>
          {checkedOut ? (
            <div className="cart-empty">
              <p>시연용 주문이 완료되었습니다.</p>
              <small>실제 결제는 발생하지 않는 콘셉트 프로젝트 데모입니다.</small>
              <button
                type="button"
                className="cart-checkout-btn"
                onClick={() => {
                  setCheckedOut(false);
                  onClose();
                }}
              >
                확인
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="cart-empty">
              <p>장바구니가 비어 있습니다.</p>
              <small>FLOWROLL 스마트 수면 베개를 담아보세요.</small>
            </div>
          ) : (
            <ul className="cart-list">
              {items.map((item) => (
                <li key={item.id} className="cart-item">
                  <img src={item.image} alt={item.name} className="cart-item__img" />
                  <div className="cart-item__info">
                    <strong>{item.name}</strong>
                    <small>{item.color}</small>
                    <span className="cart-item__price">
                      {(item.price * item.quantity).toLocaleString()}원
                    </span>
                    <div className="cart-item__actions">
                      <div className="cart-qty">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                          aria-label="수량 감소"
                        >
                          <Minus size={12} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          aria-label="수량 증가"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => onRemove(item.id)}
                        aria-label="상품 삭제"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && !checkedOut && (
          <div className="cart-drawer__foot">
            <div className="cart-total">
              <span>합계</span>
              <strong>{total.toLocaleString()}원</strong>
            </div>
            <button
              type="button"
              className="cart-checkout-btn"
              onClick={() => {
                onClear();
                setCheckedOut(true);
              }}
            >
              시연용 주문하기
            </button>
            <p className="cart-demo-note">
              디자인 프로젝트 시연용 장바구니이며 실제 결제가 발생하지 않습니다.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
