import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

const { width } = Dimensions.get("window");
const HEADER_MAX_HEIGHT = 250;
const HEADER_MIN_HEIGHT = 90;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

// Type definitions
interface Route {
  _id?: string;
  routeName?: string;
  routeDescription?: string;
  totalDistance?: number;
  mainCitiesCovered?: string;
  terrainType?: string;
}

interface Factor {
  factor: string;
  points: number;
  events?: number;
}

interface RouteDetails {
  trafficInfo?: {
    congestion?: string;
    duration?: string;
  };
  factors?: Factor[];
}

const RouteDetailsScreen = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  
  // Get passed data from URL params
  const routeName = params.routeName as string || "Unnamed Route";
  const score = params.score ? Number(params.score) : 0;
  
  // Parse route data and details
  let route: Route | null = null;
  let details: RouteDetails | null = null;
  
  try {
    // Parse routeData from JSON string
    if (params.routeData) {
      route = JSON.parse(params.routeData as string);
    }
    
    // Parse details from JSON string
    if (params.details) {
      details = JSON.parse(params.details as string);
    }
  } catch (error) {
    console.error("Error parsing route data:", error);
  }

  const [favorite, setFavorite] = useState<boolean>(false);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [forecastData, setForecastData] = useState<any[]>([]);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [trafficData, setTrafficData] = useState({
    congestion: "Low",          // Default congestion level
    duration: "Unknown",        // Default duration
    bestTimeToStart: "7:00 AM", // Default best time to start
  });

  // OpenWeather API key (replace with your own)
  const API_KEY = "2a6a6470635eba7b2b7c94cb528ee610";
  const BASE_URL = "https://api.openweathermap.org/data/2.5";
  const GOOGLE_MAPS_API_KEY = "AIzaSyAOeL-fUON761cUmmht44wZNFARhVozfe0";
  const GOOGLE_DIRECTIONS_URL = "https://maps.googleapis.com/maps/api/directions/json"; // Google Directions API endpoint

  // Fetch weather data when component mounts or route changes
  useEffect(() => {
    if (route?.mainCitiesCovered) {
      const cities = route.mainCitiesCovered.split(",").map(city => city.trim());
      fetchWeatherData(cities[0]); // Using first city 
      fetchForecastData(cities[0]);
      const updateTrafficData = async () => {
        const startCity = cities[0];              // Origin city for traffic data
        const endCity = cities[cities.length - 1]; // Destination city for traffic data
        await fetchTrafficData(startCity, endCity); // Fetch real-time traffic data
        
      
      };
      updateTrafficData();
    }
  }, [route?.mainCitiesCovered]);

  const fetchWeatherData = async (city: string) => {
    try {
      const response = await axios.get(
        `${BASE_URL}/weather?q=${city},LK&appid=${API_KEY}&units=metric`
      );
      setWeatherData({
        condition: response.data.weather[0].main,
        temperature: Math.round(response.data.main.temp),
        humidity: `${response.data.main.humidity}%`,
        wind: `${Math.round(response.data.wind.speed * 3.6)} km/h`
      });
    } catch (error) {
      console.error("Error fetching weather data:", error);
      setWeatherData({
        condition: "N/A",
        temperature: "N/A",
        humidity: "N/A",
        wind: "N/A"
      });
    }
  };

  const fetchForecastData = async (city: string) => {
    try {
      const response = await axios.get(
        `${BASE_URL}/forecast?q=${city},LK&appid=${API_KEY}&units=metric`
      );
      // Get daily forecast (taking one reading per day)
      const dailyData = response.data.list
        .filter((item: any, index: number) => index % 8 === 0) // Roughly every 24 hours
        .slice(0, 7); // Limit to 7 days
      setForecastData(dailyData);
    } catch (error) {
      console.error("Error fetching forecast data:", error);
      setForecastData([]);
    }
  };

  // Fetch traffic data from Google Maps Directions API
  // Fetch traffic data from Google Maps Directions API
