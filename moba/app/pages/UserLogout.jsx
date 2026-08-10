import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import axios from 'axios';
import { useRouter } from 'expo-router';
import StorageManager from '../../utils/StorageManager';

const UserLogout = () => {
    const router = useRouter();

    useEffect(() => {
        (async () => {
            try {
                const token = await StorageManager.getItem('token');
                await axios.get('http://localhost:3000/user/logout', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
            } catch (e) {
                console.warn('Logout request failed', e.message || e);
            } finally {
                await StorageManager.removeItem('token');
                router.replace('/login');
            }
        })();
    }, []);

    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" />
            <Text>Logging out…</Text>
        </View>
    );
};

export default UserLogout;