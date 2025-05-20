// pages/PreferenceScreen.tsx
import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
// import { NavigationProp } from "@react-navigation/native"; // Not used if only using expo-router
import { useRouter } from 'expo-router';

// Type definitions
interface Preferences {
  terrain: string;
  maxDistance: number;
  preferredWeather: string; // Assuming you still want this, even if backend doesn't use it yet
  monthOfTravel: string;   // New preference
}

interface Option {
  value: string;
  icon?: string; // Icon is optional now for months
  color: string;
}

// interface PreferenceScreenProps { // Not strictly needed if navigation prop isn't used directly
//   navigation: NavigationProp<any>;
// }

const PreferenceScreen: React.FC /* <PreferenceScreenProps> */ = (/* { navigation } */) => {
  const [preferences, setPreferences] = useState<Preferences>({
    terrain: "",
    maxDistance: 50,
    preferredWeather: "", // Keep for now, can be removed if backend fully ignores it
    monthOfTravel: "",   // Initialize new preference
  });

  const [loading, setLoading] = useState<boolean>(false); // Keep for future API calls from this screen

  const terrainOptions: Option[] = [
    { value: "Coastal", icon: "water-outline", color: "#03A9F4" },
    { value: "Mountainous", icon: "triangle-outline", color: "#795548" },
    { value: "Flat", icon: "reorder-horizontal-outline", color: "#4CAF50" },
    { value: "Forest", icon: "leaf-outline", color: "#8BC34A" },
    { value: "Urban", icon: "business-outline", color: "#607D8B" },
    { value: "Cultural", icon: "color-palette-outline", color: "#FF9800" },
    { value: "Mixed", icon: "shuffle-outline", color: "#9C27B0" },
  ];

  // Assuming you still want weather preference, even if backend isn't using it yet.
  // If not, you can remove this section.
  const weatherOptions: Option[] = [
    { value: "Clear", icon: "sunny-outline", color: "#FFC107" },
    { value: "Clouds", icon: "cloud-outline", color: "#78909C" },
    { value: "Rain", icon: "rainy-outline", color: "#03A9F4" },
    // { value: "Drizzle", icon: "umbrella-outline", color: "#4FC3F7" },
    // { value: "Snow", icon: "snow-outline", color: "#E1F5FE" },
  ];

  const monthOptions: Option[] = [
    { value: "January", color: "#E91E63" }, { value: "February", color: "#9C27B0" },
    { value: "March", color: "#673AB7" }, { value: "April", color: "#3F51B5" },
    { value: "May", color: "#2196F3" }, { value: "June", color: "#00BCD4" },
    { value: "July", color: "#009688" }, { value: "August", color: "#4CAF50" },
    { value: "September", color: "#8BC34A" }, { value: "October", color: "#CDDC39" },
    { value: "November", color: "#FFC107" }, { value: "December", color: "#FF9800" },
  ];


  const handleTerrainSelect = (terrain: string) => {
    setPreferences((prev) => ({ ...prev, terrain }));
  };

  const handleWeatherSelect = (preferredWeather: string) => {
    setPreferences((prev) => ({ ...prev, preferredWeather, }));
  };

  const handleMonthSelect = (monthOfTravel: string) => {
    setPreferences((prev) => ({ ...prev, monthOfTravel, }));
  };

  const validatePreferences = (): boolean => {
    const { terrain, maxDistance, preferredWeather, monthOfTravel } = preferences;

    if (!terrain) {
      Alert.alert("Missing Selection", "Please select a terrain type.");
      return false;
    }
    if (maxDistance < 5 || maxDistance > 150) {
      Alert.alert("Invalid Distance", "Please select a distance between 5 and 150 km.");
      return false;
    }
    // Keep weather validation if UI still has it, otherwise remove
    if (!preferredWeather) {
      Alert.alert("Missing Selection", "Please select a preferred weather condition.");
      return false;
    }
    if (!monthOfTravel) {
      Alert.alert("Missing Selection", "Please select a month of travel.");
      return false;
    }
    return true;
  };

  const router = useRouter();
  
  const handleSearch = async () => {
    if (!validatePreferences()) {
      return;
    }
    
    // Note: The `preferredWeather` is passed but your backend might not use it.
    // Adjust if your backend expects it or if you remove it from the model.
    router.push({
      pathname: '/(tabs)/routes/ResultScreen', // Ensure this path is correct for your Expo Router setup
      params: {
        terrain: preferences.terrain,
        maxDistance: preferences.maxDistance.toString(), // Pass as string if needed by router/params
        preferredWeather: preferences.preferredWeather,
        monthOfTravel: preferences.monthOfTravel, // Pass the new preference
      }
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Find Your Perfect Cycling Route</Text>
        <Text style={styles.subtitle}>
          Tell us your preferences and we'll recommend the best routes for you
        </Text>
      </View>

      {/* Preferred Terrain Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferred Terrain</Text>
        <Text style={styles.sectionSubtitle}>What type of landscape do you enjoy?</Text>
        <View style={styles.optionsContainer}>
          {terrainOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.optionButton,
                preferences.terrain === option.value && [
                  styles.selectedOption, { borderColor: option.color },
                ],
              ]}
              onPress={() => handleTerrainSelect(option.value)}
            >
              {option.icon && (
                <View style={[styles.optionIcon, { backgroundColor: option.color }]}>
                  <Ionicons name={option.icon as any} size={20} color="#FFFFFF" />
                </View>
              )}
              <Text style={[styles.optionText, preferences.terrain === option.value && styles.selectedOptionText]}>
                {option.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Maximum Distance Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Maximum Distance</Text>
        <Text style={styles.sectionSubtitle}>How far are you willing to cycle?</Text>
        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={5}
            maximumValue={150}
            step={5}
            value={preferences.maxDistance}
            onValueChange={(value: number) => setPreferences((prev) => ({ ...prev, maxDistance: value }))}
            minimumTrackTintColor="#4CAF50"
            maximumTrackTintColor="#333333"
            thumbTintColor="#4CAF50"
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderMinLabel}>5 km</Text>
            <Text style={styles.sliderValueLabel}>{preferences.maxDistance} km</Text>
            <Text style={styles.sliderMaxLabel}>150 km</Text>
          </View>
        </View>
      </View>

      {/* Month of Travel Section - NEW */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Month of Travel</Text>
        <Text style={styles.sectionSubtitle}>When are you planning to cycle?</Text>
        <View style={styles.optionsContainer}>
          {monthOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.optionButton, // Can reuse optionButton style or create a new one
                preferences.monthOfTravel === option.value && [
                  styles.selectedOption, { borderColor: option.color }, // Use month's color
                ],
              ]}
              onPress={() => handleMonthSelect(option.value)}
            >
              {/* Optional: Add a generic calendar icon or different icons per month */}
              {/* <View style={[styles.optionIcon, { backgroundColor: option.color }]}>
                 <Ionicons name={"calendar-outline" as any} size={20} color="#FFFFFF" />
              </View> */}
              <Text style={[styles.optionText, styles.monthOptionText, preferences.monthOfTravel === option.value && styles.selectedOptionText]}>
                {option.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Preferred Weather Section - Conditionally include or remove if not used */}
      {/* If your backend doesn't use weather, you might remove this section to simplify */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferred Weather</Text>
        <Text style={styles.sectionSubtitle}>What weather conditions do you prefer?</Text>
        <View style={styles.weatherOptionsContainer}>
          {weatherOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.weatherOption,
                preferences.preferredWeather === option.value && [
                  styles.selectedWeatherOption, { backgroundColor: `${option.color}33` }, // Semi-transparent background
                ],
              ]}
              onPress={() => handleWeatherSelect(option.value)}
            >
              <Ionicons name={option.icon as any} size={28} color={preferences.preferredWeather === option.value ? option.color : "#BBBBBB"}/>
              <Text style={[styles.weatherOptionText, preferences.preferredWeather === option.value && { color: option.color }]}>
                {option.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>


      <TouchableOpacity style={styles.searchButton} onPress={handleSearch} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <>
            <Ionicons name="search" size={20} color="#FFFFFF" style={styles.searchIcon} />
            <Text style={styles.searchButtonText}>Find Cycling Routes</Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.spacer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  scrollContentContainer: {
    paddingBottom: 30, // Ensure space at the bottom if content is long
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20, // Adjusted padding
    paddingBottom: 10,
  },
  title: {
    fontSize: 24, // Slightly larger
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15, // Slightly larger
    color: "#AAAAAA",
    lineHeight: 22,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 15, // Consistent vertical padding
    borderBottomWidth: 1,
    borderBottomColor: "#1E1E1E",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 6, // Adjusted margin
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#AAAAAA",
    marginBottom: 18, // Adjusted margin
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    // Removed justifyContent: 'space-between' to allow for margin based spacing
    // Add gap or margin to children for spacing
  },
  optionButton: {
    // width: "48%", // Adjust if you want fixed width or flex-basis
    flexGrow: 1, // Allow buttons to grow
    flexBasis: '47%', // Try to fit two per row, adjust with marginRight
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    marginRight: '2%', // Spacing between buttons
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1E1E1E", // Default border
  },
  // Ensure last item in a row doesn't have extra margin if using 'space-between' type layout
  // For a simple two-column, marginRight on all but every second item might be complex.
  // Using flex-basis and marginRight on all is simpler for wrapping.

  selectedOption: {
    // borderColor is set dynamically
    backgroundColor: "#2a2a2a", // Slightly different selected background
  },
  optionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  optionText: {
    fontSize: 14,
    color: "#FFFFFF",
    flexShrink: 1, // Allow text to shrink if container is small
  },
  monthOptionText: { // If you need specific styling for month text
    textAlign: 'center',
    width: '100%', // Make month text take full width if no icon
  },
  selectedOptionText: {
    fontWeight: "bold",
    // color: is dynamically set based on selection or can be fixed
  },
  sliderContainer: {
    // paddingHorizontal: 10, // Already have padding in section
  },
  slider: {
    height: 40,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    // paddingHorizontal: 5, // Not needed if sliderContainer has no extra padding
    marginTop: 5,
  },
  sliderMinLabel: {
    fontSize: 12,
    color: "#AAAAAA",
  },
  sliderValueLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  sliderMaxLabel: {
    fontSize: 12,
    color: "#AAAAAA",
  },
  weatherOptionsContainer: {
    flexDirection: "row",
    justifyContent: "space-around", // Distribute items evenly
    alignItems: 'center',
  },
  weatherOption: {
    // flex: 1, // Removed to allow items to size based on content + padding
    minWidth: 70, // Ensure a minimum width for touchability
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "#1E1E1E",
    marginHorizontal: 4,
  },
  selectedWeatherOption: {
    borderWidth: 1.5, // Slightly thicker border for selection
    // backgroundColor is set dynamically (semi-transparent)
  },
  weatherOptionText: {
    fontSize: 12,
    color: "#AAAAAA",
    marginTop: 6,
    fontWeight: '500',
  },
  searchButton: {
    backgroundColor: "#4CAF50",
    marginHorizontal: 20,
    marginTop: 30,
    paddingVertical: 16, // Slightly taller button
    borderRadius: 30,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  searchIcon: {
    marginRight: 10, // More space for icon
  },
  searchButtonText: {
    fontSize: 17, // Slightly larger text
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  spacer: { // Kept for explicit bottom spacing, or use contentContainerStyle paddingBottom
    height: 30,
  },
});

export default PreferenceScreen;