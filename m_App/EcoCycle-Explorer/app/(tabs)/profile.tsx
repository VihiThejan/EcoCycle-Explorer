import React, { useState, useEffect, useContext } from 'react';
import { View, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/profileStyles';

import { AuthContext } from '../_layout';





interface AuthContextType {
  isAuthenticated: boolean;
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
}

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
  // Use type assertion to tell TypeScript what the context type is
  const { setIsAuthenticated } = useContext(AuthContext) as AuthContextType;
  const [loading, setLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData>({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    mobile: '+94 77 123 4567',
    profile_pic: 'https://randomuser.me/api/portraits/men/1.jpg',
    cover_pic: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    bio: 'Cycling enthusiast and nature lover exploring the beautiful landscapes of Sri Lanka.',
    totalTrips: 12,
    totalDistance: 248,
    badges: [
      { id: 1, name: 'Explorer', icon: 'compass-outline' },
      { id: 2, name: 'Eco Warrior', icon: 'leaf-outline' },
      { id: 3, name: 'Mountain Climber', icon: 'trending-up-outline' }
    ],
  });

  useEffect(() => {
    // Here you would fetch user data from API
    // For now, we'll simulate loading
    setLoading(true);
    setTimeout(() => {
      setIsLoggedIn(true);
      setLoading(false);
    }, 1000);
  }, []);

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Logout", 
          onPress: async () => {
            setLoading(true);
            try {
              await AsyncStorage.removeItem('user');
              // Use the auth context
              setIsAuthenticated(false);
              // Router will automatically redirect to sign-in
              router.replace('/auth/signin');
            } catch (error) {
              console.error('Error logging out:', error);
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
    router.push('/auth/signin');
  };

  const handleEditProfile = () => {
    router.push('/edit-profile' as any);
  };

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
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

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cover Photo */}
        <View style={styles.coverContainer}>
          <Image 
            source={{ uri: userData.cover_pic }} 
            style={styles.coverPhoto} 
          />
          <TouchableOpacity style={styles.editCoverButton}>
            <Ionicons name="camera" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.profileImageContainer}>
            <Image 
              source={{ uri: userData.profile_pic }} 
              style={styles.profileImage} 
            />
            <TouchableOpacity style={styles.editProfileImageButton}>
              <Ionicons name="camera" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.profileInfo}>
            <ThemedText type="title" style={styles.profileName}>
              {userData.firstName} {userData.lastName}
            </ThemedText>
            <ThemedText style={styles.profileBio}>{userData.bio}</ThemedText>
          </View>

          <TouchableOpacity style={styles.editProfileButton} onPress={handleEditProfile}>
            <Ionicons name="create-outline" size={16} color="#fff" />
            <ThemedText style={styles.editProfileText}>Edit Profile</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <ThemedText type="subtitle" style={styles.statValue}>{userData.totalTrips}</ThemedText>
            <ThemedText style={styles.statLabel}>Trips</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <ThemedText type="subtitle" style={styles.statValue}>{userData.totalDistance}</ThemedText>
            <ThemedText style={styles.statLabel}>Kilometers</ThemedText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <ThemedText type="subtitle" style={styles.statValue}>{userData.badges.length}</ThemedText>
            <ThemedText style={styles.statLabel}>Badges</ThemedText>
          </View>
        </View>

        {/* Badges Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Eco Badges</ThemedText>
          <View style={styles.badgesContainer}>
            {userData.badges.map(badge => (
              <View key={badge.id} style={styles.badgeItem}>
                <View style={styles.badgeIcon}>
                  {/* Cast icon name to any to fix TypeScript error */}
                  <Ionicons name={badge.icon as any} size={24} color="#fff" />
                </View>
                <ThemedText style={styles.badgeName}>{badge.name}</ThemedText>
              </View>
            ))}
          </View>
        </View>
        
        {/*  Fitness details section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Fitness</ThemedText>
          <View style={styles.badgesContainer}>
            <TouchableOpacity 
              style={styles.badgeItem}
              onPress={() => router.push('/health_data' as any)}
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
              <ThemedText style={styles.infoText}>{userData.email}</ThemedText>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="call-outline" size={20} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>{userData.mobile}</ThemedText>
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
