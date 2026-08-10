import React from 'react';
import { Slot, Stack } from 'expo-router';
import UserContext from './context/UserContext';
import SocketProvider from './context/SocketContext';
import ThemeProvider from './context/ThemeContext';

export default function Layout() {
  return (
    <ThemeProvider>
      <UserContext>
        <SocketProvider>
          <Stack>
            <Slot />
          </Stack>
        </SocketProvider>
      </UserContext>
    </ThemeProvider>
  );
}
