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
  Image,
  Modal,
  TextInput,
  Pressable,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage"; // Added for caching
import { API_BASE_URL } from "../../../config/api";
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

interface Attraction {
  name: string;
  distance: string;
  place_id: string;
  photo_reference?: string;
  rating?: number; // Added for rating
  user_ratings_total?: number; // Added for number of reviews
}

const RouteDetailsScreen = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const routeName = params.routeName as string || "Unnamed Route";
  const score = params.score ? Number(params.score) : 0;

  let route: Route | null = null;
  let details: RouteDetails | null = null;

  try {
    if (params.routeData) route = JSON.parse(params.routeData as string);
    if (params.details) details = JSON.parse(params.details as string);
  } catch (error) {
    console.error("Error parsing route data:", error);
  }

  const [favorite, setFavorite] = useState<boolean>(false);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [forecastData, setForecastData] = useState<any[]>([]);
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [loadingAttractions, setLoadingAttractions] = useState<boolean>(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [trafficData, setTrafficData] = useState({
    congestion: "Low",
    duration: "Unknown",
    bestTimeToStart: "7:00 AM",
  });

   const [modalVisible, setModalVisible] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [starRating, setStarRating] = useState(0);

  const API_KEY = "2a6a6470635eba7b2b7c94cb528ee610";
  const GOOGLE_MAPS_API_KEY = "AIzaSyCwXu_hZC6f6M1tuez0hWwxR0lpFg8rqxg";
  const BASE_URL = "https://api.openweathermap.org/data/2.5";
  const GOOGLE_DIRECTIONS_URL = "https://maps.googleapis.com/maps/api/directions/json";
  const GOOGLE_GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json";
  const GOOGLE_PLACES_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
  const GOOGLE_PLACE_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json";

  useEffect(() => {
    if (route?.mainCitiesCovered) {
      const cities = route.mainCitiesCovered.split(",").map(city => city.trim());
      fetchWeatherData(cities[0]);
      fetchForecastData(cities[0]);
      fetchAttractions(cities[0]);
      const updateTrafficData = async () => {
        const startCity = cities[0];
        const endCity = cities[cities.length - 1];
        await fetchTrafficData(startCity, endCity);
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
        wind: `${Math.round(response.data.wind.speed * 3.6)} km/h`,
      });
    } catch (error) {
      console.error("Error fetching weather data:", error);
      setWeatherData({ condition: "N/A", temperature: "N/A", humidity: "N/A", wind: "N/A" });
    }
  };

  const fetchForecastData = async (city: string) => {
    try {
      const response = await axios.get(
        `${BASE_URL}/forecast?q=${city},LK&appid=${API_KEY}&units=metric`
      );
      const dailyData = response.data.list
        .filter((item: any, index: number) => index % 8 === 0)
        .slice(0, 7);
      setForecastData(dailyData);
    } catch (error) {
      console.error("Error fetching forecast data:", error);
      setForecastData([]);
    }
  };

  const fetchTrafficData = async (origin: string, destination: string) => {
    try {
      let url = `${GOOGLE_DIRECTIONS_URL}?origin=${encodeURIComponent(origin)},Sri Lanka&destination=${encodeURIComponent(destination)},Sri Lanka&departure_time=now&traffic_model=best_guess&mode=bicycling&key=${GOOGLE_MAPS_API_KEY}`;
      let response = await axios.get(url);
      if (response.data.status === "OK") {
        const routeLeg = response.data.routes[0].legs[0];
        const duration = routeLeg.duration.text;
        const durationInTraffic = routeLeg.duration_in_traffic?.text || duration;
        const durationSeconds = routeLeg.duration.value;
        const durationInTrafficSeconds = routeLeg.duration_in_traffic?.value || durationSeconds;
        let congestion = "Low";
        if (durationInTrafficSeconds > durationSeconds * 1.5) congestion = "High";
        else if (durationInTrafficSeconds > durationSeconds * 1.2) congestion = "Medium";
        setTrafficData({ congestion, duration: durationInTraffic, bestTimeToStart: "7:00 AM" });
      } else if (response.data.status === "ZERO_RESULTS") {
        console.warn("No bicycling route found, trying driving mode...");
        url = `${GOOGLE_DIRECTIONS_URL}?origin=${encodeURIComponent(origin)},Sri Lanka&destination=${encodeURIComponent(destination)},Sri Lanka&departure_time=now&traffic_model=best_guess&mode=driving&key=${GOOGLE_MAPS_API_KEY}`;
        response = await axios.get(url);
        if (response.data.status === "OK") {
          const routeLeg = response.data.routes[0].legs[0];
          const duration = routeLeg.duration.text;
          const durationInTraffic = routeLeg.duration_in_traffic?.text || duration;
          const durationSeconds = routeLeg.duration.value;
          const durationInTrafficSeconds = routeLeg.duration_in_traffic?.value || durationSeconds;
          let congestion = "Low";
          if (durationInTrafficSeconds > durationSeconds * 1.5) congestion = "High";
          else if (durationInTrafficSeconds > durationSeconds * 1.2) congestion = "Medium";
          setTrafficData({ congestion, duration: durationInTraffic, bestTimeToStart: "7:00 AM" });
        } else {
          setTrafficData({
            congestion: details?.trafficInfo?.congestion || "Low",
            duration: details?.trafficInfo?.duration || "Unknown",
            bestTimeToStart: "7:00 AM",
          });
        }
      } else {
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

  const fetchCoordinates = async (city: string) => {
    try {
      const response = await axios.get(
        `${GOOGLE_GEOCODE_URL}?address=${encodeURIComponent(city + ", Sri Lanka")}&key=${GOOGLE_MAPS_API_KEY}`
      );
      if (response.data.status === "OK" && response.data.results.length > 0) {
        const { lat, lng } = response.data.results[0].geometry.location;
        return { lat, lng };
      }
      throw new Error("Unable to geocode city");
    } catch (error) {
      console.error("Error fetching coordinates:", error);
      return null;
    }
  };

  // Cache helper functions
  const getCachedAttractions = async (city: string): Promise<Attraction[] | null> => {
    try {
      const cached = await AsyncStorage.getItem(`attractions_${city}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        const cacheTime = parsed.timestamp;
        const currentTime = Date.now();
        if (currentTime - cacheTime < 24 * 60 * 60 * 1000) { // Cache valid for 24 hours
          return parsed.data;
        }
      }
      return null;
    } catch (error) {
      console.error("Error reading cache:", error);
      return null;
    }
  };

  const setCachedAttractions = async (city: string, attractions: Attraction[]) => {
    try {
      await AsyncStorage.setItem(
        `attractions_${city}`,
        JSON.stringify({ data: attractions, timestamp: Date.now() })
      );
    } catch (error) {
      console.error("Error writing cache:", error);
    }
  };

  const fetchPlaceDetails = async (place_id: string): Promise<{ rating?: number; user_ratings_total?: number }> => {
    try {
      const response = await axios.get(
        `${GOOGLE_PLACE_DETAILS_URL}?place_id=${place_id}&fields=rating,user_ratings_total&key=${GOOGLE_MAPS_API_KEY}`
      );
      if (response.data.status === "OK") {
        return {
          rating: response.data.result.rating,
          user_ratings_total: response.data.result.user_ratings_total,
        };
      }
      return {};
    } catch (error) {
      console.error("Error fetching place details:", error);
      return {};
    }
  };

  const fetchAttractions = async (city: string) => {
    setLoadingAttractions(true);
    try {
      // Check cache first
      const cachedAttractions = await getCachedAttractions(city);
      if (cachedAttractions) {
        setAttractions(cachedAttractions);
        setLoadingAttractions(false);
        return;
      }

      const coords = await fetchCoordinates(city);
      if (!coords) {
        setAttractions([]);
        return;
      }

      const { lat, lng } = coords;
      // Dynamic radius based on route distance
      const radius = route?.totalDistance
        ? Math.min(Math.max(route.totalDistance * 1000 * 0.5, 5000), 20000) // 50% of distance in meters, min 5km, max 20km
        : 10000; // Default 10km
      const url = `${GOOGLE_PLACES_URL}?location=${lat},${lng}&radius=${radius}&type=tourist_attraction&key=${GOOGLE_MAPS_API_KEY}`;
      const response = await axios.get(url);

      if (response.data.status === "OK" && response.data.results.length > 0) {
        const attractionsDataPromises = response.data.results.slice(0, 5).map(async (place: any) => {
          const details = await fetchPlaceDetails(place.place_id);
          return {
            name: place.name,
            distance: `${(place.geometry.location.lat - lat) ** 2 + (place.geometry.location.lng - lng) ** 2 < 0.01 ? "Nearby" : `<${(radius / 1000).toFixed(0)}`} km`,
            place_id: place.place_id,
            photo_reference: place.photos?.[0]?.photo_reference || null,
            rating: details.rating,
            user_ratings_total: details.user_ratings_total,
          };
        });
        const attractionsData = await Promise.all(attractionsDataPromises);
        setAttractions(attractionsData);
        await setCachedAttractions(city, attractionsData); // Cache the results
      } else {
        setAttractions([]);
      }
    } catch (error) {
      console.error("Error fetching attractions:", error);
      setAttractions([]);
    } finally {
      setLoadingAttractions(false);
    }
  };

  const openAttractionInMaps = (placeId: string) => {
    const url = `https://www.google.com/maps/place/?q=place_id:${placeId}`;
    Linking.openURL(url).catch(() => alert("Could not open maps"));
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

  const shareRoute = async () => {
    try {
      await Share.share({
        message: route
          ? `Check out this cycling route: ${route.routeName} - ${route.routeDescription} - ${route.totalDistance}km through ${route.mainCitiesCovered}`
          : "Check out this cycling route!",
        title: "EcoCycle Sri Lanka Route",
      });
    } catch (error: any) {
      alert(error.message);
    }
  };

  console.log("routes1111", route)

  const openInMaps = () => {
    if (route && route.mainCitiesCovered) {
      router.push({
        pathname: "/VoiceNavigation",
        params: { routeData: JSON.stringify(route) },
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
        <StatusBar barStyle="dark-content" />
        <Ionicons name="alert-circle-outline" size={50} color="#FF5252" />
        <Text style={styles.errorText}>Route information not available</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleBackPress}>
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <TouchableOpacity style={styles.backButtonFloating} onPress={handleBackPress} activeOpacity={0.7}>
        <Ionicons name="arrow-back" size={24} color="#333333" />
      </TouchableOpacity>
      <Animated.View style={[styles.header, { height: headerHeight }]}>
        <Animated.View style={[styles.headerBackground, { opacity: headerOpacity }]}>
          <View style={styles.imageContainer}>
            <View style={styles.imagePlaceholder}>
              <Ionicons name="bicycle" size={48} color="#333333" />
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
                  <Text style={styles.routeStatText}>{route.totalDistance || 0} km</Text>
                </View>
                <View style={styles.routeStat}>
                  <Ionicons name="time-outline" size={16} color="#4CAF50" />
                  <Text style={styles.routeStatText}>{trafficData.duration}</Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>
        <Animated.View style={[styles.headerTitle, { opacity: titleOpacity, transform: [{ translateY: titleTranslate }] }]}>
          <Text style={styles.headerTitleText} numberOfLines={1}>{route.routeName || routeName}</Text>
        </Animated.View>
      </Animated.View>
      <Animated.ScrollView
        contentContainerStyle={styles.scrollViewContent}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
      >
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.actionButton} onPress={openInMaps}>
            <View style={[styles.actionIcon, { backgroundColor: "#4CAF50" }]}>
              <Ionicons name="navigate-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>Navigate</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={() => setFavorite(!favorite)}>
            <View style={[styles.actionIcon, { backgroundColor: "#FF9800" }]}>
              <Ionicons name={favorite ? "heart" : "heart-outline"} size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>{favorite ? "Saved" : "Save"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={shareRoute}>
            <View style={[styles.actionIcon, { backgroundColor: "#2196F3" }]}>
              <Ionicons name="share-social-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>Share</Text>
          </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={() => setModalVisible(true)}>
            <View style={[styles.actionIcon, { backgroundColor: "#607D8B" }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.actionText}>Feedback</Text>
          </TouchableOpacity>
        </View>
      
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Route Description</Text>
          <Text style={styles.descriptionText}>{route.routeDescription || "No description available."}</Text>
          {route.mainCitiesCovered && (
            <View style={styles.locationInfo}>
              <Ionicons name="location-outline" size={16} color="#4CAF50" />
              <Text style={styles.locationText}>{route.mainCitiesCovered}</Text>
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
                      {factor.factor.charAt(0).toUpperCase() + factor.factor.slice(1)}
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
                <Text style={styles.forecastTemp}>{Math.round(day.main.temp)}°C</Text>
              </View>
            ))}
          </ScrollView>
        </View>
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Nearby Attractions</Text>
          {loadingAttractions ? (
            <Text style={styles.loadingText}>Loading attractions...</Text>
          ) : attractions.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.attractionsScroll}>
              {attractions.map((attraction) => (
                <TouchableOpacity
                  key={attraction.place_id}
                  style={styles.attractionCard}
                  onPress={() => openAttractionInMaps(attraction.place_id)}
                >
                  <View style={styles.attractionImageContainer}>
                    {attraction.photo_reference ? (
                      <Image
                        source={{
                          uri: `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${attraction.photo_reference}&key=${GOOGLE_MAPS_API_KEY}`,
                        }}
                        style={styles.attractionImage}
                      />
                    ) : (
                      <View style={styles.attractionImagePlaceholder}>
                        <Ionicons name="image-outline" size={24} color="#333333" />
                      </View>
                    )}
                  </View>
                  <View style={styles.attractionInfo}>
                    <Text style={styles.attractionName} numberOfLines={2}>{attraction.name}</Text>
                    <Text style={styles.attractionDistance}>{attraction.distance} away</Text>
                    {attraction.rating && (
                      <View style={styles.ratingContainer}>
                        <Ionicons name="star" size={12} color="#FFC107" />
                        <Text style={styles.ratingText}>
                          {attraction.rating.toFixed(1)} ({attraction.user_ratings_total || 0})
                        </Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.loadingText}>No attractions found nearby.</Text>
          )}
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
            <View style={[styles.safetyTipIcon, { backgroundColor: "#F44336" }]}>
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
            <View style={[styles.safetyTipIcon, { backgroundColor: "#FF9800" }]}>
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
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => {
          setModalVisible(!modalVisible);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Submit Feedback</Text>
            <TextInput
              style={styles.feedbackInput}
              placeholder="Write your feedback here..."
              onChangeText={setFeedbackText}
              value={feedbackText}
              multiline
            />
            <View style={styles.starRatingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setStarRating(star)}>
                  <Ionicons
                    name={star <= starRating ? "star" : "star-outline"}
                    size={32}
                    color="#FFC107"
                  />
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalButtonContainer}>
              <Pressable
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setModalVisible(!modalVisible)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalButtonSubmit]}
                onPress={async () => {
                  if (!feedbackText.trim() || starRating === 0) {
                    Alert.alert("Missing Information", "Please provide feedback text and a star rating.");
                    return;
                  }
                  try {
                    const payload = {
                      routeName: route?.routeName || routeName,
                      feedbackText,
                      rating: starRating,
                      source: "rule-based",
                      routeId: route?._id,
                    };
                    await axios.post(`${API_BASE_URL}/feedback`, payload);
                    Alert.alert("Success", "Feedback submitted successfully!");
                    setModalVisible(!modalVisible);
                    setFeedbackText("");
                    setStarRating(0);
                  } catch (error) {
                    console.error("Error submitting feedback:", error);
                    Alert.alert("Error", "Failed to submit feedback. Please try again.");
                  }
                }}
              >
                <Text style={styles.modalButtonText}>Submit</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  backButtonFloating: {
    position: "absolute",
    top: 45,
    left: 15,
    zIndex: 10,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.1)",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#FFFFFF",
  },
  errorText: { fontSize: 18, color: "#333333", textAlign: "center", marginTop: 20, marginBottom: 30 },
  retryButton: { backgroundColor: "#4CAF50", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 25 },
  retryButtonText: { color: "#FFFFFF", fontWeight: "bold" },
  header: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: "#FFFFFF", overflow: "hidden", zIndex: 1 },
  headerBackground: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" },
  imageContainer: { width: "100%", height: "100%" },
  imagePlaceholder: { width: "100%", height: "100%", backgroundColor: "#E0E0E0", justifyContent: "center", alignItems: "center" },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.3)" },
  headerContent: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 15, flexDirection: "row" },
  scoreCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#4CAF50", justifyContent: "center", alignItems: "center", marginRight: 15 },
  scoreValue: { fontSize: 22, fontWeight: "bold", color: "#FFFFFF" },
  scoreLabel: { fontSize: 10, color: "#FFFFFF", opacity: 0.8 },
  headerInfo: { flex: 1, justifyContent: "center" },
  routeName: { fontSize: 20, fontWeight: "bold", color: "#333333", marginBottom: 5 },
  routeStats: { flexDirection: "row", alignItems: "center" },
  routeStat: { flexDirection: "row", alignItems: "center", marginRight: 15 },
  routeStatText: { fontSize: 14, color: "#555555", marginLeft: 4 },
  headerTitle: { position: "absolute", bottom: 0, left: 0, right: 0, height: HEADER_MIN_HEIGHT, paddingHorizontal: 15, justifyContent: "center" },
  headerTitleText: { fontSize: 18, fontWeight: "bold", color: "#333333" },
  scrollViewContent: { paddingTop: HEADER_MAX_HEIGHT },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 15,
    backgroundColor: "#FFFFFF",
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  actionButton: { alignItems: "center" },
  actionIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginBottom: 5 },
  actionText: { fontSize: 12, color: "#333333" },
  sectionContainer: { padding: 15, marginBottom: 15, backgroundColor: "#FFFFFF" },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#333333", marginBottom: 10 },
  descriptionText: { fontSize: 14, lineHeight: 22, color: "#666666", marginBottom: 15 },
  locationInfo: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  locationText: { fontSize: 14, color: "#666666", marginLeft: 8 },
  terrainInfo: { flexDirection: "row", alignItems: "center" },
  terrainText: { fontSize: 14, color: "#666666", marginLeft: 8 },
  matchFactorsContainer: { marginTop: 5 },
  matchFactor: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#E0E0E0" },
  factorIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(76, 175, 80, 0.1)", justifyContent: "center", alignItems: "center", marginRight: 10 },
  factorDetails: { flex: 1 },
  factorName: { fontSize: 14, fontWeight: "bold", color: "#333333", marginBottom: 2 },
  factorDescription: { fontSize: 12, color: "#666666" },
  factorPoints: { fontSize: 14, fontWeight: "bold", color: "#4CAF50" },
  conditionsContainer: { flexDirection: "row", marginBottom: 15, paddingHorizontal: 15 },
  conditionCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 10, padding: 12, marginHorizontal: 5 },
  conditionTitle: { fontSize: 16, fontWeight: "bold", color: "#333333", marginBottom: 10 },
  conditionDetails: { flexDirection: "column" },
  conditionItem: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 5 },
  conditionLabel: { fontSize: 12, color: "#666666" },
  conditionValue: { fontSize: 12, fontWeight: "bold", color: "#333333" },
  attractionsScroll: { flexDirection: "row" },
  attractionCard: { width: 140, marginRight: 10, borderRadius: 10, overflow: "hidden", backgroundColor: "#F0F0F0" },
  attractionImageContainer: { height: 100, width: "100%" },
  attractionImage: { width: "100%", height: "100%" },
  attractionImagePlaceholder: { width: "100%", height: "100%", backgroundColor: "#E0E0E0", justifyContent: "center", alignItems: "center" },
  attractionInfo: { padding: 10 },
  attractionName: { fontSize: 14, fontWeight: "bold", color: "#333333", marginBottom: 4 },
  attractionDistance: { fontSize: 12, color: "#666666", marginBottom: 4 },
  ratingContainer: { flexDirection: "row", alignItems: "center" },
  ratingText: { fontSize: 12, color: "#666666", marginLeft: 4 },
  safetyTipsContainer: { padding: 15, backgroundColor: "#FFFFFF", marginBottom: 15 },
  safetyTip: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  safetyTipIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#4CAF50", justifyContent: "center", alignItems: "center", marginRight: 15 },
  safetyTipContent: { flex: 1 },
  safetyTipTitle: { fontSize: 16, fontWeight: "bold", color: "#333333", marginBottom: 2 },
  safetyTipText: { fontSize: 14, color: "#666666", lineHeight: 20 },
  bottomSpacer: { height: 30 },
  forecastDay: { alignItems: "center", marginRight: 15, backgroundColor: "#F0F0F0", padding: 10, borderRadius: 8, width: 80 },
  forecastDate: { fontSize: 12, color: "#666666", marginBottom: 5 },
  forecastTemp: { fontSize: 14, color: "#333333", fontWeight: "bold", marginTop: 5 },
  loadingText: { color: "#666666", fontSize: 14, textAlign: "center", padding: 10 },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalView: {
    margin: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: "90%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
  },
  feedbackInput: {
    width: "100%",
    minHeight: 100,
    borderColor: "#E0E0E0",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 20,
    textAlignVertical: "top",
  },
  starRatingContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 20,
    width: "80%",
  },
  modalButtonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  modalButton: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    elevation: 2,
    flex: 1,
    marginHorizontal: 5,
    alignItems: "center",
  },
  modalButtonCancel: {
    backgroundColor: "#FF5252",
  },
  modalButtonSubmit: {
    backgroundColor: "#4CAF50",
  },
  modalButtonText: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
  },
});

export default RouteDetailsScreen;