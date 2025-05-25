import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  FlatList, 
  ActivityIndicator, 
  Animated,
  RefreshControl,
  StatusBar,
  Dimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/homeStyles';

const { width } = Dimensions.get('window');

// Define gradient color constants
const HEADER_GRADIENT = ['#667eea', '#764ba2'] as const;
const ROUTE_IMAGE_GRADIENT = ['transparent', 'rgba(0,0,0,0.6)'] as const;
const ECO_TIP_GRADIENT = ['#10b981', '#34d399'] as const;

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

// Enhanced mock data for featured routes
const featuredRoutes: RouteItem[] = [
  {
    id: '1',
    name: 'Colombo Coastal Paradise',
    distance: '12 km',
    difficulty: 'Easy',
    image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    description: "Experience breathtaking ocean views along Colombo's premium coastal cycling route."
  },
  {
    id: '2',
    name: 'Kandy Hill Adventure',
    distance: '25 km',
    difficulty: 'Moderate',
    image: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    description: 'Discover ancient temples and lush tea plantations in the cultural heart of Sri Lanka.'
  },
  {
    id: '3',
    name: 'Galle Fort Heritage',
    distance: '8 km',
    difficulty: 'Easy',
    image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    description: 'Journey through 400 years of history in this UNESCO World Heritage site.'
  },
];

