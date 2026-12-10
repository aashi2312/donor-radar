import { memo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { URGENCY, JAIPUR } from '../utils.js';

// Free OpenStreetMap tiles (no API key). Dark look is applied with a CSS filter in styles.css
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Custom pulsing pin (no default Leaflet images needed).
const pinIcon = (color, big = false) =>
  L.divIcon({
    className: 'pin-wrap',
    html: `<span class="pin${big ? ' pin-big' : ''}" style="--c:${color}"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

function Recenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView([center.lat, center.lng], zoom ?? map.getZoom());
  }, [center?.lat, center?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// Request pins for the live map
function RequestsMapBase({ requests, center, highlightId, onSelect, height = 520 }) {
  const c = center || JAIPUR;
  return (
    <MapContainer center={[c.lat, c.lng]} zoom={11} style={{ height }} className="map" scrollWheelZoom>
      <TileLayer url={TILES} attribution={ATTRIBUTION} />
      <Recenter center={center} />
      {requests.filter((r) => r.location).map((r) => (
        <Marker
          key={r.id}
          position={[r.location.lat, r.location.lng]}
          icon={pinIcon(URGENCY[r.urgency].color, r.id === highlightId)}
          eventHandlers={{ click: () => onSelect?.(r.id) }}
        >
          <Popup>
            <b>{r.bloodGroup}</b> needed ({r.units} unit{r.units > 1 ? 's' : ''})<br />
            {r.hospital}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

// memo: the 30 s refresh and countdown ticks no longer redraw the map
export const RequestsMap = memo(RequestsMapBase);

// Click-to-choose location (post request, profile)
function ClickCatcher({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

export function LocationPicker({ value, onChange, height = 280 }) {
  const c = value || JAIPUR;
  return (
    <MapContainer center={[c.lat, c.lng]} zoom={value ? 14 : 11} style={{ height }} className="map" scrollWheelZoom>
      <TileLayer url={TILES} attribution={ATTRIBUTION} />
      <Recenter center={value} zoom={14} />
      <ClickCatcher onPick={onChange} />
      {value && <Marker position={[value.lat, value.lng]} icon={pinIcon('#FF3B4E', true)} />}
    </MapContainer>
  );
}

// Hospital with the search radius around it (request detail page)
export function RadiusMap({ center, radiusKm, height = 320 }) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={radiusKm > 15 ? 10 : 11} style={{ height }} className="map" scrollWheelZoom={false}>
      <TileLayer url={TILES} attribution={ATTRIBUTION} />
      <Circle center={[center.lat, center.lng]} radius={radiusKm * 1000} pathOptions={{ color: '#FF3B4E', weight: 1, fillOpacity: 0.08 }} />
      <Marker position={[center.lat, center.lng]} icon={pinIcon('#FF3B4E', true)} />
    </MapContainer>
  );
}
