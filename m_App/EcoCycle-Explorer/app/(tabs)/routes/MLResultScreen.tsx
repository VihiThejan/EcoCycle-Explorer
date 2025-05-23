// pages/MLResultScreen.tsx (NEW FILE)
import React, { useState, useEffect, memo } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useLocalSearchParams, useRouter } from "expo-router";

// Type definitions for ML Route Item
interface MLRoute {
  terrain: any;
  "Route Name": string;
  "Total Distance (km)": number;
  "Districts cover": string;
  "Avg_Sentiment": number;
  "Events_In_Chosen_Month": number;
  "Distance_Fitness": number;
  "Base_Attractiveness_Normalized": number;
  "Final_Score": number;
  "Main Cities Covered"?: string; // Optional, for display or further use
  currentWeather?: any; // Structure depends on your getWeather output
  currentTraffic?: any; // Structure depends on your getTrafficConditions output
  // Add any other fields your ML model + Node.js enhancer might return
}

// MLRouteItemComponentProps
interface MLRouteItemComponentProps {
  item: MLRoute; // Use MLRoute type
  index: number;
  onPressRoute: (item: MLRoute) => void;
  animationDelay: number;
}

// Preferences (params from PreferenceScreen)
interface MLScreenPreferences {
  terrain?: string;
  maxDistance?: number;
  monthOfTravel?: string;
  // preferredWeather might still be passed for optional enhancement in backend
  preferredWeather?: string;
}


const MLRouteItem = memo(
  ({ item, index, onPressRoute, animationDelay }: MLRouteItemComponentProps) => {
    const fadeAnim = new Animated.Value(0);
    const translateY = new Animated.Value(50);
    const [isPressed, setIsPressed] = useState(false);

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: animationDelay, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(translateY, { toValue: 0, duration: 500, delay: animationDelay, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      ]).start();
    }, [animationDelay]);

    // Simplified terrain icon based on name, or pass terrainType from ML if available
    const terrainIcon = (): string => {
      const name = item["Route Name"]?.toLowerCase() || "";
      if (name.includes("coastal") || item.terrain?.toLowerCase().includes("coastal")) return "water-outline";
      if (name.includes("mountain") || item.terrain?.toLowerCase().includes("mountain")) return "triangle-outline";
      // Add more robust logic if Python service provides `terrainType`
      return "map-outline";
    };

    const handleRoutePress = () => {
      onPressRoute(item);
    };

    return (
      <TouchableOpacity
        onPress={handleRoutePress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        activeOpacity={0.8}
      >
        <Animated.View style={[styles.mlRouteCard, { opacity: fadeAnim, transform: [{ translateY }] }, isPressed && { opacity: 0.8 }]}>
          <View style={styles.mlRouteCardInner}>
            <View style={styles.mlRouteThumbnail}>
              <Ionicons name={terrainIcon() as any} size={28} color="#FFFFFF" />
              {index < 3 && (
                <View style={styles.mlRankBadge}>
                  <Ionicons name="ribbon" size={14} color="#FFFFFF" />
                  <Text style={styles.mlRankText}>{index + 1}</Text>
                </View>
              )}
            </View>

            <View style={styles.mlRouteInfo}>
              <Text style={styles.mlRouteName}>{item["Route Name"]}</Text>
              <View style={styles.mlScoreContainer}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.mlFinalScoreText}>
                  Score: {item["Final_Score"]?.toFixed(2) || "N/A"}
                </Text>
              </View>

              <View style={styles.mlRouteMeta}>
                <View style={styles.mlMetaItem}>
                  <Ionicons name="bicycle-outline" size={14} color="#4CAF50" />
                  <Text style={styles.mlMetaText}>{item["Total Distance (km)"]} km</Text>
                </View>
                <View style={styles.mlMetaItem}>
                  <Ionicons name="calendar-outline" size={14} color="#4CAF50" />
                  <Text style={styles.mlMetaText}>{item["Events_In_Chosen_Month"]} Events</Text>
                </View>
              </View>
              <Text style={styles.mlMetaTextSmall}>Districts: {item["Districts cover"]}</Text>
              
              {/* Optional: Display sub-scores */}
              <View style={styles.mlSubScores}>
                <Text style={styles.mlSubScoreItem}>Fit: {item["Distance_Fitness"]?.toFixed(2)}</Text>
                <Text style={styles.mlSubScoreItem}>Attr: {item["Base_Attractiveness_Normalized"]?.toFixed(2)}</Text>
                <Text style={styles.mlSubScoreItem}>Sentiment: {item["Avg_Sentiment"]?.toFixed(2)}</Text>
              </View>

             {/* Display current weather if available from backend enhancement */}
             {item.currentWeather && item.currentWeather.weather !== 'unknown' && (
                <View style={styles.mlRealTimeInfo}>
                  <Ionicons name="partly-sunny-outline" size={14} color="#FFA726" />
                  <Text style={styles.mlRealTimeText}>
                    Now: {item.currentWeather.temperature}°C, {item.currentWeather.description}
                  </Text>
                </View>
              )}

            </View>
             <View style={styles.mlExploreChevron}>
                <Ionicons name="chevron-forward" size={24} color="#4CAF50" />
            </View>
          </View>
        </Animated.View>
      </TouchableOpacity>
    );
  }
);


