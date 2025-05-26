import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, Alert, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_BASE_URL } from '../../config/api';
import { carbonStyles as styles } from './CarbonFootprintStyles';

const screenWidth = Dimensions.get('window').width;

const CarbonFootprintComponent = ({ 
  isVisible, 
  onClose, 
  routeData,
  onCalculateTrip 
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [userStats, setUserStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [globalImpact, setGlobalImpact] = useState(null);
  const [currentTab, setCurrentTab] = useState('calculator'); // calculator, stats, leaderboard, impact
  const [isLoading, setIsLoading] = useState(false);
  const [tripData, setTripData] = useState({
    transportModes: {
      cycling: { distance: 0 },
      walking: { distance: 0 },
      car: { distance: 0 },
      publicTransport: { distance: 0 }
    },
    tripType: 'leisure'
  });
  const [animatedValue] = useState(new Animated.Value(0));

  useEffect(() => {
    if (isVisible) {
      fetchUserStats();
      fetchGlobalImpact();
      if (routeData) {
        initializeTripData();
      }
    }
  }, [isVisible, routeData]);

  useEffect(() => {
    if (currentTab === 'leaderboard') {
      fetchLeaderboard();
    }
  }, [currentTab]);

  const initializeTripData = () => {
    if (routeData && routeData.distance) {
      setTripData(prev => ({
        ...prev,
        transportModes: {
          ...prev.transportModes,
          cycling: { distance: routeData.distance } // Default to cycling
        }
      }));
    }
  };

  const fetchUserStats = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/api/carbon-footprint/user-stats`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { timeframe: 'month' }
      });
      setUserStats(response.data.stats);
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/carbon-footprint/leaderboard`, {
        params: { timeframe: 'month', metric: 'carbonSaved' }
      });
      setLeaderboard(response.data.leaderboard);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    }
  };

  const fetchGlobalImpact = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/carbon-footprint/environmental-impact`);
      setGlobalImpact(response.data.globalImpact);
    } catch (error) {
      console.error('Error fetching global impact:', error);
    }
  };

  const calculateTripFootprint = async () => {
    if (!routeData || !routeData.startLocation || !routeData.endLocation) {
      Alert.alert('Error', 'Route data is incomplete');
      return;
    }

    setIsLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const payload = {
        startLocation: routeData.startLocation,
        endLocation: routeData.endLocation,
        distance: routeData.distance || 0,
        duration: routeData.duration || 0,
        transportModes: tripData.transportModes,
        tripType: tripData.tripType,
        weatherConditions: routeData.weather || {},
        notes: `Trip from ${routeData.startAddress || 'Start'} to ${routeData.endAddress || 'End'}`
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/carbon-footprint/calculate`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const result = response.data;
      
      // Show success with results
      Alert.alert(
        'Trip Calculated! 🌱',
        `🌿 Carbon Saved: ${result.summary.carbonSaved.toFixed(2)} kg CO2\n` +
        `🔥 Calories Burned: ${result.summary.caloriesBurned.toFixed(0)}\n` +
        `💰 Money Saved: LKR ${result.summary.moneySaved.toFixed(0)}\n` +
        `🏆 Eco Score: ${result.summary.ecoScore.toFixed(0)}/100`,
        [
          {
            text: 'Great!',
            onPress: () => {
              fetchUserStats(); // Refresh stats
              if (onCalculateTrip) onCalculateTrip(result.data);
            }
          }
        ]
      );

    } catch (error) {
      console.error('Error calculating trip footprint:', error);
      Alert.alert('Error', 'Failed to calculate carbon footprint. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateTransportMode = (mode, distance) => {
    const totalDistance = routeData?.distance || 0;
    if (distance > totalDistance) {
      Alert.alert('Error', 'Distance cannot exceed total route distance');
      return;
    }

    setTripData(prev => ({
      ...prev,
      transportModes: {
        ...prev.transportModes,
        [mode]: { distance: distance }
      }
    }));
  };

  const getTransportIcon = (mode) => {
    const icons = {
      cycling: 'bicycle',
      walking: 'walk',
      car: 'car',
      publicTransport: 'bus'
    };
    return icons[mode] || 'help';
  };

  const getTransportColor = (mode) => {
    const colors = {
      cycling: '#4CAF50',
      walking: '#2196F3',
      car: '#F44336',
      publicTransport: '#FF9800'
    };
    return colors[mode] || '#666';
  };

  const renderCalculatorTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🚴‍♂️ Trip Calculator</Text>
        
        {routeData && (
          <View style={styles.routeInfo}>
            <Text style={styles.routeText}>
              📍 Distance: {routeData.distance?.toFixed(2) || 0} km
            </Text>
            <Text style={styles.routeText}>
              ⏱️ Duration: {Math.round((routeData.duration || 0) / 60)} min
            </Text>
          </View>
        )}

        <Text style={styles.subSectionTitle}>How did you travel?</Text>
        
        {Object.entries(tripData.transportModes).map(([mode, data]) => (
          <View key={mode} style={styles.transportModeItem}>
            <View style={styles.transportModeHeader}>
              <Ionicons 
                name={getTransportIcon(mode)} 
                size={24} 
                color={getTransportColor(mode)} 
              />
              <Text style={styles.transportModeName}>
                {mode.charAt(0).toUpperCase() + mode.slice(1).replace(/([A-Z])/g, ' $1')}
              </Text>
            </View>
            
            <View style={styles.distanceSlider}>
              <Text style={styles.distanceText}>{data.distance.toFixed(1)} km</Text>
              <View style={styles.sliderButtons}>
                <TouchableOpacity
                  style={styles.sliderButton}
                  onPress={() => updateTransportMode(mode, Math.max(0, data.distance - 0.5))}
                >
                  <Ionicons name="remove" size={20} color="#666" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.sliderButton}
                  onPress={() => updateTransportMode(mode, data.distance + 0.5)}
                >
                  <Ionicons name="add" size={20} color="#666" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        <View style={styles.tripTypeSection}>
          <Text style={styles.subSectionTitle}>Trip Purpose</Text>
          <View style={styles.tripTypeButtons}>
            {['leisure', 'commute', 'exercise', 'errands', 'tourism'].map(type => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.tripTypeButton,
                  tripData.tripType === type && styles.tripTypeButtonActive
                ]}
                onPress={() => setTripData(prev => ({ ...prev, tripType: type }))}
              >
                <Text style={[
                  styles.tripTypeText,
                  tripData.tripType === type && styles.tripTypeTextActive
                ]}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.calculateButton, isLoading && styles.calculateButtonDisabled]}
          onPress={calculateTripFootprint}
          disabled={isLoading}
        >
          {isLoading ? (
            <Text style={styles.calculateButtonText}>Calculating...</Text>
          ) : (
            <>
              <Ionicons name="leaf" size={24} color="white" />
              <Text style={styles.calculateButtonText}>Calculate Impact</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderStatsTab = () => (
    <ScrollView style={styles.tabContent}>
      {userStats ? (
        <>
          <View style={styles.statsHeader}>
            <Text style={styles.sectionTitle}>📊 Your Impact This Month</Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="leaf" size={32} color="#4CAF50" />
              <Text style={styles.statValue}>{userStats.totalCarbonSaved?.toFixed(1) || 0}</Text>
              <Text style={styles.statLabel}>kg CO₂ Saved</Text>
            </View>
            
            <View style={styles.statCard}>
              <Ionicons name="flame" size={32} color="#FF9800" />
              <Text style={styles.statValue}>{userStats.totalCaloriesBurned?.toFixed(0) || 0}</Text>
              <Text style={styles.statLabel}>Calories Burned</Text>
            </View>
            
            <View style={styles.statCard}>
              <Ionicons name="cash" size={32} color="#2196F3" />
              <Text style={styles.statValue}>₨{userStats.totalMoneySaved?.toFixed(0) || 0}</Text>
              <Text style={styles.statLabel}>Money Saved</Text>
            </View>
            
            <View style={styles.statCard}>
              <Ionicons name="trophy" size={32} color="#9C27B0" />
              <Text style={styles.statValue}>{userStats.avgEcoScore || 0}</Text>
              <Text style={styles.statLabel}>Eco Score</Text>
            </View>
          </View>

          <View style={styles.equivalentsSection}>
            <Text style={styles.subSectionTitle}>🌍 Environmental Equivalents</Text>
            <View style={styles.equivalentItem}>
              <Ionicons name="leaf" size={24} color="#4CAF50" />
              <Text style={styles.equivalentText}>
                = {userStats.treesEquivalent || 0} trees planted
              </Text>
            </View>
            <View style={styles.equivalentItem}>
              <Ionicons name="car" size={24} color="#F44336" />
              <Text style={styles.equivalentText}>
                = {userStats.carsOffRoad || 0} cars off the road
              </Text>
            </View>
          </View>

          {userStats.totalDistance > 0 && (
            <View style={styles.chartSection}>
              <Text style={styles.subSectionTitle}>🚴‍♂️ Transport Breakdown</Text>
              <PieChart
                data={[
                  {
                    name: 'Cycling',
                    population: userStats.cyclingDistance || 0,
                    color: '#4CAF50',
                    legendFontColor: '#333'
                  },
                  {
                    name: 'Walking',
                    population: userStats.walkingDistance || 0,
                    color: '#2196F3',
                    legendFontColor: '#333'
                  },
                  {
                    name: 'Other',
                    population: (userStats.totalDistance || 0) - (userStats.cyclingDistance || 0) - (userStats.walkingDistance || 0),
                    color: '#FF9800',
                    legendFontColor: '#333'
                  }
                ]}
                width={screenWidth - 60}
                height={220}
                chartConfig={{
                  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                absolute
              />
            </View>
          )}
        </>
      ) : (
        <View style={styles.loadingContainer}>
          <Ionicons name="sync" size={32} color="#666" />
          <Text style={styles.loadingText}>Loading your stats...</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderLeaderboardTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🏆 Carbon Heroes</Text>
        <Text style={styles.subSectionTitle}>Top eco-warriors this month</Text>
        
        {leaderboard.map((user, index) => (
          <View key={user.userId} style={styles.leaderboardItem}>
            <View style={styles.leaderboardRank}>
              <Text style={styles.rankText}>
                {user.badge || `#${user.rank}`}
              </Text>
            </View>
            
            <View style={styles.leaderboardInfo}>
              <Text style={styles.leaderboardName}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={styles.leaderboardStats}>
                {user.totalValue.toFixed(1)} kg CO₂ saved • {user.tripCount} trips
              </Text>
            </View>
            
            <View style={styles.leaderboardScore}>
              <Text style={styles.ecoScore}>{user.avgEcoScore}</Text>
              <Text style={styles.ecoScoreLabel}>Eco Score</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderImpactTab = () => (
    <ScrollView style={styles.tabContent}>
      {globalImpact ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🌍 Global Impact</Text>
          <Text style={styles.subSectionTitle}>Together we're making a difference!</Text>
          
          <View style={styles.globalStatsGrid}>
            <View style={styles.globalStatCard}>
              <Text style={styles.globalStatValue}>{globalImpact.uniqueUsers}</Text>
              <Text style={styles.globalStatLabel}>Active Users</Text>
              <Ionicons name="people" size={24} color="#4CAF50" />
            </View>
            
            <View style={styles.globalStatCard}>
              <Text style={styles.globalStatValue}>{globalImpact.totalCarbonSaved.toFixed(0)}</Text>
              <Text style={styles.globalStatLabel}>kg CO₂ Saved</Text>
              <Ionicons name="leaf" size={24} color="#4CAF50" />
            </View>
            
            <View style={styles.globalStatCard}>
              <Text style={styles.globalStatValue}>{globalImpact.totalDistance.toFixed(0)}</Text>
              <Text style={styles.globalStatLabel}>km Traveled</Text>
              <Ionicons name="bicycle" size={24} color="#2196F3" />
            </View>
            
            <View style={styles.globalStatCard}>
              <Text style={styles.globalStatValue}>{globalImpact.treesPlanted}</Text>
              <Text style={styles.globalStatLabel}>Trees Equivalent</Text>
              <Ionicons name="leaf" size={24} color="#4CAF50" />
            </View>
          </View>

          <View style={styles.impactDescription}>
            <Text style={styles.impactText}>
              🌱 Our community has collectively saved the equivalent of planting{' '}
              <Text style={styles.highlightText}>{globalImpact.treesPlanted} trees</Text>!
            </Text>
            
            <Text style={styles.impactText}>
              🚗 That's like taking <Text style={styles.highlightText}>{globalImpact.carsOffRoad} cars</Text> off the road for a year!
            </Text>
            
            <Text style={styles.impactText}>
              🏠 Or powering <Text style={styles.highlightText}>{globalImpact.homesEnergyEquivalent} homes</Text> with clean energy for a year!
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.loadingContainer}>
          <Ionicons name="sync" size={32} color="#666" />
          <Text style={styles.loadingText}>Loading global impact...</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderTabContent = () => {
    switch (currentTab) {
      case 'calculator':
        return renderCalculatorTab();
      case 'stats':
        return renderStatsTab();
      case 'leaderboard':
        return renderLeaderboardTab();
      case 'impact':
        return renderImpactTab();
      default:
        return renderCalculatorTab();
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🌱 Carbon Footprint</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabNavigation}>
          {[
            { key: 'calculator', icon: 'calculator', label: 'Calculate' },
            { key: 'stats', icon: 'stats-chart', label: 'My Stats' },
            { key: 'leaderboard', icon: 'trophy', label: 'Leaders' },
            { key: 'impact', icon: 'earth', label: 'Global' }
          ].map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabButton,
                currentTab === tab.key && styles.tabButtonActive
              ]}
              onPress={() => setCurrentTab(tab.key)}
            >
              <Ionicons
                name={tab.icon}
                size={20}
                color={currentTab === tab.key ? '#4CAF50' : '#666'}
              />
              <Text style={[
                styles.tabButtonText,
                currentTab === tab.key && styles.tabButtonTextActive
              ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        {renderTabContent()}
      </View>
    </Modal>
  );
};

export default CarbonFootprintComponent;