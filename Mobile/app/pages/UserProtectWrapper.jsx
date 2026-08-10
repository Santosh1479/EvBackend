import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import StorageManager from '../../utils/StorageManager';

const UserProtectWrapper = ({ children }) => {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const token = await StorageManager.getItem('token');
      if (!token) router.replace('/login');
    })();
  }, []);

  return children || null;
};

export default UserProtectWrapper;