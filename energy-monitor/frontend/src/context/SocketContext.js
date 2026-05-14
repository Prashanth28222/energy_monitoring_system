// src/context/SocketContext.js
import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [liveReading, setLiveReading] = useState(null);
  const [simulationActive, setSimulationActive] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (user) {
      socketRef.current = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        transports: ['websocket', 'polling']
      });

      socketRef.current.on('connect', () => {
        setIsConnected(true);
        socketRef.current.emit('join', user.id);
      });

      socketRef.current.on('disconnect', () => setIsConnected(false));

      socketRef.current.on('live_reading', (data) => {
        setLiveReading(data);
      });

      return () => {
        socketRef.current?.disconnect();
      };
    }
  }, [user]);

  const startSimulation = () => {
    if (socketRef.current && user) {
      socketRef.current.emit('start_simulation', { userId: user.id, role: user.role });
      setSimulationActive(true);
    }
  };

  const stopSimulation = () => {
    if (socketRef.current) {
      socketRef.current.emit('stop_simulation');
      setSimulationActive(false);
      setLiveReading(null);
    }
  };

  const emit = (event, data) => socketRef.current?.emit(event, data);
  const on = (event, handler) => socketRef.current?.on(event, handler);
  const off = (event, handler) => socketRef.current?.off(event, handler);

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      isConnected,
      liveReading,
      simulationActive,
      startSimulation,
      stopSimulation,
      emit, on, off
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
