// pages/MLRouteDetailsScreen.tsx
import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  createContext,
  useMemo,
} from 'react';
import axios from 'axios';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Linking,
  Share,
  StatusBar,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const HEADER_MAX_HEIGHT = 280;
const HEADER_MIN_HEIGHT = 100;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

// Theme definitions (same as previous screens)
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
  background: '#FFFFFF',
  surface: '#F8F9FA',
  surfaceVariant: '#F1F3F4',
  primary: '#4CAF50',
  primaryVariant: '#388E3C',
  secondary: '#2196F3',
  text: '#212121',
  textSecondary: '#666666',
  textTertiary: '#999999',
  border: '#E0E0E0',
  accent: '#FF5722',
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  card: '#FFFFFF',
  shadow: '#00000020',
};

const darkTheme: Theme = {
  background: '#0D1117',
  surface: '#161B22',
  surfaceVariant: '#21262D',
  primary: '#58A6FF',
  primaryVariant: '#4493F8',
  secondary: '#03DAC6',
  text: '#C9D1D9',
  textSecondary: '#8B949E',
  textTertiary: '#6E7681',
  border: '#30363D',
  accent: '#FF6B35',
  success: '#238636',
  warning: '#D29922',
  error: '#DA3633',
  card: '#161B22',
  shadow: '#00000040',
};

