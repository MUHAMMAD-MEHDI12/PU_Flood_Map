import { useState, useEffect, useRef } from 'react';
import { asset } from '../asset';
import { run } from './run';
import { Finder } from '../Finder';
import { stops } from './places';
import './walk.css';
const icons = {
  music: 'M9 18V6l12-3v12M9 18a3 3 0 1 1-3-3h3M21 15a3 3 0 1 1-3-3h3',
  rain: 'M6 15a4.5 4.5 0 0 1 .2-9 6 6 0 0 1 11.4 1A4 4 0 1 1 18 15M9 13l-2 5m6-3-2 6m6-8-2 5',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8z',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  ride: 'M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM22 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM7 18h6l5-6m1.5 6L16 4h-4',
  walk: 'M12 4a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0M7 12l1-3 5-2 2 4 4 1M13 7l-2 7 4 3 1 5M11 14l-2 4-4 3',
  gate: 'M3 20V5h18v15m-15 0V9h12v11M2 5h20M10 3h4',
  cup: 'M3 7h14v7q0 5-5 5H8q-5 0-5-5ZM17 9h2a3 3 0 0 1 0 6h-2M2 21h17M7 2v2m5-2v2',
  office: 'M4 21V3h16v18M9 21v-6h6v6M8 7h1m6 0h1m-8 4h1m6 0h1M2 21h20',
  lawn: 'M12 21v-9m0 3C3 17 1 10 5 8c-1-6 11-8 12-1 6 0 6 10-5 8M6 21h12',
  pin: 'M12 22C9 18 4 13 4 9a8 8 0 1 1 16 0c0 4-5 9-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
};
function Icon({ name }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
export default function Walk({ mini, leave, audio, start }) {
  const canvas = useRef(),
    map = useRef(),
    api = useRef(),
    joy = useRef();
  const [state, set] = useState({ area: 'Gate 1' }),
    [music, sound] = useState(!audio.paused),
    [error, fail] = useState(false),
    [point, show] = useState(null),
    [outside, warn] = useState(false);
  const [search, setSearch] = useState(false);
  const { ride, rain, paused, room, area, view, target } = state;
  function closeSearch() {
    setSearch(false);
    api.current?.closeMap();
  }
  function toggle() {
    if (!audio.paused) audio.pause();
    else audio.play().catch(() => sound(false));
  }
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      try {
        api.current = run(mini, canvas.current, map.current, set, leave);
        if (start) api.current.visit(start);
      } catch (e) {
        console.error(e);
        fail(true);
      }
    });
    const update = () => sound(!audio.paused);
    audio.addEventListener('play', update);
    audio.addEventListener('pause', update);
    return () => {
      cancelAnimationFrame(id);
      api.current?.dispose();
      audio.removeEventListener('play', update);
      audio.removeEventListener('pause', update);
    };
  }, []);
  useEffect(() => {
    if (paused) audio.volume = 0;
    else audio.volume = rain ? 0.13 : 0.21;
  }, [paused, rain]);
  const act = (k) => api.current?.action(k);
  function openMap() {
    if (!api.current) return;
    warn(false);
    show(api.current.locate());
  }
  function closeMap() {
    api.current?.closeMap();
    show(null);
  }
  useEffect(() => {
    if (!point) return;
    const esc = (e) => {
      if (e.key === 'Escape') closeMap();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [point]);
  function travel(e) {
    const b = e.currentTarget.getBoundingClientRect();
    if (api.current.travel((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)) closeMap();
    else warn(true);
  }
  function steer(e) {
    const el = e.currentTarget;
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId);
    if (!el.hasPointerCapture(e.pointerId)) return;
    const b = el.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2,
      m = Math.max(30, Math.hypot(x, y));
    joy.current.style.transform = 'translate(' + (x / m) * 26 + 'px,' + (y / m) * 26 + 'px)';
    api.current?.stick(x / m, y / m);
  }
  return (
    <main className="walk">
      <canvas
        tabIndex={0}
        className="pu-world"
        ref={canvas}
        aria-label="Explore the University of the Punjab"
      />
      <div className="walk-brand">
        <strong>PU in Miniature</strong>
        <small>QUAID-E-AZAM CAMPUS &nbsp; / &nbsp; LAHORE</small>
        <span>
          <Icon name="pin" />
          {area}
        </span>
      </div>
      <div className="walk-actions">
        <button onClick={leave} title="Back to whole campus (Esc)">
          <Icon name="map" /> Map
        </button>
        <button aria-pressed={rain} onClick={() => act('KeyR')} title="Toggle rain (R)">
          <Icon name="rain" /> Rain
        </button>
        <button aria-pressed={music} onClick={toggle} aria-label="Music" title="Calm music">
          <Icon name="music" />
        </button>
        <button
          onClick={() => act('KeyV')}
          aria-label="Camera"
          title={['Follow camera (V)', 'First person (V)', 'Overhead (V)'][view]}
        >
          <Icon name="eye" />
        </button>
        <button
          onClick={() => act('Space')}
          aria-label={paused ? 'Resume' : 'Pause'}
          title="Pause or resume (P)"
        >
          <Icon name={paused ? 'play' : 'pause'} />
        </button>
      </div>
      <button
        className="walk-radar"
        title="Choose a location on the whole campus"
        aria-label="Campus locations"
        onClick={openMap}
      >
        <canvas ref={map} width="304" height="304" />
      </button>
      <div className="walk-dock">
        {stops.map(([name], i) => (
          <button
            key={name}
            onClick={() => api.current?.jump(i)}
            aria-current={area.toLowerCase().includes(name.toLowerCase()) ? 'location' : undefined}
          >
            <Icon name={['gate', 'cup', 'office'][i]} />
            {i === 2 ? 'Admin' : name}
          </button>
        ))}
        <button
          onClick={() => {
            api.current?.locate();
            setSearch(true);
          }}
        >
          <Icon name="pin" />
          Find dept.
        </button>
      </div>
      {search && (
        <Finder
          onClose={closeSearch}
          onPick={(d) => {
            closeSearch();
            api.current.visit(d);
          }}
        />
      )}
      {target && (
        <div className="walk-guide">
          <strong>{target}</strong>
          <button onClick={() => api.current.follow()}>
            {state.fromGate ? 'Go to building' : 'Gate 1 route'}
          </button>
          <button aria-label="Clear route" onClick={() => api.current.end()}>
            ×
          </button>
        </div>
      )}
      <div className="walk-controls">
        {!room && (
          <button onClick={() => act('KeyB')} aria-pressed={ride}>
            <Icon name={ride ? 'walk' : 'ride'} />
            {ride ? 'Walk' : 'Ride scooter'} <kbd>B</kbd>
          </button>
        )}
        <div>
          <kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> {ride ? 'Boost' : 'Run'} &nbsp; <kbd>V</kbd> Camera
        </div>
        <div>Drag to look &nbsp; · &nbsp; Double-click to move</div>
      </div>
      <div
        className="walk-stick"
        onPointerDown={steer}
        onPointerMove={steer}
        onLostPointerCapture={() => {
          joy.current.style.transform = '';
          api.current?.stick(0, 0);
        }}
      >
        <i ref={joy} />
      </div>
      <small className="walk-credit">
        Approximate routes &amp; illustrative interiors · Overture Maps · © OpenStreetMap
      </small>
      {point && (
        <div className="walk-pause" role="dialog" aria-label="Choose a location">
          <div className="walk-atlas">
            <div>
              <strong>Explore campus</strong>
              <button onClick={closeMap} aria-label="Close locations">
                ×
              </button>
            </div>
            <p>
              {outside ? 'Choose a spot inside the campus.' : 'Select a spot on the map to start there.'}
            </p>
            <div className="walk-sheet" onClick={travel}>
              <img
                alt="Entire PU campus, north at the top"
                src={asset('data/mini/ground.webp')}
                draggable={false}
              />
              <span style={{ left: point[0] * 100 + '%', top: point[1] * 100 + '%' }} />
            </div>
          </div>
        </div>
      )}
      {(paused || error) && (
        <div className="walk-pause">
          <strong>{error ? 'Walk view unavailable' : 'Walk paused'}</strong>
          <button onClick={error ? leave : () => act('Space')}>{error ? 'Return to map' : 'Resume'}</button>
        </div>
      )}
    </main>
  );
}
