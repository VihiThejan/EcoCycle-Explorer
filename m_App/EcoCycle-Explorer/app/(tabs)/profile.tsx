import React, { useState, useEffect, useCallback } from 'react';
import { View, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/profileStyles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

import { API_BASE_URL, API_ENDPOINTS } from '../../config/api';

// Define types for badge data
interface Badge {
  id: number;
  name: string;
  icon: string;
  description?: string;
  color: string;
}

// Define type for user data
interface UserData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  profile_pic: string;
  cover_pic: string;
  bio: string;
  totalTrips: number;
  totalDistance: number;
  badges: Badge[];
  userType: 'local' | 'foreigner';
  nationality?: string;
  joinedDate: string;
}

// Enhanced mock badges with colors
const mockBadges: Badge[] = [
  { 
    id: 1, 
    name: 'Eco Warrior', 
    icon: 'leaf', 
    description: 'Completed 10 eco-friendly routes',
    color: '#10b981'
  },
  { 
    id: 2, 
    name: 'Explorer', 
    icon: 'compass', 
    description: 'Visited 5 different cities',
    color: '#3b82f6'
  },
  { 
    id: 3, 
    name: 'Distance Master', 
    icon: 'bicycle', 
    description: 'Cycled over 100km',
    color: '#8b5cf6'
  },
  { 
    id: 4, 
    name: 'Speed Demon', 
    icon: 'flash', 
    description: 'Achieved 40km/h average speed',
    color: '#f59e0b'
  },
  { 
    id: 5, 
    name: 'Mountain Climber', 
    icon: 'trending-up', 
    description: 'Conquered 500m elevation',
    color: '#ef4444'
  },
  { 
    id: 6, 
    name: 'Social Cyclist', 
    icon: 'people', 
    description: 'Completed 5 group rides',
    color: '#06b6d4'
  },
];

