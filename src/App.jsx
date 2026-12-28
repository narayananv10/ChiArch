import { useEffect, useMemo, useState } from 'react';
import './App.css';
import { getNearby, preload } from './lib/buildings.js';
import { isNotable } from './lib/ratings.js';
import SearchBar from './components/SearchBar.jsx';
import ResultsMap from './components/ResultsMap.jsx';
import BuildingList from './components/BuildingList.jsx';

const EXAMPLES = ['Michigan & Van Buren', 'Milwaukee & Damen', 'Broadway & Lawrence', 'Clark & Division'];

async function geocode(q) {
  const res = await fetch('/api/geocode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q }),
  });
  const data = await res.json().catch(() => null);
  if (res.ok && Number.isFinite(data?.lat) && Number.isFinite(data?.lng)) return data;
  if (res.status === 404) throw new Error(`Couldn't find "${q}" in Chicago. Try cross streets like "Milwaukee & Damen".`);
  if (res.status === 429) throw new Error('Too many searches in a short time. Wait a minute and try again.');
  throw new Error('Location search is unavailable right now.');
}

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission was denied. Enable it in your browser settings, or type cross streets instead.'
              : `Couldn't get your location (${err.message}).`
          )
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  });
}

export default function App() {
  const [query, setQuery] = useState('');
  const [center, setCenter] = useState(null);
  const [results, setResults] = useState(null); // { buildings, districts, generated }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selection, setSelection] = useState(null); // { key, source: 'list' | 'map' }
  const [notableOnly, setNotableOnly] = useState(false);

  useEffect(preload, []);

  const buildings = useMemo(() => results?.buildings ?? [], [results]);
  const notableCount = useMemo(() => buildings.filter(isNotable).length, [buildings]);
  const shown = notableOnly ? buildings.filter(isNotable) : buildings;

  const run = async (locate) => {
    setLoading(true);
    setError(null);
    setSelection(null);
    try {
      const coords = await locate();
      setCenter(coords);
      setResults(await getNearby(coords.lat, coords.lng));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const search = (q = query) => {
    const text = q.trim();
    if (text) run(() => geocode(text));
  };

  // Tap a card (or marker) to open it; tap the open card again to close it
  const toggle = (key, source) => setSelection((cur) => (cur?.key === key && source === 'list' ? null : { key, source }));

  const selectFromMap = (key, source) => {
    if (notableOnly && !shown.some((b) => b.key === key)) setNotableOnly(false);
    toggle(key, source);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ✶
          </span>
          <div>
            <h1>Chicago Architecture Explorer</h1>
            <p>Historic buildings around you, from City of Chicago records</p>
          </div>
        </div>
      </header>

      <main className="layout">
        <div className="area-search">
          <SearchBar value={query} onChange={setQuery} onSubmit={() => search()} onLocate={() => run(getPosition)} loading={loading} />
          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}
        </div>

        <div className="area-map">
          <ResultsMap center={center} buildings={shown} selectedKey={selection?.key} onSelect={selectFromMap} />
        </div>

        <div className="area-list">
          {results ? (
            <BuildingList
              buildings={buildings}
              shown={shown}
              notableCount={notableCount}
              notableOnly={notableOnly}
              onFilter={setNotableOnly}
              districts={results.districts}
              selection={selection}
              onToggle={toggle}
            />
          ) : (
            <section className="intro">
              <h2>Walking around Chicago?</h2>
              <p>
                Tap <strong>Use my location</strong> or enter the nearest cross streets to see every historic building within a few
                blocks: when it was built, who designed it, and its architectural style.
              </p>
              <p className="intro-label">Try one:</p>
              <div className="chips">
                {EXAMPLES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setQuery(q);
                      search(q);
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="footer">
        Data: City of Chicago (Landmarks, Historic Resources Survey, National Register listings, Building Footprints)
        {results?.generated && `, prepared ${results.generated}`}. Map data © OpenStreetMap contributors.
      </footer>
    </div>
  );
}
