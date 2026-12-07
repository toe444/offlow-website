import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Moon,
  Pause,
  Play,
  Power,
  RotateCw,
  Sparkles,
  Users,
} from 'lucide-react';
import OfflockCanvas from './OfflockCanvas';
import {
  DETOX_CHALLENGE_FEATURES,
  MASSAGE_LEVELS,
  SOUND_TRACKS,
} from '../data/content';
import { soundEngine } from '../utils/soundEngine';
import './OfflockSection.css';

const MENU_ORDER = ['temp', 'massage', 'sound', 'detox', 'challenge'];

export default function OfflockSection({ onOpenProduct }) {
  const challengeRef = useRef(null);
  const [challengeVisible, setChallengeVisible] = useState(false);
  const [filledDays, setFilledDays] = useState(0);
  const [friendCompare, setFriendCompare] = useState(false);

  const [viewMode, setViewMode] = useState('front'); // 'front' | 'dial'
  const [floatPaused, setFloatPaused] = useState(false);
  const [hoverHint, setHoverHint] = useState(null);

  const [remoteState, setRemoteState] = useState({
    powerOn: false,
    booting: false,
    screen: 'menu', // 'menu' | 'temp' | 'massage' | 'sound' | 'detox' | 'challenge'
    menuIndex: 0,
    targetTemp: 38,
    massageIdx: 1,
    soundIdx: 0,
    soundPlaying: false,
    detoxOn: true,
    challengeDays: 12,
  });

  // Boot sequence timer
  useEffect(() => {
    if (!remoteState.powerOn || !remoteState.booting) return;
    const t = setTimeout(() => {
      setRemoteState((prev) => ({ ...prev, booting: false, screen: 'menu' }));
    }, 1350);
    return () => clearTimeout(t);
  }, [remoteState.powerOn, remoteState.booting]);

  // Stop audio if powered off
  useEffect(() => {
    if (!remoteState.powerOn) {
      soundEngine.stop();
    }
  }, [remoteState.powerOn]);

  // Scroll reveal for 30-day challenge sequential stars/moons
  useEffect(() => {
    const el = challengeRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setChallengeVisible(true);
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!challengeVisible) return;
    let cur = 0;
    const target = 12;
    const timer = setInterval(() => {
      cur += 1;
      setFilledDays(cur);
      if (cur >= target) clearInterval(timer);
    }, 95);
    return () => clearInterval(timer);
  }, [challengeVisible]);

  const handleControlAction = useCallback((ctrl, dir = 1) => {
    setRemoteState((prev) => {
      if (ctrl === 'power') {
        const nextPower = !prev.powerOn;
        if (!nextPower) {
          soundEngine.stop();
          setViewMode('front');
          return {
            ...prev,
            powerOn: false,
            booting: false,
            soundPlaying: false,
            screen: 'menu',
          };
        }
        return {
          ...prev,
          powerOn: true,
          booting: true,
          screen: 'menu',
        };
      }

      if (!prev.powerOn || prev.booting) return prev;

      if (ctrl === 'dial') {
        const nextSoundIdx =
          (prev.soundIdx + dir + SOUND_TRACKS.length) % SOUND_TRACKS.length;
        if (prev.soundPlaying) {
          soundEngine.play(SOUND_TRACKS[nextSoundIdx].id);
        }
        return {
          ...prev,
          screen: 'sound',
          menuIndex: 2,
          soundIdx: nextSoundIdx,
        };
      }

      if (prev.screen === 'menu') {
        if (ctrl === 'up') {
          return {
            ...prev,
            menuIndex: (prev.menuIndex - 1 + MENU_ORDER.length) % MENU_ORDER.length,
          };
        }
        if (ctrl === 'down') {
          return {
            ...prev,
            menuIndex: (prev.menuIndex + 1) % MENU_ORDER.length,
          };
        }
        if (ctrl === 'left') {
          return {
            ...prev,
            menuIndex: (prev.menuIndex - 1 + MENU_ORDER.length) % MENU_ORDER.length,
          };
        }
        if (ctrl === 'right') {
          return {
            ...prev,
            menuIndex: (prev.menuIndex + 1) % MENU_ORDER.length,
          };
        }
        if (ctrl === 'center') {
          return {
            ...prev,
            screen: MENU_ORDER[prev.menuIndex],
          };
        }
      }

      // Inside sub-screens
      if (prev.screen === 'temp') {
        if (ctrl === 'left' || ctrl === 'down') {
          return { ...prev, targetTemp: Math.max(34, prev.targetTemp - 1) };
        }
        if (ctrl === 'right' || ctrl === 'up') {
          return { ...prev, targetTemp: Math.min(42, prev.targetTemp + 1) };
        }
        if (ctrl === 'center') {
          return { ...prev, screen: 'menu' };
        }
      }

      if (prev.screen === 'massage') {
        if (ctrl === 'left' || ctrl === 'up') {
          return {
            ...prev,
            massageIdx: (prev.massageIdx - 1 + MASSAGE_LEVELS.length) % MASSAGE_LEVELS.length,
          };
        }
        if (ctrl === 'right' || ctrl === 'down') {
          return {
            ...prev,
            massageIdx: (prev.massageIdx + 1) % MASSAGE_LEVELS.length,
          };
        }
        if (ctrl === 'center') {
          return { ...prev, screen: 'menu' };
        }
      }

      if (prev.screen === 'sound') {
        if (ctrl === 'up' || ctrl === 'left') {
          const nextIdx =
            (prev.soundIdx - 1 + SOUND_TRACKS.length) % SOUND_TRACKS.length;
          if (prev.soundPlaying) soundEngine.play(SOUND_TRACKS[nextIdx].id);
          return { ...prev, soundIdx: nextIdx };
        }
        if (ctrl === 'down' || ctrl === 'right') {
          const nextIdx = (prev.soundIdx + 1) % SOUND_TRACKS.length;
          if (prev.soundPlaying) soundEngine.play(SOUND_TRACKS[nextIdx].id);
          return { ...prev, soundIdx: nextIdx };
        }
        if (ctrl === 'center') {
          const nextPlaying = soundEngine.toggle(SOUND_TRACKS[prev.soundIdx].id);
          return { ...prev, soundPlaying: nextPlaying };
        }
      }

      if (prev.screen === 'detox') {
        if (ctrl === 'left' || ctrl === 'right' || ctrl === 'center') {
          return { ...prev, detoxOn: !prev.detoxOn };
        }
        if (ctrl === 'up' || ctrl === 'down') {
          return { ...prev, screen: 'menu' };
        }
      }

      if (prev.screen === 'challenge') {
        if (ctrl === 'center' || ctrl === 'up' || ctrl === 'down') {
          return { ...prev, screen: 'menu' };
        }
      }

      return prev;
    });
  }, []);

  const hintLabelMap = {
    power: '전원 슬라이더',
    dial: '측면 사운드 다이얼',
    up: '위쪽 방향 버튼',
    down: '아래쪽 방향 버튼',
    left: '왼쪽 방향 버튼',
    right: '오른쪽 방향 버튼',
    center: '중앙 선택 버튼',
  };

  return (
    <section id="offlock" className="offlock-section">
      <div className="offlock-section__container">
        {/* Header */}
        <header className="offlock-header">
          <p className="offlock-header__eyebrow">OFFLOW 스마트 수면 컬렉션 02</p>
          <h2 className="offlock-header__title">OFFLOCK</h2>
          <p className="offlock-header__lead">화면을 내려놓고, 휴식을 조작하다.</p>
          <p className="offlock-header__sub">
            스마트폰을 다시 켜지 않아도 괜찮아요.
            <br />
            손끝의 작은 움직임으로 나만의 수면 환경을 만들어보세요.
          </p>
        </header>

        {/* Interactive 3D Stage */}
        <div className="offlock-stage">
          {/* Left Guide (when powered on) */}
          <div className={`offlock-guide offlock-guide--left ${remoteState.powerOn ? 'is-visible' : ''}`}>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">DIRECTION</span>
              <p>방향 버튼으로 메뉴를 이동하세요.</p>
            </div>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">SELECT</span>
              <p>중앙 버튼으로 원하는 기능을 선택하세요.</p>
            </div>
            {remoteState.powerOn && remoteState.screen !== 'menu' && (
              <button
                type="button"
                className="offlock-back-btn"
                onClick={() =>
                  setRemoteState((prev) => ({ ...prev, screen: 'menu' }))
                }
              >
                <ArrowLeft size={14} />
                <span>메인 메뉴로 돌아가기</span>
              </button>
            )}
          </div>

          {/* Center 3D GLB Viewer */}
          <div className="offlock-viewer">
            <OfflockCanvas
              state={remoteState}
              viewMode={viewMode}
              floatPaused={floatPaused}
              onAction={handleControlAction}
              onHoverHint={setHoverHint}
            />

            {/* Initial Power Prompt (Ref 6 style) */}
            {!remoteState.powerOn && (
              <button
                type="button"
                className="offlock-power-callout"
                onClick={() => handleControlAction('power')}
              >
                <span className="offlock-power-callout__arrow">←</span>
                <span className="offlock-power-callout__text">
                  전원 버튼을 움직여 휴식을 시작해 보세요.
                </span>
              </button>
            )}

            {/* Active hover indicator */}
            {hoverHint && (
              <div className="offlock-hover-pill">
                {hintLabelMap[hoverHint]}
              </div>
            )}
          </div>

          {/* Right Guide (when powered on) */}
          <div className={`offlock-guide offlock-guide--right ${remoteState.powerOn ? 'is-visible' : ''}`}>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">DIAL</span>
              <p>측면 다이얼을 돌려 편안한 소리를 찾아보세요.</p>
            </div>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">EXPERIENCE</span>
              <p>직접 조작하며 나만의 휴식 환경을 만들어보세요.</p>
            </div>

            {remoteState.powerOn && (
              <div className="offlock-quick-pad" aria-label="리모컨 보조 조작 버튼">
                <button
                  type="button"
                  className="offlock-ctrl-pill"
                  onClick={() =>
                    setViewMode((v) => (v === 'front' ? 'dial' : 'front'))
                  }
                >
                  <RotateCw size={14} />
                  <span>{viewMode === 'front' ? '측면 다이얼 보기' : '정면 화면 보기'}</span>
                </button>
                <button
                  type="button"
                  className="offlock-ctrl-pill"
                  onClick={() => handleControlAction('dial', 1)}
                >
                  <span>다이얼 돌리기</span>
                </button>
                <button
                  type="button"
                  className="offlock-ctrl-pill"
                  onClick={() => handleControlAction('power')}
                >
                  <Power size={14} />
                  <span>전원 끄기</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar under 3D Remote */}
        <div className="offlock-stage-footer">
          <div className="offlock-stage-controls">
            <button
              type="button"
              className="offlock-subtle-btn"
              onClick={() => setFloatPaused((p) => !p)}
            >
              {floatPaused ? <Play size={13} /> : <Pause size={13} />}
              <span>{floatPaused ? '부유 모션 재생' : '부유 모션 일시정지'}</span>
            </button>
            <span className="offlock-sim-note">
              웹사이트 내부 체험용 시뮬레이션입니다.
            </span>
          </div>

          <button
            type="button"
            className="offlock-detail-cta"
            onClick={() => onOpenProduct('offlock')}
          >
            <span>OFFLOCK 자세히 보기</span>
            <ArrowUpRight size={16} strokeWidth={1.8} />
          </button>
        </div>

        {/* Digital Detox Challenge Subsection */}
        <div ref={challengeRef} className="detox-challenge">
          <div className="detox-challenge__intro">
            <p className="detox-challenge__eyebrow">30-DAY DIGITAL DETOX CHALLENGE</p>
            <h3 className="detox-challenge__title">오늘도, 나를 위한 작은 쉼.</h3>
            <p className="detox-challenge__desc">
              스마트폰을 내려놓는 작은 실천이 모여 새로운 습관이 됩니다.
              <br />
              혼자서도, 친구와 함께도 즐길 수 있는 30일 디지털 디톡스 챌린지를 시작해 보세요.
            </p>
          </div>

          {/* 30 Days Visual Tracker */}
          <div className="detox-tracker">
            <div className="detox-tracker__head">
              <div>
                <span className="detox-tracker__count">
                  {filledDays} <small>/ 30 DAYS</small>
                </span>
                <p className="detox-tracker__sub">
                  매일 밤 스마트폰을 내려놓은 기록이 별과 달로 채워집니다.
                </p>
              </div>
              <button
                type="button"
                className={`detox-friend-toggle ${friendCompare ? 'is-active' : ''}`}
                onClick={() => setFriendCompare((v) => !v)}
              >
                <Users size={14} />
                <span>{friendCompare ? '친구 기록 숨기기' : '친구 기록 함께 보기 (선택)'}</span>
              </button>
            </div>

            <div className="detox-grid" role="list" aria-label="30일 디톡스 챌린지 달성 현황">
              {Array.from({ length: 30 }).map((_, idx) => {
                const day = idx + 1;
                const isDone = day <= filledDays;
                const isMilestone = day % 5 === 0;
                return (
                  <div
                    key={day}
                    role="listitem"
                    className={`detox-day ${isDone ? 'is-done' : ''} ${
                      isMilestone ? 'is-milestone' : ''
                    }`}
                    style={{ transitionDelay: `${idx * 25}ms` }}
                  >
                    <span className="detox-day__icon">
                      {isDone ? (
                        isMilestone ? (
                          <Sparkles size={16} strokeWidth={1.8} />
                        ) : (
                          <Moon size={15} strokeWidth={1.8} />
                        )
                      ) : (
                        <span className="detox-day__empty-dot" />
                      )}
                    </span>
                    <span className="detox-day__num">DAY {day}</span>
                  </div>
                );
              })}
            </div>

            {friendCompare && (
              <div className="detox-friends-bar">
                <div className="detox-friend-item">
                  <span>나 (연속 12일 달성)</span>
                  <div className="detox-friend-track">
                    <div className="detox-friend-fill" style={{ width: '40%' }} />
                  </div>
                </div>
                <div className="detox-friend-item">
                  <span>친구 지수 (18일 달성 · 서로 응원 중)</span>
                  <div className="detox-friend-track">
                    <div className="detox-friend-fill is-friend" style={{ width: '60%' }} />
                  </div>
                </div>
              </div>
            )}

            <p className="detox-tracker__rule">
              ※ 챌린지 참여 및 친구 간 기록 비교는 선택적으로 이용할 수 있으며, 3일 이상 참여하지 않으면 연속 달성 기록은 초기화되지만 이전의 전체 실천 기록은 그대로 유지됩니다.
            </p>
          </div>

          {/* 5 Challenge Features */}
          <div className="detox-features">
            {DETOX_CHALLENGE_FEATURES.map((item, idx) => (
              <div key={item.title} className="detox-feature-item">
                <span className="detox-feature-item__num">0{idx + 1}</span>
                <h4 className="detox-feature-item__title">{item.title}</h4>
                <p className="detox-feature-item__desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
