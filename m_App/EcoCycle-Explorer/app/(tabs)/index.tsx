import React, { useState, useEffect } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/homeStyles';

// Define types for our data
interface RouteItem {
  id: string;
  name: string;
  distance: string;
  difficulty: string;
  image: string;
  description: string;
}

interface AttractionItem {
  id: string;
  name: string;
  distance: string;
  image: string;
  latitude: number;
  longitude: number;
}

// Mock data for featured routes
const featuredRoutes: RouteItem[] = [
  {
    id: '1',
    name: 'Colombo Coastal Ride',
    distance: '12 km',
    difficulty: 'Easy',
    image: '../../assets/images/image1.png',
    description: "Scenic coastal ride along Colombo's beautiful beaches and landmarks."
  },
  {
    id: '2',
    name: 'Kandy Hill Country',
    distance: '25 km',
    difficulty: 'Moderate',
    image: '../../assets/images/image2.png',
    description: 'Explore the lush green hills and tea plantations around Kandy.'
  },
  {
    id: '3',
    name: 'Galle Fort Explorer',
    distance: '8 km',
    difficulty: 'Easy',
    image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    description: 'Discover the historic Galle Fort and surrounding coastal areas.'
  },
];

// Mock data for nearby attractions
const nearbyAttractions: AttractionItem[] = [
  {
    id: '1',
    name: 'Temple of the Tooth',
    distance: '2.5 km',
    image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.2936,
    longitude: 80.6413,
  },
  {
    id: '2',
    name: 'Sigiriya Rock Fortress',
    distance: '15 km',
    image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.9570,
    longitude: 80.7603,
  },
  {
    id: '3',
    name: 'Yala National Park',
    distance: '8 km',
    image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    latitude: 6.3698,
    longitude: 81.5046,
  },
  {
    id: '5',
    name: 'Pinnawala Elephant Orphanage',
    distance: '20 km',
    image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.3000,
    longitude: 80.3833,
  }
];

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [weatherData, setWeatherData] = useState({ temp: '28°C', condition: 'Sunny' });
  const [userName, setUserName] = useState('Traveler');

  useEffect(() => {
    // Check if user is logged in
    const checkAuth = async () => {
      try {
        const userData = await AsyncStorage.getItem('user');
        if (!userData) {
          // If no user data, redirect to signin
          router.replace('/auth/signin');
          return;
        }
        
        // Parse user data to get name
        const user = JSON.parse(userData);
        if (user.name) {
          setUserName(user.name);
        }
      } catch (error) {
        console.error('Error checking auth:', error);
        router.replace('/auth/signin');
      }
    };
    
    checkAuth();
    
    // Load other data
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const renderRouteItem = ({ item }: { item: RouteItem }) => (
    <TouchableOpacity 
      style={styles.routeCard}
      onPress={() => router.push(`/route-details/${item.id}` as any)}
    >
      <Image source={{ uri: item.image }} style={styles.routeImage} />
      <View style={styles.routeInfo}>
        <ThemedText type="subtitle" style={styles.routeName}>{item.name}</ThemedText>
        <View style={styles.routeDetails}>
          <View style={styles.routeDetail}>
            <Ionicons name="bicycle" size={16} color={Colors.light.tint} />
            <ThemedText style={styles.routeDetailText}>{item.distance}</ThemedText>
          </View>
          <View style={styles.routeDetail}>
            <Ionicons name="trending-up" size={16} color={Colors.light.tint} />
            <ThemedText style={styles.routeDetailText}>{item.difficulty}</ThemedText>
          </View>
        </View>
        <ThemedText style={styles.routeDescription}>{item.description}</ThemedText>
      </View>
    </TouchableOpacity>
  );

  // Updated renderAttractionItem function
  const renderAttractionItem = ({ item }: { item: AttractionItem }) => (
    <TouchableOpacity 
      style={styles.attractionCard}
      onPress={() => {
        console.log("Navigating to:", item.name, item.latitude, item.longitude);
        // Navigate to trackLocation with destination parameters
        router.push({
          pathname: '/(tabs)/trackLocation',
          params: {
            destinationName: item.name,
            destinationLat: item.latitude.toString(), // Convert to string for URL params
            destinationLng: item.longitude.toString(),
          }
        });
      }}
    >
      <Image source={{ uri: item.image }} style={styles.attractionImage} />
      <View style={styles.attractionInfo}>
        <ThemedText type="subtitle" style={styles.attractionName}>{item.name}</ThemedText>
        <View style={styles.attractionDetail}>
          <Ionicons name="location" size={14} color={Colors.light.tint} />
          <ThemedText style={styles.attractionDistance}>{item.distance}</ThemedText>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <ThemedText style={styles.greeting}>Hello, {userName}!</ThemedText>
            <ThemedText type="title" style={styles.title}>Discover Sri Lanka</ThemedText>
          </View>
          <View style={styles.weatherWidget}>
            <Ionicons name="sunny" size={24} color="#FFD700" />
            <ThemedText style={styles.weatherText}>{weatherData.temp}</ThemedText>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/routes/PreferanceScreen' as any)}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#FF9800' }]}>
              <Ionicons name="heart" size={24} color="#fff" />
            </View>
            <ThemedText style={styles.actionText}>Find Routes You Love</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/VoiceNavigation' as any)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="mic" size={24} color="#fff" />
            </View>
            <ThemedText style={styles.actionText}>Voice Navigation</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/map' as any)}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#4CAF50' }]}>
              <Ionicons name="map" size={24} color="#fff" />
            </View>
            <ThemedText style={styles.actionText}>Explore Map</ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/(tabs)/trackLocation')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#1E88E5' }]}>
              <Ionicons name="navigate" size={24} color="#fff" />
            </View>
            <ThemedText style={styles.actionText}>Navigate</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Featured Routes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Featured Cycling Routes</ThemedText>
            <TouchableOpacity onPress={() => router.push('/all-routes' as any)}>
              <ThemedText style={styles.seeAllText}>See All</ThemedText>
            </TouchableOpacity>
          </View>
          <FlatList
            data={featuredRoutes}
            renderItem={renderRouteItem}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.routesList}
          />
        </View>

        {/* Nearby Attractions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Nearby Attractions</ThemedText>
            <TouchableOpacity onPress={() => router.push('/all-attractions' as any)}>
              <ThemedText style={styles.seeAllText}>See All</ThemedText>
            </TouchableOpacity>
          </View>
          <FlatList
            data={nearbyAttractions}
            renderItem={renderAttractionItem}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.attractionsList}
          />
        </View>

        {/* Eco Tips */}
        <View style={[styles.section, styles.ecoTipsSection]}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Eco-Friendly Tip</ThemedText>
          <View style={styles.ecoTipCard}>
            <Ionicons name="leaf" size={24} color="#4CAF50" style={styles.ecoTipIcon} />
            <ThemedText style={styles.ecoTipText}>
              Bring a reusable water bottle on your cycling adventures to reduce plastic waste. Sri Lanka has many refill stations available!
            </ThemedText>
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}