const fetchTrafficData = async (origin: string, destination: string) => {
  try {
    console.log("Fetching traffic data for origin:", origin, "destination:", destination); // Debug log
    // Construct API URL with origin, destination, current time, and bicycling mode
    let url = `${GOOGLE_DIRECTIONS_URL}?origin=${encodeURIComponent(origin)},Sri Lanka&destination=${encodeURIComponent(destination)},Sri Lanka&departure_time=now&traffic_model=best_guess&mode=bicycling&key=${GOOGLE_MAPS_API_KEY}`;
    let response = await axios.get(url);

    if (response.data.status === "OK") {
      const routeLeg = response.data.routes[0].legs[0]; // First route, first leg
      const duration = routeLeg.duration.text;          // Duration without traffic
      const durationInTraffic = routeLeg.duration_in_traffic?.text || duration; // Duration with traffic

      // Calculate congestion level based on duration differences
      const durationSeconds = routeLeg.duration.value;
      const durationInTrafficSeconds = routeLeg.duration_in_traffic?.value || durationSeconds;
      let congestion = "Low";
      if (durationInTrafficSeconds > durationSeconds * 1.5) {
        congestion = "High";
      } else if (durationInTrafficSeconds > durationSeconds * 1.2) {
        congestion = "Medium";
      }

      // Update traffic data state with fetched values
      setTrafficData({
        congestion,
        duration: durationInTraffic,
        bestTimeToStart: "7:00 AM",
      });
    } else if (response.data.status === "ZERO_RESULTS") {
      console.warn("No bicycling route found, trying driving mode...");
      // Fallback to driving mode if bicycling fails
      url = `${GOOGLE_DIRECTIONS_URL}?origin=${encodeURIComponent(origin)},Sri Lanka&destination=${encodeURIComponent(destination)},Sri Lanka&departure_time=now&traffic_model=best_guess&mode=driving&key=${GOOGLE_MAPS_API_KEY}`;
      response = await axios.get(url);

      if (response.data.status === "OK") {
        const routeLeg = response.data.routes[0].legs[0];
        const duration = routeLeg.duration.text;
        const durationInTraffic = routeLeg.duration_in_traffic?.text || duration;
        const durationSeconds = routeLeg.duration.value;
        const durationInTrafficSeconds = routeLeg.duration_in_traffic?.value || durationSeconds;
        let congestion = "Low";
        if (durationInTrafficSeconds > durationSeconds * 1.5) {
          congestion = "High";
        } else if (durationInTrafficSeconds > durationSeconds * 1.2) {
          congestion = "Medium";
        }

        setTrafficData({
          congestion,
          duration: durationInTraffic,
          bestTimeToStart: "7:00 AM",
        });
      } else {
        console.error("Google API Error (driving mode):", response.data.status);
        setTrafficData({
          congestion: details?.trafficInfo?.congestion || "Low",
          duration: details?.trafficInfo?.duration || "Unknown",
          bestTimeToStart: "7:00 AM",
        });
      }
    } else {
      console.error("Google API Error:", response.data.status);
      setTrafficData({
        congestion: details?.trafficInfo?.congestion || "Low",
        duration: details?.trafficInfo?.duration || "Unknown",
        bestTimeToStart: "7:00 AM",
      });
    }
  } catch (error) {
    console.error("Error fetching traffic data:", error);
    setTrafficData({
      congestion: details?.trafficInfo?.congestion || "Low",
      duration: details?.trafficInfo?.duration || "Unknown",
      bestTimeToStart: "7:00 AM",
    });
  }
};

  // Optional: Calculate the best departure time by checking future durations
  const findBestTimeToStart = async (origin: string, destination: string) => {
    const now = Math.floor(Date.now() / 1000); // Current time in seconds since epoch
    const timesToCheck = [0, 3600, 7200, 10800]; // Check now, +1h, +2h, +3h
    let bestTime = "7:00 AM"; // Default fallback
    let shortestDuration = Infinity; // Track shortest duration found

    for (const offset of timesToCheck) {
      const departureTime = now + offset; // Future departure time in seconds
      const url = `${GOOGLE_DIRECTIONS_URL}?origin=${origin},Sri Lanka&destination=${destination},Sri Lanka&departure_time=${departureTime}&traffic_model=best_guess&mode=bicycling&key=${GOOGLE_MAPS_API_KEY}`;
      const response = await axios.get(url);

      if (response.data.status === "OK") {
        const durationInTraffic = response.data.routes[0].legs[0].duration_in_traffic.value; // Duration in seconds
        if (durationInTraffic < shortestDuration) {
          shortestDuration = durationInTraffic; // Update shortest duration
          bestTime = new Date(departureTime * 1000).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }); // Convert to readable time (e.g., "08:30 AM")
        }
      }
    }
    return bestTime; // Return the best time found
  };
  
  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: "clamp",
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.5, 0],
    extrapolate: "clamp",
  });

  const titleOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [0, 0.5, 1],
    extrapolate: "clamp",
  });

  const titleTranslate = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [20, 0, 0],
    extrapolate: "clamp",
  });

  

  // // Traffic data from details or defaults
  // const trafficData = {
  //   congestion: details?.trafficInfo?.congestion || "Low",
  //   duration: details?.trafficInfo?.duration || "Unknown",
  //   bestTimeToStart: "7:00 AM",
  // };

  const shareRoute = async () => {
    try {
      await Share.share({
        message: route
          ? `Check out this amazing cycling route: ${route.routeName} - ${route.routeDescription} - ${route.totalDistance}km through ${route.mainCitiesCovered}`
          : "Check out this amazing cycling route!",
        title: "EcoCycle Sri Lanka Route",
      });
    } catch (error: any) {
      alert(error.message);
    }
  };

  // const openInMaps = () => {
  //   if (route && route.mainCitiesCovered) {
  //     const cities = route.mainCitiesCovered.split(",").map(city => city.trim());
  //     const startCity = cities[0];
  //     const endCity = cities[cities.length - 1];
      
  //     const mapUrl = `https://www.google.com/maps/dir/?api=1&origin=${startCity}, Sri Lanka&destination=${endCity}, Sri Lanka&travelmode=bicycling`;

  //     Linking.openURL(mapUrl).catch(() => {
  //       alert("Could not open maps application");
  //     });
  //   } else {
  //     alert("Route information not available");
  //   }
  // };

  const openInMaps = () => {
    if (route && route.mainCitiesCovered) {
      router.push({
        pathname: '/VoiceNavigation', // Adjust the pathname based on your routing setup
        params: {
          routeData: JSON.stringify(route), // Pass the entire route object
        },
      });
    } else {
      alert("Route information not available");
    }
  };

  const handleBackPress = () => {
    router.back();
  };

  if (!route) {
    return (
      <View style={styles.errorContainer}>
        <StatusBar barStyle="light-content" />
        <Ionicons name="alert-circle-outline" size={50} color="#FF5252" />
        <Text style={styles.errorText}>Route information not available</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={handleBackPress}
        >
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Back button */}
      <TouchableOpacity 
        style={styles.backButtonFloating}
        onPress={handleBackPress}
        activeOpacity={0.7}
      >
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <Animated.View style={[styles.header, { height: headerHeight }]}>
        <Animated.View
          style={[styles.headerBackground, { opacity: headerOpacity }]}
        >
          <View style={styles.imageContainer}>
            <View style={styles.imagePlaceholder}>
              <Ionicons name="bicycle" size={48} color="#FFFFFF" />
            </View>
            <View style={styles.overlay} />
          </View>
          <View style={styles.headerContent}>
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreValue}>{score.toFixed(1)}</Text>
              <Text style={styles.scoreLabel}>Score</Text>
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.routeName}>{route.routeName || routeName}</Text>
              <View style={styles.routeStats}>
                <View style={styles.routeStat}>
                  <Ionicons name="bicycle-outline" size={16} color="#4CAF50" />
                  <Text style={styles.routeStatText}>
                    {route.totalDistance || 0} km
                  </Text>
                </View>
                <View style={styles.routeStat}>
                  <Ionicons name="time-outline" size={16} color="#4CAF50" />
                  <Text style={styles.routeStatText}>
                    {trafficData.duration}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.headerTitle,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslate }],
            },
          ]}
        >
          <Text style={styles.headerTitleText} numberOfLines={1}>
            {route.routeName || routeName}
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
      >
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.actionButton} onPress={openInMaps}>
            <View style={[styles.actionIcon, { backgroundColor: "#4CAF50" }]}>
              <Ionicons name="navigate-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>Navigate</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setFavorite(!favorite)}
          >
            <View style={[styles.actionIcon, { backgroundColor: "#FF9800" }]}>
              <Ionicons
                name={favorite ? "heart" : "heart-outline"}
                size={20}
                color="#FFFFFF"
              />
            </View>
            <Text style={styles.actionText}>{favorite ? "Saved" : "Save"}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={shareRoute}>
            <View style={[styles.actionIcon, { backgroundColor: "#2196F3" }]}>
              <Ionicons name="share-social-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>Share</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Route Description</Text>
          <Text style={styles.descriptionText}>
            {route.routeDescription || "No description available."}
          </Text>

          {route.mainCitiesCovered && (
            <View style={styles.locationInfo}>
              <Ionicons name="location-outline" size={16} color="#4CAF50" />
              <Text style={styles.locationText}>
                {route.mainCitiesCovered}
              </Text>
            </View>
          )}

          {route.terrainType && (
            <View style={styles.terrainInfo}>
              <Ionicons name="map-outline" size={16} color="#4CAF50" />
              <Text style={styles.terrainText}>{route.terrainType}</Text>
            </View>
          )}
        </View>

        {details && details.factors && details.factors.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Why We Recommend This Route</Text>

            <View style={styles.matchFactorsContainer}>
              {details.factors.map((factor, index) => (
                <View key={index} style={styles.matchFactor}>
                  <View style={styles.factorIconContainer}>
                    <Ionicons
                      name={
                        factor.factor === "terrain"
                          ? "map-outline"
                          : factor.factor === "distance"
                          ? "resize-outline"
                          : factor.factor === "weather"
                          ? "sunny-outline"
                          : factor.factor === "cultural events"
                          ? "color-palette-outline"
                          : factor.factor === "low traffic"
                          ? "car-outline"
                          : "checkmark-circle-outline"
                      }
                      size={20}
                      color="#4CAF50"
                    />
                  </View>
                  <View style={styles.factorDetails}>
                    <Text style={styles.factorName}>
                      {factor.factor.charAt(0).toUpperCase() +
                        factor.factor.slice(1)}
                    </Text>
                    <Text style={styles.factorDescription}>
                      {factor.factor === "terrain"
                        ? "Matches your preferred terrain type"
                        : factor.factor === "distance"
                        ? "Within your preferred distance range"
                        : factor.factor === "weather"
                        ? "Favorable weather conditions expected"
                        : factor.factor === "cultural events"
                        ? `${factor.events} nearby cultural events`
                        : factor.factor === "low traffic"
                        ? "Less traffic congestion on this route"
                        : "Good match for your preferences"}
                    </Text>
                  </View>
                  <Text style={styles.factorPoints}>+{factor.points}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.conditionsContainer}>
          {/* Weather Card */}
          <View style={styles.conditionCard}>
            <Text style={styles.conditionTitle}>
              <Ionicons name="sunny-outline" size={16} color="#FFC107" /> Current Weather
            </Text>
            {weatherData ? (
              <View style={styles.conditionDetails}>
                <View style={styles.conditionItem}>
                  <Text style={styles.conditionLabel}>Condition</Text>
                  <Text style={styles.conditionValue}>{weatherData.condition}</Text>
                </View>
                <View style={styles.conditionItem}>
                  <Text style={styles.conditionLabel}>Temperature</Text>
                  <Text style={styles.conditionValue}>{weatherData.temperature}°C</Text>
                </View>
                <View style={styles.conditionItem}>
                  <Text style={styles.conditionLabel}>Humidity</Text>
                  <Text style={styles.conditionValue}>{weatherData.humidity}</Text>
                </View>
                <View style={styles.conditionItem}>
                  <Text style={styles.conditionLabel}>Wind</Text>
                  <Text style={styles.conditionValue}>{weatherData.wind}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.loadingText}>Loading weather data...</Text>
            )}
          </View>

          {/* Traffic Card */}
          <View style={styles.conditionCard}>
            <Text style={styles.conditionTitle}>
              <Ionicons name="car-outline" size={16} color="#2196F3" /> Traffic
            </Text>
            <View style={styles.conditionDetails}>
              <View style={styles.conditionItem}>
                <Text style={styles.conditionLabel}>Congestion</Text>
                <Text style={styles.conditionValue}>{trafficData.congestion}</Text>
              </View>
              <View style={styles.conditionItem}>
                <Text style={styles.conditionLabel}>Duration</Text>
                <Text style={styles.conditionValue}>{trafficData.duration}</Text>
              </View>
              <View style={styles.conditionItem}>
                <Text style={styles.conditionLabel}>Best Time</Text>
                <Text style={styles.conditionValue}>{trafficData.bestTimeToStart}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 7-Day Forecast Section */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>7-Day Forecast</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {forecastData.map((day, index) => (
              <View key={index} style={styles.forecastDay}>
                <Text style={styles.forecastDate}>
                  {new Date(day.dt * 1000).toLocaleDateString("en-US", { weekday: "short" })}
                </Text>
                <Ionicons
                  name={
                    day.weather[0].main === "Clear"
                      ? "sunny-outline"
                      : day.weather[0].main === "Clouds"
                      ? "cloudy-outline"
                      : day.weather[0].main === "Rain"
                      ? "rainy-outline"
                      : "partly-sunny-outline"
                  }
                  size={24}
                  color="#FFC107"
                />
                <Text style={styles.forecastTemp}>
                  {Math.round(day.main.temp)}°C
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Nearby Attractions</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.attractionsScroll}
          >
            {[1, 2, 3, 4].map((item) => (
              <TouchableOpacity key={item} style={styles.attractionCard}>
                <View style={styles.attractionImageContainer}>
                  <View style={styles.attractionImagePlaceholder}>
                    <Ionicons name="image-outline" size={24} color="#FFFFFF" />
                  </View>
                </View>
                <View style={styles.attractionInfo}>
                  <Text style={styles.attractionName}>
                    {item === 1
                      ? "Beach Viewpoint"
                      : item === 2
                      ? "Historic Temple"
                      : item === 3
                      ? "Local Market"
                      : "Tea Plantation"}
                  </Text>
                  <Text style={styles.attractionDistance}>
                    {Math.floor(Math.random() * 10) + 1} km away
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.safetyTipsContainer}>
          <Text style={styles.sectionTitle}>Safety Tips</Text>

          <View style={styles.safetyTip}>
            <View style={styles.safetyTipIcon}>
              <Ionicons name="water-outline" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.safetyTipContent}>
              <Text style={styles.safetyTipTitle}>Stay Hydrated</Text>
              <Text style={styles.safetyTipText}>
                Bring enough water, especially for longer routes in hot weather
              </Text>
            </View>
          </View>

          <View style={styles.safetyTip}>
            <View
              style={[styles.safetyTipIcon, { backgroundColor: "#F44336" }]}
            >
              <Ionicons name="shield-outline" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.safetyTipContent}>
              <Text style={styles.safetyTipTitle}>Wear a Helmet</Text>
              <Text style={styles.safetyTipText}>
                Always wear protective gear for your safety
              </Text>
            </View>
          </View>

          <View style={styles.safetyTip}>
            <View
              style={[styles.safetyTipIcon, { backgroundColor: "#FF9800" }]}
            >
              <Ionicons name="sunny-outline" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.safetyTipContent}>
              <Text style={styles.safetyTipTitle}>Sun Protection</Text>
              <Text style={styles.safetyTipText}>
                Use sunscreen and consider sun-protective clothing
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  backButtonFloating: {
    position: "absolute",
    top: 45,
    left: 15,
    zIndex: 10,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(30, 30, 30, 0.7)",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#121212",
  },
  errorText: {
    fontSize: 18,
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  retryButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#1E1E1E",
    overflow: "hidden",
    zIndex: 1,
  },
  headerBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  imageContainer: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#2E2E2E",
    justifyContent: "center",
    alignItems: "center",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  headerContent: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 15,
    flexDirection: "row",
  },
  scoreCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#4CAF50",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  scoreValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  scoreLabel: {
    fontSize: 10,
    color: "#FFFFFF",
    opacity: 0.8,
  },
  headerInfo: {
    flex: 1,
    justifyContent: "center",
  },
  routeName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 5,
  },
  routeStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  routeStat: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 15,
  },
  routeStatText: {
    fontSize: 14,
    color: "#FFFFFF",
    marginLeft: 4,
  },
  headerTitle: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: HEADER_MIN_HEIGHT,
    paddingHorizontal: 15,
    justifyContent: "center",
  },
  headerTitleText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  scrollViewContent: {
    paddingTop: HEADER_MAX_HEIGHT,
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 15,
    backgroundColor: "#1E1E1E",
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  actionButton: {
    alignItems: "center",
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 5,
  },
  actionText: {
    fontSize: 12,
    color: "#FFFFFF",
  },
  sectionContainer: {
    padding: 15,
    marginBottom: 15,
    backgroundColor: "#1E1E1E",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 10,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 22,
    color: "#CCCCCC",
    marginBottom: 15,
  },
  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    color: "#BBBBBB",
    marginLeft: 8,
  },
  terrainInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  terrainText: {
    fontSize: 14,
    color: "#BBBBBB",
    marginLeft: 8,
  },
  matchFactorsContainer: {
    marginTop: 5,
  },
  matchFactor: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  factorIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(76, 175, 80, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  factorDetails: {
    flex: 1,
  },
  factorName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  factorDescription: {
    fontSize: 12,
    color: "#AAAAAA",
  },
  factorPoints: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  conditionsContainer: {
    flexDirection: "row",
    marginBottom: 15,
    paddingHorizontal: 15,
  },
  conditionCard: {
    flex: 1,
    backgroundColor: "#1E1E1E",
    borderRadius: 10,
    padding: 12,
    marginHorizontal: 5,
  },
  conditionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 10,
  },
  conditionDetails: {
    flexDirection: "column",
  },
  conditionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
  },
  conditionLabel: {
    fontSize: 12,
    color: "#AAAAAA",
  },
  conditionValue: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  attractionsScroll: {
    flexDirection: "row",
  },
  attractionCard: {
    width: 140,
    marginRight: 10,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#2E2E2E",
  },
  attractionImageContainer: {
    height: 100,
    width: "100%",
  },
  attractionImagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#333333",
    justifyContent: "center",
    alignItems: "center",
  },
  attractionInfo: {
    padding: 10,
  },
  attractionName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  attractionDistance: {
    fontSize: 12,
    color: "#AAAAAA",
  },
  safetyTipsContainer: {
    padding: 15,
    backgroundColor: "#1E1E1E",
    marginBottom: 15,
  },
  safetyTip: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  safetyTipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#4CAF50",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  safetyTipContent: {
    flex: 1,
  },
  safetyTipTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  safetyTipText: {
    fontSize: 14,
    color: "#AAAAAA",
    lineHeight: 20,
  },
  bottomSpacer: {
    height: 30,
  },
  forecastContainer: {
    marginTop: 15,
  },
  forecastTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 10,
  },
  forecastDay: {
    alignItems: "center",
    marginRight: 15,
    backgroundColor: "#2E2E2E",
    padding: 10,
    borderRadius: 8,
    width: 80,
  },
  forecastDate: {
    fontSize: 12,
    color: "#AAAAAA",
    marginBottom: 5,
  },
  forecastTemp: {
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "bold",
    marginTop: 5,
  },
  loadingText: {
    color: "#AAAAAA",
    fontSize: 14,
    textAlign: "center",
    padding: 10,
  },
});

export default RouteDetailsScreen;