import { asset } from '../asset';
import { useState, useEffect, useRef } from 'react';

import { run } from './run';
import { campusSound } from './sound';
import {CampusPlan, mapExtent} from './CampusPlan';
import directory from './directory.json';
import { views } from '../landmarks';
import { stops } from './places';
import './walk.css';
const icons = {
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  fit: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  centre: 'M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M11 12h2',
  sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9v6h4l5 4V5L8 9zM16 9l6 6m0-6l-6 6',
  music: 'M9 18V6l12-3v12M9 18a3 3 0 1 1-3-3h3M21 15a3 3 0 1 1-3-3h3',
  rain: 'M6 15a4.5 4.5 0 0 1 .2-9 6 6 0 0 1 11.4 1A4 4 0 1 1 18 15M9 13l-2 5m6-3-2 6m6-8-2 5',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8z',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  cycle:
    'M9 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 16l5-8 3 8H5m8 0 4-8H9m10 8L16 4h-3M7 5h4',
  ride: 'M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM22 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM7 18h6l5-6m1.5 6L16 4h-4',
  walk: 'M12 4a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0M7 12l1-3 5-2 2 4 4 1M13 7l-2 7 4 3 1 5M11 14l-2 4-4 3',
  gate: 'M3 20V5h18v15m-15 0V9h12v11M2 5h20M10 3h4',
  cup: 'M3 7h14v7q0 5-5 5H8q-5 0-5-5ZM17 9h2a3 3 0 0 1 0 6h-2M2 21h17M7 2v2m5-2v2',
  office: 'M4 21V3h16v18M9 21v-6h6v6M8 7h1m6 0h1m-8 4h1m6 0h1M2 21h20',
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
const SONGS = [['breeze.mp3', 'Breeze'], ['garden.mp3', 'Evening garden']];
export default function Walk({ mini, leave, audio, startCycling }) {
  const canvas = useRef(),
    map = useRef(),
    marker = useRef(),
    api = useRef(),
    joy = useRef(),
    campus = useRef();
  const [state, set] = useState({ area: 'Gate 1' }),
    [music, sound] = useState(!audio.paused),
    [song, setSong] = useState(/garden/.test(audio.src) ? 1 : 0),
    [voices, setVoices] = useState(true),
    [error, fail] = useState(false),
    [point, show] = useState(null),
    [outside, warn] = useState(false);
  const [category, setCategory] = useState('Highlights'),
    [query, setQuery] = useState('');
  const normalize = (name) =>
    name
      .trim()
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/\s+/g, ' ')
      .replace(/\bcenter\b/g, 'centre')
      .replace(/\bmosque\b/g, 'masjid')
      .replace(/\bhostel no\.?(?= \d)/g, 'hostel');
  const term = normalize(query);
  const matches = (name) => normalize(name).includes(term);
  const shown = directory.filter(
    (d) =>
      (category === d.group || (category === 'Highlights' && term)) &&
      matches([d.name, d.alias, d.landmark, d.name === 'GeoScape Analytics Lab' ? 'GSAL' : ''].join(' ')),
  );
  if(term){
    const rank=d=>[d.name,d.landmark].filter(Boolean).reduce((s,name)=>{
      const key=normalize(name);
      return Math.min(s,key===term?0:key.startsWith(term)?1:2);
    },3);
    shown.sort((a,b)=>rank(a)-rank(b));
  }
  const heard = useRef(true);
  useEffect(() => {
    heard.current = voices && !state.paused;
    campus.current?.set(heard.current);
  }, [voices, state.paused]);
  const { ride, rain, paused, room, area, view } = state;
  // First tune, second tune, then silence.
  function toggle() {
    const playing = !audio.paused, next = playing ? song + 1 : 0;
    if (next >= SONGS.length) { audio.pause(); return; }
    const src = asset('data/mini/' + SONGS[next][0]);
    if (!audio.src.endsWith(src)) audio.src = src;
    setSong(next);
    audio.play().catch(() => sound(false));
  }
  useEffect(() => {
    campus.current = campusSound();
    campus.current?.set(true);
    if (import.meta.env.DEV) window.__sound = campus.current;
    const hide = () => campus.current?.set(!document.hidden && heard.current);
    document.addEventListener('visibilitychange', hide);
    let id = requestAnimationFrame(() => {
      try {
        api.current = run(mini, canvas.current, map.current, marker.current, set, leave, startCycling, campus.current);
        if (import.meta.env.DEV) window.__walk = api.current;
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
      campus.current?.dispose();
      document.removeEventListener('visibilitychange', hide);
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
    setQuery('');
    setCategory('Highlights');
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
  const extent=mapExtent(shown,term);
  function travel(e) {
    const b = e.currentTarget.getBoundingClientRect();
    if (api.current.travel((extent[0]+extent[2]*(e.clientX-b.left)/b.width)/6183.79,(extent[1]+extent[3]*(e.clientY-b.top)/b.height)/4428.05)) closeMap();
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
    <main className={state.high ? 'walk walk-high' : 'walk'}>
      <canvas
        tabIndex={0}
        className="pu-world"
        ref={canvas}
        aria-label="Explore the University of the Punjab"
      />
      <div className="walk-position" ref={marker} aria-label="Your position">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d="M16 2L29 28 16 23 3 28Z"
            fill="#b32947"
            stroke="white"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!error && (
        <div className="walk-start" role="status">
          Opening Gate 1…
        </div>
      )}
      <div className="walk-zoom" role="group" aria-label="Camera zoom">
        <button
          aria-label="Zoom in"
          title="Zoom in (+)"
          disabled={state.closest}
          onClick={() => api.current?.zoomBy(-1)}
        >
          <Icon name="plus" />
        </button>
        <button
          aria-label="Zoom out"
          title="Zoom out (−)"
          disabled={state.full}
          onClick={() => api.current?.zoomBy(1)}
        >
          <Icon name="minus" />
        </button>
        <button
          aria-label={state.full ? 'Return to player' : 'Show whole campus'}
          title={state.full ? 'Return to player (0)' : 'Show whole campus (0)'}
          onClick={() => act('Digit0')}
        >
          <Icon name={state.full ? 'centre' : 'fit'} />
        </button>
      </div>
      <div className="walk-brand">
        <small>PU · QUAID-E-AZAM CAMPUS</small>
        <strong>{area}</strong>
        <em>
          {ride === 'cycle' ? 'Cycling' : ride ? 'Scooter' : 'Walking'} · {state.speedKmh || 0} km/h
        </em>
      </div>
      <div className="walk-actions">
        <button onClick={leave} title="Back to whole campus (Esc)">
          <Icon name="map" /> Exit
        </button>
        <button aria-pressed={rain} onClick={() => act('KeyR')} title="Toggle rain (R)">
          <Icon name="rain" /> Rain
        </button>
        <button aria-pressed={voices} onClick={() => setVoices(!voices)} aria-label="Campus sounds" title={voices ? 'Mute steps and birds' : 'Play steps and birds'}>
          <Icon name={voices ? 'sound' : 'mute'} />
        </button>
        <button aria-pressed={music} onClick={toggle} aria-label="Music" title={music ? `${SONGS[song][1]} · ${song + 1 < SONGS.length ? 'next tune' : 'music off'}` : 'Calm music'}>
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
        <canvas ref={map} width="608" height="608" />
      </button>
      <div className="walk-dock">
        {stops.map(([name], i) => (
          <button
            key={name}
            onClick={() => api.current?.jump(i)}
            aria-current={
              area.toLowerCase().includes(name.toLowerCase()) || (i === 1 && area === 'Main Cafeteria')
                ? 'location'
                : undefined
            }
          >
            <Icon name={['gate', 'cup', 'office'][i]} />
            {i === 2 ? 'Admin' : i === 1 ? 'Cafeteria' : name}
          </button>
        ))}
      </div>
      {(state.academic || state.dining) && !state.high && (
        <nav className="walk-rooms" aria-label="Explore building">
          {(state.dining ? (room ? [] : ['Dining hall']) : ['Classroom', 'Office']).map((label) => (
            <button
              key={label}
              aria-pressed={state.section === label}
              onClick={() => api.current.visitRoom(label)}
            >
              {label}
            </button>
          ))}
          {room && <button onClick={() => api.current.visitRoom('Outside')}>Outside</button>}
        </nav>
      )}
      {state.scan && !state.high && (
        <div className={'walk-scan walk-scan-' + state.scan} role="status">
          <i aria-hidden="true">
            <b>PU</b>
            <span />
          </i>
          {state.scan === 'ready' ? (
            <button onClick={() => act('KeyE')}>
              Scan student card <kbd>E</kbd>
            </button>
          ) : (
            <strong>{state.scan === 'reading' ? 'Reading card…' : 'Card accepted. Please enter.'}</strong>
          )}
        </div>
      )}
      <div className="walk-controls">
        {state.bridge && <nav><button onClick={()=>api.current.crossBridge()}><Icon name="walk"/>Cross bridge</button></nav>}
        {!room && !state.bridge && (
          <nav aria-label="Travel mode">
            <button aria-pressed={!ride} title="Walk (F)" onClick={() => act('KeyF')}>
              <Icon name="walk" />
              Walk
            </button>
            <button
              aria-pressed={ride === 'cycle'}
              title="Cycle (B)"
              onClick={() => act(ride === 'cycle' ? 'KeyF' : 'KeyB')}
            >
              <Icon name="cycle" />
              Cycle
            </button>
            <button
              aria-pressed={ride === 'scooter'}
              title="Scooter (T)"
              onClick={() => act(ride === 'scooter' ? 'KeyF' : 'KeyT')}
            >
              <Icon name="ride" />
              Scooter
            </button>
          </nav>
        )}
        <div>
          <kbd>WASD</kbd> {ride === 'cycle' ? 'Steer' : 'Move'} &nbsp; <kbd>Shift</kbd>{' '}
          {ride ? 'Faster' : 'Run'} &nbsp; <kbd>V</kbd> Camera
        </div>
        <div>Drag to look · Scroll to zoom · Double-click to move</div>
      </div>
      <button className="walk-more" onClick={openMap}>
        <Icon name="pin" />
        Places
      </button>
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
        Illustrative campus life &amp; interiors · Overture Maps · © OpenStreetMap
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
            <p>{outside ? 'Choose a spot inside the campus.' : 'Tap the map or search for a place. North is up.'}</p>
            <div className="walk-sheet" onClick={travel}>
              <CampusPlan data={mini.data} {...{point,shown,extent}} visit={d=>api.current.visitMapped(d)?closeMap():warn(true)} />

            </div>
            <div className="directory-controls">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search campus"
                aria-label="Search campus"
              />
              <select
                value={category}
                aria-label="Place type"
                onChange={(e) => {
                  setCategory(e.target.value);
                  setQuery('');
                }}
              >
                {['Highlights', ...new Set(directory.map((d) => d.group))].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>
            <nav aria-label="Campus landmarks" className="walk-places">
              {category === 'Highlights' &&
                stops.map(
                  ([name], i) =>
                    i !== 1 &&
                    matches(name) && (
                      <button
                        key={name}
                        onClick={() => {
                          api.current.jump(i);
                          closeMap();
                        }}
                      >
                        {name}
                      </button>
                    ),
                )}
              {category === 'Highlights' &&
                !term && directory.filter(d=>d.bridge===129).map(d=>
                  <button key={d.name} onClick={()=>api.current.visitMapped(d)?closeMap():warn(true)}>{d.name}</button>
                )}
              {category === 'Highlights' &&
                !term && directory.filter(d=>d.featured).map(d=>
                  <button key={d.name} onClick={()=>api.current.visitMapped(d)?closeMap():warn(true)}>{d.name}</button>
                )}
              {category === 'Highlights' &&
                views.map(
                  ([name], i) =>
                    matches(name) &&
                    !shown.some((item) => item.name === name || item.landmark === name) && (
                      <button key={name} onClick={() => (api.current.visit(i) ? closeMap() : warn(true))}>
                        {name}
                      </button>
                    ),
                )}
              {shown.map((d) => (
                <button
                  key={d.group + d.name}
                  onClick={() => (api.current.visitMapped(d) ? closeMap() : warn(true))}
                >
                  {d.name}
                </button>
              ))}
            </nav>
            <small>
              {category === 'Highlights' && !term
                ? '≈ Uncertain location · Search by name or select Routes for bridges.'
                : shown.length + ' mapped places · ≈ Uncertain location'}
            </small>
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
