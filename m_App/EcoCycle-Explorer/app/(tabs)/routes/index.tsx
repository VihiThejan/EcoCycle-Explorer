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
  Platform, // For platform-specific components or styling
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useRouter } from 'expo-router';
import SegmentedControl from '@react-native-segmented-control/segmented-control'; // For a native look

// Type definitions
interface Preferences {
  terrain: string;
  maxDistance: number;
  preferredWeather: string;
  monthOfTravel: string;
}

interface Option {
  value: string;
  icon?: string;
  color: string;
}

type RecommendationEngine = "rule-based" | "ml-based"; // Define types for engine choice

const PreferenceScreen: React.FC = () => {
  const [preferences, setPreferences] = useState<Preferences>({
    terrain: "",
    maxDistance: 50,
    preferredWeather: "",
    monthOfTravel: "",
  });

  const [selectedEngine, setSelectedEngine] = useState<RecommendationEngine>("ml-based"); // Default to ML
  const [loading, setLoading] = useState<boolean>(false);

  const terrainOptions: Option[] = [
    { value: "Coastal", icon: "water-outline", color: "#03A9F4" },
    { value: "Mountainous", icon: "triangle-outline", color: "#795548" },
    { value: "Flat", icon: "reorder-horizontal-outline", color: "#4CAF50" },
    { value: "Forest", icon: "leaf-outline", color: "#8BC34A" },
    { value: "Urban", icon: "business-outline", color: "#607D8B" },
    { value: "Cultural", icon: "color-palette-outline", color: "#FF9800" },
    { value: "Mixed", icon: "shuffle-outline", color: "#9C27B0" },
  ];

  const weatherOptions: Option[] = [
    { value: "Clear", icon: "sunny-outline", color: "#FFC107" },
    { value: "Clouds", icon: "cloud-outline", color: "#78909C" },
    { value: "Rain", icon: "rainy-outline", color: "#03A9F4" },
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
    setPreferences((prev) => ({ ...prev, preferredWeather }));
  };
  const handleMonthSelect = (monthOfTravel: string) => {
    setPreferences((prev) => ({ ...prev, monthOfTravel }));
  };

  const validatePreferences = (): boolean => {
    const { terrain, maxDistance, preferredWeather, monthOfTravel } = preferences;
    if (!terrain) {
      Alert.alert("Missing Selection", "Please select a terrain type.");
      return false;
    }
    if (maxDistance < 5 || maxDistance > 150) { // Validation for maxDistance
        Alert.alert(
          "Invalid Distance",
          "Please select a distance between 5 and 150 km."
        );
        return false;
      }
    if (!monthOfTravel) {
      Alert.alert("Missing Selection", "Please select a month of travel.");
      return false;
    }
    if (!preferredWeather) {
      Alert.alert("Missing Selection", "Please select a preferred weather condition.");
      return false;
    }
    return true;
  };

  const router = useRouter();
  
  const handleSearch = async () => {
    if (!validatePreferences()) {
      return;
    }
    
    const paramsToPass = {
      terrain: preferences.terrain,
      maxDistance: preferences.maxDistance.toString(),
      preferredWeather: preferences.preferredWeather,
      monthOfTravel: preferences.monthOfTravel,
      // engineType: selectedEngine, // This was the missing piece for navigating to a single ResultScreen
    };

    // Navigate based on selected engine
    if (selectedEngine === 'ml-based') {
      router.push({
        pathname: '/(tabs)/routes/MLResultScreen', // Path to your new ML result screen
        params: paramsToPass // Pass all collected preferences
      });
    } else { // 'rule-based'
      router.push({
        pathname: '/(tabs)/routes/ResultScreen', // Path to your existing rule-based result screen
        params: paramsToPass // Pass all collected preferences
      });
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Find Your Perfect Cycling Route</Text>
        <Text style={styles.subtitle}>
          Tell us your preferences and we'll recommend the best routes for you
        </Text>
      </View>

      {/* Recommendation Engine Choice */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recommendation Engine</Text>
        <Text style={styles.sectionSubtitle}>Choose how you want to find routes:</Text>
        <SegmentedControl
          values={['ML-Based (Smart)', 'Rule-Based (Classic)']}
          selectedIndex={selectedEngine === 'ml-based' ? 0 : 1}
          onChange={(event) => {
            setSelectedEngine(event.nativeEvent.selectedSegmentIndex === 0 ? 'ml-based' : 'rule-based');
          }}
          tintColor={styles.segmentedControl.tintColor}
          fontStyle={styles.segmentedControl.fontStyle}
          activeFontStyle={styles.segmentedControl.activeFontStyle}
          style={styles.segmentedControl.style}
        />
        {selectedEngine === 'ml-based' && (
            <Text style={styles.engineDescription}>
                Uses advanced learning for personalized route suggestions.
            </Text>
        )}
        {selectedEngine === 'rule-based' && (
            <Text style={styles.engineDescription}>
                Uses traditional rules, including real-time weather.
            </Text>
        )}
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

      {/* Month of Travel Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Month of Travel</Text>
        <Text style={styles.sectionSubtitle}>
          {selectedEngine === 'ml-based' 
            ? "Crucial for ML recommendations (events, seasonal trends)." 
            : "When are you planning to cycle?"}
        </Text>
        <View style={styles.optionsContainer}>
          {monthOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.optionButton,
                preferences.monthOfTravel === option.value && [
                  styles.selectedOption, { borderColor: option.color },
                ],
              ]}
              onPress={() => handleMonthSelect(option.value)}
            >
              <Text style={[styles.optionText, styles.monthOptionText, preferences.monthOfTravel === option.value && styles.selectedOptionText]}>
                {option.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Preferred Weather Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferred Weather</Text>
        <Text style={styles.sectionSubtitle}>
          {selectedEngine === 'rule-based' 
            ? "Rule-based system will try to match this with real-time conditions." 
            : "What weather conditions do you generally prefer?"}
        </Text>
        <View style={styles.weatherOptionsContainer}>
          {weatherOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.weatherOption,
                preferences.preferredWeather === option.value && [
                  styles.selectedWeatherOption, { backgroundColor: `${option.color}33` },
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
            <Text style={styles.searchButtonText}>
                Find Routes ({selectedEngine === 'ml-based' ? 'Smart' : 'Classic'})
            </Text>
          </>
        )}
      </TouchableOpacity>
      <View style={styles.spacer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContentContainer: {
    paddingBottom: 30,
  },
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#AAAAAA",
    lineHeight: 22,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#1E1E1E",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#AAAAAA",
    marginBottom: 18,
  },
  engineDescription: {
    fontSize: 12,
    color: "#888888",
    marginTop: 8,
    textAlign: 'center',
  },
  segmentedControl: { 
    tintColor: "#4CAF50", 
    style: { 
        height: 36, 
    },
    fontStyle: { color: Platform.OS === 'android' ? '#FFFFFF' : '#FFFFFF' }, 
    activeFontStyle: { color: Platform.OS === 'android' ? '#121212' : '#121212', fontWeight: 'bold' }, 
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  optionButton: {
    flexGrow: 1,
    flexBasis: '47%',
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    marginRight: '2%',
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1E1E1E",
  },
  selectedOption: {
    backgroundColor: "#2a2a2a",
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
    flexShrink: 1,
  },
  monthOptionText: {
    textAlign: 'center',
    width: '100%',
  },
  selectedOptionText: {
    fontWeight: "bold",
  },
  sliderContainer: {},
  slider: {
    height: 40,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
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
    justifyContent: "space-around",
    alignItems: 'center',
  },
  weatherOption: {
    minWidth: 70,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "#1E1E1E",
    marginHorizontal: 4,
  },
  selectedWeatherOption: {
    borderWidth: 1.5,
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
    paddingVertical: 16,
    borderRadius: 30,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchButtonText: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  spacer: {
    height: 30,
  },
});

export default PreferenceScreen;