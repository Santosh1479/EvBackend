// import React, { useEffect, useRef } from "react";
// import L from "leaflet";
// import "leaflet/dist/leaflet.css";
// import "leaflet-routing-machine";
// import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
// import { useLocation } from "react-router-dom";

// const Page = () => {
//   const mapRef = useRef(null);
//   const markerRef = useRef(null);
//   const location = useLocation();

//   useEffect(() => {
//     const params = new URLSearchParams(location.search);
//     const destinationLat = parseFloat(params.get("latitude"));
//     const destinationLng = parseFloat(params.get("longitude"));

//     console.log(`Destination: ${destinationLat}, ${destinationLng}`);

//     if (!mapRef.current) {
//       mapRef.current = L.map("map").setView([0, 0], 15);

//       L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
//         attribution: "© OpenStreetMap contributors",
//       }).addTo(mapRef.current);
//     }

//     if (navigator.geolocation) {
//       navigator.geolocation.getCurrentPosition(
//         (position) => {
//           const { latitude, longitude } = position.coords;
//           console.log(`User Location: ${latitude}, ${longitude}`);
//           mapRef.current.setView([latitude, longitude], 15);

//           if (markerRef.current) {
//             markerRef.current.setLatLng([latitude, longitude]);
//           } else {
//             markerRef.current = L.marker([latitude, longitude], {
//               draggable: false,
//             }).addTo(mapRef.current);
//           }

//           L.Routing.control({
//             waypoints: [
//               L.latLng(latitude, longitude),
//               L.latLng(destinationLat, destinationLng),
//             ],
//             routeWhileDragging: false,
//           }).addTo(mapRef.current);
//         },
//         (err) => {
//           console.error("Error getting user location:", err);
//         },
//         {
//           enableHighAccuracy: true,
//           maximumAge: 0,
//           timeout: 10000,
//         }
//       );
//     } else {
//       console.error("Geolocation is not supported by this browser.");
//     }
//   }, [location]);

//   return (
//     <div style={{ height: "100vh", width: "100vw" }}>
//       <div id="map" style={{ height: "100%", width: "100%" }}></div>
//     </div>
//   );
// };

// export default Page;

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import { useLocation, useNavigate } from "react-router-dom";

const Page = () => {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const latitude = parseFloat(params.get("latitude"));
    const longitude = parseFloat(params.get("longitude"));
    const destinationLat = parseFloat(params.get("destinationLat"));
    const destinationLng = parseFloat(params.get("destinationLng"));

    console.log(`User Location: ${latitude}, ${longitude}`);
    console.log(`Destination: ${destinationLat}, ${destinationLng}`);

    if (!mapRef.current) {
      mapRef.current = L.map("map").setView([latitude, longitude], 15);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(mapRef.current);
    }

    if (markerRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
    } else {
      markerRef.current = L.marker([latitude, longitude], {
        draggable: false,
      }).addTo(mapRef.current);
    }

    L.Routing.control({
      waypoints: [
        L.latLng(latitude, longitude),
        L.latLng(destinationLat, destinationLng),
      ],
      routeWhileDragging: false,
    }).addTo(mapRef.current);
  }, [location]);

  return (
    <div className="relative" style={{ height: "100vh", width: "100vw" }}>
      <button
        onClick={() => navigate(-1)}
        className="absolute left-4 top-4 z-30 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-slate-900 shadow-md backdrop-blur"
      >
        Back
      </button>
      <div id="map" style={{ height: "100%", width: "100%" }}></div>
    </div>
  );
};

export default Page;