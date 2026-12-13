import React, { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowLeft, ArrowUpRight, Power, RotateCw } from 'lucide-react';
import OfflockCanvas from './OfflockCanvas';
import PixelDropTitle from './PixelDropTitle';
import { MASSAGE_LEVELS, SOUND_TRACKS } from '../data/content';
import { soundEngine } from '../utils/soundEngine';
import './OfflockSection.css';

const MENU_ORDER = ['temp', 'massage', 'sound', 'detox', 'challenge'];

export default function OfflockSection({ onOpenProduct }) {
  const [viewMode, setViewMode] = useState('front'); // 'front' | 'dial'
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
    volume: 6,
    detoxOn: true,
    challengeDays: 12,
  });

  const remoteRef = useRef(remoteState);
  remoteRef.current = remoteState;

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
    if (!remoteState.powerOn) soundEngine.stop();
  }, [remoteState.powerOn]);

  const handleControlAction = useCallback((ctrl, dir = 1) => {
    const cur = remoteRef.current;
    if (ctrl === 'power') {
      soundEngine.playClick(cur.powerOn ? 'powerOff' : 'powerOn');
    } else if (cur.powerOn && !cur.booting) {
      if (ctrl === 'dial') soundEngine.playClick('dial');
      else if (ctrl === 'center') soundEngine.playClick('select');
      else soundEngine.playClick('nav');
    }

    setRemoteState((prev) => {
      if (ctrl === 'power') {
        const nextPower = !prev.powerOn;
        if (!nextPower) {
          soundEngine.stop();
          setViewMode('front');
          return { ...prev, powerOn: false, booting: false, soundPlaying: false, screen: 'menu' };
        }
        return { ...prev, powerOn: true, booting: true, screen: 'menu' };
      }

      if (!prev.powerOn || prev.booting) return prev;

      if (ctrl === 'dial') {
        const nextSoundIdx = (prev.soundIdx + dir + SOUND_TRACKS.length) % SOUND_TRACKS.length;
        if (prev.soundPlaying) soundEngine.play(SOUND_TRACKS[nextSoundIdx].id);
        return { ...prev, screen: 'sound', menuIndex: 2, soundIdx: nextSoundIdx };
      }

      if (prev.screen === 'menu') {
        const n = MENU_ORDER.length;
        if (ctrl === 'up' || ctrl === 'left')
          return { ...prev, menuIndex: (prev.menuIndex - 1 + n) % n };
        if (ctrl === 'down' || ctrl === 'right')
          return { ...prev, menuIndex: (prev.menuIndex + 1) % n };
        if (ctrl === 'center') return { ...prev, screen: MENU_ORDER[prev.menuIndex] };
      }

      if (prev.screen === 'temp') {
        if (ctrl === 'left' || ctrl === 'down')
          return { ...prev, targetTemp: Math.max(34, prev.targetTemp - 1) };
        if (ctrl === 'right' || ctrl === 'up')
          return { ...prev, targetTemp: Math.min(42, prev.targetTemp + 1) };
        if (ctrl === 'center') return { ...prev, screen: 'menu' };
      }

      if (prev.screen === 'massage') {
        const n = MASSAGE_LEVELS.length;
        if (ctrl === 'left' || ctrl === 'up')
          return { ...prev, massageIdx: (prev.massageIdx - 1 + n) % n };
        if (ctrl === 'right' || ctrl === 'down')
          return { ...prev, massageIdx: (prev.massageIdx + 1) % n };
        if (ctrl === 'center') return { ...prev, screen: 'menu' };
      }

      if (prev.screen === 'sound') {
        const n = SOUND_TRACKS.length;
        if (ctrl === 'up') {
          const nextIdx = (prev.soundIdx - 1 + n) % n;
          if (prev.soundPlaying) soundEngine.play(SOUND_TRACKS[nextIdx].id);
          return { ...prev, soundIdx: nextIdx };
        }
        if (ctrl === 'down') {
          const nextIdx = (prev.soundIdx + 1) % n;
          if (prev.soundPlaying) soundEngine.play(SOUND_TRACKS[nextIdx].id);
          return { ...prev, soundIdx: nextIdx };
        }
        // left / right: volume (setting value down / up)
        if (ctrl === 'left' || ctrl === 'right') {
          const vol = Math.max(0, Math.min(10, prev.volume + (ctrl === 'right' ? 1 : -1)));
          soundEngine.setVolume(vol);
          return { ...prev, volume: vol };
        }
        if (ctrl === 'center') {
          const nextPlaying = soundEngine.toggle(SOUND_TRACKS[prev.soundIdx].id);
          return { ...prev, soundPlaying: nextPlaying };
        }
      }

      if (prev.screen === 'detox') {
        if (ctrl === 'left' || ctrl === 'right' || ctrl === 'center')
          return { ...prev, detoxOn: !prev.detoxOn };
        if (ctrl === 'up' || ctrl === 'down') return { ...prev, screen: 'menu' };
      }

      if (prev.screen === 'challenge') {
        // leaderboard screen: any of centre / up / down returns to the home menu
        if (ctrl === 'center' || ctrl === 'up' || ctrl === 'down')
          return { ...prev, screen: 'menu' };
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

  const on = remoteState.powerOn;

  return (
    <section id="offlock" className="offlock-section" data-nav-theme="dark">
      <div className="offlock-section__container">
        <header className="offlock-header">
          <PixelDropTitle
            text="OFFLOCK"
            className="offlock-header__title"
            accentColor="#b8e6c4"
          />
          <p className="offlock-header__lead">화면을 내려놓고, 휴식을 조작하다.</p>
          <p className="offlock-header__sub">
            스마트폰을 다시 켜지 않아도 괜찮아요.
            <br />
            손끝의 작은 움직임으로 나만의 수면 환경을 만들어보세요.
          </p>
        </header>

        <div className="offlock-stage">
          <div className={`offlock-guide offlock-guide--left ${on ? 'is-visible' : ''}`}>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">DIRECTION</span>
              <p>방향 버튼으로 메뉴를 이동하세요.</p>
            </div>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">SELECT</span>
              <p>중앙 버튼으로 원하는 기능을 선택하세요.</p>
            </div>
            {on && remoteState.screen !== 'menu' && (
              <button
                type="button"
                className="offlock-back-btn"
                onClick={() => {
                  soundEngine.playClick('select');
                  setRemoteState((prev) => ({ ...prev, screen: 'menu' }));
                }}
              >
                <ArrowLeft size={16} />
                <span>메인 메뉴로 돌아가기</span>
              </button>
            )}
          </div>

          <div className="offlock-viewer">
            <OfflockCanvas
              state={remoteState}
              viewMode={viewMode}
              onAction={handleControlAction}
              onHoverHint={setHoverHint}
            />

            {!on && (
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

            {hoverHint && <div className="offlock-hover-pill">{hintLabelMap[hoverHint]}</div>}
          </div>

          <div className={`offlock-guide offlock-guide--right ${on ? 'is-visible' : ''}`}>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">DIAL</span>
              <p>측면 다이얼을 돌려 편안한 소리를 찾아보세요.</p>
            </div>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">EXPERIENCE</span>
              <p>직접 조작하며 나만의 휴식 환경을 만들어보세요.</p>
            </div>

            {on && (
              <div className="offlock-quick-pad" aria-label="리모컨 보조 조작 버튼">
                <button
                  type="button"
                  className="offlock-ctrl-pill"
                  onClick={() => {
                    soundEngine.playClick('nav');
                    setViewMode((v) => (v === 'front' ? 'dial' : 'front'));
                  }}
                >
                  <RotateCw size={16} />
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
                  <Power size={16} />
                  <span>전원 끄기</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="offlock-stage-footer">
          <button
            type="button"
            className="offlock-detail-cta"
            onClick={() => onOpenProduct('offlock')}
          >
            <span>OFFLOCK 자세히 보기</span>
            <ArrowUpRight size={18} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </section>
  );
}
