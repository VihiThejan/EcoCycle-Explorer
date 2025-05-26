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
  Dimensions,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/homeStyles';
import { useAuth } from '@/contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import utility functions and constants
import { renderIcon, commonIcons } from '@/utils/iconUtils';
import { ThemeManager, gradients, getDifficultyColor, getCategoryColor } from '@/utils/themeUtils';
import { FEATURED_ROUTES, NEARBY_ATTRACTIONS, QUICK_ACTIONS, ECO_TIPS } from '@/constants/AppData';

const { width, height } = Dimensions.get('window');

// Enhanced gradient colors - Fixed types
const HEADER_GRADIENT = gradients.primary;
const CARD_GRADIENT = gradients.card;
const DARK_CARD_GRADIENT = gradients.cardDark;

interface WeatherData {
  temp: string;
  condition: string;
  icon: string;
  location: string;
}

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [weatherData, setWeatherData] = useState<WeatherData>({ 
    temp: '28°C', 
    condition: 'Sunny',
    icon: 'sunny',
    location: 'Colombo'
  });
  const [userName, setUserName] = useState('Explorer');
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    setLoading(true);
    
    // Get user data
    if (user) {
      setUserName(user.firstName || 'Explorer');
    }
    
    // Check theme preference using ThemeManager
    const currentTheme = await ThemeManager.getTheme();
    setIsDarkMode(currentTheme === 'dark');
    
    // Animate entrance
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
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 2000);
  };

  const renderRouteItem = ({ item }: { item: typeof FEATURED_ROUTES[0] }) => (
    <Animated.View 
      style={[
        styles.routeCard,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity 
        onPress={() => router.push(`/route-details/${item.id}` as any)}
        activeOpacity={0.9}
      >
        <View style={styles.routeImageContainer}>
          <Image source={{ uri: item.image }} style={styles.routeImage} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.routeImageOverlay}
          />
          <View style={styles.routeImageLabels}>
            <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(item.difficulty) }]}>
              <Text style={styles.difficultyText}>{item.difficulty}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Text style={styles.ratingText}>{item.rating}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.routeInfo}>
          <ThemedText type="subtitle" style={styles.routeName}>{item.name}</ThemedText>
          
          <View style={styles.routeStats}>
            <View style={styles.routeStat}>
              <Ionicons name="bicycle" size={16} color="#64748b" />
              <Text style={styles.routeStatText}>{item.distance}</Text>
            </View>
            <View style={styles.routeStat}>
              <Ionicons name="time" size={16} color="#64748b" />
              <Text style={styles.routeStatText}>{item.estimatedTime}</Text>
            </View>
          </View>
          
          <Text style={styles.routeDescription} numberOfLines={2}>
            {item.description}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderAttractionItem = ({ item }: { item: typeof NEARBY_ATTRACTIONS[0] }) => (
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
      <View style={styles.attractionImageContainer}>
        <Image source={{ uri: item.image }} style={styles.attractionImage} />
        <View style={[styles.attractionBadge, { backgroundColor: getCategoryColor(item.category) }]}>
          <Text style={styles.attractionCategory}>{item.category}</Text>
        </View>
      </View>
      
      <View style={styles.attractionInfo}>
        <Text style={styles.attractionName} numberOfLines={1}>{item.name}</Text>
        
        <View style={styles.attractionMeta}>
          <View style={styles.attractionDistance}>
            <Ionicons name="location" size={12} color="#64748b" />
            <Text style={styles.attractionDistanceText}>{item.distance}</Text>
          </View>
          <View style={styles.attractionRating}>
            <Ionicons name="star" size={12} color="#FFD700" />
            <Text style={styles.attractionRatingText}>{item.rating}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEcoTip = () => {
    const currentTip = ECO_TIPS[0]; // You can randomize this or cycle through tips
    
    return (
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
          colors={gradients.success}
          style={styles.ecoTipIcon}
        >
          <MaterialIcons name="eco" size={24} color="#fff" />
        </LinearGradient>
        
        <View style={styles.ecoTipContent}>
          <Text style={styles.ecoTipTitle}>{currentTip.title}</Text>
          <Text style={styles.ecoTipText}>
            {currentTip.content}
          </Text>
        </View>
      </Animated.View>
    );
  };

  const renderTrendingDestination = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.trendingCard} activeOpacity={0.8}>
      <Image source={{ uri: item.image }} style={styles.trendingImage} />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.7)']}
        style={styles.trendingOverlay}
      />
      <View style={styles.trendingContent}>
        <Text style={styles.trendingName}>{item.name}</Text>
        <View style={styles.trendingMeta}>
          <Ionicons name="people" size={12} color="#fff" />
          <Text style={styles.trendingVisitors}>{item.visitors}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderWeatherCard = () => (
    <Animated.View 
      style={[
        styles.weatherCard,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <LinearGradient
        colors={gradients.sky}
        style={styles.weatherCardGradient}
      >
        <View style={styles.weatherCardContent}>
          <View style={styles.weatherInfo}>
            <Text style={styles.weatherLocation}>{weatherData.location}</Text>
            <Text style={styles.weatherTemp}>{weatherData.temp}</Text>
            <Text style={styles.weatherCondition}>{weatherData.condition}</Text>
          </View>
          <View style={styles.weatherIcon}>
            <Ionicons name={weatherData.icon as any} size={48} color="#fff" />
          </View>
        </View>
        <View style={styles.weatherDetails}>
          <View style={styles.weatherDetail}>
            <Ionicons name="water" size={16} color="rgba(255,255,255,0.8)" />
            <Text style={styles.weatherDetailText}>68%</Text>
          </View>
          <View style={styles.weatherDetail}>
            <Ionicons name="leaf" size={16} color="rgba(255,255,255,0.8)" />
            <Text style={styles.weatherDetailText}>12 km/h</Text>
          </View>
          <View style={styles.weatherDetail}>
            <Ionicons name="sunny" size={16} color="rgba(255,255,255,0.8)" />
            <Text style={styles.weatherDetailText}>UV 6</Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );

  // Mock data for trending destinations
  const trendingDestinations = [
    {
      id: '1',
      name: 'Ella Rock',
      visitors: '2.3k this week',
      image: 'https://images.unsplash.com/photo-1566053343013-b1b6e0d01b36?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
    },
    {
      id: '2',
      name: 'Mirissa Beach',
      visitors: '1.8k this week',
      image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
    },
    {
      id: '3',
      name: 'Adam\'s Peak',
      visitors: '1.5k this week',
      image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
    }
  ];

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={styles.loadingText}>
          Loading your adventure...
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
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
        contentContainerStyle={styles.scrollContent}
      >
        {/* Modern Header */}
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
            <View style={styles.headerTop}>
              <View style={styles.userInfo}>
                <Text style={styles.greeting}>Hello, {userName}! 👋</Text>
                <Text style={styles.title}>Discover Sri Lanka</Text>
                <Text style={styles.subtitle}>Your eco-friendly cycling companion</Text>
              </View>
              
              <View style={styles.headerActions}>
                <TouchableOpacity style={styles.weatherWidget}>
                  <Ionicons name={weatherData.icon as any} size={20} color="#FFD700" />
                  <Text style={styles.weatherText}>{weatherData.temp}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Stats Cards */}
        <Animated.View 
          style={[
            styles.statsContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={isDarkMode ? DARK_CARD_GRADIENT : CARD_GRADIENT}
            style={styles.statsCard}
          >
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: '#e3f2fd' }]}>
                <MaterialIcons name="route" size={24} color="#2196f3" />
              </View>
              <Text style={styles.statNumber}>156+</Text>
              <Text style={styles.statLabel}>Routes</Text>
            </View>
            
            <View style={styles.statDivider} />
            
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: '#e8f5e8' }]}>
                <MaterialIcons name="group" size={24} color="#4caf50" />
              </View>
              <Text style={styles.statNumber}>23k+</Text>
              <Text style={styles.statLabel}>Cyclists</Text>
            </View>
            
            <View style={styles.statDivider} />
            
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: '#fff3e0' }]}>
                <Ionicons name="star" size={24} color="#ff9800" />
              </View>
              <Text style={styles.statNumber}>4.9★</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Weather Card */}
        <View style={styles.section}>
          {renderWeatherCard()}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>What would you like to do?</Text>
            <Feather name="zap" size={20} color={Colors.light.tint} />
          </View>
          
          <View style={styles.quickActionsGrid}>
            {QUICK_ACTIONS.map((action, index) => (
              <Animated.View
                key={action.id}
                style={[
                  styles.quickActionWrapper,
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
                  style={styles.quickActionButton}
                  onPress={() => router.push(action.route as any)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={action.gradient}
                    style={styles.quickActionIcon}
                  >
                    {renderIcon(action.icon, action.iconLib, 24, '#fff')}
                  </LinearGradient>
                  <Text style={styles.quickActionTitle}>{action.title}</Text>
                  <Text style={styles.quickActionSubtitle}>{action.subtitle}</Text>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </View>

        {/* Featured Routes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🚴‍♂️ Featured Routes</Text>
            <TouchableOpacity onPress={() => router.push('/all-routes' as any)}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={FEATURED_ROUTES}
            renderItem={renderRouteItem}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            snapToInterval={width * 0.8}
            decelerationRate="fast"
          />
        </View>

        {/* Trending Destinations */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🔥 Trending This Week</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={trendingDestinations}
            renderItem={renderTrendingDestination}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
        </View>

        {/* Nearby Attractions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🏛️ Nearby Attractions</Text>
            <TouchableOpacity onPress={() => router.push('/all-attractions' as any)}>
              <Text style={styles.seeAllText}>Explore</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={NEARBY_ATTRACTIONS}
            renderItem={renderAttractionItem}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
        </View>

        {/* Eco Tip Card */}
        <View style={styles.section}>
          {renderEcoTip()}
        </View>

        {/* Achievement Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🏆 Your Progress</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/profile')}>
              <Text style={styles.seeAllText}>View Profile</Text>
            </TouchableOpacity>
          </View>
          
          <Animated.View 
            style={[
              styles.achievementCard,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={gradients.purple}
              style={styles.achievementGradient}
            >
              <View style={styles.achievementContent}>
                <View style={styles.achievementInfo}>
                  <Text style={styles.achievementTitle}>Eco Warrior</Text>
                  <Text style={styles.achievementSubtitle}>Complete 3 more routes to unlock</Text>
                  <View style={styles.progressBar}>
                    <View style={styles.progressFill} />
                  </View>
                  <Text style={styles.progressText}>7/10 routes completed</Text>
                </View>
                <View style={styles.achievementIcon}>
                  <MaterialIcons name="eco" size={40} color="#fff" />
                </View>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => router.push('/(tabs)/routes')}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={gradients.primary}
          style={styles.fabGradient}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </ThemedView>
  );
}
