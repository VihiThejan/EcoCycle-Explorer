import React, { useState, useEffect } from 'react';
import { View, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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
}

export default function Profile() {
  const router = useRouter();
  const [loading, setLoading] = useState(true); // Start with loading true
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);

  // Check authentication status on component mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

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
        setUserData(response.data);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      
      // Handle different error scenarios
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          // Token expired or invalid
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
              router.replace('/signin');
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
    router.push('/login' as any);
  };

  const handleEditProfile = () => {
    router.push('/edit-profile' as any);
  };

  const handleFitnessTracker = () => {
    router.push('/health_data');
  };

  // Default fallback images
  const defaultProfileImage = 'https://via.placeholder.com/100x100/cccccc/ffffff?text=Profile';
  const defaultCoverImage = 'https://via.placeholder.com/400x200/cccccc/ffffff?text=Cover';

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 16 }}>Loading profile...</ThemedText>
      </ThemedView>
    );
  }

  if (!isLoggedIn) {
    return (
      <ThemedView style={styles.notLoggedInContainer}>
        <Ionicons name="person-circle-outline" size={100} color={Colors.light.tint} />
        <ThemedText type="title" style={styles.loginTitle}>Sign in to your account</ThemedText>
        <ThemedText style={styles.loginSubtitle}>
          Sign in to access your profile, track your cycling routes, and earn eco-badges
        </ThemedText>
        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
          <ThemedText style={styles.loginButtonText}>Sign In / Register</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  // If logged in but no user data, show error state
  if (!userData) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <Ionicons name="alert-circle-outline" size={60} color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 16, textAlign: 'center' }}>
          Failed to load profile data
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
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cover Photo */}
        <View style={styles.coverContainer}>
          <Image 
            source={{ uri: userData.cover_pic || defaultCoverImage }}
            style={styles.coverPhoto}
            defaultSource={{ uri: defaultCoverImage }}
          />
          <TouchableOpacity style={styles.editCoverButton}>
            <Ionicons name="camera" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.profileImageContainer}>
            <Image 
              source={{ uri: userData.profile_pic || defaultProfileImage }}
              style={styles.profileImage}
              defaultSource={{ uri: defaultProfileImage }}
            />
            <TouchableOpacity style={styles.editProfileImageButton}>
              <Ionicons name="camera" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.profileInfo}>
            <ThemedText type="title" style={styles.profileName}>
              {userData.firstName} {userData.lastName}
            </ThemedText>
            <ThemedText style={styles.profileBio}>
              {userData.bio || 'No bio available'}
            </ThemedText>
          </View>

          <TouchableOpacity style={styles.editProfileButton} onPress={handleEditProfile}>
            <Ionicons name="create-outline" size={16} color="#fff" />
            <ThemedText style={styles.editProfileText}>Edit Profile</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <ThemedText type="subtitle" style={styles.statValue}>
              {userData.totalTrips || 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Trips</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <ThemedText type="subtitle" style={styles.statValue}>
              {userData.totalDistance || 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Kilometers</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <ThemedText type="subtitle" style={styles.statValue}>
              {userData.badges?.length || 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Badges</ThemedText>
          </View>
        </View>

        {/* Badges Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Eco Badges</ThemedText>
          <View style={styles.badgesContainer}>
            {userData.badges && userData.badges.length > 0 ? (
              userData.badges.map(badge => (
                <View key={badge.id} style={styles.badgeItem}>
                  <View style={styles.badgeIcon}>
                    <Ionicons 
                      name={badge.icon as keyof typeof Ionicons.glyphMap} 
                      size={24} 
                      color="#fff" 
                    />
                  </View>
                  <ThemedText style={styles.badgeName}>{badge.name}</ThemedText>
                </View>
              ))
            ) : (
              <ThemedText style={[styles.profileBio, { textAlign: 'center', marginTop: 20, fontStyle: 'italic' }]}>
                No badges earned yet. Start cycling to earn eco-badges!
              </ThemedText>
            )}
          </View>
        </View>
        
        {/* Fitness details section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Fitness</ThemedText>
          <View style={styles.badgesContainer}>
            <TouchableOpacity 
              style={styles.badgeItem}
              onPress={handleFitnessTracker}
            >
              <View style={styles.badgeIcon}>
                <Ionicons name="fitness-outline" size={24} color="#fff" />
              </View>
              <ThemedText style={styles.badgeName}>Fitness Tracker</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Personal Info Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Personal Information</ThemedText>
          <View style={styles.infoContainer}>
            <View style={styles.infoItem}>
              <Ionicons name="mail-outline" size={20} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                {userData.email || 'No email provided'}
              </ThemedText>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="call-outline" size={20} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>
                {userData.mobile || 'No phone number provided'}
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Settings Options */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Settings</ThemedText>
          <View style={styles.settingsContainer}>
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="notifications-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.settingText}>Notifications</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#999" style={styles.settingArrow} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="lock-closed-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.settingText}>Privacy & Security</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#999" style={styles.settingArrow} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="help-circle-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.settingText}>Help & Support</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#999" style={styles.settingArrow} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingItem}>
              <Ionicons name="information-circle-outline" size={22} color={Colors.light.tint} />
              <ThemedText style={styles.settingText}>About EcoCycle Explorer</ThemedText>
              <Ionicons name="chevron-forward" size={20} color="#999" style={styles.settingArrow} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
          <ThemedText style={styles.logoutText}>Logout</ThemedText>
        </TouchableOpacity>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>EcoCycle Explorer v1.0.0</ThemedText>
        </View>
      </ScrollView>
    </ThemedView>
  );
}