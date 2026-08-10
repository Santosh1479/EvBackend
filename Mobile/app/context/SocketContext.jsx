
import React, { createContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import config from '../../config';

export const SocketContext = createContext(null);

const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        const base = (config && config.BASE_URL) ? String(config.BASE_URL).replace(/\/$/, '') : 'http://localhost:3000';
        const s = io(base, { transports: ['websocket'] });

        s.on('connect', () => {
            console.log('Socket connected', s.id);
        });

        s.on('disconnect', (reason) => {
            console.log('Socket disconnected', reason);
        });

        setSocket(s);

        return () => {
            try {
                s.disconnect();
            } catch (e) {}
        };
    }, []);

    return (
        <SocketContext.Provider value={{ socket }}>
            {children}
        </SocketContext.Provider>
    );
};

export default SocketProvider;