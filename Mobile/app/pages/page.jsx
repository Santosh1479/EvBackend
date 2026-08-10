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

import React, { useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useRouter, useSearchParams } from 'expo-router';

const { width, height } = Dimensions.get('window');

// Simple routing map: shows origin/destination markers and a straight polyline.
const Page = () => {
  const router = useRouter();
  const params = useSearchParams();

  const latitude = parseFloat(params.latitude) || 0;
  const longitude = parseFloat(params.longitude) || 0;
  const destinationLat = parseFloat(params.destinationLat) || 0;
  const destinationLng = parseFloat(params.destinationLng) || 0;

  const mapRef = useRef(null);

  useEffect(() => {
    if (mapRef.current && latitude && destinationLat) {
      const coords = [ { latitude, longitude }, { latitude: destinationLat, longitude: destinationLng } ];
      mapRef.current.fitToCoordinates(coords, { edgePadding: { top: 80, right: 40, bottom: 80, left: 40 }, animated: true });
    }
  }, [latitude, longitude, destinationLat, destinationLng]);

  const routeCoords = [
    { latitude, longitude },
    { latitude: destinationLat, longitude: destinationLng }
  ];

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{ latitude: latitude || 21.1458, longitude: longitude || 79.0882, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      >
        {latitude !== 0 && longitude !== 0 && (
          <Marker coordinate={{ latitude, longitude }} title="Origin" />
        )}
        {destinationLat !== 0 && destinationLng !== 0 && (
          <Marker coordinate={{ latitude: destinationLat, longitude: destinationLng }} title="Destination" pinColor="blue" />
        )}
        {latitude !== 0 && destinationLat !== 0 && (
          <Polyline coordinates={routeCoords} strokeColor="#2563eb" strokeWidth={4} />
        )}
      </MapView>
    </View>
  );
};

export default Page;

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { position: 'absolute', top: 40, left: 16, zIndex: 20, backgroundColor: '#fff', padding: 8, borderRadius: 20 },
  backText: { color: '#111' },
  map: { width: width, height: height },
});