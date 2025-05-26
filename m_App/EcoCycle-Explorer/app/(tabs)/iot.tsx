import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, onValue, push, off } from 'firebase/database';
import { db } from '@/helpers/firebase';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, API_ENDPOINTS } from '../../config/api';

// Type definitions
interface Device {
  id: string;
  deviceId: string;
  status: string;
  lastSeen: string;
  wifiIP: string;
}

interface Measurement {
  id: string;
  bpm: number;
  timestamp: string;
  userId: string;
  userEmail: string;
  deviceId: string;
  pulseCount: number;
}

interface LastResult {
  bpm: number;
  timestamp: string;
  status: string;
}

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  mobile: string;
  email: string;
  profile_pic: string;
  cover_pic: string | null;
  bio: string | null;
  roleId: number;
  userType: string;
  nationality: string;
  createdAt: string;
}

const ESP32Controller = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<string>('');
  const [lastResult, setLastResult] = useState<LastResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<User | null>(null);

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (userData) {
      loadAvailableDevices();
    }
    return () => {
      // Cleanup listeners when component unmounts
      if (selectedDevice) {
        const statusRef = ref(db, `devices/${selectedDevice}/status`);
        const resultRef = ref(db, `devices/${selectedDevice}/control/lastResult`);
        off(statusRef);
        off(resultRef);
      }
    };
  }, [userData]);

  useEffect(() => {
    if (selectedDevice && userData) {
      listenToDeviceStatus();
      loadUserMeasurements();
    }
  }, [selectedDevice, userData]);

  const fetchUserData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.PROFILE}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data) {
        setUserData(response.data);
        setIsLoggedIn(true);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      Alert.alert('Error', 'Failed to fetch user data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableDevices = () => {
    const devicesRef = ref(db, 'devices');
    onValue(devicesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const deviceList: Device[] = Object.keys(data).map(deviceId => ({
          id: deviceId,
          deviceId: data[deviceId].info?.deviceId || deviceId,
          status: data[deviceId].status?.status || 'unknown',
          lastSeen: data[deviceId].info?.lastSeen || '',
          wifiIP: data[deviceId].info?.wifiIP || 'N/A'
        }));
        setDevices(deviceList);
        
        // Auto-select first available device
        if (deviceList.length > 0 && !selectedDevice) {
          setSelectedDevice(deviceList[0].id);
        }
      }
    });
  };

  const listenToDeviceStatus = () => {
    if (!selectedDevice) return;

    // Listen to device status
    const statusRef = ref(db, `devices/${selectedDevice}/status`);
    onValue(statusRef, (snapshot) => {
      const status = snapshot.val();
      if (status) {
        setDeviceStatus(status.status);
      }
    });

    // Listen to measurement results
    const resultRef = ref(db, `devices/${selectedDevice}/control/lastResult`);
    onValue(resultRef, (snapshot) => {
      const result = snapshot.val();
      if (result && result.status === 'completed') {
        setLastResult(result);
        setIsLoading(false);
        
        // Show result alert
        // Alert.alert(
        //   'Measurement Complete!',
        //   `Your heart rate is ${result.bpm} BPM`,
        //   [{ text: 'OK', onPress: () => loadUserMeasurements() }]
        // );
      }
    });
  };

  const startMeasurement = async () => {
    if (!selectedDevice) {
      Alert.alert('Error', 'Please select a device first');
      return;
    }

    if (!userData) {
      Alert.alert('Error', 'User data not loaded. Please try again.');
      return;
    }

    if (deviceStatus !== 'ready') {
      Alert.alert('Device Not Ready', `Device is currently ${deviceStatus}. Please wait and try again.`);
      return;
    }

    try {
      setIsLoading(true);
      setLastResult(null);

      // Send command to ESP32 using actual user data
      const controlRef = ref(db, `devices/${selectedDevice}/control`);
      await set(controlRef, {
        command: 'start_measurement',
        userId: userData._id,
        userEmail: userData.email,
        requestTime: Date.now()
      });

      Alert.alert(
        'Measurement Started',
        'Please place your finger on the sensor. The measurement will take 10 seconds.',
        [{ text: 'OK' }]
      );

    } catch (error) {
      console.error('Error starting measurement:', error);
      Alert.alert('Error', 'Failed to start measurement. Please try again.');
      setIsLoading(false);
    }
  };

  const stopMeasurement = async () => {
    if (!selectedDevice) return;

    try {
      const controlRef = ref(db, `devices/${selectedDevice}/control/command`);
      await set(controlRef, 'stop_measurement');
      setIsLoading(false);
    } catch (error) {
      console.error('Error stopping measurement:', error);
    }
  };

  const loadUserMeasurements = () => {
    if (!userData) return;

    const userMeasurementsRef = ref(db, `users/${userData._id}/heartRateReadings`);
    onValue(userMeasurementsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const measurementList: Measurement[] = Object.keys(data).map(key => ({
          id: key,
          bpm: data[key].bpm || 0,
          timestamp: data[key].timestamp || '',
          userId: data[key].userId || '',
          userEmail: data[key].userEmail || '',
          deviceId: data[key].deviceId || '',
          pulseCount: data[key].pulseCount || 0
        })).sort((a, b) => parseInt(b.timestamp) - parseInt(a.timestamp)); // Sort by newest first
        
        setMeasurements(measurementList.slice(0, 10)); // Show last 10 measurements
      }
    });
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'ready': return '#4CAF50';
      case 'measuring': return '#FF9800';
      case 'busy': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(parseInt(timestamp) * 1000);
    return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleString();
  };

  // Show loading state while fetching user data
  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading user data...</Text>
      </View>
    );
  }

  // Show error state if user data couldn't be loaded
  if (!userData) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Failed to load user data</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchUserData}>
          <Text style={styles.buttonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Heart Rate Monitor</Text>
      
      {/* User Info */}
      <View style={styles.userCard}>
        <Text style={styles.userName}>
          {userData.firstName} {userData.lastName}
        </Text>
        <Text style={styles.userEmail}>{userData.email}</Text>
        <Text style={styles.userId}>ID: {userData._id}</Text>
        <Text style={styles.userMobile}>Mobile: {userData.mobile}</Text>
        <Text style={styles.userNationality}>Nationality: {userData.nationality}</Text>
      </View>

      {/* Device Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Available Devices</Text>
        {devices.map((device: Device) => (
          <TouchableOpacity
            key={device.id}
            style={[
              styles.deviceCard,
              selectedDevice === device.id && styles.selectedDevice
            ]}
            onPress={() => setSelectedDevice(device.id)}
          >
            <View style={styles.deviceInfo}>
              <Text style={styles.deviceId}>{device.id}</Text>
              <Text style={styles.deviceIP}>IP: {device.wifiIP}</Text>
            </View>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(device.status) }]} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Device Status */}
      {selectedDevice && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Device Status</Text>
          <View style={styles.statusCard}>
            <Text style={styles.statusText}>
              Status: <Text style={{ color: getStatusColor(deviceStatus) }}>{deviceStatus}</Text>
            </Text>
            <Text style={styles.deviceText}>Device: {selectedDevice}</Text>
          </View>
        </View>
      )}

      {/* Control Buttons */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[
            styles.measureButton,
            (deviceStatus !== 'ready' || isLoading) && styles.disabledButton
          ]}
          onPress={startMeasurement}
          disabled={deviceStatus !== 'ready' || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Start Measurement</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
            style={styles.stopButton}
            onPress={stopMeasurement}
          >
            <Text style={styles.buttonText}>Stop Measurement</Text>
          </TouchableOpacity>
      </View>

      {/* Last Result */}
      {lastResult && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Latest Result</Text>
          <View style={styles.resultCard}>
            <Text style={styles.bpmValue}>{lastResult.bpm} BPM</Text>
            <Text style={styles.resultTime}>
              {formatTimestamp(lastResult.timestamp)}
            </Text>
          </View>
        </View>
      )}

      {/* Measurement History */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Measurements</Text>
        {measurements.map((measurement: Measurement) => (
          <View key={measurement.id} style={styles.historyCard}>
            <View style={styles.historyMain}>
              <Text style={styles.historyBpm}>{measurement.bpm} BPM</Text>
              <Text style={styles.historyTime}>
                {formatTimestamp(measurement.timestamp)}
              </Text>
            </View>
            <Text style={styles.historyDevice}>Device: {measurement.deviceId}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 8,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  userCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    elevation: 2,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  userId: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  userMobile: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  userNationality: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  deviceCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },
  selectedDevice: {
    borderColor: '#2196F3',
    borderWidth: 2,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  deviceIP: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    elevation: 2,
  },
  statusText: {
    fontSize: 16,
    color: '#333',
  },
  deviceText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  measureButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  stopButton: {
    backgroundColor: '#F44336',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
  },
  bpmValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  resultTime: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  historyCard: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 1,
  },
  historyMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyBpm: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  historyTime: {
    fontSize: 12,
    color: '#666',
  },
  historyDevice: {
    fontSize: 10,
    color: '#999',
    marginTop: 4,
  },
});

export default ESP32Controller;