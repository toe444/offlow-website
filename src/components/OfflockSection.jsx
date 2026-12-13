import React, { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowUpRight, Eye, Home, Power, RotateCw } from 'lucide-react';
import OfflockCanvas, {
  MASSAGE_LEVELS_EN,
  NOISE_ITEMS,
  OFFLOCK_MENUS,
} from './OfflockCanvas';
import { soundEngine } from '../utils/soundEngine';
import './OfflockSection.css';

export default function OfflockSection({ onOpenProduct }) {
  const [powerPhase, setPowerPhase] = useState('off'); // 'off' | 'turning_on' | 'on' | 'turning_off'
  const [viewMode, setViewMode] = useState('front'); // 'front' | 'dial' | 'power'
  const [hoverHint, setHoverHint] = useState(null);

  const calloutRef = useRef(null);
  const powerPhaseRef = useRef(powerPhase);
  powerPhaseRef.current = powerPhase;

  const [remoteState, setRemoteState] = useState({
    booting: false,
    screen: 'menu', // 'menu' | 'temp' | 'massage' | 'detox' | 'challenge' | 'sound'
    menuIndex: 0,
    targetTemp: 38,
    massageIdx: 1,
    detoxOn: true,
    challengeDays: 12,
    soundIdx: 0,
    soundPlaying: false,
    volume: 60, // 0..100%
    volumeOverlay: false,
  });

  const remoteRef = useRef(remoteState);
  remoteRef.current = remoteState;

  const phaseTimersRef = useRef([]);
  const volumeTimerRef = useRef(null);

  const clearPhaseTimers = () => {
    phaseTimersRef.current.forEach((id) => clearTimeout(id));
    phaseTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearPhaseTimers();
      if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current);
      soundEngine.stop(0.1);
    };
  }, []);

  // Direct DOM positioning of power callout next to projected 3D Power_Button (0 React re-renders)
  const handlePowerAnchor = useCallback(({ x, y }) => {
    if (!calloutRef.current) return;
    calloutRef.current.style.left = `${x}%`;
    calloutRef.current.style.top = `${y}%`;
  }, []);

  const triggerPowerToggle = useCallback(() => {
    const phase = powerPhaseRef.current;
    if (phase === 'turning_on' || phase === 'turning_off') return;

    clearPhaseTimers();

    if (phase === 'off') {
      soundEngine.playClick('powerOn');
      soundEngine.setVolumePercent(remoteRef.current.volume);
      setPowerPhase('turning_on');
      setViewMode('front');
      setRemoteState((prev) => ({
        ...prev,
        booting: true,
        screen: 'menu',
        volumeOverlay: false,
      }));

      // Rotate + zoom (~0.95s) then enter interactive ON state
      const t1 = setTimeout(() => {
        setPowerPhase('on');
      }, 920);
      // Finish brief boot splash into main horizontal menu
      const t2 = setTimeout(() => {
        setRemoteState((prev) => ({ ...prev, booting: false }));
      }, 1550);
      phaseTimersRef.current.push(t1, t2);
    } else if (phase === 'on') {
      soundEngine.playClick('powerOff');
      soundEngine.stop(0.22);
      setPowerPhase('turning_off');
      setViewMode('front');
      setRemoteState((prev) => ({
        ...prev,
        soundPlaying: false,
        volumeOverlay: false,
        booting: false,
      }));

      const tOff = setTimeout(() => {
        setPowerPhase('off');
        setRemoteState((prev) => ({ ...prev, screen: 'menu' }));
      }, 950);
      phaseTimersRef.current.push(tOff);
    }
  }, []);

  // Volume_Dial strictly controls volume (0..100%) and shows temporary VOLUME overlay
  const handleVolumeDelta = useCallback((delta) => {
    if (powerPhaseRef.current !== 'on') return;
    soundEngine.playClick('dial');

    setRemoteState((prev) => {
      const nextVol = Math.max(0, Math.min(100, prev.volume + delta));
      soundEngine.setVolumePercent(nextVol);
      return { ...prev, volume: nextVol, volumeOverlay: true };
    });

    if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current);
    volumeTimerRef.current = setTimeout(() => {
      setRemoteState((prev) => ({ ...prev, volumeOverlay: false }));
    }, 1450);
  }, []);

  const handleControlAction = useCallback(
    (ctrl) => {
      if (ctrl === 'power') {
        triggerPowerToggle();
        return;
      }

      if (powerPhaseRef.current !== 'on' || remoteRef.current.booting) return;

      if (ctrl === 'home') {
        soundEngine.playClick('select');
        setRemoteState((prev) => ({
          ...prev,
          screen: 'menu',
          volumeOverlay: false,
        }));
        return;
      }

      if (ctrl === 'select') soundEngine.playClick('select');
      else soundEngine.playClick('nav');

      setRemoteState((prev) => {
        const base = prev.volumeOverlay ? { ...prev, volumeOverlay: false } : prev;

        // Horizontal slide main menu: Left/Right moves icons, Select enters feature
        if (base.screen === 'menu') {
          const n = OFFLOCK_MENUS.length;
          if (ctrl === 'left') {
            return { ...base, menuIndex: (base.menuIndex - 1 + n) % n };
          }
          if (ctrl === 'right') {
            return { ...base, menuIndex: (base.menuIndex + 1) % n };
          }
          if (ctrl === 'select') {
            return { ...base, screen: OFFLOCK_MENUS[base.menuIndex].id };
          }
          return base;
        }

        // TEMPERATURE: Up increases, Down decreases (Left/Right also supported)
        if (base.screen === 'temp') {
          if (ctrl === 'up' || ctrl === 'right') {
            return { ...base, targetTemp: Math.min(42, base.targetTemp + 1) };
          }
          if (ctrl === 'down' || ctrl === 'left') {
            return { ...base, targetTemp: Math.max(34, base.targetTemp - 1) };
          }
          return base;
        }

        // MASSAGE: Up/Right increases level, Down/Left decreases, Select toggles ON/OFF
        if (base.screen === 'massage') {
          const n = MASSAGE_LEVELS_EN.length;
          if (ctrl === 'up' || ctrl === 'right') {
            return { ...base, massageIdx: Math.min(n - 1, base.massageIdx + 1) };
          }
          if (ctrl === 'down' || ctrl === 'left') {
            return { ...base, massageIdx: Math.max(0, base.massageIdx - 1) };
          }
          if (ctrl === 'select') {
            return { ...base, massageIdx: base.massageIdx === 0 ? 1 : 0 };
          }
          return base;
        }

        // DETOX: toggle ON / OFF
        if (base.screen === 'detox') {
          if (ctrl === 'select' || ctrl === 'up' || ctrl === 'down' || ctrl === 'left' || ctrl === 'right') {
            return { ...base, detoxOn: !base.detoxOn };
          }
          return base;
        }

        // CHALLENGE: view progress & ranking (hold Select or press HOME to return)
        if (base.screen === 'challenge') {
          return base;
        }

        // WHITE NOISE: direction buttons pick track inside menu, Select plays/pauses
        if (base.screen === 'sound') {
          const n = NOISE_ITEMS.length;
          if (ctrl === 'up' || ctrl === 'left') {
            const nextIdx = (base.soundIdx - 1 + n) % n;
            if (base.soundPlaying) soundEngine.play(NOISE_ITEMS[nextIdx].id);
            return { ...base, soundIdx: nextIdx };
          }
          if (ctrl === 'down' || ctrl === 'right') {
            const nextIdx = (base.soundIdx + 1) % n;
            if (base.soundPlaying) soundEngine.play(NOISE_ITEMS[nextIdx].id);
            return { ...base, soundIdx: nextIdx };
          }
          if (ctrl === 'select') {
            const nextPlaying = soundEngine.toggle(NOISE_ITEMS[base.soundIdx].id);
            return { ...base, soundPlaying: nextPlaying };
          }
        }

        return base;
      });
    },
    [triggerPowerToggle]
  );

  const hintLabelMap = {
    power: powerPhase === 'off' ? '전원 켜기 (클릭)' : '전원 끄기 (클릭)',
    dial: '음량 다이얼 (드래그 / 휠)',
    up: '위쪽 버튼',
    down: '아래쪽 버튼',
    left: '왼쪽 버튼',
    right: '오른쪽 버튼',
    select: '선택 (길게 누르면 HOME)',
  };

  const isOn = powerPhase === 'on';
  const showStartCallout = powerPhase === 'off';

  return (
    <section id="offlock" className="offlock-section" data-nav-theme="dark">
      <div className="offlock-section__container">
        <header className="offlock-header">
          <h2 className="offlock-header__title">OFFLOCK</h2>
          <p className="offlock-header__lead">화면을 내려놓고, 휴식을 조작하다.</p>
          <p className="offlock-header__sub">
            스마트폰을 다시 켜지 않아도 괜찮아요. 손끝의 작은 움직임으로 나만의 수면 환경을 만들어보세요.
          </p>
        </header>

        <div className="offlock-stage">
          {/* Left side concise guide & contextual HOME button */}
          <div className={`offlock-side offlock-side--left ${isOn ? 'is-visible' : ''}`}>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">BUTTONS</span>
              <p>좌우 버튼으로 메뉴를 이동하고, 상하 버튼으로 설정값을 조절하세요.</p>
            </div>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">SELECT / HOME</span>
              <p>중앙 버튼을 짧게 누르면 선택, 길게 누르면 메인 메뉴로 돌아갑니다.</p>
            </div>

            {isOn && remoteState.screen !== 'menu' && (
              <div className="offlock-aux-group">
                <button
                  type="button"
                  className="offlock-aux-btn"
                  onClick={() => handleControlAction('home')}
                >
                  <Home size={15} />
                  <span>HOME</span>
                </button>
              </div>
            )}
          </div>

          {/* Center 3D GLB Hero Viewer */}
          <div className="offlock-viewer">
            <OfflockCanvas
              state={remoteState}
              powerPhase={powerPhase}
              viewMode={viewMode}
              onAction={handleControlAction}
              onVolumeDelta={handleVolumeDelta}
              onHoverHint={setHoverHint}
              onPowerAnchor={handlePowerAnchor}
            />

            {/* Minimal Power Button Start Callout positioned beside real left Power_Button */}
            <div
              ref={calloutRef}
              className={`offlock-power-callout ${showStartCallout ? 'is-visible' : ''}`}
              style={{ left: '34%', top: '48%' }}
            >
              <button
                type="button"
                className="offlock-power-callout__btn"
                onClick={triggerPowerToggle}
                tabIndex={showStartCallout ? 0 : -1}
              >
                <span className="offlock-power-callout__text">
                  시작하려면 전원 버튼을 클릭하세요.
                </span>
                <span className="offlock-power-callout__line" aria-hidden="true" />
                <span className="offlock-power-callout__dot" aria-hidden="true" />
              </button>
            </div>

            {hoverHint && <div className="offlock-hover-pill">{hintLabelMap[hoverHint]}</div>}
          </div>

          {/* Right side concise guide & contextual VIEW controls */}
          <div className={`offlock-side offlock-side--right ${isOn ? 'is-visible' : ''}`}>
            <div className="offlock-guide__block">
              <span className="offlock-guide__tag">VOLUME DIAL</span>
              <p>오른쪽 측면 다이얼을 드래그하거나 휠을 돌려 음량을 조절하세요.</p>
            </div>

            {isOn && viewMode === 'power' && (
              <div className="offlock-guide__block">
                <span className="offlock-guide__tag">POWER OFF</span>
                <p>왼쪽 측면의 주황색 전원 스위치를 직접 클릭해 전원을 끌 수 있습니다.</p>
              </div>
            )}

            {isOn && (
              <div className="offlock-aux-group" aria-label="제품 시점 보조 전환">
                {viewMode !== 'dial' && (
                  <button
                    type="button"
                    className="offlock-aux-btn"
                    onClick={() => {
                      soundEngine.playClick('nav');
                      setViewMode('dial');
                    }}
                  >
                    <RotateCw size={15} />
                    <span>VIEW DIAL</span>
                  </button>
                )}

                {viewMode !== 'front' && (
                  <button
                    type="button"
                    className="offlock-aux-btn is-accent"
                    onClick={() => {
                      soundEngine.playClick('nav');
                      setViewMode('front');
                    }}
                  >
                    <Eye size={15} />
                    <span>FRONT VIEW</span>
                  </button>
                )}

                {viewMode !== 'power' && (
                  <button
                    type="button"
                    className="offlock-aux-btn"
                    onClick={() => {
                      soundEngine.playClick('nav');
                      setViewMode('power');
                    }}
                  >
                    <Power size={15} />
                    <span>VIEW POWER</span>
                  </button>
                )}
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
            <ArrowUpRight size={17} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </section>
  );
}
