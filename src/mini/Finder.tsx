import { useEffect, useRef, useState } from 'react';
import { destinations, type Destination } from './destinations';
import './finder.css';

export function Finder({ onPick, onClose }: { onPick: (d: Destination) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, set] = useState('');
  const hits = destinations.filter((d) =>
    q
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((word) => (d.name + ' ' + d.aliases).toLowerCase().includes(word)),
  );
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="pu-finder"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section>
        <header>
          <div>
            <small>QUAID-E-AZAM CAMPUS</small>
            <h2>Find a department</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close search">
            ×
          </button>
        </header>
        <input
          autoFocus
          type="search"
          aria-label="Search departments and places"
          placeholder="Try Geography, IBA or Café"
          value={q}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hits.length) onPick(hits[0]);
          }}
        />
        <p>{hits.length} places · Approximate distances from Gate 1</p>
        <div className="pu-results">
          {hits.map((d) => (
            <button type="button" key={d.name} onClick={() => onPick(d)}>
              <span>{d.name}</span>
              <span>{d.metres.toLocaleString('en-US')} m ›</span>
            </button>
          ))}
          {!hits.length && <p>No matching place in this directory. Try a shorter name.</p>}
        </div>
        <footer>Locations and paths are approximate. Check campus signs for entrances.</footer>
      </section>
    </dialog>
  );
}
