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
import { NavigationProp } from "@react-navigation/native";
import { useRouter } from 'expo-router';
// Type definitions
interface Preferences {
  terrain: string;
  maxDistance: number;
  preferredWeather: string;
}

interface Option {
  value: string;
  icon: string;
  color: string;
}

interface PreferenceScreenProps {
  navigation: NavigationProp<any>;
}

const PreferenceScreen: React.FC<PreferenceScreenProps> = ({ navigation }) => {
  const [preferences, setPreferences] = useState<Preferences>({
    terrain: "",
    maxDistance: 50,
    preferredWeather: "",
  });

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
    { value: "Drizzle", icon: "umbrella-outline", color: "#4FC3F7" },
    { value: "Snow", icon: "snow-outline", color: "#E1F5FE" },
  ];

  const handleTerrainSelect = (terrain: string) => {
    setPreferences((prev) => ({
      ...prev,
      terrain,
    }));
  };

  const handleWeatherSelect = (preferredWeather: string) => {
    setPreferences((prev) => ({
      ...prev,
      preferredWeather,
    }));
  };

  const validatePreferences = (): boolean => {
    const { terrain, maxDistance, preferredWeather } = preferences;

    if (!terrain) {
      Alert.alert("Missing Selection", "Please select a terrain type.");
      return false;
    }

    if (maxDistance < 5 || maxDistance > 150) {
      Alert.alert(
        "Invalid Distance",
        "Please select a distance between 5 and 150 km."
      );
      return false;
    }

    if (!preferredWeather) {
      Alert.alert(
        "Missing Selection",
        "Please select a preferred weather condition."
      );
      return false;
    }

    return true;
  };



  // Inside your component
  const router = useRouter();
  
  const handleSearch = async () => {
    if (!validatePreferences()) {
      return;
    }
    
    router.push({
      pathname: '/(tabs)/routes/ResultScreen',
      params: {
        terrain: preferences.terrain,
        maxDistance: preferences.maxDistance,
        preferredWeather: preferences.preferredWeather,
      }
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Find Your Perfect Cycling Route</Text>
        <Text style={styles.subtitle}>
          Tell us your preferences and we'll recommend the best routes for you
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferred Terrain</Text>
        <Text style={styles.sectionSubtitle}>
          What type of landscape do you enjoy?
        </Text>

        <View style={styles.optionsContainer}>
          {terrainOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.optionButton,
                preferences.terrain === option.value && [
                  styles.selectedOption,
                  { borderColor: option.color },
                ],
              ]}
              onPress={() => handleTerrainSelect(option.value)}
            >
              <View
                style={[styles.optionIcon, { backgroundColor: option.color }]}
              >
                <Ionicons name={option.icon as any} size={20} color="#FFFFFF" />
              </View>
              <Text
                style={[
                  styles.optionText,
                  preferences.terrain === option.value &&
                    styles.selectedOptionText,
                ]}
              >
                {option.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Maximum Distance</Text>
        <Text style={styles.sectionSubtitle}>
          How far are you willing to cycle?
        </Text>

        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={5}
            maximumValue={150}
            step={5}
            value={preferences.maxDistance}
            onValueChange={(value: number) =>
              setPreferences((prev) => ({ ...prev, maxDistance: value }))
            }
            minimumTrackTintColor="#4CAF50"
            maximumTrackTintColor="#333333"
            thumbTintColor="#4CAF50"
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderMinLabel}>5 km</Text>
            <Text style={styles.sliderValueLabel}>
              {preferences.maxDistance} km
            </Text>
            <Text style={styles.sliderMaxLabel}>150 km</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferred Weather</Text>
        <Text style={styles.sectionSubtitle}>
          What weather conditions do you prefer?
        </Text>

        <View style={styles.weatherOptionsContainer}>
          {weatherOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.weatherOption,
                preferences.preferredWeather === option.value && [
                  styles.selectedWeatherOption,
                  { backgroundColor: `${option.color}33` },
                ],
              ]}
              onPress={() => handleWeatherSelect(option.value)}
            >
              <Ionicons
                name={option.icon as any}
                size={28}
                color={
                  preferences.preferredWeather === option.value
                    ? option.color
                    : "#BBBBBB"
                }
              />
              <Text
                style={[
                  styles.weatherOptionText,
                  preferences.preferredWeather === option.value && {
                    color: option.color,
                  },
                ]}
              >
                {option.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={styles.searchButton}
        onPress={handleSearch}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <>
            <Ionicons
              name="search"
              size={20}
              color="#FFFFFF"
              style={styles.searchIcon}
            />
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
  header: {
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#AAAAAA",
    lineHeight: 20,
  },
  section: {
    padding: 20,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1E1E1E",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#AAAAAA",
    marginBottom: 16,
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  optionButton: {
    width: "48%",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1E1E1E",
  },
  selectedOption: {
    borderColor: "#4CAF50",
    backgroundColor: "#1E1E1E",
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
  },
  selectedOptionText: {
    fontWeight: "bold",
  },
  sliderContainer: {
    paddingHorizontal: 10,
  },
  slider: {
    height: 40,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 5,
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
    justifyContent: "space-between",
  },
  weatherOption: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#1E1E1E",
    marginHorizontal: 4,
  },
  selectedWeatherOption: {
    borderWidth: 1,
    borderColor: "#4CAF50",
  },
  weatherOptionText: {
    fontSize: 12,
    color: "#AAAAAA",
    marginTop: 6,
  },
  searchButton: {
    backgroundColor: "#4CAF50",
    marginHorizontal: 20,
    marginTop: 30,
    padding: 15,
    borderRadius: 30,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  searchIcon: {
    marginRight: 8,
  },
  searchButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  spacer: {
    height: 30,
  },
});

export default PreferenceScreen;