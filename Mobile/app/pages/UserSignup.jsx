import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, ScrollView } from 'react-native';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { UserDataContext } from '../context/UserContext';
import StorageManager from '../../utils/StorageManager';

const UserSignup = () => {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const { user, setUser } = useContext(UserDataContext);
  const router = useRouter();

  const submitHandler = async () => {
    try {
      const newUser = { fullname: { firstname, lastname }, email, password: pass };
      const response = await axios.post('http://localhost:3000/users/register', newUser);
      if (response.status === 201) {
        const data = response.data;
        setUser(data.user);
        await StorageManager.setItem('token', data.token);
        router.push('/home');
      }
    } catch (e) {
      console.error('Signup error', e.message || e);
      Alert.alert('Signup failed', e.response?.data?.message || 'Please try again');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Image source={require('../../icons/playstore.png')} style={styles.logo} />
      <View>
        <Text style={styles.label}>Enter your Name</Text>
        <TextInput placeholder="First-name" value={firstname} onChangeText={setFirstname} style={styles.input} />
        <TextInput placeholder="Last-name" value={lastname} onChangeText={setLastname} style={styles.input} />

        <Text style={styles.label}>Enter your Email</Text>
        <TextInput placeholder="email@example.com" value={email} onChangeText={setEmail} style={styles.input} keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.label}>Enter Password</Text>
        <TextInput placeholder="Password" value={pass} onChangeText={setPass} style={styles.input} secureTextEntry autoCapitalize="none" />

        <TouchableOpacity style={styles.btn} onPress={submitHandler}>
          <Text style={styles.btnText}>Create Account</Text>
        </TouchableOpacity>

        <Text style={{ textAlign: 'center', marginTop: 12 }}>Already have an Account?.. <Text style={{ color: '#2563eb' }} onPress={() => router.push('/login')}>Login Here</Text></Text>
      </View>

      <View style={{ marginTop: 24 }}>
        <Text style={{ fontSize: 10, color: '#6b7280' }}>By proceeding you accept our Terms & Conditions, you consent to get calls, WhatsApp or SMS, including automated means.</Text>
      </View>
    </ScrollView>
  );
};

export default UserSignup;

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff' },
  logo: { width: 80, height: 80, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  input: { backgroundColor: '#eee', padding: 12, borderRadius: 8, marginBottom: 12 },
  btn: { backgroundColor: '#111', padding: 14, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
});
