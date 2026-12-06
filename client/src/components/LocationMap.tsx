import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

const BLANTYRE_CENTER: [number, number] = [-15.7861, 35.0058];

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface Props {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  popupText?: string;
  height?: string;
  zoom?: number;
}

export default function LocationMap({ latitude, longitude, accuracy, popupText, height = "240px", zoom = 15 }: Props) {
  const center: [number, number] = [latitude, longitude];

  return (
    <div className="location-map-wrap" style={{ height, borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)" }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={center} icon={markerIcon}>
          {popupText && <Popup>{popupText}</Popup>}
        </Marker>
      </MapContainer>
      {accuracy != null && (
        <div style={{ fontSize: "11px", color: "var(--muted)", padding: "0.3rem 0.5rem", background: "var(--surface)" }}>
          Accuracy: ±{Math.round(accuracy)}m
        </div>
      )}
    </div>
  );
}

export { BLANTYRE_CENTER, markerIcon };
