import React, { useState, useEffect } from 'react';
import { View, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { db } from '@/helpers/firebase';
import { ref, query, orderByKey, limitToLast, onValue } from 'firebase/database';

// Define styles similar to your profile page
const styles = {
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    borderColor: Colors.light.tint
  },
  refreshButtonText: {
    marginLeft: 8,
    color: Colors.light.tint,
    fontWeight: '500'
  }
};

export default function FitnessTracker() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [healthData, setHealthData] = useState([]);
  const [liveHealthData, setLiveHeartRate] = useState([]);
  const [liveHealthStatus, setLiveHeartRateStatus] = useState([]);
  const [timeframe, setTimeframe] = useState('day'); // 'hour', 'day', 'week'
  const [error, setError] = useState(null);
  const [abnormalDetected, setAbnormalDetected] = useState(false);
  const [abnormalType, setAbnormalType] = useState('');
  

  const windowWidth = Dimensions.get('window').width;
  const EMERGENCY_NUMBER = '1990';
  const heartRateRef = query(ref(db, 'users/U000003/heartRate'), orderByKey(), limitToLast(1));

  useEffect(() => {
    fetchHealthData();
  }, []);

  useEffect(() => {
    if (healthData.length > 0) {
      checkForAbnormalHeartRate();
    }
  }, [healthData]);

  // useEffect(() => {
  //   const heartRateRef = ref(db, '/users/U000003/heartRateReadings'); 

  //   const unsubscribe = onValue(heartRateRef, (snapshot) => {
  //       if (snapshot.exists()) {
  //           setLiveHeartRate(snapshot.val());
  //       } else {
  //           setLiveHeartRate('No data available');
  //       }
  //   });

  //   return () => unsubscribe(); 
  // }, []);

  useEffect(() => {
    const heartRateRef = query(ref(db, '/users/U000003/heartRateReadings'), orderByKey(), limitToLast(1));
  
    const unsubscribe = onValue(heartRateRef, (snapshot) => {
      if (snapshot.exists()) {
        const latestData = Object.values(snapshot.val())[0]; 
        console.log('Latest Heart Rate:', latestData);
        setLiveHeartRate(latestData);
      } else {
        console.log('No data available');
        setLiveHeartRate('No data available');
      }
    });
  
    return () => unsubscribe(); // Clean up listener on unmount
  }, []);

  useEffect(() => {
    const heartRateRef = ref(db,'/users/U000003/status');
  
    const unsubscribe = onValue(heartRateRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = Object.values(snapshot.val()); 
        setLiveHeartRateStatus(data);
        console.log('Measuresing status: '+ data);
      } else {
        console.log('No data available');
        setLiveHeartRateStatus('No data available');
      }
    });
  
    return () => unsubscribe(); // Clean up listener on unmount
  }, []);

  const fetchHealthData = async () => {
    setLoading(true);
    setError(null);
    try {      
      const response = await fetch('http://178.128.27.126/api/public/get-health-data?userId=U000003', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });
      
      const responseText = await response.text();
      console.log('Response text:', responseText);
      
      if (!response.ok) {
        throw new Error(`Network response was not ok: ${response.status}`);
      }
      
      const data = JSON.parse(responseText);
      setHealthData(data);
    } catch (err) {
      console.error('Error details:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchHealthData();
  };

  const checkForAbnormalHeartRate = () => {
    const filteredData = getFilteredData();
    
    if (filteredData.length < 2) return;

    const validReadings = filteredData.filter(item => 
      item.bpm > 30 && item.bpm < 220 && isFinite(item.bpm)
    );

    if (validReadings.length < 2) return;

    // Sort by timestamp to ensure chronological order
    const sortedReadings = [...validReadings].sort((a, b) => 
      parseInt(a.timestamp) - parseInt(b.timestamp)
    );

    // Check for abnormally high heart rate (above 180 BPM)
    const highHeartRate = sortedReadings.some(reading => reading.bpm > 180);
    
    // Check for abnormally low heart rate (below 40 BPM)
    const lowHeartRate = sortedReadings.some(reading => reading.bpm < 40);
    
    // Check for sudden changes in heart rate (more than 40 BPM difference between consecutive readings)
    let suddenChange = false;
    for (let i = 1; i < sortedReadings.length; i++) {
      const change = Math.abs(sortedReadings[i].bpm - sortedReadings[i-1].bpm);
      if (change > 40) {
        suddenChange = true;
        break;
      }
    }

    // Check for sustained high heart rate (above 150 BPM for multiple consecutive readings)
    let sustainedHighHR = false;
    let highHRCount = 0;
    for (let i = 0; i < sortedReadings.length; i++) {
      if (sortedReadings[i].bpm > 150) {
        highHRCount++;
        if (highHRCount >= 3) { // 3 consecutive high readings
          sustainedHighHR = true;
          break;
        }
      } else {
        highHRCount = 0;
      }
    }

    console.log('Live Data:', liveHealthData);
    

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

  // Function to contact emergency support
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

  // Function to send emergency SMS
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

  // Function to filter data based on selected timeframe
  const getFilteredData = () => {
    if (!healthData || healthData.length === 0) return [];
      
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

    const filtered = healthData.filter(item => {
      const itemDate = new Date(parseInt(item.timestamp) * 1000);
      return itemDate >= threshold;
    });
    
    return filtered;
  };

  const sanitizeDataForChart = (dataArray) => {
    if (!dataArray || !Array.isArray(dataArray)) return [];
    
    return dataArray.map(value => {
      // Check if the value is a valid finite number
      if (value === null || value === undefined || !isFinite(value)) {
        return 0; // Or another default value like the average of your dataset
      }
      return value;
    });
  };

  // Prepare chart data
  const prepareChartData = () => {
    const filteredData = getFilteredData();
    
    if (filteredData.length === 0) {
      return {
        labels: [],
        datasets: [{ data: [] }]
      };
    }

    // Sort by timestamp to ensure chronological order
    const sortedData = [...filteredData].sort((a, b) => 
      parseInt(a.timestamp) - parseInt(b.timestamp)
    );

    // For 'hour' we show exact times, for 'day' and 'week' we show more spaced out labels
    let labels = [];
    let data = [];

    if (timeframe === 'hour') {
      // For hour view, take up to 12 evenly spaced points
      const step = Math.max(1, Math.floor(sortedData.length / 12));
      for (let i = 0; i < sortedData.length; i += step) {
        if (labels.length < 12) {
          const date = new Date(sortedData[i].date);
          labels.push(date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          // Make sure bpm is a valid number
          const bpm = sortedData[i].bpm;
          data.push(isFinite(bpm) ? bpm : 0);
        }
      }
    } else {
      // For day/week view, take up to 7 evenly spaced points
      const step = Math.max(1, Math.floor(sortedData.length / 7));
      for (let i = 0; i < sortedData.length; i += step) {
        if (labels.length < 7) {
          const date = new Date(sortedData[i].date);
          const formattedDate = timeframe === 'day' 
            ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
          labels.push(formattedDate);
          data.push(sortedData[i].bpm);
        }
      }
    }

    const sanitizedData = sanitizeDataForChart(data);

    return {
      labels,
      datasets: [{
        data,
        color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
        strokeWidth: 2
      }]
    };
  };

  // Calculate fitness stats
  const calculateStats = () => {
  const filteredData = getFilteredData();
  if (filteredData.length === 0) {
    return { average: 0, max: 0, min: 0, validCount: 0 };
  }
  
  // Make sure we filter out any non-finite values (inf, NaN, etc.)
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
  
  const stats = calculateStats();
  const chartData = prepareChartData();

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 20 }}>Loading fitness data...</ThemedText>
      </ThemedView>
    );
  }

  const LiveReadingsSection = () => {
    // Function to determine status color
    const getStatusColor = (status) => {
      if (status === 'Measuring') return '#4CAF50'; // Green
      if (status === 'Pending') return '#FFC107';   // Yellow
      return '#757575';                             // Grey for unknown status
    };
  
    // Function to determine heart rate color based on BPM value
    const getHeartRateColor = (bpm) => {
      if (!bpm || bpm < 30) return '#757575';      // Grey for invalid readings
      if (bpm < 60) return '#2196F3';              // Blue for low
      if (bpm < 100) return '#4CAF50';             // Green for normal
      if (bpm < 140) return '#FFC107';             // Yellow for elevated
      return '#F44336';                            // Red for high
    };
  
    // Format timestamp
    const formatTime = (timestamp) => {
      if (!timestamp) return 'Unknown';
      
      // If it's a string, try to parse it
      if (typeof timestamp === 'string') {
        if (isNaN(parseInt(timestamp))) {
          // It might be in date format already
          return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
        // It's a numeric string
        timestamp = parseInt(timestamp);
      }
      
      return new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
  
    return (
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
                {liveHealthStatus && liveHealthStatus.length > 0 ? liveHealthStatus[0] : 'No data'}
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
        ) : (
          <View style={styles.noDataContainer}>
            <Ionicons name="heart-outline" size={30} color="#999" />
            <ThemedText style={[styles.noDataText, { marginTop: 10 }]}>
              Waiting for live heart rate data...
            </ThemedText>
          </View>
        )}
        
        {/* Refresh Button */}
        <TouchableOpacity 
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 12,
            backgroundColor: Colors.light.background,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: Colors.light.tint
          }}
          onPress={onRefresh}
        >
          <Ionicons name="refresh" size={18} color={Colors.light.tint} />
          <ThemedText style={{ marginLeft: 8, color: Colors.light.tint, fontWeight: '500' }}>
            Refresh Data
          </ThemedText>
        </TouchableOpacity>
      </View>
    );
  };
 
  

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
          <ThemedText style={styles.headerTitle}>Fitness Tracker</ThemedText>
          <ThemedText style={{ color: '#fff' }}>
            Monitor your heart rate and fitness activity
          </ThemedText>
        </View>


        <View style={styles.contentContainer}>
        <LiveReadingsSection />
          {/* Emergency Alert Section (Only shown when abnormal heart rate is detected) */}
          {abnormalDetected && (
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

            {error ? (
              <View style={styles.noDataContainer}>
                <Ionicons name="alert-circle-outline" size={40} color="#FF3B30" />
                <ThemedText style={[styles.noDataText, { color: '#FF3B30' }]}>
                  {error}
                </ThemedText>
              </View>
            ) : stats.validCount === 0 ? (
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
                  {healthData.length > 0 
                    ? new Date(healthData[healthData.length - 1].date).toLocaleString()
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
              onPress={() => router.push('/emergency-contacts')}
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
                  Wear your fitness tracker to get personalized recommendations.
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
          
          {/* Device Information Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Device Information</ThemedText>
            
            <View style={styles.infoItem}>
              <Ionicons name="watch-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Device: <ThemedText style={styles.infoValue}>NanoLink Fitness Tracker</ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="battery-charging-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Battery: <ThemedText style={styles.infoValue}>85%</ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="sync-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                Last sync: <ThemedText style={styles.infoValue}>
                  {healthData.length > 0 
                    ? new Date(healthData[healthData.length - 1].date).toLocaleString()
                    : 'Never'}
                </ThemedText>
              </ThemedText>
            </View>
            
            <View style={styles.infoItem}>
              <Ionicons name="settings-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                <TouchableOpacity onPress={() => router.push('/settings')}>
                  <ThemedText style={{color: Colors.light.tint}}>
                    Configure device settings
                  </ThemedText>
                </TouchableOpacity>
              </ThemedText>
            </View>
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}