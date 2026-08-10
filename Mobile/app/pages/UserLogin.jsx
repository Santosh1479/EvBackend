import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { UserDataContext } from '../context/UserContext';
import StorageManager from '../../utils/StorageManager';

const UserLogin = () => {
  const [email, setEmail] = useState('test@test.com');
  const [pass, setPass] = useState('testpass');
  const { user, setUser } = useContext(UserDataContext);
  const router = useRouter();

  const submitHandler = async () => {
    try {
      const payload = { email, password: pass };
      const resp = await axios.post('http://localhost:3000/users/login', payload);
      if (resp.status === 200) {
        const data = resp.data;
        setUser(data.user);
        await StorageManager.setItem('token', data.token);
        router.push('/home');
      }
    } catch (e) {
      console.error('Login failed', e.message || e);
      Alert.alert('Login failed', e.response?.data?.message || 'Check credentials');
    }
  };

  return (
    <View style={styles.container}>
      <Image source={require('../../icons/playstore.png')} style={styles.logo} />
      <View>
        <Text style={styles.label}>What's your Email</Text>
        <TextInput value={email} onChangeText={setEmail} style={styles.input} keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.label}>Enter Password</Text>
        <TextInput value={pass} onChangeText={setPass} style={styles.input} secureTextEntry autoCapitalize="none" />

        <TouchableOpacity style={styles.btn} onPress={submitHandler}>
          <Text style={styles.btnText}>Login</Text>
        </TouchableOpacity>

        <Text style={{ textAlign: 'center', marginTop: 12 }}>New here?.. <Text style={{ color: '#2563eb' }} onPress={() => router.push('/signup')}>Create new Account</Text></Text>
      </View>
    </View>
  );
};

export default UserLogin;

const styles = StyleSheet.create({
  container: { padding: 20, flex: 1, justifyContent: 'center' },
  logo: { width: 80, height: 80, marginBottom: 24 },
  label: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  input: { backgroundColor: '#eee', padding: 12, borderRadius: 8, marginBottom: 12 },
  btn: { backgroundColor: '#111', padding: 14, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
});
