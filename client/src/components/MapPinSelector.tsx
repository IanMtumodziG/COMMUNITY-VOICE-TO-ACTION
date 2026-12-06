import { useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { BLANTYRE_CENTER, markerIcon } from "./LocationMap";

interface Props {
  initialLat?: number;
  initialLng?: number;
  onSelect: (lat: number, lng: number) => void;
  onCancel: () => void;
  saving?: boolean;
  height?: string;
}

function ClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPinSelector({ initialLat, initialLng, onSelect, onCancel, saving, height = "320px" }: Props) {
  const [pin, setPin] = useState<[number, number] | null>(
    initialLat != null && initialLng != null ? [initialLat, initialLng] : null
  );

  const center: [number, number] = pin || BLANTYRE_CENTER;

  const handleClick = useCallback((lat: number, lng: number) => {
    setPin([lat, lng]);
  }, []);

  function handleConfirm() {
    if (pin) onSelect(pin[0], pin[1]);
  }

  return (
    <div className="map-pin-selector">
      <div className="map-pin-hint">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>
        Tap or click on the map to place a pin at the issue location
      </div>
      <div style={{ height, borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)" }}>
        <MapContainer
          center={center}
          zoom={pin ? 16 : 14}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onSelect={handleClick} />
          {pin && <Marker position={pin} icon={markerIcon} />}
        </MapContainer>
      </div>
      {pin && (
        <div className="map-pin-coords">
          {pin[0].toFixed(5)}, {pin[1].toFixed(5)}
        </div>
      )}
      <div className="map-pin-actions">
        <button
          type="button"
          className="map-pin-confirm"
          onClick={handleConfirm}
          disabled={!pin || saving}
        >
          {saving ? "Saving..." : "Confirm Location"}
        </button>
        <button
          type="button"
          className="map-pin-cancel"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
