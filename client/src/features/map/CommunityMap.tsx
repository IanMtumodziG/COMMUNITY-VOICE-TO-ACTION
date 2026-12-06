import { useState, useEffect, lazy, Suspense } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import "../../map.css";

const MapView = lazy(() => import("./MapViewContent"));

interface MapIncident {
  id: number;
  type: "incident" | "report";
  reference: string;
  title: string;
  category_name: string;
  community_name: string;
  status: string;
  response_status: string;
  latitude: number;
  longitude: number;
  reports_count: number;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  open: "#2563EB",
  acknowledged: "#0369A1",
  assigned: "#7C3AED",
  under_investigation: "#D97706",
  planning: "#D97706",
  in_progress: "#059669",
  resolved: "#16A34A",
  closed: "#6B7280",
};

export default function CommunityMap() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<MapIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api
      .get<MapIncident[]>("/map/incidents")
      .then(setIncidents)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === "all"
    ? incidents
    : incidents.filter((i) => i.status === filter || i.response_status === filter);

  const statuses = [...new Set(incidents.map((i) => i.response_status))];

  return (
    <div className="community-map-page">
      <div className="community-map-header">
        <div>
          <h1 className="page-title">Community Issues Map</h1>
          <p className="page-subtitle">
            {user?.role === "resident"
              ? "See reported water-service issues in your community."
              : "Geographic view of all incidents with reported locations."}
          </p>
        </div>
        <div className="community-map-stats">
          <span className="community-map-count">{incidents.length} incidents with locations</span>
        </div>
      </div>

      <div className="community-map-filters">
        <button
          className={`map-filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All ({incidents.length})
        </button>
        {statuses.map((s) => (
          <button
            key={s}
            className={`map-filter-btn ${filter === s ? "active" : ""}`}
            onClick={() => setFilter(s)}
          >
            <span
              className="map-filter-dot"
              style={{ background: STATUS_COLORS[s] || "#6B7280" }}
            />
            {s.replace(/_/g, " ")} ({incidents.filter((i) => i.response_status === s).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: "2rem", textAlign: "center", color: "var(--muted)", fontSize: "13px" }}>
          Loading map data...
        </div>
      ) : incidents.length === 0 ? (
        <div style={{ padding: "2rem", textAlign: "center", color: "var(--muted)", fontSize: "13px" }}>
          No incidents with location data yet. Locations are added when residents attach GPS or map pin coordinates to their reports.
        </div>
      ) : (
        <Suspense fallback={<div style={{ padding: "2rem", textAlign: "center", color: "var(--muted)" }}>Loading map...</div>}>
          <MapView incidents={filtered} statusColors={STATUS_COLORS} />
        </Suspense>
      )}
    </div>
  );
}

export type { MapIncident };
