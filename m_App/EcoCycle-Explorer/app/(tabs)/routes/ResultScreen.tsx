import React, { useState, useEffect, memo, useRef, useMemo } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useLocalSearchParams, useRouter } from "expo-router";

// Type definitions
interface Route {
  _id?: string;
  routeName?: string;
  terrainType?: string;
  mainCitiesCovered?: string;
  totalDistance?: number;
  routeDescription?: string;
}

interface RouteDetails {
  factors: Array<{
    factor: string;
    points: number;
  }>;
}

interface RouteItemProps {
  route: Route;
  score: number;
  details: RouteDetails;
}

interface RouteItemComponentProps {
  item: RouteItemProps;
  index: number;
  onPressRoute: (item: RouteItemProps) => void;
  animationDelay: number;
}

interface Preferences {
  terrain?: string;
  maxDistance?: number;
  preferredWeather?: string;
}

// RouteItem Component
const RouteItem = memo(
  ({ item, index, onPressRoute, animationDelay }: RouteItemComponentProps) => {
    console.log(`RouteItem ${index} rendering. Route: ${item.route?.routeName}`);
    const { route, score, details } = item;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(50)).current;
    const [isPressed, setIsPressed] = useState(false);

    useEffect(() => {
      console.log(`RouteItem ${index} animation effect triggered. Delay: ${animationDelay}`);
      // Reset animations to their initial state before starting
      fadeAnim.setValue(0);
      translateY.setValue(50);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          delay: animationDelay,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 500,
          delay: animationDelay,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
      ]).start();
    }, [animationDelay, fadeAnim, translateY]); // fadeAnim and translateY are now stable refs

    const terrainIcon = (): string => {
      const terrain = route?.terrainType?.toLowerCase() || "";
      if (terrain.includes("coastal")) return "water-outline";
      if (terrain.includes("mountain")) return "triangle-outline";
      if (terrain.includes("flat")) return "swap-horizontal";
      if (terrain.includes("forest")) return "leaf-outline";
      if (terrain.includes("urban")) return "business-outline";
      if (terrain.includes("cultural")) return "color-palette-outline";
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
        <Animated.View
          style={[
            styles.routeCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY }],
            },
            isPressed && { opacity: 0.8 },
          ]}
        >
          <View style={styles.routeCardInner}>
            <View style={styles.routeThumbnail}>
              <Ionicons name={terrainIcon() as any} size={24} color="#FFFFFF" />
              <View style={styles.scoreCircle}>
                <Text style={styles.scoreText}>{score?.toFixed(1) || "N/A"}</Text>
              </View>
              {index < 3 && (
                <View style={styles.rankBadge}>
                  <Ionicons name="trophy" size={12} color="#FFFFFF" />
                  <Text style={styles.rankText}>{index + 1}</Text>
                </View>
              )}
            </View>

            <View style={styles.routeInfo}>
              <Text style={styles.routeName}>
                {route?.routeName || "Unnamed Route"}
              </Text>
              <View style={styles.routeMeta}>
                {route?.mainCitiesCovered && (
                  <View style={styles.metaItem}>
                    <Ionicons name="location-outline" size={14} color="#4CAF50" />
                    <Text style={styles.metaText}>{route.mainCitiesCovered}</Text>
                  </View>
                )}
                {route?.totalDistance && (
                  <View style={styles.metaItem}>
                    <Ionicons name="bicycle-outline" size={14} color="#4CAF50" />
                    <Text style={styles.metaText}>{route.totalDistance} km</Text>
                  </View>
                )}
                {route?.terrainType && (
                  <View style={styles.metaItem}>
                    <Ionicons name="map-outline" size={14} color="#4CAF50" />
                    <Text style={styles.metaText}>{route.terrainType}</Text>
                  </View>
                )}
              </View>
              {route?.routeDescription && (
                <Text style={styles.routeDescription} numberOfLines={2}>
                  {route.routeDescription}
                </Text>
              )}
              {details?.factors?.length > 0 && (
                <View style={styles.factorsContainer}>
                  {details.factors.map((factor, i) => (
                    <View key={i} style={styles.factorChip}>
                      <Text style={styles.factorText}>
                        {factor.factor} +{factor.points}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={styles.routeCardFooter}>
                <Text style={styles.exploreText}>Explore Route</Text>
                <Ionicons name="chevron-forward" size={16} color="#4CAF50" />
              </View>
            </View>
          </View>
        </Animated.View>
      </TouchableOpacity>
    );
  }
);

// ResultScreen Component
const ResultScreen = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [routes, setRoutes] = useState<RouteItemProps[]>([]);
  const [preferences, setPreferences] = useState<Preferences>({});
  const [error, setError] = useState<string | null>(null);
  
  // Get params using expo-router hooks
  const params = useLocalSearchParams();
  const router = useRouter();

  // Memoize parameters to stabilize dependencies for useEffect
  const terrain = useMemo(() => params.terrain as string, [params.terrain]);
  const maxDistance = useMemo(() => params.maxDistance ? Number(params.maxDistance) : undefined, [params.maxDistance]);
  const preferredWeather = useMemo(() => params.preferredWeather as string, [params.preferredWeather]);

  useEffect(() => {
    console.log("ResultScreen: fetchRoutes effect triggered. Deps:", { terrain, maxDistance, preferredWeather });
    const fetchRoutes = async () => {
      setLoading(true);
      try {
        // Validate params
        if (!terrain) throw new Error("Terrain is required");
        if (!maxDistance || maxDistance < 5 || maxDistance > 150)
          throw new Error("Invalid max distance. Must be between 5 and 150 km.");
        if (!preferredWeather) throw new Error("Preferred weather is required");

        const requestData = {
          userPreferences: {
            terrain,
            maxDistance: Number(maxDistance),
            preferredWeather: preferredWeather.toLowerCase(),
          },
        };

        console.log("Sending Request:", JSON.stringify(requestData));

        const response = await axios.post(
          "http://192.168.142.1:4000/api/route/recommend-routes",
          requestData,
          {
            headers: { "Content-Type": "application/json" },
            timeout: 100000,
          }
        );

        console.log("Full Response:", JSON.stringify(response.data, null, 2));

        if (!response.data || !response.data.rankedRoutes)
          throw new Error("Invalid response from server");

        const receivedRoutes: RouteItemProps[] = response.data.rankedRoutes || [];
        const sortedRoutes = receivedRoutes.sort(
          (a, b) => (b.score || 0) - (a.score || 0)
        );

        setRoutes(sortedRoutes);
        setPreferences({ terrain, maxDistance, preferredWeather });
      } catch (error: any) {
        console.error("Fetch Routes Error:", error);
        setError(
          error.response?.data?.message ||
            error.message ||
            "Could not load cycling routes"
        );
        Alert.alert(
          "Route Fetch Error",
          error.response?.data?.message ||
            error.message ||
            "Could not load cycling routes",
          [
            {
              text: "Retry",
              onPress: () => {
                setError(null);
                fetchRoutes();
              },
            },
            {
              text: "Back to Preferences",
              onPress: () => router.back(),
            },
          ]
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, [terrain, maxDistance, preferredWeather, router]);

  const handleRoutePress = (item: RouteItemProps) => {
    router.push({
      pathname: "/(tabs)/routes/RouteDetailsScreen",
      params: {
        routeName: item.route?.routeName || "Unnamed Route",
        routeData: JSON.stringify(item.route),
        score: item.score,
        details: JSON.stringify(item.details),
      }
    });
  };

  const handleBackPress = () => {
    router.back();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Finding your perfect routes...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="warning" size={50} color="#FF0000" />
        <Text style={styles.emptyText}>Error Fetching Routes</Text>
        <Text style={styles.emptySubText}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.retryButtonText}>Back to Preferences</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!routes.length) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="search" size={50} color="#4CAF50" />
        <Text style={styles.emptyText}>No routes found</Text>
        <Text style={styles.emptySubText}>
          Try adjusting your preferences or check your internet connection
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.retryButtonText}>Back to Preferences</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header with Back Button */}
      <View style={styles.headerContainer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={handleBackPress}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Recommended Routes</Text>
          <View style={styles.preferencesChips}>
            {preferences.terrain && (
              <View style={styles.preferenceChip}>
                <Ionicons name="map-outline" size={12} color="#4CAF50" />
                <Text style={styles.preferenceText}>{preferences.terrain}</Text>
              </View>
            )}
            {preferences.maxDistance && (
              <View style={styles.preferenceChip}>
                <Ionicons name="bicycle-outline" size={12} color="#4CAF50" />
                <Text style={styles.preferenceText}>
                  Max {preferences.maxDistance} km
                </Text>
              </View>
            )}
            {preferences.preferredWeather && (
              <View style={styles.preferenceChip}>
                <Ionicons name="sunny-outline" size={12} color="#4CAF50" />
                <Text style={styles.preferenceText}>
                  {preferences.preferredWeather}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.resultsCount}>
            Found {routes.length} matching route{routes.length !== 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      <FlatList
        data={routes}
        keyExtractor={(item, index) =>
          item.route?._id || item.route?.routeName || `route-${index}`
        }
        renderItem={({ item, index }) => (
          <RouteItem
            item={item}
            index={index}
            onPressRoute={handleRoutePress}
            animationDelay={index * 100}
          />
        )}
        contentContainerStyle={styles.routesList}
        showsVerticalScrollIndicator={true}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </View>
  );
};

// Updated styles with back button styling
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5", // Light gray-white background
  },
  headerContainer: {
    backgroundColor: "#FFFFFF", // White header background
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0", // Light gray border
  },
  backButton: {
    position: "absolute",
    top: 15,
    left: 15,
    zIndex: 10,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.1)", // Light translucent background
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF", // White for loading screen
  },
  loadingText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333333", // Dark gray for text
    marginTop: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF", // White for empty state
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333333", // Dark gray for primary text
    marginTop: 20,
    textAlign: "center",
  },
  emptySubText: {
    fontSize: 14,
    color: "#666666", // Medium gray for secondary text
    marginTop: 8,
    marginBottom: 20,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#4CAF50", // Keep green for retry button
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  header: {
    padding: 20,
    paddingLeft: 50, // Make room for the back button
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333333", // Dark gray for header title
    marginBottom: 10,
  },
  preferencesChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 10,
  },
  preferenceChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(76, 175, 80, 0.1)", // Light green translucent background
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 5,
  },
  preferenceText: {
    fontSize: 12,
    color: "#4CAF50", // Green for preference text
    marginLeft: 5,
  },
  resultsCount: {
    fontSize: 14,
    color: "#666666", // Medium gray for results count
  },
  routesList: {
    padding: 15,
    paddingBottom: 100,
  },
  routeCard: {
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: "#FFFFFF", // White for route card
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  routeCardInner: {
    flexDirection: "row",
    minHeight: 120,
  },
  routeThumbnail: {
    width: 90,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E0E0E0", // Light gray for thumbnail
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    padding: 15,
    position: "relative",
  },
  scoreCircle: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#4CAF50", // Green for score circle
    justifyContent: "center",
    alignItems: "center",
  },
  scoreText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  rankBadge: {
    position: "absolute",
    bottom: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFC107", // Yellow for rank badge
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rankText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
    marginLeft: 2,
  },
  routeInfo: {
    flex: 1,
    padding: 15,
  },
  routeName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333333", // Dark gray for route name
    marginBottom: 8,
  },
  routeMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 12,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#666666", // Medium gray for meta text
    marginLeft: 4,
  },
  routeDescription: {
    fontSize: 13,
    color: "#666666", // Medium gray for description
    marginBottom: 10,
    lineHeight: 18,
  },
  factorsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 10,
  },
  factorChip: {
    backgroundColor: "rgba(76, 175, 80, 0.1)", // Light green translucent for factor chip
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginRight: 5,
    marginBottom: 5,
  },
  factorText: {
    fontSize: 10,
    color: "#4CAF50", // Green for factor text
  },
  routeCardFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  exploreText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#4CAF50", // Green for explore text
    marginRight: 4,
  },
});

export default ResultScreen;