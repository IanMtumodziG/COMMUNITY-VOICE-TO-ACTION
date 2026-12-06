import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { Link } from "react-router-dom";
import type { MapIncident } from "./CommunityMap";

const BLANTYRE_CENTER: [number, number] = [-15.7861, 35.0058];

function createColoredIcon(color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="24" height="36">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z" fill="${color}" stroke="#fff" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="5" fill="#fff"/>
  </svg>`;

  return new L.DivIcon({
    html: svg,
    className: "custom-map-marker",
    iconSize: [24, 36],
    iconAnchor: [12, 36],
    popupAnchor: [0, -36],
  });
}

interface Props {
  incidents: MapIncident[];
  statusColors: Record<string, string>;
}

export default function MapViewContent({ incidents, statusColors }: Props) {
  const bounds = incidents.length > 0
    ? L.latLngBounds(incidents.map((i) => [i.latitude, i.longitude] as [number, number]))
    : undefined;

  return (
    <div className="community-map-container" style={{ height: "520px", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border)" }}>
      <MapContainer
        center={bounds ? bounds.getCenter() : BLANTYRE_CENTER}
        zoom={bounds ? undefined : 13}
        bounds={bounds?.pad(0.1)}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {incidents.map((incident) => (
          <Marker
            key={incident.id}
            position={[incident.latitude, incident.longitude]}
            icon={createColoredIcon(statusColors[incident.response_status] || "#6B7280")}
          >
            <Popup>
              <div style={{ minWidth: "180px", fontFamily: "var(--font)", fontSize: "13px" }}>
                <div style={{ fontWeight: 700, marginBottom: "0.25rem", color: "#0F172A" }}>
                  {incident.reference}
                </div>
                <div style={{ fontWeight: 600, marginBottom: "0.35rem" }}>{incident.title}</div>
                <div style={{ color: "#475569", marginBottom: "0.15rem" }}>
                  {incident.category_name} &middot; {incident.community_name}
                </div>
                <div style={{ color: "#475569", marginBottom: "0.15rem" }}>
                  Status: <strong>{incident.response_status.replace(/_/g, " ")}</strong>
                </div>
                {incident.type === "incident" && (
                  <div style={{ color: "#475569", marginBottom: "0.5rem" }}>
                    {incident.reports_count} linked report{incident.reports_count !== 1 ? "s" : ""}
                  </div>
                )}
                <Link
                  to={incident.type === "report" ? `/review/${incident.id}` : `/review/incidents/${incident.id}`}
                  style={{ color: "#2563EB", fontWeight: 600, textDecoration: "none", fontSize: "12px" }}
                >
                  View Details &rarr;
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
