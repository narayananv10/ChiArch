import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { displayName } from '../lib/buildings.js';
import { markerColor } from '../lib/ratings.js';

const CHICAGO = { lat: 41.8819, lng: -87.6278 };

/** Canvas markers can't use CSS variables, so follow the color scheme in JS. */
function useDarkMode() {
  const query = '(prefers-color-scheme: dark)';
  const [dark, setDark] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const onChange = (e) => setDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return dark;
}

function FollowCenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView([center.lat, center.lng], Math.max(map.getZoom(), 16));
  }, [center, map]);
  return null;
}

/** Pan to a building picked from the list, if it's off screen. */
function FollowSelection({ selected }) {
  const map = useMap();
  useEffect(() => {
    if (selected && !map.getBounds().pad(-0.1).contains([selected.lat, selected.lng])) {
      map.panTo([selected.lat, selected.lng]);
    }
  }, [selected, map]);
  return null;
}

export default function ResultsMap({ center, buildings, selectedKey, onSelect }) {
  const dark = useDarkMode();
  const ring = dark ? '#e2e8f0' : '#1e293b'; // outline that marks a Chicago Landmark
  const selected = buildings.find((b) => b.key === selectedKey) ?? null;
  // Draw the selected marker last so it sits on top
  const ordered = selected ? [...buildings.filter((b) => b !== selected), selected] : buildings;

  return (
    <MapContainer
      center={[(center ?? CHICAGO).lat, (center ?? CHICAGO).lng]}
      zoom={center ? 16 : 12}
      preferCanvas
      className="map"
      attributionControl
    >
      <FollowCenter center={center} />
      <FollowSelection selected={selected} />
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      {ordered.map((b) => {
        const isSelected = b.key === selectedKey;
        return (
          <CircleMarker
            key={b.key}
            center={[b.lat, b.lng]}
            radius={isSelected ? 11 : b.landmarkId ? 8 : 6}
            pathOptions={{
              color: isSelected ? '#ffffff' : b.landmarkId ? ring : dark ? '#0f1115' : '#ffffff',
              weight: isSelected ? 3 : b.landmarkId ? 2.5 : 1.5,
              fillColor: markerColor(b, dark),
              fillOpacity: 0.95,
            }}
            eventHandlers={{ click: () => onSelect(b.key, 'map') }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {displayName(b)}
            </Tooltip>
          </CircleMarker>
        );
      })}
      {center && (
        <CircleMarker
          center={[center.lat, center.lng]}
          radius={8}
          interactive={false}
          pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }}
        />
      )}
    </MapContainer>
  );
}