const MLResultScreen = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [routes, setRoutes] = useState<MLRoute[]>([]); // Use MLRoute type
  const [displayPreferences, setDisplayPreferences] = useState<MLScreenPreferences>({});
  const [error, setError] = useState<string | null>(null);
  
  const params = useLocalSearchParams();
  const router = useRouter();

  const terrain = params.terrain as string;
  const maxDistance = params.maxDistance ? Number(params.maxDistance) : undefined;
  const monthOfTravel = params.monthOfTravel as string;
  const preferredWeather = params.preferredWeather as string; // May be used for backend enhancement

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
          preferredWeather // Send this for potential backend enhancement
        };

        console.log("Sending ML Request:", JSON.stringify(requestData));

        // Update API_URL to your ML endpoint
        const API_URL_ML = "http://178.128.27.126/api/route/recommend-routes/ml-based"; // Example
        
        const response = await axios.post(API_URL_ML, requestData, {
          headers: { "Content-Type": "application/json" },
          timeout: 100000, 
        });

        console.log("ML Full Response:", JSON.stringify(response.data, null, 2));

        if (!response.data || !response.data.rankedRoutes) {
          throw new Error("Invalid response from ML recommendation server");
        }
        
        // No need to sort here if backend already sorts by Final_Score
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
  }, [terrain, maxDistance, monthOfTravel, preferredWeather, router]); // Add preferredWeather if it affects request/display

  const handleRoutePress = (item: MLRoute) => {
    // Navigate to a details screen, passing ML-specific data
    // You might create a new MLRouteDetailsScreen or adapt existing one
    router.push({
      pathname: "/(tabs)/routes/RouteDetailsScreen", // Or a new MLRouteDetailsScreen
      params: {
        routeName: item["Route Name"],
        // Pass the whole item or specific fields. Stringify if passing complex objects.
        routeData: JSON.stringify(item), 
        source: 'ml-model' // To differentiate if using same details screen
      }
    });
  };

  const handleBackPress = () => {
    router.back();
  };

  if (loading) {
    return (
      <View style={styles.mlLoadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.mlLoadingText}>Using AI to find your routes...</Text>
      </View>
    );
  }
  // Error and Empty states similar to original ResultScreen, but with ML context
  if (error) { /* ... similar error UI ... */ 
    return (
      <View style={styles.mlEmptyContainer}>
        <Ionicons name="cloud-offline-outline" size={60} color="#FF6B6B" />
        <Text style={styles.mlEmptyText}>Oops! ML Engine Error</Text>
        <Text style={styles.mlEmptySubText}>{error}</Text>
        <TouchableOpacity style={styles.mlRetryButton} onPress={() => router.back()}>
          <Text style={styles.mlRetryButtonText}>Try Preferences Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!routes.length) { /* ... similar empty UI ... */ 
    return (
      <View style={styles.mlEmptyContainer}>
        <Ionicons name="compass-outline" size={60} color="#4CAF50" />
        <Text style={styles.mlEmptyText}>No Smart Matches Found</Text>
        <Text style={styles.mlEmptySubText}>Our AI couldn't find a perfect match. Try adjusting your preferences!</Text>
        <TouchableOpacity style={styles.mlRetryButton} onPress={() => router.back()}>
          <Text style={styles.mlRetryButtonText}>Adjust Preferences</Text>
        </TouchableOpacity>
      </View>
    );
  }


  return (
    <View style={styles.mlContainer}>
      <StatusBar barStyle="light-content" />
      <View style={styles.mlHeaderContainer}>
        <TouchableOpacity style={styles.mlBackButton} onPress={handleBackPress} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.mlHeaderContent}>
          <Text style={styles.mlHeaderTitle}>Smart Recommendations</Text>
           {/* Display selected preferences */}
           <View style={styles.mlPreferencesChips}>
            {displayPreferences.terrain && <Text style={styles.mlPreferenceChipText}>{displayPreferences.terrain}</Text>}
            {displayPreferences.maxDistance && <Text style={styles.mlPreferenceChipText}>Up to {displayPreferences.maxDistance}km</Text>}
            {displayPreferences.monthOfTravel && <Text style={styles.mlPreferenceChipText}>{displayPreferences.monthOfTravel}</Text>}
          </View>
          <Text style={styles.mlResultsCount}>
            Top {routes.length} AI-picked route{routes.length !== 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      <FlatList
        data={routes}
        keyExtractor={(item, index) => item["Route Name"] + index}
        renderItem={({ item, index }) => (
          <MLRouteItem item={item} index={index} onPressRoute={handleRoutePress} animationDelay={index * 100}/>
        )}
        contentContainerStyle={styles.mlRoutesList}
      />
    </View>
  );
};

