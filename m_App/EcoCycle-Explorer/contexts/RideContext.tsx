import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import rideTrackingService from '@/services/rideTrackingService';
import sensorDataCollector from '@/utils/sensorDataCollector';
import { useAuth } from './AuthContext';
import { SegmentData, RideData, RideStats } from '@/types/rideTypes';

interface RideContextType {
  currentRide: RideData | null;
  isTracking: boolean;
  rideStats: RideStats;
  startRide: (startLocation: any, destination?: any) => Promise<boolean>;
  stopRide: () => Promise<boolean>;
  getUserRides: (limit?: number, skip?: number) => Promise<any>;
  getRideSegments: (rideId: string) => Promise<any>;
  loading: boolean;
  error: string | null;
}

const RideContext = createContext<RideContextType | undefined>(undefined);

interface RideProviderProps {
  children: ReactNode;
}

export const RideProvider: React.FC<RideProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [currentRide, setCurrentRide] = useState<RideData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Ride statistics
  const [rideStats, setRideStats] = useState<RideStats>({
    segmentCount: 0,
    totalDistance: 0,
    elapsedTime: 0,
    currentSpeed: 0,
    sensorDataCount: 0,
  });

  // Timer for elapsed time
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [timerInterval, setTimerInterval] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Setup sensor callbacks with proper typing
    sensorDataCollector.setOnSegmentCreatedCallback((segmentData: SegmentData) => {
      setRideStats(prev => ({
        ...prev,
        segmentCount: prev.segmentCount + 1,
        totalDistance: prev.totalDistance + segmentData.distance_meters,
      }));
    });

    sensorDataCollector.setOnDataCollectedCallback(() => {
      setRideStats(prev => ({
        ...prev,
        sensorDataCount: prev.sensorDataCount + 1,
      }));
    });

    return () => {
      if (timerInterval) {
        clearInterval(timerInterval);
      }
    };
  }, []);

  const getDeviceId = async (): Promise<string> => {
    try {
      let deviceId = await AsyncStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('deviceId', deviceId);
      }
      return deviceId;
    } catch (error) {
      console.error('Error getting device ID:', error);
      return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  };

  const startRide = async (startLocation: any, destination?: any): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        setError('User not authenticated');
        return false;
      }

      // Get device ID
      const deviceId = await getDeviceId();

      // Create ride in backend
      const ride = await rideTrackingService.startRide(
        user.id,
        deviceId,
        startLocation,
        destination
      );

      setCurrentRide(ride);
      setIsTracking(true);

      // Set up sensor data collector
      sensorDataCollector.setUserId(user.id);
      sensorDataCollector.setDeviceId(deviceId);
      sensorDataCollector.setCurrentRideId(ride._id);

      // Start sensor collection
      sensorDataCollector.startCollection();

      // Start timer
      const now = new Date();
      setStartTime(now);
      const interval = setInterval(() => {
        setRideStats(prev => ({
          ...prev,
          elapsedTime: Math.floor((Date.now() - now.getTime()) / 1000),
        }));
      }, 1000);
      setTimerInterval(interval);

      // Reset stats
      setRideStats({
        segmentCount: 0,
        totalDistance: 0,
        elapsedTime: 0,
        currentSpeed: 0,
        sensorDataCount: 0,
      });

      console.log('Ride started successfully:', ride._id);
      return true;
    } catch (err: any) {
      console.error('Error starting ride:', err);
      setError(err.message || 'Failed to start ride');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const stopRide = async (): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      if (!currentRide) {
        setError('No active ride to stop');
        return false;
      }

      // Stop sensor collection
      const collectionSummary = sensorDataCollector.stopCollection();
      console.log('Collection summary:', collectionSummary);

      // Complete ride in backend
      await rideTrackingService.completeRide();

      // Clear timer
      if (timerInterval) {
        clearInterval(timerInterval);
        setTimerInterval(null);
      }

      setIsTracking(false);
      setStartTime(null);

      console.log('Ride stopped successfully');
      return true;
    } catch (err: any) {
      console.error('Error stopping ride:', err);
      setError(err.message || 'Failed to stop ride');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getUserRides = async (limit: number = 20, skip: number = 0) => {
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        setError('User not authenticated');
        return null;
      }

      const rides = await rideTrackingService.getUserRides(user.id, limit, skip);
      return rides;
    } catch (err: any) {
      console.error('Error fetching user rides:', err);
      setError(err.message || 'Failed to fetch rides');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getRideSegments = async (rideId: string) => {
    try {
      setLoading(true);
      setError(null);

      const segments = await rideTrackingService.getRideSegments(rideId);
      return segments;
    } catch (err: any) {
      console.error('Error fetching ride segments:', err);
      setError(err.message || 'Failed to fetch segments');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateCurrentSpeed = (speed: number) => {
    setRideStats(prev => ({
      ...prev,
      currentSpeed: speed,
    }));
  };

  const value: RideContextType = {
    currentRide,
    isTracking,
    rideStats,
    startRide,
    stopRide,
    getUserRides,
    getRideSegments,
    loading,
    error,
  };

  return (
    <RideContext.Provider value={value}>
      {children}
    </RideContext.Provider>
  );
};

export const useRide = (): RideContextType => {
  const context = useContext(RideContext);
  if (context === undefined) {
    throw new Error('useRide must be used within a RideProvider');
  }
  return context;
};