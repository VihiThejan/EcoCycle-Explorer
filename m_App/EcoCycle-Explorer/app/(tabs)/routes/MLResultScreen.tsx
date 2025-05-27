// pages/MLResultScreen.tsx
import React, { useState, useEffect, memo, useContext, createContext } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Animated,
  Easing,
  Alert,
  StatusBar,
  Platform,
  Dimensions,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from 'expo-linear-gradient';

const { width: screenWidth } = Dimensions.get('window');

// Theme definitions (same as PreferenceScreen)
interface Theme {
  background: string;
  surface: string;
  surfaceVariant: string;
  primary: string;
  primaryVariant: string;
  secondary: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  accent: string;
  success: string;
  warning: string;
  error: string;
  card: string;
  shadow: string;
}

const lightTheme: Theme = {
  background: "#FFFFFF",
  surface: "#F8F9FA",
  surfaceVariant: "#F1F3F4",
  primary: "#4CAF50",
  primaryVariant: "#388E3C",
  secondary: "#2196F3",
  text: "#212121",
  textSecondary: "#666666",
  textTertiary: "#999999",
  border: "#E0E0E0",
  accent: "#FF5722",
  success: "#4CAF50",
  warning: "#FF9800",
  error: "#F44336",
  card: "#FFFFFF",
  shadow: "#00000020",
};

const darkTheme: Theme = {
  background: "#0D1117",
  surface: "#161B22",
  surfaceVariant: "#21262D",
  primary: "#58A6FF",
  primaryVariant: "#4493F8",
  secondary: "#03DAC6",
  text: "#C9D1D9",
  textSecondary: "#8B949E",
  textTertiary: "#6E7681",
  border: "#30363D",
  accent: "#FF6B35",
  success: "#238636",
  warning: "#D29922",
  error: "#DA3633",
  card: "#161B22",
  shadow: "#00000040",
};

