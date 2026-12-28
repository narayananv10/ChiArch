import { useEffect, useRef } from 'react';
import { displayName, RADIUS_M } from '../lib/buildings.js';
import { RATINGS, markerColor } from '../lib/ratings.js';
import BuildingDetails from './BuildingDetails.jsx';

const formatDistance = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

function BuildingItem({ building: b, open, scrollTo, onToggle }) {
  const ref = useRef(null);

  // Bring the card into view when it's opened (from the list or the map)
  useEffect(() => {
    if (open && scrollTo) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [open, scrollTo]);

  const meta = [b.yearBuilt, b.styles[0]?.name, b.type].filter(Boolean).join(' · ');

  return (
    <li ref={ref} className={`card${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="card-head"
        aria-expanded={open}
        aria-controls={`details-${b.key}`}
        onClick={() => onToggle(b.key)}
      >
        <span className={`dot${b.landmarkId && !b.chrsColor ? ' dot-landmark' : ''}`} style={b.landmarkId && !b.chrsColor ? undefined : { background: markerColor(b) }} aria-hidden="true" />
        <span className="card-main">
          <span className="card-title">{displayName(b)}</span>
          {(b.landmarkId || b.nationalRegister) && (
            <span className="badges">
              {b.landmarkId && <span className="badge badge-landmark">Chicago Landmark</span>}
              {b.nationalRegister && (
                <span className="badge">{b.nationalRegister.startsWith('National Historic') ? 'National Historic Landmark' : 'National Register'}</span>
              )}
            </span>
          )}
          {b.name && b.address && <span className="card-sub">{b.address}</span>}
          {meta && <span className="card-meta">{meta}</span>}
        </span>
        <span className="card-distance">{formatDistance(b.distance)}</span>
        <svg className="chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
        </svg>
      </button>
      {open && (
        <div id={`details-${b.key}`} className="card-body">
          <BuildingDetails building={b} />
        </div>
      )}
    </li>
  );
}

function Legend({ buildings }) {
  const present = new Set(buildings.map((b) => b.chrsColor));
  const hasLandmark = buildings.some((b) => b.landmarkId && !b.chrsColor);
  const items = Object.entries(RATINGS).filter(([name]) => present.has(name));
  if (!items.length && !hasLandmark) return null;
  return (
    <details className="legend">
      <summary>Map key</summary>
      <ul>
        {hasLandmark && (
          <li>
            <span className="dot dot-landmark" /> Chicago Landmark
          </li>
        )}
        {items.map(([name, r]) => (
          <li key={name}>
            <span className="dot" style={{ background: r.color }} /> {name}: {r.label}
          </li>
        ))}
      </ul>
      <p className="legend-note">Colors are ratings from the City&apos;s Historic Resources Survey (1983-1995).</p>
    </details>
  );
}

/**
 * @param buildings  all nearby buildings
 * @param shown      buildings after the filter (also what the map shows)
 */
export default function BuildingList({ buildings, shown, notableCount, notableOnly, onFilter, districts, selection, onToggle }) {
  return (
    <section className="results" aria-label="Nearby buildings">
      <div className="results-head">
        <h2>
          {shown.length} {shown.length === 1 ? 'building' : 'buildings'} <span>within {RADIUS_M} m</span>
        </h2>
        <div className="chips" role="group" aria-label="Filter">
          <button type="button" className={`chip${!notableOnly ? ' is-active' : ''}`} onClick={() => onFilter(false)}>
            All {buildings.length}
          </button>
          <button type="button" className={`chip${notableOnly ? ' is-active' : ''}`} onClick={() => onFilter(true)}>
            Notable {notableCount}
          </button>
        </div>
      </div>

      {districts.length > 0 && (
        <p className="districts">
          <strong>Historic districts nearby:</strong> {districts.map((d) => d.name).join(' · ')}
        </p>
      )}

      <Legend buildings={buildings} />

      {shown.length === 0 ? (
        <p className="empty">No {notableOnly ? 'notable ' : ''}historic buildings found within {RADIUS_M} m.</p>
      ) : (
        <ul className="cards">
          {shown.map((b) => (
            <BuildingItem
              key={b.key}
              building={b}
              open={selection?.key === b.key}
              scrollTo={selection?.key === b.key && selection.source !== 'auto'}
              onToggle={(key) => onToggle(key, 'list')}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
