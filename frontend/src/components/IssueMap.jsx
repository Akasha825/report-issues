// src/components/IssueMap.jsx
import React from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// small helper to recenter the map when props change
function Recenter({ lat, lon }) {
  const map = useMap();
  if (lat && lon) {
    map.setView([lat, lon], map.getZoom());
  }
  return null;
}

const markerIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
  iconSize: [36, 36],
});

export default function IssueMap({ lat = 12.964423, lon = 77.749324 }) {
  return (
    <div className="issue-map-wrapper">
      <MapContainer center={[lat, lon]} zoom={15} style={{ height: "100%", width: "100%" }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Recenter lat={lat} lon={lon} />
        <Marker position={[lat, lon]} icon={markerIcon}>
          <Popup>Selected location</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