// Theme Context (you might want to move this to a separate file)
const ThemeContext = createContext<{
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}>({
  theme: lightTheme, // Changed from darkTheme to lightTheme
  isDark: false, // Changed from true to false
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false); // Changed from true to false
  
  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const theme = isDark ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Type definitions for ML Route Item
interface MLRoute {
  terrain?: any;
  "Route Name": string;
  "Total Distance (km)": number;
  "Districts cover": string;
  "Avg_Sentiment": number;
  "Events_In_Chosen_Month": number;
  "Distance_Fitness": number;
  "Base_Attractiveness_Normalized": number;
  "Final_Score": number;
  "Main Cities Covered"?: string;
  currentWeather?: {
    weather: string;
    description: string;
    temperature: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    visibility: number;
    cloudiness: number;
    rain: number;
    snow: number;
    timestamp: string;
  };
  currentTraffic?: any;
}

interface MLRouteItemComponentProps {
  item: MLRoute;
  index: number;
  onPressRoute: (item: MLRoute) => void;
  animationDelay: number;
}

interface MLScreenPreferences {
  terrain?: string;
  maxDistance?: number;
  monthOfTravel?: string;
  preferredWeather?: string;
}

// Enhanced Score Visualization Component
const ScoreBreakdown: React.FC<{ item: MLRoute; theme: Theme }> = ({ item, theme }) => {
  const scores = [
    { label: 'Distance Fit', value: item.Distance_Fitness, color: theme.success, icon: 'fitness-outline' },
    { label: 'Attractiveness', value: item.Base_Attractiveness_Normalized, color: theme.warning, icon: 'star-outline' },
    { label: 'Sentiment', value: item.Avg_Sentiment, color: theme.secondary, icon: 'happy-outline' },
  ];

  // Use dark mode detection or default to false if not available
  const isDark = theme === darkTheme;
  const styles = createStyles(theme, isDark);

  return (
    <View style={[styles.scoreBreakdown, { backgroundColor: theme.surfaceVariant }]}>
      <Text style={[styles.scoreBreakdownTitle, { color: theme.text }]}>Score Analysis</Text>
      {scores.map((score, index) => (
        <View key={index} style={styles.scoreItem}>
          <View style={styles.scoreHeader}>
            <View style={styles.scoreLabel}>
              <Ionicons name={score.icon as any} size={14} color={score.color} />
              <Text style={[styles.scoreLabelText, { color: theme.textSecondary }]}>{score.label}</Text>
            </View>
            <Text style={[styles.scoreValue, { color: theme.text }]}>{(score.value * 100).toFixed(0)}%</Text>
          </View>
          <View style={[styles.scoreBar, { backgroundColor: theme.border }]}>
            <Animated.View 
              style={[
                styles.scoreBarFill, 
                { 
                  backgroundColor: score.color,
                  width: `${score.value * 100}%`
                }
              ]} 
            />
          </View>
        </View>
      ))}
    </View>
  );
};

// Enhanced Weather Display Component
const WeatherInfo: React.FC<{ weather: MLRoute['currentWeather']; theme: Theme }> = ({ weather, theme }) => {
  if (!weather || weather.weather === 'unknown') return null;

  // Determine dark mode for styles
  const isDark = theme === darkTheme;
  const styles = createStyles(theme, isDark);

  const getWeatherIcon = (weatherType: string): string => {
    switch (weatherType.toLowerCase()) {
      case 'clear': return 'sunny';
      case 'clouds': return 'cloudy';
      case 'rain': return 'rainy';
      case 'snow': return 'snow';
      default: return 'partly-sunny';
    }
  };

  const getWeatherColor = (weatherType: string): string => {
    switch (weatherType.toLowerCase()) {
      case 'clear': return '#FFC107';
      case 'clouds': return '#78909C';
      case 'rain': return '#2196F3';
      case 'snow': return '#E3F2FD';
      default: return theme.textTertiary;
    }
  };

  return (
    <View style={[styles.weatherContainer, { backgroundColor: theme.surfaceVariant }]}>
      <View style={styles.weatherHeader}>
        <Ionicons 
          name={getWeatherIcon(weather.weather) as any} 
          size={20} 
          color={getWeatherColor(weather.weather)} 
        />
        <Text style={[styles.weatherTitle, { color: theme.text }]}>Current Weather</Text>
      </View>
      
      <View style={styles.weatherDetails}>
        <View style={styles.weatherRow}>
          <View style={styles.weatherItem}>
            <Text style={[styles.weatherTemp, { color: getWeatherColor(weather.weather) }]}>
              {Math.round(weather.temperature)}°C
            </Text>
            <Text style={[styles.weatherDesc, { color: theme.textSecondary }]}>
              {weather.description}
            </Text>
          </View>
          <View style={styles.weatherItem}>
            <Text style={[styles.weatherLabel, { color: theme.textTertiary }]}>Feels like</Text>
            <Text style={[styles.weatherValue, { color: theme.textSecondary }]}>
              {Math.round(weather.feelsLike)}°C
            </Text>
          </View>
        </View>
        
        <View style={styles.weatherRow}>
          <View style={styles.weatherItem}>
            <Text style={[styles.weatherLabel, { color: theme.textTertiary }]}>Humidity</Text>
            <Text style={[styles.weatherValue, { color: theme.textSecondary }]}>
              {weather.humidity}%
            </Text>
          </View>
          <View style={styles.weatherItem}>
            <Text style={[styles.weatherLabel, { color: theme.textTertiary }]}>Wind</Text>
            <Text style={[styles.weatherValue, { color: theme.textSecondary }]}>
              {weather.windSpeed.toFixed(1)} m/s
            </Text>
          </View>
          <View style={styles.weatherItem}>
            <Text style={[styles.weatherLabel, { color: theme.textTertiary }]}>Clouds</Text>
            <Text style={[styles.weatherValue, { color: theme.textSecondary }]}>
              {weather.cloudiness}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const MLRouteItem = memo(
  ({ item, index, onPressRoute, animationDelay }: MLRouteItemComponentProps) => {
    const { theme, isDark } = useTheme();
    const fadeAnim = new Animated.Value(0);
    const translateY = new Animated.Value(50);
    const [isPressed, setIsPressed] = useState(false);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, { 
          toValue: 1, 
          duration: 600, 
          delay: animationDelay, 
          useNativeDriver: true, 
          easing: Easing.out(Easing.cubic) 
        }),
        Animated.timing(translateY, { 
          toValue: 0, 
          duration: 600, 
          delay: animationDelay, 
          useNativeDriver: true, 
          easing: Easing.out(Easing.cubic) 
        }),
      ]).start();
    }, [animationDelay, fadeAnim, translateY]);

    const terrainIcon = (): string => {
      const name = item["Route Name"]?.toLowerCase() || "";
      if (name.includes("coastal") || name.includes("canal")) return "water-outline";
      if (name.includes("mountain") || name.includes("hill")) return "triangle-outline";
      if (name.includes("forest") || name.includes("jungle")) return "leaf-outline";
      if (name.includes("urban") || name.includes("city")) return "business-outline";
      if (name.includes("trail") || name.includes("path")) return "trail-sign-outline";
      return "map-outline";
    };

    const getScoreColor = (score: number): string => {
      if (score >= 2.8) return theme.success;
      if (score >= 2.5) return theme.warning;
      return theme.textTertiary;
    };

    const getRankIcon = (index: number): string => {
      switch(index) {
        case 0: return "trophy";
        case 1: return "medal";
        case 2: return "ribbon";
        default: return "star-outline";
      }
    };

    const getRankColor = (index: number): string => {
      switch(index) {
        case 0: return "#FFD700"; // Gold
        case 1: return "#C0C0C0"; // Silver
        case 2: return "#CD7F32"; // Bronze
        default: return theme.textTertiary;
      }
    };

    const handleRoutePress = () => {
      onPressRoute(item);
    };

    const toggleExpanded = () => {
      setExpanded(!expanded);
    };

    const styles = createStyles(theme, isDark);

    return (
      <TouchableOpacity
        onPress={handleRoutePress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        activeOpacity={0.9}
      >
        <Animated.View 
          style={[
            styles.mlRouteCard, 
            { 
              opacity: fadeAnim, 
              transform: [{ translateY }],
              backgroundColor: theme.card
            }, 
            isPressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }
          ]}
        >
          {/* Gradient Overlay for Top Routes */}
          {index < 3 && (
            <LinearGradient
              colors={[`${getRankColor(index)}20`, 'transparent']}
              style={styles.gradientOverlay}
            />
          )}

          <View style={styles.mlRouteCardInner}>
            {/* Route Thumbnail */}
            <View style={[styles.mlRouteThumbnail, { backgroundColor: theme.surface }]}>
              <Ionicons name={terrainIcon() as any} size={32} color={theme.primary} />
              {index < 3 && (
                <View style={[styles.mlRankBadge, { backgroundColor: getRankColor(index) }]}>
                  <Ionicons name={getRankIcon(index) as any} size={12} color="#FFFFFF" />
                  <Text style={styles.mlRankText}>#{index + 1}</Text>
                </View>
              )}
            </View>

            {/* Route Information */}
            <View style={styles.mlRouteInfo}>
              <Text style={[styles.mlRouteName, { color: theme.text }]}>
                {item["Route Name"]}
              </Text>
              
              {/* Final Score Display */}
              <View style={styles.mlScoreContainer}>
                <Ionicons name="analytics" size={16} color={getScoreColor(item.Final_Score)} />
                <Text style={[styles.mlFinalScoreText, { color: getScoreColor(item.Final_Score) }]}>
                  AI Score: {item.Final_Score.toFixed(2)}/3.0
                </Text>
                <View style={[styles.scoreIndicator, { backgroundColor: getScoreColor(item.Final_Score) }]} />
              </View>

              {/* Basic Route Metadata */}
              <View style={styles.mlRouteMeta}>
                <View style={styles.mlMetaItem}>
                  <Ionicons name="bicycle-outline" size={14} color={theme.primary} />
                  <Text style={[styles.mlMetaText, { color: theme.textSecondary }]}>
                    {item["Total Distance (km)"]} km
                  </Text>
                </View>
                <View style={styles.mlMetaItem}>
                  <Ionicons name="location-outline" size={14} color={theme.accent} />
                  <Text style={[styles.mlMetaText, { color: theme.textSecondary }]}>
                    {item["Districts cover"]}
                  </Text>
                </View>
              </View>

              {/* Events Information */}
              {item.Events_In_Chosen_Month > 0 && (
                <View style={styles.eventsInfo}>
                  <Ionicons name="calendar" size={14} color={theme.secondary} />
                  <Text style={[styles.eventsText, { color: theme.secondary }]}>
                    {item.Events_In_Chosen_Month} event{item.Events_In_Chosen_Month !== 1 ? 's' : ''} this month
                  </Text>
                </View>
              )}

              {/* Expandable Details */}
              <TouchableOpacity 
                style={styles.expandButton}
                onPress={toggleExpanded}
                activeOpacity={0.7}
              >
                <Text style={[styles.expandButtonText, { color: theme.primary }]}>
                  {expanded ? 'Show Less' : 'Show Details'}
                </Text>
                <Ionicons 
                  name={expanded ? "chevron-up" : "chevron-down"} 
                  size={16} 
                  color={theme.primary} 
                />
              </TouchableOpacity>

              {/* Expanded Content */}
              {expanded && (
                <View style={styles.expandedContent}>
                  <ScoreBreakdown item={item} theme={theme} />
                  <WeatherInfo weather={item.currentWeather} theme={theme} />
                </View>
              )}
            </View>

            {/* Action Arrow */}
            <View style={[styles.mlExploreChevron, { backgroundColor: theme.surface }]}>
              <Ionicons name="chevron-forward" size={24} color={theme.primary} />
            </View>
          </View>
        </Animated.View>
      </TouchableOpacity>
    );
  }
);

