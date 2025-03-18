import React, { useState, useEffect } from 'react';
import { View, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';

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
};

export default function FitnessTracker() {
  const router = useRouter();
  const { userId } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [healthData, setHealthData] = useState([]);
  const [timeframe, setTimeframe] = useState('hour'); // 'hour', 'day', 'week'
  const [error, setError] = useState(null);

  const windowWidth = Dimensions.get('window').width;

  useEffect(() => {
    fetchHealthData();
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
      
      console.log('Response status:', response.status);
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

  // Function to filter data based on selected timeframe
  const getFilteredData = () => {
    if (!healthData || healthData.length === 0) return [];
    
    const now = new Date();
    let threshold;
    
    switch (timeframe) {
      case 'hour':
        threshold = new Date(now.getTime() - 1 * 60 * 60 * 1000); // 1 hour ago
        break;
      case 'day':
        threshold = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
        break;
      case 'week':
        threshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
        break;
      default:
        threshold = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Default to day
    }
    
    return healthData.filter(item => {
      const itemDate = new Date(item.date);
      return itemDate >= threshold;
    });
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