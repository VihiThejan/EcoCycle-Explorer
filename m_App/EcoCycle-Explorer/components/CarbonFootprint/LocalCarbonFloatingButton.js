import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { carbonCalculator } from './LocalCarbonFootprintCalculator';
import { carbonStyles as styles } from './CarbonFootprintStyles';

const LocalCarbonFloatingButton = ({ 
  onPress, 
  routeData,
  isVisible = true,
  position = 'bottom-right' 
}) => {
  const [userStats, setUserStats] = useState(null);
  const [showMiniStats, setShowMiniStats] = useState(false);
  const [animatedValue] = useState(new Animated.Value(0));
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    loadQuickStats();
    startPulseAnimation();
  }, []);

  const loadQuickStats = async () => {
    try {
      const stats = await carbonCalculator.getUserStats('week');
      setUserStats(stats);
    } catch (error) {
      console.error('Error loading quick stats:', error);
    }
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const toggleMiniStats = () => {
    const toValue = showMiniStats ? 0 : 1;
    setShowMiniStats(!showMiniStats);
    
    Animated.spring(animatedValue, {
      toValue,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  };

  const getPositionStyles = () => {
    const baseStyle = {
      position: 'absolute',
      zIndex: 1000,
    };

    switch (position) {
      case 'bottom-left':
        return { ...baseStyle, bottom: 120, left: 20 };
      case 'top-right':
        return { ...baseStyle, top: 120, right: 20 };
      case 'top-left':
        return { ...baseStyle, top: 120, left: 20 };
      case 'bottom-right':
      default:
        return { ...baseStyle, bottom: 120, right: 20 };
    }
  };

  const getCarbonSavedToday = () => {
    if (!userStats) return 0;
    return (userStats.totalCarbonSaved / 7).toFixed(1);
  };

  const getEcoScore = () => {
    if (!userStats) return 0;
    return userStats.avgEcoScore || 0;
  };

  if (!isVisible) return null;

  return (
    <View style={getPositionStyles()}>
      {/* Mini Stats Panel */}
      {showMiniStats && userStats && (
        <Animated.View
          style={[
            styles.miniStatsContainer,
            {
              transform: [
                {
                  scale: animatedValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                },
                {
                  translateY: animatedValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
              opacity: animatedValue,
            },
          ]}
        >
          <View style={styles.miniStatItem}>
            <Ionicons name="leaf" size={16} color="#4CAF50" />
            <Text style={styles.miniStatText}>
              This Week: <Text style={styles.miniStatValue}>{userStats.totalCarbonSaved.toFixed(1)}kg</Text>
            </Text>
          </View>
          
          <View style={styles.miniStatItem}>
            <Ionicons name="trophy" size={16} color="#FF9800" />
            <Text style={styles.miniStatText}>
              Score: <Text style={styles.miniStatValue}>{getEcoScore()}</Text>
            </Text>
          </View>
          
          <View style={styles.miniStatItem}>
            <Ionicons name="flame" size={16} color="#F44336" />
            <Text style={styles.miniStatText}>
              Calories: <Text style={styles.miniStatValue}>{Math.round(userStats.totalCaloriesBurned || 0)}</Text>
            </Text>
          </View>
          
          <View style={styles.miniStatItem}>
            <Ionicons name="bicycle" size={16} color="#2196F3" />
            <Text style={styles.miniStatText}>
              Trips: <Text style={styles.miniStatValue}>{userStats.totalTrips}</Text>
            </Text>
          </View>
          
          {routeData && routeData.distance && (
            <View style={styles.miniStatItem}>
              <Ionicons name="map" size={16} color="#9C27B0" />
              <Text style={styles.miniStatText}>
                Route: <Text style={styles.miniStatValue}>{routeData.distance.toFixed(1)}km</Text>
              </Text>
            </View>
          )}
        </Animated.View>
      )}

      {/* Main Floating Button */}
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={onPress}
          onLongPress={toggleMiniStats}
          activeOpacity={0.8}
          accessibilityLabel="Carbon Footprint Calculator"
          accessibilityHint="Tap to open carbon footprint calculator, long press for quick stats"
        >
          <Ionicons name="leaf" size={28} color="white" />
          
          {/* Badge for total carbon saved */}
          {userStats && userStats.totalCarbonSaved > 1 && (
            <View style={styles.floatingButtonBadge}>
              <Text style={styles.floatingButtonBadgeText}>
                {Math.round(userStats.totalCarbonSaved)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      {/* Quick Action Buttons (when mini stats are shown) */}
      {showMiniStats && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              bottom: 80,
              right: 0,
              flexDirection: 'column',
              alignItems: 'flex-end',
            },
            {
              opacity: animatedValue,
              transform: [
                {
                  translateY: animatedValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Quick Calculate Button */}
          {routeData && routeData.distance > 0 && (
            <TouchableOpacity
              style={[
                styles.floatingButton,
                { 
                  width: 50, 
                  height: 50, 
                  backgroundColor: '#2196F3',
                  marginBottom: 10 
                }
              ]}
              onPress={() => {
                setShowMiniStats(false);
                onPress('calculator');
              }}
              accessibilityLabel="Quick Calculate"
            >
              <Ionicons name="calculator" size={24} color="white" />
            </TouchableOpacity>
          )}

          {/* Stats Button */}
          <TouchableOpacity
            style={[
              styles.floatingButton,
              { 
                width: 50, 
                height: 50, 
                backgroundColor: '#FF9800',
                marginBottom: 10 
              }
            ]}
            onPress={() => {
              setShowMiniStats(false);
              onPress('stats');
            }}
            accessibilityLabel="View Stats"
          >
            <Ionicons name="stats-chart" size={24} color="white" />
          </TouchableOpacity>

          {/* Impact Button */}
          <TouchableOpacity
            style={[
              styles.floatingButton,
              { 
                width: 50, 
                height: 50, 
                backgroundColor: '#9C27B0',
                marginBottom: 10 
              }
            ]}
            onPress={() => {
              setShowMiniStats(false);
              onPress('impact');
            }}
            accessibilityLabel="View Impact"
          >
            <Ionicons name="earth" size={24} color="white" />
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

export default LocalCarbonFloatingButton;