const MLResultScreenContent = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState<boolean>(true);
  const [routes, setRoutes] = useState<MLRoute[]>([]);
  const [displayPreferences, setDisplayPreferences] = useState<MLScreenPreferences>({});
  const [error, setError] = useState<string | null>(null);
  
  const params = useLocalSearchParams();
  const router = useRouter(); // router is a dependency for useEffect, ensure it's defined

  const terrain = params.terrain as string;
  const maxDistance = params.maxDistance ? Number(params.maxDistance) : undefined;
  const monthOfTravel = params.monthOfTravel as string;
  const preferredWeather = params.preferredWeather as string;

  useEffect(() => {
    const fetchMLRoutes = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!terrain || !maxDistance || !monthOfTravel) {
          throw new Error("Core preferences (terrain, distance, month) are required for ML model.");
        }

        const requestData = {
          terrain,
          maxDistance: Number(maxDistance),
          monthOfTravel,
          preferredWeather
        };

        console.log("Sending ML Request:", JSON.stringify(requestData));

        const API_URL_ML = "http://178.128.27.126/api/route/recommend-routes/ml-based";
        
        const response = await axios.post(API_URL_ML, requestData, {
          headers: { "Content-Type": "application/json" },
          timeout: 100000, 
        });

        console.log("ML Full Response:", JSON.stringify(response.data, null, 2));

        if (!response.data || !response.data.rankedRoutes) {
          throw new Error("Invalid response from ML recommendation server");
        }
        
        setRoutes(response.data.rankedRoutes || []);
        setDisplayPreferences({ terrain, maxDistance, monthOfTravel, preferredWeather });

      } catch (error: any) {
        console.error("Fetch ML Routes Error:", error);
        const errorMessage = error.response?.data?.message || error.message || "Could not load ML recommendations";
        setError(errorMessage);
        Alert.alert("ML Route Fetch Error", errorMessage, [
          { text: "Retry", onPress: () => { setError(null); fetchMLRoutes(); }},
          { text: "Back to Preferences", onPress: () => router.back() },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchMLRoutes();
  }, [terrain, maxDistance, monthOfTravel, preferredWeather, router]); // Dependencies are now the memoized values + router

  const handleRoutePress = (item: MLRoute) => {
    router.push({
      pathname: "/(tabs)/routes/MLRouteDetailsScreen",
      params: {
        routeName: item["Route Name"],
        routeData: JSON.stringify(item), 
        source: 'ml-model'
      }
    });
  };

  const handleBackPress = () => {
    router.back();
  };

  const styles = createStyles(theme, isDark);

  if (loading) {
    return (
      <View style={[styles.mlLoadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.mlLoadingText, { color: theme.text }]}>
          AI is analyzing the perfect routes for you...
        </Text>
        <Text style={[styles.mlLoadingSubText, { color: theme.textSecondary }]}>
          This may take a moment
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.mlEmptyContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="cloud-offline-outline" size={60} color={theme.error} />
        <Text style={[styles.mlEmptyText, { color: theme.text }]}>AI Engine Error</Text>
        <Text style={[styles.mlEmptySubText, { color: theme.textSecondary }]}>{error}</Text>
        <TouchableOpacity 
          style={[styles.mlRetryButton, { backgroundColor: theme.primary }]} 
          onPress={() => router.back()}
        >
          <Text style={styles.mlRetryButtonText}>Try Preferences Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!routes.length) {
    return (
      <View style={[styles.mlEmptyContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="compass-outline" size={60} color={theme.primary} />
        <Text style={[styles.mlEmptyText, { color: theme.text }]}>No Smart Matches Found</Text>
        <Text style={[styles.mlEmptySubText, { color: theme.textSecondary }]}>
          Our AI couldn't find a perfect match. Try adjusting your preferences!
        </Text>
        <TouchableOpacity 
          style={[styles.mlRetryButton, { backgroundColor: theme.primary }]} 
          onPress={() => router.back()}
        >
          <Text style={styles.mlRetryButtonText}>Adjust Preferences</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.mlContainer, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      {/* Enhanced Header */}
      <View style={[styles.mlHeaderContainer, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={styles.mlBackButton} onPress={handleBackPress} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme} activeOpacity={0.8}>
          <Ionicons name={isDark ? "sunny" : "moon"} size={20} color={theme.primary} />
        </TouchableOpacity>

        <View style={styles.mlHeaderContent}>
          <Text style={[styles.mlHeaderTitle, { color: theme.primary }]}>🤖 AI Recommendations</Text>
          
          <View style={styles.mlPreferencesChips}>
            {displayPreferences.terrain && (
              <View style={[styles.preferenceChip, { backgroundColor: theme.surfaceVariant }]}>
                <Text style={[styles.mlPreferenceChipText, { color: theme.textSecondary }]}>
                  {displayPreferences.terrain}
                </Text>
              </View>
            )}
            {displayPreferences.maxDistance && (
              <View style={[styles.preferenceChip, { backgroundColor: theme.surfaceVariant }]}>
                <Text style={[styles.mlPreferenceChipText, { color: theme.textSecondary }]}>
                  ≤ {displayPreferences.maxDistance}km
                </Text>
              </View>
            )}
            {displayPreferences.monthOfTravel && (
              <View style={[styles.preferenceChip, { backgroundColor: theme.surfaceVariant }]}>
                <Text style={[styles.mlPreferenceChipText, { color: theme.textSecondary }]}>
                  {displayPreferences.monthOfTravel}
                </Text>
              </View>
            )}
          </View>
          
          <Text style={[styles.mlResultsCount, { color: theme.textSecondary }]}>
            🏆 Top {routes.length} AI-ranked route{routes.length !== 1 ? "s" : ""} • Powered by ML
          </Text>
        </View>
      </View>

      <FlatList
        data={routes}
        keyExtractor={(item, index) => `${item["Route Name"]}-${index}`}
        renderItem={({ item, index }) => (
          <MLRouteItem 
            item={item} 
            index={index} 
            onPressRoute={handleRoutePress} 
            animationDelay={index * 150}
          />
        )}
        contentContainerStyle={styles.mlRoutesList}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const MLResultScreen = () => {
  return (
    <ThemeProvider>
      <MLResultScreenContent />
    </ThemeProvider>
  );
};

const createStyles = (theme: Theme, isDark: boolean) => StyleSheet.create({
  mlContainer: { 
    flex: 1 
  },
  mlLoadingContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    padding: 20 
  },
  mlLoadingText: { 
    fontSize: 18, 
    fontWeight: "600", 
    marginTop: 20, 
    textAlign: 'center' 
  },
  mlLoadingSubText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center'
  },
  mlEmptyContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    padding: 20 
  },
  mlEmptyText: { 
    fontSize: 20, 
    fontWeight: "bold", 
    marginTop: 20, 
    textAlign: "center" 
  },
  mlEmptySubText: { 
    fontSize: 15, 
    marginTop: 10, 
    textAlign: "center", 
    lineHeight: 22 
  },
  mlRetryButton: { 
    paddingHorizontal: 25, 
    paddingVertical: 12, 
    borderRadius: 25, 
    marginTop: 25,
    elevation: 2
  },
  mlRetryButtonText: { 
    color: "#FFFFFF", 
    fontSize: 16, 
    fontWeight: "600" 
  },

  mlHeaderContainer: { 
    borderBottomWidth: 1, 
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    elevation: 2,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  mlBackButton: { 
    position: 'absolute', 
    top: (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0) + 15, 
    left: 15, 
    zIndex: 10, 
    padding: 8,
    borderRadius: 20,
    backgroundColor: theme.surfaceVariant
  },
  themeToggle: {
    position: 'absolute',
    top: (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0) + 15,
    right: 15,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.surfaceVariant
  },
  mlHeaderContent: { 
    paddingHorizontal: 20, 
    paddingTop: 20, 
    paddingBottom: 20, 
    alignItems: 'center' 
  },
  mlHeaderTitle: { 
    fontSize: 24, 
    fontWeight: "bold", 
    marginBottom: 12 
  },
  mlPreferencesChips: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'center', 
    marginBottom: 12 
  },
  preferenceChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 4
  },
  mlPreferenceChipText: { 
    fontSize: 12, 
    fontWeight: '500' 
  },
  mlResultsCount: { 
    fontSize: 14, 
    textAlign: 'center' 
  },

  mlRoutesList: { 
    paddingHorizontal: 16, 
    paddingTop: 16, 
    paddingBottom: 20 
  },
  mlRouteCard: { 
    marginBottom: 20, 
    borderRadius: 16, 
    elevation: 3,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: theme.border,
    overflow: 'hidden'
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    zIndex: 1
  },
  mlRouteCardInner: { 
    flexDirection: "row", 
    overflow: 'hidden' 
  },
  mlRouteThumbnail: { 
    width: 80, 
    justifyContent: "center", 
    alignItems: "center", 
    paddingVertical: 20,
    borderRightWidth: 1,
    borderRightColor: theme.border
  },
  mlRankBadge: { 
    position: "absolute", 
    top: 8, 
    left: 8, 
    flexDirection: "row", 
    alignItems: "center", 
    paddingHorizontal: 6, 
    paddingVertical: 3, 
    borderRadius: 12,
    elevation: 2
  },
  mlRankText: { 
    color: "#FFFFFF", 
    fontSize: 10, 
    fontWeight: "bold", 
    marginLeft: 2 
  },
  
  mlRouteInfo: { 
    flex: 1, 
    padding: 16 
  },
  mlRouteName: { 
    fontSize: 18, 
    fontWeight: "700", 
    marginBottom: 8,
    lineHeight: 24
  },
  mlScoreContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: theme.surfaceVariant,
    borderRadius: 8
  },
  mlFinalScoreText: { 
    fontSize: 15, 
    fontWeight: 'bold', 
    marginLeft: 8,
    flex: 1
  },
  scoreIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8
  },
  mlRouteMeta: { 
    flexDirection: "row", 
    marginBottom: 12,
    flexWrap: 'wrap'
  },
  mlMetaItem: { 
    flexDirection: "row", 
    alignItems: "center", 
    marginRight: 16,
    marginBottom: 4
  },
  mlMetaText: { 
    fontSize: 13, 
    marginLeft: 6,
    fontWeight: '500'
  },
  eventsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: theme.secondary + '20',
    borderRadius: 6,
    alignSelf: 'flex-start'
  },
  eventsText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: theme.primary + '15',
    borderRadius: 8,
    marginTop: 8
  },
  expandButtonText: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 4
  },
  expandedContent: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: theme.border
  },
  
  // Score Breakdown Styles
  scoreBreakdown: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16
  },
  scoreBreakdownTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center'
  },
  scoreItem: {
    marginBottom: 12
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  scoreLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  scoreLabelText: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 6
  },
  scoreValue: {
    fontSize: 13,
    fontWeight: '700'
  },
  scoreBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden'
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3
  },

  // Weather Info Styles
  weatherContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  weatherTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8
  },
  weatherDetails: {
    gap: 8
  },
  weatherRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  weatherItem: {
    flex: 1,
    alignItems: 'center'
  },
  weatherTemp: {
    fontSize: 20,
    fontWeight: '700'
  },
  weatherDesc: {
    fontSize: 12,
    textTransform: 'capitalize',
    marginTop: 2
  },
  weatherLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  weatherValue: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2
  },

  mlExploreChevron: { 
    justifyContent: 'center', 
    alignItems: 'center', 
    paddingHorizontal: 12,
    borderLeftWidth: 1,
    borderLeftColor: theme.border
  }
});

export default MLResultScreen;