// Theme Context
const ThemeContext = createContext<{
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}>({
  theme: darkTheme,
  isDark: true,
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isDark, setIsDark] = useState(true);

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

// Enhanced Type definitions for ML Route
interface MLRoute {
  'Route Name': string;
  'Total Distance (km)': number;
  'Districts cover': string;
  Avg_Sentiment: number;
  Events_In_Chosen_Month: number;
  Distance_Fitness: number;
  Base_Attractiveness_Normalized: number;
  Final_Score: number;
  'Main Cities Covered'?: string;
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
  terrain?: string;
  routeDescription?: string;
}

interface GeminiAdvice {
  overview: string;
  bestTimeToRide: string;
  preparations: string[];
  highlights: string[];
  challenges: string[];
  safetyTips: string[];
  localTips: string[];
  weatherConsiderations: string;
}

interface RouteAnalysis {
  difficulty: 'Easy' | 'Moderate' | 'Challenging' | 'Expert';
  scenicRating: number;
  trafficLevel: 'Low' | 'Medium' | 'High';
  recommendedDuration: string;
  fitnessLevel: 'Beginner' | 'Intermediate' | 'Advanced';
}

const createFallbackAdvice = (mlRoute: MLRoute): GeminiAdvice => ({
  overview: `The ${mlRoute['Route Name']} is a ${mlRoute['Total Distance (km)']}km cycling route through ${mlRoute['Districts cover']}, offering a great blend of natural beauty and cultural experiences. AI analysis couldn't be loaded, but enjoy the ride!`,
  bestTimeToRide:
    'Early morning (6-8 AM) or late afternoon (4-6 PM) generally offers pleasant temperatures and light.',
  preparations: [
    'Hydration pack or water bottles',
    'Energy snacks',
    'Basic repair kit',
    'Sun protection (hat, sunscreen)',
    'Helmet and appropriate cycling gear',
  ],
  highlights: [
    'Scenic landscapes',
    'Local markets',
    'Cultural landmarks',
    'Photo opportunities along the way',
  ],
  challenges: [
    'Be mindful of your energy levels over the distance',
    'Weather can change, be prepared',
    'Some sections might have varied terrain or traffic',
  ],
  safetyTips: [
    'Always wear a helmet',
    'Ensure your bike is in good working order',
    'Stay visible, especially in low light',
    'Inform someone of your route and estimated return time',
    'Carry emergency contacts',
  ],
  localTips: [
    'Be respectful of local customs and traditions',
    'Try local food and drinks at safe spots',
    'Engage politely with local communities',
    'Support local businesses if possible',
  ],
  weatherConsiderations:
    'Always check the latest weather forecast before starting your ride and pack accordingly.',
});

const MLRouteDetailsScreen = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  const params = useLocalSearchParams();
  const router = useRouter();

  // Parse ML route data
  const mlRoute: MLRoute | null = useMemo(() => {
    try {
      if (params.routeData) {
        return JSON.parse(params.routeData as string);
      }
      return null;
    } catch (error) {
      console.error('Error parsing ML route data:', error);
      return null;
    }
  }, [params.routeData]);

  const [favorite, setFavorite] = useState<boolean>(false);
  const [geminiAdvice, setGeminiAdvice] = useState<GeminiAdvice | null>(null);
  const [routeAnalysis, setRouteAnalysis] = useState<RouteAnalysis | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [forecastData, setForecastData] = useState<any[]>([]);
  const scrollY = useRef(new Animated.Value(0)).current;

  // API Configuration
  const GEMINI_API_KEY = 'AIzaSyCLEL29XoQruzxAnCRwcso4Yyfl-pg-J9s'; // Replace with your actual API key
  const OPENWEATHER_API_KEY = '2a6a6470635eba7b2b7c94cb528ee610';
  const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';

  useEffect(() => {
    if (mlRoute) {
      // Run the functions directly in the effect body, not passing the functions themselves
      const fetchAdvice = async () => {
        try {
          setLoading(true);
          await fetchGeminiAdvice(mlRoute, setGeminiAdvice);
        } finally {
          setLoading(false);
        }
      };

      // Generate route analysis immediately (synchronously)
      generateRouteAnalysis(mlRoute, setRouteAnalysis);

      // Fetch advice asynchronously
      fetchAdvice();

      // Fetch forecast data
      if (mlRoute.currentWeather) {
        fetchForecastData();
      }
    }
  }, [mlRoute]);

  const fetchGeminiAdvice = async (
    route: MLRoute,
    setGeminiAdvice: React.Dispatch<React.SetStateAction<GeminiAdvice | null>>
  ) => {
    if (!GEMINI_API_KEY) {
      console.warn(
        'Gemini API Key is not set or is invalid. Using fallback advice.'
      );
      setGeminiAdvice(createFallbackAdvice(route));
      return;
    }

    const prompt = `
        As a cycling expert and local guide for Sri Lanka, provide detailed advice for this cycling route:
        Route: ${route['Route Name']}
        Distance: ${route['Total Distance (km)']} km
        Districts: ${route['Districts cover']}
        AI Score: ${route['Final_Score'].toFixed(2)}/3.0
        Attractiveness: ${(
          route['Base_Attractiveness_Normalized'] * 100
        ).toFixed(0)}%
        Sentiment Score: ${(route['Avg_Sentiment'] * 100).toFixed(0)}%
        Events This Month: ${route['Events_In_Chosen_Month']}
        Current Weather: ${
          route.currentWeather
            ? `${route.currentWeather.weather}, ${route.currentWeather.temperature}°C`
            : 'Unknown'
        }
        
        Provide a comprehensive JSON response *only*. Do not add any text before or after the JSON.
        Use this exact structure:
        {
          "overview": "Brief overview (2-3 sentences) of the route and why it's special.",
          "bestTimeToRide": "Best time of day and season recommendations (e.g., 'Early mornings (6-9 AM) are ideal, especially from December to March.').",
          "preparations": ["List 3-5 essential items to bring.", "Brief physical preparation advice."],
          "highlights": ["List 3-5 key attractions, scenic spots, or cultural points of interest."],
          "challenges": ["List 2-4 potential difficulties or areas to be cautious about (terrain, traffic, weather)."],
          "safetyTips": ["List 3-5 crucial safety recommendations and emergency preparedness tips."],
          "localTips": ["List 2-4 local insights, cultural etiquette, or best food stops."],
          "weatherConsiderations": "Brief, weather-specific advice for this route (1-2 sentences based on general climate or provided current weather if relevant)."
        }
        Focus on practical, actionable advice for cyclists in Sri Lanka. Be specific and concise.
      `;

    try {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.6,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json', // Request JSON directly
          },
          safetySettings: [
            // Recommended safety settings
            {
              category: 'HARM_CATEGORY_HARASSMENT',
              threshold: 'BLOCK_MEDIUM_AND_ABOVE',
            },
            {
              category: 'HARM_CATEGORY_HATE_SPEECH',
              threshold: 'BLOCK_MEDIUM_AND_ABOVE',
            },
            {
              category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
              threshold: 'BLOCK_MEDIUM_AND_ABOVE',
            },
            {
              category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
              threshold: 'BLOCK_MEDIUM_AND_ABOVE',
            },
          ],
        },
        { headers: { 'Content-Type': 'application/json' } }
      );

      // Validate response structure
      if (
        !response.data ||
        !response.data.candidates ||
        response.data.candidates.length === 0
      ) {
        console.error(
          'Gemini Response Error: No candidates found in response.',
          response.data
        );
        throw new Error('Gemini did not return any content candidates.');
      }

      const generatedText =
        response.data.candidates[0]?.content?.parts?.[0]?.text;

      if (!generatedText) {
        console.error(
          'Gemini Response Error: No text found in candidate part.',
          response.data.candidates[0]
        );
        throw new Error('Gemini returned empty text content.');
      }

      // Gemini now directly returns JSON if responseMimeType is set,
      // but good to keep robust parsing for safety or if mime type isn't respected.
      let adviceObject: GeminiAdvice;
      try {
        // Try to parse directly if responseMimeType: "application/json" worked as expected
        if (typeof generatedText === 'string') {
          // Remove potential markdown backticks if they still appear
          const cleanedText = generatedText
            .replace(/^```json\s*/, '')
            .replace(/\s*```$/, '')
            .trim();
          adviceObject = JSON.parse(cleanedText);
        } else if (typeof generatedText === 'object') {
          // If it's already an object (due to responseMimeType)
          adviceObject = generatedText as GeminiAdvice;
        } else {
          throw new Error('Unexpected format for generated text.');
        }
        setGeminiAdvice(adviceObject);
      } catch (parseError) {
        console.error('Failed to parse JSON from Gemini response:', parseError);
        console.error('Raw Gemini response text/object:', generatedText);
        throw new Error('Failed to parse AI advice JSON.');
      }
    } catch (error) {
      console.error('Error fetching Gemini advice:', error);
      if (axios.isAxiosError(error)) {
        const apiError = error.response?.data?.error;
        const errorMessage = apiError?.message || error.message;
        console.error(
          'Axios Error Details:',
          error.response?.data || errorMessage
        );
        Alert.alert(
          'AI Advice Error',
          `Could not fetch AI advice: ${errorMessage}. Using fallback advice.`
        );
      } else {
        Alert.alert(
          'AI Advice Error',
          `An unexpected error occurred: ${
            (error as Error).message
          }. Using fallback advice.`
        );
      }
      setGeminiAdvice(createFallbackAdvice(route)); // Use fallback on any error
    }
  };

  // --- Generate Route Analysis Function ---
  // This function assumes `setRouteAnalysis` is available from useState.
  // The `route` parameter (MLRoute) will be passed from your useEffect hook.
  const generateRouteAnalysis = (
    route: MLRoute,
    setRouteAnalysis: React.Dispatch<React.SetStateAction<RouteAnalysis | null>>
  ) => {
    const distance = route['Total Distance (km)'];
    const attractiveness = route['Base_Attractiveness_Normalized'];
    // const sentiment = route["Avg_Sentiment"]; // Not directly used in this version's logic

    let difficulty: RouteAnalysis['difficulty'] = 'Easy';
    if (distance > 80) difficulty = 'Expert';
    else if (distance > 60) difficulty = 'Challenging';
    else if (distance > 40) difficulty = 'Moderate';

    let fitnessLevel: RouteAnalysis['fitnessLevel'] = 'Beginner';
    if (distance > 70) fitnessLevel = 'Advanced';
    else if (distance > 45) fitnessLevel = 'Intermediate';

    const scenicRating = Math.min(
      5,
      Math.max(1, Math.round(attractiveness * 5))
    );

    const estimatedHours = Math.round((distance / 17.5) * 10) / 10; // Assuming 17.5 km/h avg
    const recommendedDuration =
      estimatedHours < 1
        ? `${Math.round(estimatedHours * 60)} minutes`
        : `${Math.floor(estimatedHours)}h ${Math.round(
            (estimatedHours % 1) * 60
          )}min`;

    const trafficLevel: RouteAnalysis['trafficLevel'] = route['Districts cover']
      .toLowerCase()
      .includes('colombo')
      ? 'High' // Case-insensitive
      : route['Districts cover'].split(',').length > 2
      ? 'Medium'
      : 'Low';

    setRouteAnalysis({
      difficulty,
      scenicRating,
      trafficLevel,
      recommendedDuration,
      fitnessLevel,
    });
  };
  const fetchForecastData = async () => {
    if (!mlRoute?.currentWeather) {
      return; // Add the return statement here to complete the early return
    }

    try {
      const districts = mlRoute['Districts cover'].split(',');
      const city = districts[0].trim();

      const response = await axios.get(
        `${OPENWEATHER_BASE_URL}/forecast?q=${city},LK&appid=${OPENWEATHER_API_KEY}&units=metric`
      );

      const dailyData = response.data.list
        .filter((item: any, index: number) => index % 8 === 0)
        .slice(0, 5);
      setForecastData(dailyData);
    } catch (error) {
      console.error('Error fetching forecast data:', error);
      setForecastData([]);
    }
  };

  // Animation values
  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp',
  });

  const titleOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [0, 0.5, 1],
    extrapolate: 'clamp',
  });

  const shareRoute = async () => {
    try {
      const shareText = mlRoute
        ? `🚴‍♂️ Check out this AI-recommended cycling route: ${
            mlRoute['Route Name']
          } (${mlRoute['Total Distance (km)']}km) through ${
            mlRoute['Districts cover']
          }. AI Score: ${mlRoute.Final_Score.toFixed(2)}/3.0 ⭐`
        : 'Check out this amazing AI-recommended cycling route!';

      await Share.share({
        message: shareText,
        title: 'EcoCycle Sri Lanka - AI Route Recommendation',
      });
    } catch (error: any) {
      Alert.alert('Share Failed', error.message);
    }
  };

  const openInMaps = () => {
  if (mlRoute && mlRoute["Districts cover"]) {
    router.push({
      pathname: '/VoiceNavigation',
      params: {
        routeData: JSON.stringify(mlRoute),
      },
    });
  } else {
    Alert.alert("Error", "Route information not available");
  }
};

  const handleBackPress = () => {
    router.back();
  };

  const getScoreColor = (score: number): string => {
    if (score >= 2.8) return theme.success;
    if (score >= 2.5) return theme.warning;
    return theme.textTertiary;
  };

  const getDifficultyColor = (difficulty: string): string => {
    switch (difficulty) {
      case 'Easy':
        return theme.success;
      case 'Moderate':
        return theme.warning;
      case 'Challenging':
        return theme.accent;
      case 'Expert':
        return theme.error;
      default:
        return theme.textTertiary;
    }
  };

  const styles = createStyles(theme, isDark);

  if (!mlRoute) {
    return (
      <View
        style={[styles.errorContainer, { backgroundColor: theme.background }]}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <Ionicons name="alert-circle-outline" size={60} color={theme.error} />
        <Text style={[styles.errorText, { color: theme.text }]}>
          Route information not available
        </Text>
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: theme.primary }]}
          onPress={handleBackPress}
        >
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Back button and theme toggle */}
      <TouchableOpacity
        style={[
          styles.backButtonFloating,
          { backgroundColor: theme.surface + 'CC' },
        ]}
        onPress={handleBackPress}
        activeOpacity={0.7}
      >
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.themeToggleFloating,
          { backgroundColor: theme.surface + 'CC' },
        ]}
        onPress={toggleTheme}
        activeOpacity={0.7}
      >
        <Ionicons
          name={isDark ? 'sunny' : 'moon'}
          size={20}
          color={theme.primary}
        />
      </TouchableOpacity>

      {/* Enhanced Header */}
      <Animated.View
        style={[
          styles.header,
          { height: headerHeight, backgroundColor: theme.surface },
        ]}
      >
        <Animated.View
          style={[styles.headerBackground, { opacity: headerOpacity }]}
        >
          <LinearGradient
            colors={[theme.primary + '40', theme.secondary + '20']}
            style={styles.gradientBackground}
          >
            <View style={styles.headerContent}>
              <View
                style={[
                  styles.scoreCircle,
                  { backgroundColor: getScoreColor(mlRoute.Final_Score) },
                ]}
              >
                <Text style={styles.scoreValue}>
                  {mlRoute.Final_Score.toFixed(2)}
                </Text>
                <Text style={styles.scoreLabel}>AI Score</Text>
              </View>
              <View style={styles.headerInfo}>
                <Text style={[styles.routeName, { color: theme.text }]}>
                  {mlRoute['Route Name']}
                </Text>
                <View style={styles.routeStats}>
                  <View style={styles.routeStat}>
                    <Ionicons
                      name="bicycle-outline"
                      size={16}
                      color={theme.primary}
                    />
                    <Text
                      style={[
                        styles.routeStatText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {mlRoute['Total Distance (km)']} km
                    </Text>
                  </View>
                  <View style={styles.routeStat}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={theme.accent}
                    />
                    <Text
                      style={[
                        styles.routeStatText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {mlRoute['Districts cover']}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View
          style={[
            styles.headerTitle,
            {
              opacity: titleOpacity,
              backgroundColor: theme.surface,
            },
          ]}
        >
          <Text
            style={[styles.headerTitleText, { color: theme.text }]}
            numberOfLines={1}
          >
            🤖 {mlRoute['Route Name']}
          </Text>
        </Animated.View>
      </Animated.View>

      <Animated.ScrollView
        contentContainerStyle={styles.scrollViewContent}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        showsVerticalScrollIndicator={false}
      >
        {/* Action Buttons */}
        <View
          style={[
            styles.actionButtonsContainer,
            { backgroundColor: theme.surface, borderBottomColor: theme.border },
          ]}
        >
          <TouchableOpacity style={styles.actionButton} onPress={openInMaps}>
            <View
              style={[styles.actionIcon, { backgroundColor: theme.success }]}
            >
              <Ionicons name="navigate-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={[styles.actionText, { color: theme.text }]}>
              Navigate
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setFavorite(!favorite)}
          >
            <View
              style={[styles.actionIcon, { backgroundColor: theme.warning }]}
            >
              <Ionicons
                name={favorite ? 'heart' : 'heart-outline'}
                size={20}
                color="#FFFFFF"
              />
            </View>
            <Text style={[styles.actionText, { color: theme.text }]}>
              {favorite ? 'Saved' : 'Save'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={shareRoute}>
            <View
              style={[styles.actionIcon, { backgroundColor: theme.secondary }]}
            >
              <Ionicons name="share-social-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={[styles.actionText, { color: theme.text }]}>
              Share
            </Text>
          </TouchableOpacity>
        </View>

        {/* Route Analysis Card */}
        {routeAnalysis && (
          <View
            style={[styles.sectionContainer, { backgroundColor: theme.card }]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              🎯 Route Analysis
            </Text>

            <View style={styles.analysisGrid}>
              <View style={styles.analysisItem}>
                <Text
                  style={[styles.analysisLabel, { color: theme.textSecondary }]}
                >
                  Difficulty
                </Text>
                <View style={styles.analysisValueContainer}>
                  <View
                    style={[
                      styles.difficultyBadge,
                      {
                        backgroundColor:
                          getDifficultyColor(routeAnalysis.difficulty) + '20',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.analysisValue,
                        { color: getDifficultyColor(routeAnalysis.difficulty) },
                      ]}
                    >
                      {routeAnalysis.difficulty}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.analysisItem}>
                <Text
                  style={[styles.analysisLabel, { color: theme.textSecondary }]}
                >
                  Duration
                </Text>
                <Text style={[styles.analysisValue, { color: theme.text }]}>
                  {routeAnalysis.recommendedDuration}
                </Text>
              </View>

              <View style={styles.analysisItem}>
                <Text
                  style={[styles.analysisLabel, { color: theme.textSecondary }]}
                >
                  Scenic Rating
                </Text>
                <View style={styles.starsContainer}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={
                        star <= routeAnalysis.scenicRating
                          ? 'star'
                          : 'star-outline'
                      }
                      size={16}
                      color={theme.warning}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.analysisItem}>
                <Text
                  style={[styles.analysisLabel, { color: theme.textSecondary }]}
                >
                  Fitness Level
                </Text>
                <Text style={[styles.analysisValue, { color: theme.text }]}>
                  {routeAnalysis.fitnessLevel}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* AI Advice Section */}
        {loading ? (
          <View
            style={[styles.sectionContainer, { backgroundColor: theme.card }]}
          >
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text
                style={[styles.loadingText, { color: theme.textSecondary }]}
              >
                🤖 AI is analyzing your route...
              </Text>
            </View>
          </View>
        ) : (
          geminiAdvice && (
            <>
              {/* Overview */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  🤖 AI Route Overview
                </Text>
                <Text
                  style={[styles.overviewText, { color: theme.textSecondary }]}
                >
                  {geminiAdvice.overview}
                </Text>
              </View>

              {/* Best Time to Ride */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  ⏰ Best Time to Ride
                </Text>
                <Text
                  style={[styles.adviceText, { color: theme.textSecondary }]}
                >
                  {geminiAdvice.bestTimeToRide}
                </Text>
              </View>

              {/* Preparations */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  🎒 Essential Preparations
                </Text>
                {geminiAdvice.preparations.map((prep, index) => (
                  <View key={index} style={styles.listItem}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={theme.success}
                    />
                    <Text
                      style={[
                        styles.listItemText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {prep}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Highlights */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  ✨ Route Highlights
                </Text>
                {geminiAdvice.highlights.map((highlight, index) => (
                  <View key={index} style={styles.listItem}>
                    <Ionicons name="star" size={16} color={theme.warning} />
                    <Text
                      style={[
                        styles.listItemText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {highlight}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Challenges */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  ⚠️ Potential Challenges
                </Text>
                {geminiAdvice.challenges.map((challenge, index) => (
                  <View key={index} style={styles.listItem}>
                    <Ionicons
                      name="alert-circle"
                      size={16}
                      color={theme.accent}
                    />
                    <Text
                      style={[
                        styles.listItemText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {challenge}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Safety Tips */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  🛡️ Safety Tips
                </Text>
                {geminiAdvice.safetyTips.map((tip, index) => (
                  <View key={index} style={styles.listItem}>
                    <Ionicons
                      name="shield-checkmark"
                      size={16}
                      color={theme.error}
                    />
                    <Text
                      style={[
                        styles.listItemText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {tip}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Local Tips */}
              <View
                style={[
                  styles.sectionContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  🏘️ Local Insider Tips
                </Text>
                {geminiAdvice.localTips.map((tip, index) => (
                  <View key={index} style={styles.listItem}>
                    <Ionicons name="bulb" size={16} color={theme.secondary} />
                    <Text
                      style={[
                        styles.listItemText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {tip}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )
        )}

        {/* Weather Section */}
        {mlRoute.currentWeather && (
          <View
            style={[styles.weatherContainer, { backgroundColor: theme.card }]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              🌤️ Weather Information
            </Text>

            <View
              style={[
                styles.currentWeatherCard,
                { backgroundColor: theme.surfaceVariant },
              ]}
            >
              <View style={styles.weatherHeader}>
                <Text style={[styles.weatherTitle, { color: theme.text }]}>
                  Current Conditions
                </Text>
                <Text style={[styles.weatherTemp, { color: theme.primary }]}>
                  {Math.round(mlRoute.currentWeather.temperature)}°C
                </Text>
              </View>

              <View style={styles.weatherDetails}>
                <View style={styles.weatherDetailItem}>
                  <Ionicons
                    name="eye-outline"
                    size={16}
                    color={theme.textTertiary}
                  />
                  <Text
                    style={[
                      styles.weatherDetailText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Feels like {Math.round(mlRoute.currentWeather.feelsLike)}°C
                  </Text>
                </View>
                <View style={styles.weatherDetailItem}>
                  <Ionicons
                    name="water-outline"
                    size={16}
                    color={theme.textTertiary}
                  />
                  <Text
                    style={[
                      styles.weatherDetailText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Humidity {mlRoute.currentWeather.humidity}%
                  </Text>
                </View>
                <View style={styles.weatherDetailItem}>
                  <Ionicons
                    name="leaf-outline"
                    size={16}
                    color={theme.textTertiary}
                  />
                  <Text
                    style={[
                      styles.weatherDetailText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Wind {mlRoute.currentWeather.windSpeed.toFixed(1)} m/s
                  </Text>
                </View>
              </View>
            </View>

            {/* 5-Day Forecast */}
            {forecastData.length > 0 && (
              <View style={styles.forecastSection}>
                <Text style={[styles.forecastTitle, { color: theme.text }]}>
                  5-Day Forecast
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {forecastData.map((day, index) => (
                    <View
                      key={index}
                      style={[
                        styles.forecastDay,
                        { backgroundColor: theme.surfaceVariant },
                      ]}
                    >
                      <Text
                        style={[
                          styles.forecastDate,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {new Date(day.dt * 1000).toLocaleDateString('en-US', {
                          weekday: 'short',
                        })}
                      </Text>
                      <Ionicons
                        name={
                          day.weather[0].main === 'Clear'
                            ? 'sunny-outline'
                            : day.weather[0].main === 'Clouds'
                            ? 'cloudy-outline'
                            : day.weather[0].main === 'Rain'
                            ? 'rainy-outline'
                            : 'partly-sunny-outline'
                        }
                        size={24}
                        color={theme.warning}
                      />
                      <Text
                        style={[styles.forecastTemp, { color: theme.text }]}
                      >
                        {Math.round(day.main.temp)}°C
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Weather Considerations */}
            {geminiAdvice?.weatherConsiderations && (
              <View
                style={[
                  styles.weatherAdviceCard,
                  { backgroundColor: theme.primary + '15' },
                ]}
              >
                <Ionicons
                  name="umbrella-outline"
                  size={20}
                  color={theme.primary}
                />
                <Text style={[styles.weatherAdviceText, { color: theme.text }]}>
                  {geminiAdvice.weatherConsiderations}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ML Score Breakdown */}
        <View
          style={[styles.sectionContainer, { backgroundColor: theme.card }]}
        >
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            📊 AI Score Breakdown
          </Text>

          <View style={styles.scoreBreakdownContainer}>
            <View style={styles.scoreBreakdownItem}>
              <View style={styles.scoreBreakdownHeader}>
                <Text
                  style={[
                    styles.scoreBreakdownLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Distance Fitness
                </Text>
                <Text
                  style={[styles.scoreBreakdownValue, { color: theme.success }]}
                >
                  {(mlRoute.Distance_Fitness * 100).toFixed(0)}%
                </Text>
              </View>
              <View
                style={[styles.scoreBar, { backgroundColor: theme.border }]}
              >
                <View
                  style={[
                    styles.scoreBarFill,
                    {
                      backgroundColor: theme.success,
                      width: `${mlRoute.Distance_Fitness * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.scoreBreakdownItem}>
              <View style={styles.scoreBreakdownHeader}>
                <Text
                  style={[
                    styles.scoreBreakdownLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Attractiveness
                </Text>
                <Text
                  style={[styles.scoreBreakdownValue, { color: theme.warning }]}
                >
                  {(mlRoute.Base_Attractiveness_Normalized * 100).toFixed(0)}%
                </Text>
              </View>
              <View
                style={[styles.scoreBar, { backgroundColor: theme.border }]}
              >
                <View
                  style={[
                    styles.scoreBarFill,
                    {
                      backgroundColor: theme.warning,
                      width: `${mlRoute.Base_Attractiveness_Normalized * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.scoreBreakdownItem}>
              <View style={styles.scoreBreakdownHeader}>
                <Text
                  style={[
                    styles.scoreBreakdownLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  User Sentiment
                </Text>
                <Text
                  style={[
                    styles.scoreBreakdownValue,
                    { color: theme.secondary },
                  ]}
                >
                  {(mlRoute.Avg_Sentiment * 100).toFixed(0)}%
                </Text>
              </View>
              <View
                style={[styles.scoreBar, { backgroundColor: theme.border }]}
              >
                <View
                  style={[
                    styles.scoreBarFill,
                    {
                      backgroundColor: theme.secondary,
                      width: `${mlRoute.Avg_Sentiment * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>

        {/* Events Section */}
        {mlRoute.Events_In_Chosen_Month > 0 && (
          <View
            style={[styles.sectionContainer, { backgroundColor: theme.card }]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              🎉 Events This Month
            </Text>
            <View
              style={[
                styles.eventsCard,
                { backgroundColor: theme.secondary + '15' },
              ]}
            >
              <Ionicons name="calendar" size={24} color={theme.secondary} />
              <View style={styles.eventsContent}>
                <Text style={[styles.eventsTitle, { color: theme.text }]}>
                  {mlRoute.Events_In_Chosen_Month} Local Event
                  {mlRoute.Events_In_Chosen_Month !== 1 ? 's' : ''}
                </Text>
                <Text
                  style={[
                    styles.eventsDescription,
                    { color: theme.textSecondary },
                  ]}
                >
                  Experience local culture and festivities during your ride
                  through {mlRoute['Districts cover']}.
                </Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </Animated.ScrollView>
    </View>
  );
};

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    backButtonFloating: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 50 : 35,
      left: 15,
      zIndex: 10,
      padding: 10,
      borderRadius: 25,
    },
    themeToggleFloating: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 50 : 35,
      right: 15,
      zIndex: 10,
      padding: 10,
      borderRadius: 25,
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    errorText: {
      fontSize: 18,
      textAlign: 'center',
      marginTop: 20,
      marginBottom: 30,
    },
    retryButton: {
      paddingHorizontal: 25,
      paddingVertical: 12,
      borderRadius: 25,
    },
    retryButtonText: {
      color: '#FFFFFF',
      fontWeight: 'bold',
      fontSize: 16,
    },
    header: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      overflow: 'hidden',
      zIndex: 1,
    },
    headerBackground: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      width: '100%',
      height: '100%',
    },
    gradientBackground: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    headerContent: {
      padding: 20,
      flexDirection: 'row',
      alignItems: 'center',
    },
    scoreCircle: {
      width: 70,
      height: 70,
      borderRadius: 35,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 15,
    },
    scoreValue: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#FFFFFF',
    },
    scoreLabel: {
      fontSize: 10,
      color: '#FFFFFF',
      opacity: 0.9,
    },
    headerInfo: {
      flex: 1,
    },
    routeName: {
      fontSize: 22,
      fontWeight: 'bold',
      marginBottom: 8,
    },
    routeStats: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    routeStat: {
      flexDirection: 'row',
      alignItems: 'center',
      marginRight: 15,
      marginBottom: 4,
    },
    routeStatText: {
      fontSize: 14,
      marginLeft: 6,
      fontWeight: '500',
    },
    headerTitle: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: HEADER_MIN_HEIGHT,
      paddingHorizontal: 20,
      justifyContent: 'center',
    },
    headerTitleText: {
      fontSize: 18,
      fontWeight: 'bold',
    },
    scrollViewContent: {
      paddingTop: HEADER_MAX_HEIGHT,
    },
    actionButtonsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      paddingVertical: 20,
      marginBottom: 8,
      borderBottomWidth: 1,
    },
    actionButton: {
      alignItems: 'center',
    },
    actionIcon: {
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 8,
    },
    actionText: {
      fontSize: 12,
      fontWeight: '600',
    },
    sectionContainer: {
      padding: 20,
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 16,
    },
    loadingContainer: {
      alignItems: 'center',
      paddingVertical: 20,
    },
    loadingText: {
      fontSize: 16,
      marginTop: 12,
      textAlign: 'center',
    },
    overviewText: {
      fontSize: 16,
      lineHeight: 24,
    },
    adviceText: {
      fontSize: 15,
      lineHeight: 22,
    },
    listItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: 12,
    },
    listItemText: {
      fontSize: 15,
      lineHeight: 22,
      marginLeft: 12,
      flex: 1,
    },
    analysisGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    analysisItem: {
      width: '48%',
      marginBottom: 16,
    },
    analysisLabel: {
      fontSize: 14,
      marginBottom: 6,
      fontWeight: '500',
    },
    analysisValue: {
      fontSize: 16,
      fontWeight: 'bold',
    },
    analysisValueContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    difficultyBadge: {
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
    },
    starsContainer: {
      flexDirection: 'row',
    },
    weatherContainer: {
      padding: 20,
      marginBottom: 8,
    },
    currentWeatherCard: {
      padding: 16,
      borderRadius: 12,
      marginBottom: 16,
    },
    weatherHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    weatherTitle: {
      fontSize: 16,
      fontWeight: '600',
    },
    weatherTemp: {
      fontSize: 24,
      fontWeight: 'bold',
    },
    weatherDetails: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    weatherDetailItem: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    weatherDetailText: {
      fontSize: 12,
      marginLeft: 4,
    },
    forecastSection: {
      marginBottom: 16,
    },
    forecastTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 12,
    },
    forecastDay: {
      alignItems: 'center',
      marginRight: 12,
      padding: 12,
      borderRadius: 8,
      minWidth: 70,
    },
    forecastDate: {
      fontSize: 12,
      marginBottom: 8,
    },
    forecastTemp: {
      fontSize: 14,
      fontWeight: 'bold',
      marginTop: 8,
    },
    weatherAdviceCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      padding: 16,
      borderRadius: 12,
    },
    weatherAdviceText: {
      fontSize: 14,
      lineHeight: 20,
      marginLeft: 12,
      flex: 1,
    },
    scoreBreakdownContainer: {
      marginTop: 8,
    },
    scoreBreakdownItem: {
      marginBottom: 16,
    },
    scoreBreakdownHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    scoreBreakdownLabel: {
      fontSize: 14,
      fontWeight: '500',
    },
    scoreBreakdownValue: {
      fontSize: 16,
      fontWeight: 'bold',
    },
    scoreBar: {
      height: 8,
      borderRadius: 4,
      overflow: 'hidden',
    },
    scoreBarFill: {
      height: '100%',
      borderRadius: 4,
    },
    eventsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderRadius: 12,
    },
    eventsContent: {
      marginLeft: 16,
      flex: 1,
    },
    eventsTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      marginBottom: 4,
    },
    eventsDescription: {
      fontSize: 14,
      lineHeight: 20,
    },
    bottomSpacer: {
      height: 30,
    },
  });

export default MLRouteDetailsScreen;
