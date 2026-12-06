import { useState, lazy, Suspense } from "react";
import type { ReportLocation } from "../../types";
import "../../map.css";

const LocationMap = lazy(() => import("../../components/LocationMap"));
const MapPinSelector = lazy(() => import("../../components/MapPinSelector"));

type GpsState = "idle" | "requesting" | "capturing" | "captured" | "denied" | "unavailable" | "timeout";

function IconMapPin() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>;
}
function IconCrosshair() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="22" y1="12" x2="18" y2="12" /><line x1="6" y1="12" x2="2" y2="12" /><line x1="12" y1="6" x2="12" y2="2" /><line x1="12" y1="22" x2="12" y2="18" /></svg>;
}
function IconMap() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3Z" /><path d="M9 4v13" /><path d="M15 7v13" /></svg>;
}
function IconX() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
}
function IconCheck() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>;
}

const STATE_MESSAGES: Record<GpsState, string> = {
  idle: "No location added",
  requesting: "Requesting permission...",
  capturing: "Capturing location...",
  captured: "Location captured",
  denied: "Location permission denied",
  unavailable: "Location unavailable on this device",
  timeout: "Location request timed out",
};

interface Props {
  location: ReportLocation | null;
  onSave: (lat: number, lng: number, accuracy: number | null, source: "gps" | "map_pin") => Promise<void>;
  onRemove: () => Promise<void>;
  saving: boolean;
}

export default function LocationCapture({ location, onSave, onRemove, saving }: Props) {
  const [gpsState, setGpsState] = useState<GpsState>(location ? "captured" : "idle");
  const [pendingCoords, setPendingCoords] = useState<{ lat: number; lng: number; accuracy: number | null } | null>(null);
  const [showMapPicker, setShowMapPicker] = useState(false);

  const displayCoords = location
    ? { lat: location.latitude, lng: location.longitude, accuracy: location.accuracy_metres }
    : pendingCoords;

  const hasLocation = location !== null || (gpsState === "captured" && pendingCoords !== null);
  const isError = gpsState === "denied" || gpsState === "unavailable" || gpsState === "timeout";
  const isWorking = gpsState === "requesting" || gpsState === "capturing";

  function captureGps() {
    if (!navigator.geolocation) {
      setGpsState("unavailable");
      return;
    }

    setGpsState("requesting");
    setShowMapPicker(false);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsState("captured");
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy || null,
        };
        setPendingCoords(coords);
        onSave(coords.lat, coords.lng, coords.accuracy, "gps");
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGpsState("denied");
        } else if (error.code === error.TIMEOUT) {
          setGpsState("timeout");
        } else {
          setGpsState("unavailable");
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );

    setTimeout(() => setGpsState((s) => (s === "requesting" ? "capturing" : s)), 500);
  }

  function handleMapPinSelect(lat: number, lng: number) {
    setGpsState("captured");
    setPendingCoords({ lat, lng, accuracy: null });
    setShowMapPicker(false);
    onSave(lat, lng, null, "map_pin");
  }

  function handleRemove() {
    setPendingCoords(null);
    setGpsState("idle");
    setShowMapPicker(false);
    onRemove();
  }

  return (
    <div className="loc-section">
      <div className="loc-header">
        <div className="loc-header-icon"><IconMapPin /></div>
        <div>
          <h3 className="loc-title">Location</h3>
          <p className="loc-hint">Optional — helps locate the issue more precisely</p>
        </div>
      </div>

      <div className={`loc-status ${isError ? "error" : ""} ${hasLocation ? "success" : ""}`}>
        {hasLocation && <IconCheck />}
        <span>{STATE_MESSAGES[gpsState]}</span>
        {hasLocation && displayCoords && (
          <span className="loc-coords">
            {displayCoords.lat.toFixed(5)}, {displayCoords.lng.toFixed(5)}
            {displayCoords.accuracy != null ? ` (±${Math.round(displayCoords.accuracy)}m)` : ""}
          </span>
        )}
      </div>

      <div className="loc-actions">
        {!hasLocation && !showMapPicker && (
          <>
            <button
              type="button"
              className="loc-btn-gps"
              onClick={captureGps}
              disabled={isWorking || saving}
            >
              <IconCrosshair />
              {isWorking ? "Locating..." : "Use My Current Location"}
            </button>
            <button
              type="button"
              className="loc-btn-map"
              onClick={() => setShowMapPicker(true)}
              disabled={saving}
            >
              <IconMap />
              Pick on Map
            </button>
          </>
        )}

        {hasLocation && !showMapPicker && (
          <>
            <button
              type="button"
              className="loc-btn-recapture"
              onClick={captureGps}
              disabled={isWorking || saving}
            >
              <IconCrosshair /> Recapture GPS
            </button>
            <button
              type="button"
              className="loc-btn-map"
              onClick={() => setShowMapPicker(true)}
              disabled={saving}
            >
              <IconMap /> Move Pin
            </button>
            <button
              type="button"
              className="loc-btn-remove"
              onClick={handleRemove}
              disabled={saving}
            >
              <IconX /> Remove
            </button>
          </>
        )}
      </div>

      {isError && !showMapPicker && (
        <p className="loc-error-hint">
          {gpsState === "denied"
            ? "GPS denied — try picking a location on the map instead, or submit using the landmark above."
            : "GPS not available — try picking a location on the map instead."}
        </p>
      )}

      {showMapPicker && (
        <Suspense fallback={<div style={{ padding: "1rem", fontSize: "13px", color: "var(--muted)" }}>Loading map...</div>}>
          <MapPinSelector
            initialLat={displayCoords?.lat}
            initialLng={displayCoords?.lng}
            onSelect={handleMapPinSelect}
            onCancel={() => setShowMapPicker(false)}
            saving={saving}
          />
        </Suspense>
      )}

      {hasLocation && !showMapPicker && displayCoords && (
        <div className="loc-map-display">
          <Suspense fallback={<div style={{ padding: "1rem", fontSize: "13px", color: "var(--muted)" }}>Loading map...</div>}>
            <LocationMap
              latitude={displayCoords.lat}
              longitude={displayCoords.lng}
              accuracy={displayCoords.accuracy}
              popupText="Reported issue location"
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