export default function Profile() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (isLoggedIn) {
        refreshUserData();
      }
    }, [isLoggedIn])
  );

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        setIsLoggedIn(true);
        await fetchUserData(token);
      } else {
        setIsLoggedIn(false);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      setIsLoggedIn(false);
      setLoading(false);
    }
  };

  const fetchUserData = async (token: string) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.PROFILE}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data) {
        setUserData({
          ...response.data,
          badges: mockBadges.slice(0, Math.floor(Math.random() * 4) + 3), // Random 3-6 badges
          totalTrips: response.data.totalTrips || Math.floor(Math.random() * 50) + 12,
          totalDistance: response.data.totalDistance || Math.floor(Math.random() * 500) + 245,
          joinedDate: response.data.createdAt || new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          await AsyncStorage.removeItem('token');
          setIsLoggedIn(false);
          Alert.alert('Session Expired', 'Please log in again.');
        } else {
          Alert.alert('Error', 'Failed to load user details. Please try again.');
        }
      } else {
        Alert.alert('Error', 'Network error. Please check your connection.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshUserData = async () => {
    setRefreshing(true);
    const token = await AsyncStorage.getItem('token');
    if (token) {
      await fetchUserData(token);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Logout",
          onPress: async () => {
            try {
              setLoading(true);
              await AsyncStorage.removeItem('token');
              setUserData(null);
              setIsLoggedIn(false);
              router.replace('/(auth)/signin');
            } catch (error) {
              console.error('Error during logout:', error);
              Alert.alert('Error', 'Failed to logout properly.');
            } finally {
              setLoading(false);
            }
          },
          style: "destructive"
        }
      ]
    );
  };

  const handleLogin = () => {
    router.push('/(auth)/signin');
  };

  const handleEditProfile = () => {
    router.push('/(tabs)/edit-profile');
  };

  const handleFitnessTracker = () => {
    router.push('/(tabs)/health_data');
  };

  const formatJoinDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long' 
      });
    } catch {
      return 'Recently';
    }
  };

  // Default fallback images
  const defaultProfileImage = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';
  const defaultCoverImage = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80';

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 16, textAlign: 'center', fontSize: 16, fontWeight: '500' }}>
          Loading your profile...
        </ThemedText>
      </ThemedView>
    );
  }

  if (!isLoggedIn) {
    return (
      <ThemedView style={styles.notLoggedInContainer}>
        <View style={styles.emptyStateIcon}>
          <Ionicons name="person-circle-outline" size={40} color={Colors.light.tint} />
        </View>
        <ThemedText type="title" style={styles.loginTitle}>Welcome to EcoCycle</ThemedText>
        <ThemedText style={styles.loginSubtitle}>
          Sign in to access your profile, track your cycling routes, and earn eco-badges
        </ThemedText>
        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
          <Ionicons name="log-in-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
          <ThemedText style={styles.loginButtonText}>Sign In / Register</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (!userData) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <View style={styles.emptyStateIcon}>
          <Ionicons name="alert-circle-outline" size={40} color={Colors.light.tint} />
        </View>
        <ThemedText style={styles.emptyStateText}>Failed to load profile data</ThemedText>
        <ThemedText style={styles.emptyStateSubtext}>
          Please check your connection and try again
        </ThemedText>
        <TouchableOpacity 
          style={styles.loginButton} 
          onPress={() => checkAuthStatus()}
        >
          <ThemedText style={styles.loginButtonText}>Retry</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshUserData}
            colors={[Colors.light.tint]}
            tintColor={Colors.light.tint}
          />
        }
      >
        {/* Modern Cover Photo */}
        <View style={styles.coverContainer}>
          <Image 
            source={{ uri: userData.cover_pic || defaultCoverImage }}
            style={styles.coverPhoto}
            defaultSource={{ uri: defaultCoverImage }}
          />
          <View style={styles.coverOverlay} />
          
          {/* Modern Settings Button */}
          <TouchableOpacity style={styles.settingsButton} onPress={handleEditProfile}>
            <Ionicons name="settings-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Enhanced Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.profileImageContainer}>
            <Image 
              source={{ uri: userData.profile_pic || defaultProfileImage }}
              style={styles.profileImage}
              defaultSource={{ uri: defaultProfileImage }}
            />
            <View style={styles.profileImageBorder} />
            {/* Verified Badge */}
            <View style={styles.profileVerifiedBadge}>
              <Ionicons name="checkmark" size={16} color="#fff" />
            </View>
          </View>
          
          <View style={styles.profileInfo}>
            <ThemedText type="title" style={styles.profileName}>
              {userData.firstName} {userData.lastName}
            </ThemedText>
            <View style={styles.profileMeta}>
              <Ionicons name="location" size={16} color={Colors.light.tint} />
              <ThemedText style={styles.profileLocation}>
                {userData.userType === 'local' ? 'Sri Lankan Resident' : `Tourist from ${userData.nationality || 'Unknown'}`}
              </ThemedText>
            </View>
            <View style={styles.profileMeta}>
              <Ionicons name="calendar" size={16} color={Colors.light.tint} />
              <ThemedText style={styles.profileJoined}>
                Joined {formatJoinDate(userData.joinedDate)}
              </ThemedText>
            </View>
            {userData.bio && (
              <ThemedText style={styles.profileBio}>
                {userData.bio}
              </ThemedText>
            )}
          </View>

          <TouchableOpacity style={styles.editProfileButton} onPress={handleEditProfile}>
            <Ionicons name="create-outline" size={16} color="#fff" />
            <ThemedText style={styles.editProfileText}>Edit Profile</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Enhanced Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
              <Ionicons name="bicycle" size={24} color="#3b82f6" />
            </View>
            <ThemedText type="subtitle" style={styles.statValue}>
              {userData.totalTrips || 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Cycling Trips</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
              <Ionicons name="speedometer" size={24} color="#10b981" />
            </View>
            <ThemedText type="subtitle" style={styles.statValue}>
              {userData.totalDistance || 0}km
            </ThemedText>
            <ThemedText style={styles.statLabel}>Total Distance</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
              <Ionicons name="trophy" size={24} color="#f59e0b" />
            </View>
            <ThemedText type="subtitle" style={styles.statValue}>
              {userData.badges?.length || 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Achievements</ThemedText>
          </View>
        </View>

        {/* Enhanced Achievements Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Achievements</ThemedText>
            <View style={styles.sectionIcon}>
              <Ionicons name="trophy" size={16} color={Colors.light.tint} />
            </View>
          </View>
          <View style={styles.badgesContainer}>
            {userData.badges && userData.badges.length > 0 ? (
              <View style={styles.badgesGrid}>
                {userData.badges.map(badge => (
                  <TouchableOpacity key={badge.id} style={styles.badgeItem}>
                    <View style={[styles.badgeIcon, { backgroundColor: badge.color }]}>
                      <Ionicons 
                        name={badge.icon as keyof typeof Ionicons.glyphMap} 
                        size={24} 
                        color="#fff" 
                      />
                    </View>
                    <ThemedText style={styles.badgeName}>{badge.name}</ThemedText>
                    {badge.description && (
                      <ThemedText style={styles.badgeDescription}>{badge.description}</ThemedText>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <View style={styles.emptyStateIcon}>
                  <Ionicons name="trophy-outline" size={32} color={Colors.light.tint} />
                </View>
                <ThemedText style={styles.emptyStateText}>
                  No achievements yet
                </ThemedText>
                <ThemedText style={styles.emptyStateSubtext}>
                  Start cycling to earn eco-badges and unlock achievements!
                </ThemedText>
              </View>
            )}
          </View>
        </View>

        {/* Enhanced Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Quick Actions</ThemedText>
            <View style={styles.sectionIcon}>
              <Ionicons name="flash" size={16} color={Colors.light.tint} />
            </View>
          </View>
          <View style={styles.quickActionsContainer}>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity 
                style={styles.quickActionItem}
                onPress={handleFitnessTracker}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#ff6b6b' }]}>
                  <Ionicons name="heart" size={24} color="#fff" />
                </View>
                <ThemedText style={styles.quickActionText}>Health Tracker</ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.quickActionItem}
                onPress={() => router.push('/(tabs)/routes')}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#4ecdc4' }]}>
                  <Ionicons name="map" size={24} color="#fff" />
                </View>
                <ThemedText style={styles.quickActionText}>Find Routes</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickActionItem}
                onPress={() => router.push('/(tabs)/trackLocation')}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#45b7d1' }]}>
                  <Ionicons name="navigate" size={24} color="#fff" />
                </View>
                <ThemedText style={styles.quickActionText}>Navigate</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Enhanced Personal Info Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Contact Information</ThemedText>
            <View style={styles.sectionIcon}>
              <Ionicons name="person" size={16} color={Colors.light.tint} />
            </View>
          </View>
          <View style={styles.infoContainer}>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}>
                <Ionicons name="mail" size={20} color={Colors.light.tint} />
              </View>
              <ThemedText style={styles.infoText}>
                {userData.email || 'No email provided'}
              </ThemedText>
            </View>
            <View style={[styles.infoItem, { borderBottomWidth: 0 }]}>
              <View style={styles.infoIcon}>
                <Ionicons name="call" size={20} color={Colors.light.tint} />
              </View>
              <ThemedText style={styles.infoText}>
                {userData.mobile || 'No phone number provided'}
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Enhanced Settings Options */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Settings & Support</ThemedText>
            <View style={styles.sectionIcon}>
              <Ionicons name="settings" size={16} color={Colors.light.tint} />
            </View>
          </View>
          <View style={styles.settingsContainer}>
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingIcon}>
                <Ionicons name="notifications" size={20} color={Colors.light.tint} />
              </View>
              <ThemedText style={styles.settingText}>Notifications</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#9ca3af" style={styles.settingArrow} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingIcon}>
                <Ionicons name="shield-checkmark" size={20} color={Colors.light.tint} />
              </View>
              <ThemedText style={styles.settingText}>Privacy & Security</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#9ca3af" style={styles.settingArrow} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingIcon}>
                <Ionicons name="help-circle" size={20} color={Colors.light.tint} />
              </View>
              <ThemedText style={styles.settingText}>Help & Support</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#9ca3af" style={styles.settingArrow} />
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.settingItem, { borderBottomWidth: 0 }]}>
              <View style={styles.settingIcon}>
                <Ionicons name="information-circle" size={20} color={Colors.light.tint} />
              </View>
              <ThemedText style={styles.settingText}>About EcoCycle Explorer</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#9ca3af" style={styles.settingArrow} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Modern Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#ef4444" />
          <ThemedText style={styles.logoutText}>Sign Out</ThemedText>
        </TouchableOpacity>

        {/* Enhanced Footer */}
        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>EcoCycle Explorer v1.0.0</ThemedText>
          <ThemedText style={[styles.footerText, { marginTop: 4 }]}>
            Made with 💚 for sustainable cycling
          </ThemedText>
        </View>
      </ScrollView>
    </ThemedView>
  );
}