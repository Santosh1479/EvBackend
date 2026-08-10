import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

const Start = () => {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Image source={require('../../icons/playstore.png')} style={styles.logo} />
      <View style={styles.card}>
        <Text style={styles.title}>Get Started</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/Login')}>
          <Text style={styles.btnText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default Start;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', backgroundColor: '#fff', paddingTop: 24 },
  logo: { width: 80, height: 80, marginLeft: 18 },
  card: { backgroundColor: '#fff', padding: 12, paddingBottom: 28 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  btn: { backgroundColor: '#b91c1c', marginTop: 12, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 20, fontWeight: '700' },
});