// Styles for MLResultScreen - you can customize these significantly
const styles = StyleSheet.create({
  mlContainer: { flex: 1, backgroundColor: "#0D1117" /* GitHub dark */ }, // Slightly different dark
  mlLoadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0D1117" },
  mlLoadingText: { fontSize: 18, fontWeight: "600", color: "#C9D1D9", marginTop: 20 },
  mlEmptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0D1117", padding: 20 },
  mlEmptyText: { fontSize: 20, fontWeight: "bold", color: "#C9D1D9", marginTop: 20, textAlign: "center" },
  mlEmptySubText: { fontSize: 15, color: "#8B949E", marginTop: 10, textAlign: "center", lineHeight: 22 },
  mlRetryButton: { backgroundColor: "#238636", paddingHorizontal: 25, paddingVertical: 12, borderRadius: 8, marginTop: 25 },
  mlRetryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },

  mlHeaderContainer: { backgroundColor: "#161B22", borderBottomWidth: 1, borderBottomColor: "#30363D", paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0, },
  mlBackButton: { position: 'absolute', top: (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0) + 10, left: 15, zIndex: 10, padding: 8 },
  mlHeaderContent: { paddingHorizontal: 20, paddingTop: 15, paddingBottom: 15, alignItems: 'center' },
  mlHeaderTitle: { fontSize: 22, fontWeight: "bold", color: "#58A6FF", marginBottom: 8 },
  mlPreferencesChips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 8 },
  mlPreferenceChipText: { fontSize: 12, color: '#8B949E', backgroundColor: '#21262D', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, marginRight: 6, marginBottom: 4 },
  mlResultsCount: { fontSize: 14, color: "#8B949E" },

  mlRoutesList: { paddingHorizontal: 15, paddingTop: 15, paddingBottom: 20 },
  mlRouteCard: { marginBottom: 18, borderRadius: 10, backgroundColor: "#161B22", elevation: 4, shadowColor: "#010409", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.5, shadowRadius: 5, borderWidth:1, borderColor: '#30363D'},
  mlRouteCardInner: { flexDirection: "row", overflow: 'hidden', borderRadius: 9,}, // Match card border radius -1
  mlRouteThumbnail: { width: 80, justifyContent: "center", alignItems: "center", backgroundColor: "#0D1117", paddingVertical: 15 },
  mlRankBadge: { position: "absolute", top: 8, left: 8, flexDirection: "row", alignItems: "center", backgroundColor: "#BF5AF2", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
  mlRankText: { color: "#FFFFFF", fontSize: 11, fontWeight: "bold", marginLeft: 3 },
  
  mlRouteInfo: { flex: 1, padding: 15 },
  mlRouteName: { fontSize: 17, fontWeight: "600", color: "#C9D1D9", marginBottom: 6 },
  mlScoreContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  mlFinalScoreText: { fontSize: 14, fontWeight: 'bold', color: "#FFD700", marginLeft: 5 },
  mlRouteMeta: { flexDirection: "row", marginBottom: 6 },
  mlMetaItem: { flexDirection: "row", alignItems: "center", marginRight: 12 },
  mlMetaText: { fontSize: 13, color: "#8B949E", marginLeft: 5 },
  mlMetaTextSmall: { fontSize: 12, color: "#8B949E", marginBottom: 8 },
  mlSubScores: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8,},
  mlSubScoreItem: { fontSize: 11, color: '#58A6FF', backgroundColor: 'rgba(88, 166, 255, 0.1)', paddingHorizontal:6, paddingVertical:3, borderRadius:5, marginRight:5, marginBottom:4},
  mlRealTimeInfo: { flexDirection: 'row', alignItems: 'center', marginTop: 6, backgroundColor: 'rgba(255, 167, 38, 0.1)', padding:6, borderRadius: 5 },
  mlRealTimeText: { fontSize: 12, color: '#FFA726', marginLeft: 5},
  mlExploreChevron: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10, backgroundColor: '#161B22'},
});

export default MLResultScreen;