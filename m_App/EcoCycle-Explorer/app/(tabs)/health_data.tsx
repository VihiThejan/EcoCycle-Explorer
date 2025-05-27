import React, { useState, useEffect, useRef  } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Linking,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, onValue, push, off, query, orderByKey, limitToLast, update } from 'firebase/database';
import { db } from '@/helpers/firebase';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, API_ENDPOINTS } from '../../config/api';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
//import { styles } from './HealthMonitorStyles';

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

const HealthMonitor = () => {
  const router = useRouter();
  const windowWidth = Dimensions.get('window').width;
  const EMERGENCY_NUMBER = '1990';

  // ESP32 Controller States
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<string>('');
  const [lastResult, setLastResult] = useState<LastResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [userData, setUserData] = useState<User | null>(null);

  // Fitness Tracker States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [liveHealthData, setLiveHealthData] = useState<any>([]);
  const [liveHealthStatus, setLiveHealthStatus] = useState<any>([]);
  const [timeframe, setTimeframe] = useState('day');
  const [abnormalDetected, setAbnormalDetected] = useState(false);
  const [abnormalType, setAbnormalType] = useState('');
  const hasMarkedAbnormal = useRef(false);

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (userData) {
      loadAvailableDevices();
      setupLiveDataListeners();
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

  useEffect(() => {
    if (measurements.length > 0) {
      checkForAbnormalHeartRate();
    }
  }, [measurements]);

  useEffect(() => {
    if (abnormalDetected && !hasMarkedAbnormal.current) {
      markMeasurementAsAbnormal(); 
      hasMarkedAbnormal.current = true;
    }
  
    if (!abnormalDetected) {
      hasMarkedAbnormal.current = false; 
    }
  }, [abnormalDetected]);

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
        
        if (deviceList.length > 0 && !selectedDevice) {
          setSelectedDevice(deviceList[0].id);
        }
      }
    });
  };

  const setupLiveDataListeners = () => {
    // Live heart rate data listener
    const heartRateRef = query(ref(db, '/users/U000003/heartRateReadings'), orderByKey(), limitToLast(1));
    const unsubscribeHeartRate = onValue(heartRateRef, (snapshot) => {
      if (snapshot.exists()) {
        const latestData = Object.values(snapshot.val())[0];
        setLiveHealthData(latestData);
      } else {
        setLiveHealthData('No data available');
      }
    });

    // Live status listener
    const statusRef = ref(db, '/users/U000003/status');
    const unsubscribeStatus = onValue(statusRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = Object.values(snapshot.val());
        setLiveHealthStatus(data);
      } else {
        setLiveHealthStatus('No data available');
      }
    });

    return () => {
      unsubscribeHeartRate();
      unsubscribeStatus();
    };
  };

  const listenToDeviceStatus = () => {
    if (!selectedDevice) return;

    const statusRef = ref(db, `devices/${selectedDevice}/status`);
    onValue(statusRef, (snapshot) => {
      const status = snapshot.val();
      if (status) {
        setDeviceStatus(status.status);
      }
    });

    const resultRef = ref(db, `devices/${selectedDevice}/control/lastResult`);
    onValue(resultRef, (snapshot) => {
      const result = snapshot.val();
      if (result && result.status === 'completed') {
        setLastResult(result);
        setIsLoading(false);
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
        })).sort((a, b) => parseInt(b.timestamp) - parseInt(a.timestamp));
        
        setMeasurements(measurementList);
      }
    });
  };

  const markMeasurementAsAbnormal = async() => {
    if (!userData) return;
  
    const controlRef = ref(db, `devices/${selectedDevice}/signal`);
    await set(controlRef, {
      abnormal: true,
    });

    setIsLoading(false);
  };

  const checkForAbnormalHeartRate = () => {
    const validReadings = measurements.filter(item => 
      item.bpm > 30 && item.bpm < 220 && isFinite(item.bpm)
    );

    if (validReadings.length < 2) return;

    const sortedReadings = [...validReadings].sort((a, b) => 
      parseInt(a.timestamp) - parseInt(b.timestamp)
    );

    const highHeartRate = sortedReadings.some(reading => reading.bpm > 180);
    const lowHeartRate = sortedReadings.some(reading => reading.bpm < 40);
    
    let suddenChange = false;
    for (let i = 1; i < sortedReadings.length; i++) {
      const change = Math.abs(sortedReadings[i].bpm - sortedReadings[i-1].bpm);
      if (change > 40) {
        suddenChange = true;
        break;
      }
    }

    let sustainedHighHR = false;
    let highHRCount = 0;
    for (let i = 0; i < sortedReadings.length; i++) {
      if (sortedReadings[i].bpm > 150) {
        highHRCount++;
        if (highHRCount >= 3) {
          sustainedHighHR = true;
          break;
        }
      } else {
        highHRCount = 0;
      }
    }
    
    if (highHeartRate) {
      setAbnormalDetected(true);
      setAbnormalType('High heart rate detected (>180 BPM)');
    } else if (lowHeartRate) {
      setAbnormalDetected(true);
      setAbnormalType('Low heart rate detected (<40 BPM)');
    } else if (suddenChange) {
      setAbnormalDetected(true);
      setAbnormalType('Sudden heart rate change detected');
    } else if (sustainedHighHR) {
      setAbnormalDetected(true);
      setAbnormalType('Sustained high heart rate detected');
    } else {
      setAbnormalDetected(false);
      setAbnormalType('');
    }
  };

  const contactEmergencySupport = () => {
    Alert.alert(
      "Contact Emergency Support",
      "Are you sure you want to contact emergency support? This will call " + EMERGENCY_NUMBER,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        { 
          text: "Call", 
          onPress: () => {
            Linking.openURL(`tel:${EMERGENCY_NUMBER}`);
          }
        }
      ]
    );
  };

  const sendEmergencySMS = () => {
    const message = `EMERGENCY: Abnormal heart rate detected (${abnormalType}). Please check on me.`;
    
    Alert.alert(
      "Send Emergency SMS",
      "Send an emergency SMS with your current health status?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        { 
          text: "Send", 
          onPress: () => {
            Linking.openURL(`sms:${EMERGENCY_NUMBER}?body=${encodeURIComponent(message)}`);
          }
        }
      ]
    );
  };

  const getFilteredData = () => {
    if (!measurements || measurements.length === 0) return [];
      
    const now = new Date();
    let threshold;
      
    switch (timeframe) {
      case 'hour':
        threshold = new Date(now.getTime() - 1 * 60 * 60 * 1000);
        break;
      case 'day':
        threshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        threshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      default:
        threshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const filtered = measurements.filter(item => {
      const itemDate = new Date(parseInt(item.timestamp) * 1000);
      return itemDate >= threshold;
    });
    
    return filtered;
  };

  const prepareChartData = () => {
    const filteredData = getFilteredData();
    
    if (filteredData.length === 0) {
      return {
        labels: [],
        datasets: [{ data: [] }]
      };
    }

    const sortedData = [...filteredData].sort((a, b) => 
      parseInt(a.timestamp) - parseInt(b.timestamp)
    );

    let labels = [];
    let data = [];

    if (timeframe === 'hour') {
      const step = Math.max(1, Math.floor(sortedData.length / 12));
      for (let i = 0; i < sortedData.length; i += step) {
        if (labels.length < 12) {
          const date = new Date(parseInt(sortedData[i].timestamp) * 1000);
          labels.push(date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          const bpm = sortedData[i].bpm;
          data.push(isFinite(bpm) ? bpm : 0);
        }
      }
    } else {
      const step = Math.max(1, Math.floor(sortedData.length / 7));
      for (let i = 0; i < sortedData.length; i += step) {
        if (labels.length < 7) {
          const date = new Date(parseInt(sortedData[i].timestamp) * 1000);
          const formattedDate = timeframe === 'day' 
            ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
          labels.push(formattedDate);
          data.push(sortedData[i].bpm);
        }
      }
    }

    return {
      labels,
      datasets: [{
        data,
        color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
        strokeWidth: 2
      }]
    };
  };

  const calculateStats = () => {
    const filteredData = getFilteredData();
    if (filteredData.length === 0) {
      return { average: 0, max: 0, min: 0, validCount: 0 };
    }
    
    const validReadings = filteredData.filter(item => 
      item.bpm > 30 && item.bpm < 220 && isFinite(item.bpm)
    );
    
    if (validReadings.length === 0) {
      return { average: 0, max: 0, min: 0, validCount: 0 };
    }
    
    const sum = validReadings.reduce((acc, item) => acc + item.bpm, 0);
    const average = Math.round(sum / validReadings.length);
    const max = Math.max(...validReadings.map(item => item.bpm));
    const min = Math.min(...validReadings.map(item => item.bpm));
    
    return { average, max, min, validCount: validReadings.length };
  };

  const getStatusColor = (status : any)=> {
    switch (status) {
      case 'ready': return '#4CAF50';
      case 'measuring': return '#FF9800';
      case 'busy': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const getHeartRateColor = (bpm: any) => {
    if (!bpm || bpm < 30) return '#757575';
    if (bpm < 60) return '#2196F3';
    if (bpm < 100) return '#4CAF50';
    if (bpm < 140) return '#FFC107';
    return '#F44336';
  };

  const formatTimestamp = (timestamp: any) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleString();
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return 'Unknown';
    
    if (typeof timestamp === 'string') {
      if (isNaN(parseInt(timestamp))) {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      timestamp = parseInt(timestamp);
    }
    
    return new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserData();
    if (userData) {
      loadUserMeasurements();
    }
    setRefreshing(false);
  };

  const stats = calculateStats();
  const chartData = prepareChartData();

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 20 }}>Loading health data...</ThemedText>
      </ThemedView>
    );
  }

  if (!userData) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Failed to load user data</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchUserData}>
          <Text style={styles.buttonText}>Retry</Text>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
            <ThemedText style={styles.backButtonText}>Back</ThemedText>
          </TouchableOpacity>
          <ThemedText style={styles.headerTitle}>Health Monitor</ThemedText>
          <ThemedText style={{ color: '#fff' }}>
            Real-time heart rate monitoring and health insights
          </ThemedText>
        </View>

        <View style={styles.contentContainer}>


          {/* Device Information Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Device Information</ThemedText>
            
            <View style={styles.infoItem}>
              <Ionicons name="hardware-chip-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Selected Device: <ThemedText style={styles.infoValue}>
                  {selectedDevice || 'No device selected'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="wifi-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Connection: <ThemedText style={styles.infoValue}>
                  {devices.find(d => d.id === selectedDevice)?.wifiIP || 'Not connected'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="pulse-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Device Status: <ThemedText style={[styles.infoValue, { 
                  color: getStatusColor(deviceStatus) 
                }]}>
                  {deviceStatus || 'Unknown'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="sync-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Last sync: <ThemedText style={styles.infoValue}>
                  {measurements.length > 0 
                    ? formatTimestamp(measurements[0].timestamp)
                    : 'Never'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={onRefresh}
            >
              <Ionicons name="refresh" size={18} color={Colors.light.tint} />
              <ThemedText style={styles.refreshButtonText}>
                Refresh All Data
              </ThemedText>
            </TouchableOpacity>
          </View>

          {/* Live Readings Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Live Readings</ThemedText>
            
            {/* Current Status */}
            <View style={[styles.infoItem, { marginBottom: 15 }]}>
              <Ionicons name="pulse" size={22} color={Colors.light.tint} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <ThemedText style={{ fontSize: 14, color: '#666' }}>
                  CURRENT STATUS
                </ThemedText>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5 }}>
                  <View style={{ 
                    width: 12, 
                    height: 12, 
                    borderRadius: 6, 
                    backgroundColor: getStatusColor(liveHealthStatus && liveHealthStatus.length > 0 ? liveHealthStatus[0] : ''),
                    marginRight: 8
                  }} />
                  <ThemedText style={{ fontSize: 18, fontWeight: 'bold' }}>
                    {liveHealthStatus && liveHealthStatus.length > 0 ? liveHealthStatus[0] : deviceStatus || 'No data'}
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* Heart Rate Value */}
            {liveHealthData && liveHealthData.bpm !== undefined ? (
              <View style={[styles.statsContainer, { marginBottom: 15, padding: 20 }]}>
                <View style={{ alignItems: 'center' }}>
                  <ThemedText style={{ fontSize: 14, color: '#666', marginBottom: 5 }}>
                    CURRENT BPM
                  </ThemedText>
                  <ThemedText style={{ 
                    paddingTop: 25,
                    fontSize: 48, 
                    fontWeight: 'bold',
                    color: getHeartRateColor(liveHealthData.bpm)
                  }}>
                    {liveHealthData.bpm}
                  </ThemedText>
                  <ThemedText style={{ fontSize: 12, color: '#666', marginTop: 5 }}>
                    Reading #{liveHealthData.readingNumber} • {formatTime(liveHealthData.timestamp)}
                  </ThemedText>
                </View>
              </View>
            ) : lastResult ? (
              <View style={[styles.statsContainer, { marginBottom: 15, padding: 20 }]}>
                <View style={{ alignItems: 'center' }}>
                  <ThemedText style={{ fontSize: 14, color: '#666', marginBottom: 5 }}>
                    LATEST RESULT
                  </ThemedText>
                  <ThemedText style={{ 
                    paddingTop: 25,
                    fontSize: 48, 
                    fontWeight: 'bold',
                    color: getHeartRateColor(lastResult.bpm)
                  }}>
                    {lastResult.bpm}
                  </ThemedText>
                  <ThemedText style={{ fontSize: 12, color: '#666', marginTop: 5 }}>
                    {formatTime(lastResult.timestamp)}
                  </ThemedText>
                </View>
              </View>
            ) : (
              <View style={styles.noDataContainer}>
                <Ionicons name="heart-outline" size={30} color="#999" />
                <ThemedText style={[styles.noDataText, { marginTop: 10 }]}>
                  Waiting for heart rate data...
                </ThemedText>
              </View>
            )}
          </View>

          {/* Emergency Alert Section */}
          {!abnormalDetected && (
            
            <View style={styles.emergencySection}>
              <ThemedText style={styles.emergencyTitle}>⚠️ Abnormal Heart Rate Detected</ThemedText>
              
              <View style={styles.abnormalWarning}>
                <Ionicons name="warning-outline" size={24} color="#D32F2F" />
                <ThemedText style={styles.abnormalWarningText}>
                  {abnormalType}
                </ThemedText>
              </View>
              
              <ThemedText style={{ marginBottom: 10 }}>
                If you're feeling unwell or this is an emergency, please contact emergency services immediately.
              </ThemedText>
              
              <TouchableOpacity 
                style={styles.emergencyButton}
                onPress={contactEmergencySupport}
              >
                <Ionicons name="call" size={20} color="white" />
                <ThemedText style={styles.emergencyButtonText}>
                  Contact Emergency Support
                </ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.emergencyButton, { backgroundColor: '#F44336', marginTop: 10 }]}
                onPress={sendEmergencySMS}
              >
                <Ionicons name="chatbox-ellipses" size={20} color="white" />
                <ThemedText style={styles.emergencyButtonText}>
                  Send Emergency SMS
                </ThemedText>
              </TouchableOpacity>
            </View>
          )}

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
                onPress={() => {
                  stopMeasurement();
                  markMeasurementAsAbnormal();
                }}
             
              >
                <Text style={styles.buttonText}>Stop Measurement</Text>
              </TouchableOpacity>
          </View>

          {/* Stats Overview */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <ThemedText type="subtitle" style={styles.statValue}>{stats.average}</ThemedText>
              <ThemedText style={styles.statLabel}>Avg BPM</ThemedText>
            </View>
            <View style={styles.statItem}>
              <ThemedText type="subtitle" style={styles.statValue}>{stats.max}</ThemedText>
              <ThemedText style={styles.statLabel}>Max BPM</ThemedText>
            </View>
            <View style={styles.statItem}>
              <ThemedText type="subtitle" style={styles.statValue}>{stats.min}</ThemedText>
              <ThemedText style={styles.statLabel}>Min BPM</ThemedText>
            </View>
          </View>

          {/* Heart Rate Chart Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Heart Rate Monitoring</ThemedText>
            
            {/* Timeframe selector */}
            <View style={styles.timeframeContainer}>
              {['hour', 'day', 'week'].map((period) => (
                <TouchableOpacity
                  key={period}
                  style={[
                    styles.timeframeButton,
                    timeframe === period && styles.timeframeButtonActive
                  ]}
                  onPress={() => setTimeframe(period)}
                >
                  <ThemedText style={[
                    styles.timeframeText,
                    timeframe === period && styles.timeframeTextActive
                  ]}>
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>

            {stats.validCount === 0 ? (
              <View style={styles.noDataContainer}>
                <Ionicons name="heart-outline" size={40} color="#999" />
                <ThemedText style={styles.noDataText}>
                  No valid heart rate data available for the selected timeframe.
                </ThemedText>
              </View>
            ) : (
              <View style={styles.chartContainer}>
                <LineChart
                  data={chartData}
                  width={windowWidth - 60}
                  height={220}
                  chartConfig={{
                    backgroundColor: '#fff',
                    backgroundGradientFrom: '#fff',
                    backgroundGradientTo: '#fff',
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    style: {
                      borderRadius: 16,
                    },
                    propsForDots: {
                      r: '5',
                      strokeWidth: '2',
                      stroke: Colors.light.tint,
                    },
                  }}
                  bezier
                  style={{
                    marginVertical: 8,
                    borderRadius: 16,
                  }}
                />
              </View>
            )}
          </View>

          {/* Recent Measurements History */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Measurements</Text>
            {measurements.slice(0, 10).map((measurement: Measurement) => (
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

          {/* Health Insights Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Health Insights</ThemedText>
            
            <View style={styles.infoItem}>
              <Ionicons name="analytics-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Recent readings: <ThemedText style={styles.infoValue}>{getFilteredData().length}</ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="pulse-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Valid readings: <ThemedText style={styles.infoValue}>{stats.validCount}</ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="heart-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Heart rate zone: <ThemedText style={styles.infoValue}>
                  {stats.average < 60 ? 'Resting' : 
                   stats.average < 100 ? 'Light activity' : 
                   stats.average < 140 ? 'Moderate' : 
                   stats.average < 170 ? 'Vigorous' : 'Peak'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Timeframe: <ThemedText style={styles.infoValue}>
                  {timeframe === 'hour' ? 'Last hour' : 
                   timeframe === 'day' ? 'Last 24 hours' : 'Last 7 days'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="calendar-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Last updated: <ThemedText style={styles.infoValue}>
                  {measurements.length > 0 
                    ? formatTimestamp(measurements[0].timestamp)
                    : 'No data available'}
                </ThemedText>
              </ThemedText>
            </View>
          </View>
          
          {/* Emergency Contacts Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Emergency Settings</ThemedText>
            
            <View style={styles.infoItem}>
              <Ionicons name="call-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Emergency number: <ThemedText style={styles.infoValue}>{EMERGENCY_NUMBER}</ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="alert-circle-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Abnormal heart rate alerts: <ThemedText style={styles.infoValue}>Enabled</ThemedText>
              </ThemedText>
            </View>
            
            <TouchableOpacity 
              style={[styles.emergencyButton, { backgroundColor: Colors.light.tint }]}
              //onPress={() => router.push('/emergency-contacts')}
            >
              <Ionicons name="people" size={20} color="white" />
              <ThemedText style={styles.emergencyButtonText}>
                Manage Emergency Contacts
              </ThemedText>
            </TouchableOpacity>
          </View>
          
          {/* Fitness Recommendations Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Fitness Recommendations</ThemedText>
            
            {stats.validCount === 0 ? (
              <View style={styles.infoItem}>
                <Ionicons name="information-circle-outline" size={22} color={Colors.light.tint} />
                <ThemedText style={styles.infoText}>
                  Start a measurement to get personalized recommendations.
                </ThemedText>
              </View>
            ) : (
              <>
                <View style={styles.infoItem}>
                  <Ionicons 
                    name={stats.average < 60 ? "bed-outline" : "fitness-outline"} 
                    size={22} 
                    color={Colors.light.tint} 
                  />
                  <ThemedText style={styles.infoText}>
                    {stats.average < 60 
                      ? "Your heart rate indicates you're at rest. Perfect time for recovery."
                      : stats.average < 100
                      ? "You're in a light activity zone. Great for daily activities."
                      : stats.average < 140
                      ? "You're in a moderate activity zone. Good for cardio fitness."
                      : "You're in a high intensity zone. Be sure to recover properly."}
                  </ThemedText>
                </View>
                
                <View style={styles.infoItem}>
                  <Ionicons name="water-outline" size={22} color={Colors.light.tint} />
                  <ThemedText style={styles.infoText}>
                    {stats.average > 120 
                      ? "Remember to stay hydrated during your workout."
                      : "Stay hydrated throughout the day for optimal health."}
                  </ThemedText>
                </View>
                
                <View style={styles.infoItem}>
                  <Ionicons name="trending-up-outline" size={22} color={Colors.light.tint} />
                  <ThemedText style={styles.infoText}>
                    {stats.max > 160 
                      ? "You reached a high intensity during this period. Allow for recovery."
                      : "Try to include some high-intensity intervals in your routine."}
                  </ThemedText>
                </View>
              </>
            )}
          </View>
          
          
        </View>
      </ScrollView>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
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
  headerContainer: {
    backgroundColor: Colors.light.tint,
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  backButtonText: {
    color: '#fff',
    marginLeft: 5,
    fontSize: 16,
  },
  contentContainer: {
    padding: 20,
  },
  userCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
    marginBottom: 25,
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.tint,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  noDataContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  timeframeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  timeframeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  timeframeButtonActive: {
    backgroundColor: Colors.light.tint,
  },
  timeframeText: {
    color: '#666',
  },
  timeframeTextActive: {
    color: '#fff',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    marginLeft: 10,
    fontSize: 16,
    flex: 1,
  },
  infoValue: {
    fontWeight: 'bold',
    color: Colors.light.tint,
  },
  emergencySection: {
    backgroundColor: '#FFEEEE',
    borderRadius: 15,
    padding: 15,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#FFCCCC',
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#D32F2F',
    marginBottom: 10,
  },
  emergencyButton: {
    backgroundColor: '#D32F2F',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  abnormalWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 10,
    borderRadius: 8,
    marginVertical: 10,
  },
  abnormalWarningText: {
    color: '#D32F2F',
    marginLeft: 10,
    flex: 1,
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
    borderWidth: 1,
    borderColor: '#E0E0E0',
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
    backgroundColor: '#F9F9F9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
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
  liveStatusIndicator: {
    width: 12, 
    height: 12, 
    borderRadius: 6,
    marginRight: 8
  },
  liveReadingValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  liveReadingLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5
  },
  liveReadingMeta: {
    fontSize: 12,
    color: '#666',
    marginTop: 5
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: Colors.light.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.tint,
    marginTop: 10,
  },
  refreshButtonText: {
    marginLeft: 8,
    color: Colors.light.tint,
    fontWeight: '500'
  }
});

export default HealthMonitor;