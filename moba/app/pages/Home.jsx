// Converted to React Native: simplified layout and removed browser-only APIs
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, TouchableOpacity, Alert, StyleSheet, ScrollView } from 'react-native';
import axios from 'axios';
import LocationSearchPanel from '../components/LocationSearchPanel';
import StorageManager from '../../utils/StorageManager';

const Home = () => {
  const [panelOpen, setPanelOpen] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [profile, setProfile] = useState(null);
  const panelRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const token = await StorageManager.getItem('token') || await StorageManager.getItem('authToken');
        if (token) {
          const resp = await axios.get('http://localhost:3000/users/profile', { headers: { Authorization: `Bearer ${token}` } });
          setProfile(resp.data);
        }
      } catch (e) {
        console.warn('Profile fetch failed', e.message || e);
      }
    })();
  }, []);

  const getUserLocation = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { latitude: position.coords.latitude, longitude: position.coords.longitude };
          setUserLocation(loc);
          setPanelOpen(true);
        },
        (err) => {
          console.error('Location error', err);
          Alert.alert('Location error', 'Unable to retrieve your location.');
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
      );
    } else {
      Alert.alert('Unsupported', 'Geolocation not available on this device.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Image source={require('../../icons/evstation.png')} style={styles.logo} />
      </View>

      {profile?.reservation?.status === 'active' && new Date(profile.reservation.expiresAt) > new Date() && (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Active reservation</Text>
          <Text style={styles.bannerText}>You have an active reservation for {profile.reservation.chargerType}.</Text>
          <Text style={styles.bannerText}>Expires at: {new Date(profile.reservation.expiresAt).toLocaleString()}</Text>
        </View>
      )}

      <View style={styles.hero}>
        <View style={styles.card}>
          <Text style={styles.title}>Search a Charging Station</Text>
          <Image source={require('../../icons/location.png')} style={styles.locationImg} />
          <TouchableOpacity style={styles.searchBtn} onPress={getUserLocation}>
            <Text style={styles.searchBtnText}>SEARCH</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footerBox}>
        <Text style={styles.footerText}>trademark registered</Text>
      </View>

      <View style={styles.panel} ref={panelRef}>
        <LocationSearchPanel setPanelOpen={setPanelOpen} setSelect={(location) => console.log('Selected location:', location)} userLocation={userLocation} />
      </View>
    </ScrollView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: { paddingBottom: 40, backgroundColor: '#fff' },
  header: { padding: 12, backgroundColor: '#b91c1c', alignItems: 'flex-start' },
  logo: { width: 64, height: 64, borderRadius: 12 },
  banner: { backgroundColor: '#FEF3C7', borderLeftWidth: 4, borderLeftColor: '#F59E0B', padding: 12, margin: 12, borderRadius: 12 },
  bannerTitle: { fontWeight: '700', color: '#B45309' },
  bannerText: { color: '#92400E', marginTop: 4 },
  hero: { height: 360, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: '#b91c1c', width: '85%', borderRadius: 20, padding: 20, alignItems: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 8 },
  locationImg: { width: 120, height: 120, marginVertical: 8 },
  searchBtn: { backgroundColor: '#fff', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 12, marginTop: 12 },
  searchBtnText: { color: '#000', fontSize: 18, fontWeight: '700' },
  footerBox: { backgroundColor: '#000', padding: 12, alignItems: 'center' },
  footerText: { color: '#fff' },
  panel: { width: '100%', position: 'absolute', bottom: 0 },
});