import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import axios from 'axios';
import { useRouter, useSearchParams } from 'expo-router';
import StorageManager from '../../utils/StorageManager';

const StationDetails = () => {
  const router = useRouter();
  const params = useSearchParams();
  const stationId = params.stationId;
  const originLat = params.originLat;
  const originLng = params.originLng;

  const [station, setStation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [origin, setOrigin] = useState(originLat && originLng ? { latitude: parseFloat(originLat), longitude: parseFloat(originLng) } : null);
  const [selectedCharger, setSelectedCharger] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [reservationMessage, setReservationMessage] = useState(null);
  const [activeReservation, setActiveReservation] = useState(null);

  useEffect(() => {
    const fetchStation = async () => {
      try {
        const token = await StorageManager.getItem('token');
        const { data } = await axios.get(`http://localhost:3000/maps/get-station/${stationId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        setStation(data);
      } catch (e) {
        console.error('Station fetch error', e.message || e);
        setError('Unable to load station details.');
      } finally {
        setLoading(false);
      }
    };

    if (stationId) fetchStation();
  }, [stationId]);

  const handleReserve = async () => {
    if (!selectedCharger) return setReservationMessage('Select a charger type');
    setReservationLoading(true);
    setReservationMessage(null);
    try {
      const token = await StorageManager.getItem('token');
      const payload = { stationId, chargerType: selectedCharger };
      const { data } = await axios.post('http://localhost:3000/reservation/reserve', payload, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      setActiveReservation(data.reservation || null);
      setReservationMessage(data.message || 'Reserved');
      // Update local station counts optimistically
      setStation((s) => s ? ({
        ...s,
        portsAvailable: Math.max(0, (s.portsAvailable || 0) - 1),
        portTypes: s.portTypes ? ({
          ...s.portTypes,
          [selectedCharger]: { ...(s.portTypes[selectedCharger] || {}), available: Math.max(0, ((s.portTypes[selectedCharger]?.available) || 1) - 1) }
        }) : s.portTypes
      }) : s);
    } catch (e) {
      console.error('Reserve error', e.message || e);
      setReservationMessage(e.response?.data?.message || 'Reservation failed');
    } finally {
      setReservationLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!activeReservation) return setReservationMessage('No active reservation');
    setReservationLoading(true);
    try {
      const token = await StorageManager.getItem('token');
      const { data } = await axios.post('http://localhost:3000/reservation/cancel', { reservationId: activeReservation.reservationId || activeReservation._id }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      setReservationMessage(data.message || 'Cancelled');
      setActiveReservation(null);
    } catch (e) {
      console.error('Cancel error', e.message || e);
      setReservationMessage(e.response?.data?.message || 'Cancel failed');
    } finally {
      setReservationLoading(false);
    }
  };

  if (loading) return <View style={{ padding: 16 }}><ActivityIndicator size="large" /></View>;
  if (error) return <View style={{ padding: 16 }}><Text style={{ color: 'red' }}>{error}</Text></View>;
  if (!station) return <View style={{ padding: 16 }}><Text>No station found.</Text></View>;

  const portTypes = station.portTypes || {};

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {activeReservation && (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Active Reservation</Text>
          <Text>Charger: {activeReservation.chargerType} - Port #{activeReservation.portNumber}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.stationTitle}>{station.name}</Text>
        {station.address ? <Text style={styles.sub}>{station.address}</Text> : null}
        <Text style={styles.meta}>Available ports: {station.portsAvailable ?? 0}</Text>

        <View style={{ marginTop: 12 }}>
          {Object.keys(portTypes).length === 0 && <Text>No port data.</Text>}
          {Object.keys(portTypes).map((key) => (
            <TouchableOpacity key={key} style={styles.portRow} onPress={() => { setSelectedCharger(key); setShowModal(true); setReservationMessage(null); }}>
              <View>
                <Text style={{ fontWeight: '700' }}>{key}</Text>
                <Text>Available: {portTypes[key].available ?? 0} • Total: {portTypes[key].total ?? 0}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text>Back</Text>
          </TouchableOpacity>
          {origin && (
            <TouchableOpacity style={styles.routeBtn} onPress={() => router.push(`/page?latitude=${origin.latitude}&longitude=${origin.longitude}&destinationLat=${station.latitude}&destinationLng=${station.longitude}`)}>
              <Text style={{ color: '#fff' }}>Show route</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {showModal && (
        <View style={styles.modal}>
          <Text style={{ fontWeight: '700', fontSize: 16 }}>{selectedCharger}</Text>
          <Text style={{ marginVertical: 8 }}>{reservationMessage}</Text>
          <TouchableOpacity style={styles.confirmBtn} onPress={handleReserve} disabled={reservationLoading}><Text style={{ color: '#fff' }}>{reservationLoading ? 'Reserving…' : 'Confirm Reserve'}</Text></TouchableOpacity>
          <TouchableOpacity style={styles.closeBtn} onPress={() => { setShowModal(false); setSelectedCharger(null); }}><Text>Close</Text></TouchableOpacity>
          {activeReservation && <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}><Text style={{ color: '#fff' }}>Cancel Reservation</Text></TouchableOpacity>}
        </View>
      )}
    </ScrollView>
  );
};

export default StationDetails;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, elevation: 2 },
  stationTitle: { fontSize: 22, fontWeight: '800' },
  sub: { color: '#6b7280' },
  meta: { marginTop: 8, color: '#374151' },
  portRow: { padding: 12, borderRadius: 10, backgroundColor: '#fff', marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  backBtn: { padding: 10, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db' },
  routeBtn: { padding: 10, borderRadius: 8, backgroundColor: '#b91c1c' },
  banner: { padding: 12, backgroundColor: '#fef3c7', borderRadius: 10, marginBottom: 12 },
  bannerTitle: { fontWeight: '800', color: '#92400e' },
  modal: { position: 'absolute', left: 20, right: 20, bottom: 40, backgroundColor: '#fff', padding: 16, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.08, elevation: 6 },
  confirmBtn: { marginTop: 8, backgroundColor: '#2563eb', padding: 12, borderRadius: 10, alignItems: 'center' },
  closeBtn: { marginTop: 8, padding: 12, alignItems: 'center' },
  cancelBtn: { marginTop: 8, backgroundColor: '#ef4444', padding: 12, borderRadius: 10, alignItems: 'center' },
});