// Enhanced mock data for nearby attractions
const nearbyAttractions: AttractionItem[] = [
  {
    id: '1',
    name: 'Temple of the Tooth',
    distance: '2.5 km',
    image: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.2936,
    longitude: 80.6413,
  },
  {
    id: '2',
    name: 'Sigiriya Rock Fortress',
    distance: '15 km',
    image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.9570,
    longitude: 80.7603,
  },
  {
    id: '3',
    name: 'Yala National Park',
    distance: '8 km',
    image: 'https://images.unsplash.com/photo-1564760055775-d63b17a55c44?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 6.3698,
    longitude: 81.5046,
  },
  {
    id: '4',
    name: 'Pinnawala Elephant Orphanage',
    distance: '20 km',
    image: 'https://images.unsplash.com/photo-1551969014-7d2c4cddf0b6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.3000,
    longitude: 80.3833,
  }
];

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [weatherData, setWeatherData] = useState({ temp: '28°C', condition: 'Sunny' });
  const [userName, setUserName] = useState('Traveler');
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  useEffect(() => {
    // Animation on component mount
    setLoading(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    // Simulate data refresh
    setTimeout(() => {
      setRefreshing(false);
    }, 2000);
  };

  const quickActions = [
    {
      title: 'Find Routes You Love',
      icon: 'heart',
      color: '#FF6B6B',
      gradient: ['#FF6B6B', '#FF8E53'] as const,
      onPress: () => router.push('/(tabs)/routes/PreferanceScreen' as any),
    },
    {
      title: 'Voice Navigation',
      icon: 'mic',
      color: '#4ECDC4',
      gradient: ['#4ECDC4', '#44A08D'] as const,
      onPress: () => router.push('/VoiceNavigation' as any),
    },
    {
      title: 'Explore Map',
      icon: 'map',
      color: '#45B7D1',
      gradient: ['#45B7D1', '#96C93D'] as const,
      onPress: () => router.push('/map' as any),
    },
    {
      title: 'Navigate',
      icon: 'navigate',
      color: '#F093FB',
      gradient: ['#F093FB', '#F5576C'] as const,
      onPress: () => router.push('/(tabs)/trackLocation'),
    },
  ];

  const renderRouteItem = ({ item, index }: { item: RouteItem; index: number }) => (
    <Animated.View 
      style={[
        styles.routeCard,
        {
          opacity: fadeAnim,
          transform: [
            {
              translateY: slideAnim.interpolate({
                inputRange: [0, 50],
                outputRange: [0, 50],
              }),
            },
          ],
        },
      ]}
    >
      <TouchableOpacity 
        onPress={() => router.push(`/route-details/${item.id}` as any)}
        activeOpacity={0.9}
      >
        <View style={{ position: 'relative' }}>
          <Image source={{ uri: item.image }} style={styles.routeImage} />
          <LinearGradient
            colors={ROUTE_IMAGE_GRADIENT}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 60,
            }}
          />
          <View style={styles.routeImageOverlay}>
            <Text style={styles.routeDifficulty}>{item.difficulty}</Text>
          </View>
        </View>
        <View style={styles.routeInfo}>
          <ThemedText type="subtitle" style={styles.routeName}>{item.name}</ThemedText>
          <View style={styles.routeDetails}>
            <View style={styles.routeDetail}>
              <Ionicons name="bicycle" size={16} color="#64748b" />
              <ThemedText style={styles.routeDetailText}>{item.distance}</ThemedText>
            </View>
            <View style={styles.routeDetail}>
              <Ionicons name="time" size={16} color="#64748b" />
              <ThemedText style={styles.routeDetailText}>2-3h</ThemedText>
            </View>
          </View>
          <ThemedText style={styles.routeDescription}>{item.description}</ThemedText>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderAttractionItem = ({ item }: { item: AttractionItem }) => (
    <TouchableOpacity 
      style={styles.attractionCard}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/trackLocation',
          params: {
            destinationName: item.name,
            destinationLat: item.latitude.toString(),
            destinationLng: item.longitude.toString(),
          }
        });
      }}
      activeOpacity={0.8}
    >
      <Image source={{ uri: item.image }} style={styles.attractionImage} />
      <View style={styles.attractionInfo}>
        <ThemedText type="subtitle" style={styles.attractionName}>{item.name}</ThemedText>
        <View style={styles.attractionDetail}>
          <Ionicons name="location" size={14} color="#64748b" />
          <ThemedText style={styles.attractionDistance}>{item.distance}</ThemedText>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 16, fontSize: 16, fontWeight: '500' }}>
          Loading your adventure...
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.light.tint]}
            tintColor={Colors.light.tint}
          />
        }
      >
        {/* Enhanced Header with Gradient */}
        <LinearGradient
          colors={HEADER_GRADIENT}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Animated.View 
            style={[
              styles.headerContent,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.userInfo}>
              <ThemedText style={styles.greeting}>Hello, {userName}! 👋</ThemedText>
              <ThemedText type="title" style={styles.title}>Discover Sri Lanka</ThemedText>
            </View>
            <View style={styles.weatherWidget}>
              <Ionicons name="sunny" size={24} color="#FFD700" />
              <ThemedText style={styles.weatherText}>{weatherData.temp}</ThemedText>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Stats Section */}
        <Animated.View 
          style={[
            styles.statsContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.statItem}>
            <ThemedText style={styles.statNumber}>156</ThemedText>
            <ThemedText style={styles.statLabel}>Routes</ThemedText>
          </View>
          <View style={styles.statItem}>
            <ThemedText style={styles.statNumber}>23k+</ThemedText>
            <ThemedText style={styles.statLabel}>Cyclists</ThemedText>
          </View>
          <View style={styles.statItem}>
            <ThemedText style={styles.statNumber}>4.9★</ThemedText>
            <ThemedText style={styles.statLabel}>Rating</ThemedText>
          </View>
        </Animated.View>

        {/* Enhanced Quick Actions */}
        <View style={styles.quickActions}>
          <ThemedText style={styles.quickActionsTitle}>What would you like to do?</ThemedText>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action, index) => (
              <Animated.View
                key={index}
                style={[
                  {
                    opacity: fadeAnim,
                    transform: [
                      {
                        translateY: slideAnim.interpolate({
                          inputRange: [0, 50],
                          outputRange: [0, 50 + index * 10],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={action.onPress}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={action.gradient}
                    style={styles.actionIcon}
                  >
                    <Ionicons name={action.icon as any} size={28} color="#fff" />
                  </LinearGradient>
                  <ThemedText style={styles.actionText}>{action.title}</ThemedText>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </View>

        {/* Enhanced Featured Routes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>🚴‍♂️ Featured Routes</ThemedText>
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
            snapToInterval={296}
            decelerationRate="fast"
          />
        </View>

        {/* Enhanced Nearby Attractions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>🏛️ Nearby Attractions</ThemedText>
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

        {/* Enhanced Eco Tips */}
        <View style={[styles.section, styles.ecoTipsSection]}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>🌱 Eco-Friendly Tips</ThemedText>
          </View>
          <Animated.View 
            style={[
              styles.ecoTipCard,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={ECO_TIP_GRADIENT}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 16,
              }}
            >
              <Ionicons name="leaf" size={24} color="#fff" />
            </LinearGradient>
            <ThemedText style={styles.ecoTipText}>
              🚰 Bring a reusable water bottle on your cycling adventures to reduce plastic waste. 
              Sri Lanka has many refill stations available at temples and shops!
            </ThemedText>
          </Animated.View>
        </View>

        {/* Spacing for bottom navigation */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => router.push('/(tabs)/routes')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </ThemedView>
  );
}
