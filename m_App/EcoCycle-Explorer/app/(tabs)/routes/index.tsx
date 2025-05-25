import React, { useState, useContext, createContext } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useRouter } from 'expo-router';
import SegmentedControl from '@react-native-segmented-control/segmented-control';

// Theme definitions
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
  background: "#121212",
  surface: "#1E1E1E",
  surfaceVariant: "#2A2A2A",
  primary: "#4CAF50",
  primaryVariant: "#66BB6A",
  secondary: "#03DAC6",
  text: "#FFFFFF",
  textSecondary: "#AAAAAA",
  textTertiary: "#888888",
  border: "#333333",
  accent: "#FF6B35",
  success: "#4CAF50",
  warning: "#FFC107",
  error: "#CF6679",
  card: "#1E1E1E",
  shadow: "#00000040",
};

// Theme Context
const ThemeContext = createContext<{
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}>({
  theme: lightTheme, // Changed to light theme as default
  isDark: false, // Changed to false for light mode default
  toggleTheme: () => {},
});

// Theme Provider Component
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false); // Changed to false for light mode default
  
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

// Hook to use theme
const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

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
  lightColor?: string;
}

type RecommendationEngine = "rule-based" | "ml-based";

const PreferenceScreen: React.FC = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  const [preferences, setPreferences] = useState<Preferences>({
    terrain: "",
    maxDistance: 50,
    preferredWeather: "",
    monthOfTravel: "",
  });

  const [selectedEngine, setSelectedEngine] = useState<RecommendationEngine>("ml-based");
  const [loading, setLoading] = useState<boolean>(false);

  // Enhanced terrain options with light mode colors as primary
  const terrainOptions: Option[] = [
    { 
      value: "Coastal", 
      icon: "water-outline", 
      color: "#0288D1", // Light color as primary
      lightColor: "#03A9F4" // Dark color as fallback
    },
    { 
      value: "Mountainous", 
      icon: "triangle-outline", 
      color: "#5D4037",
      lightColor: "#795548"
    },
    { 
      value: "Flat", 
      icon: "reorder-horizontal-outline", 
      color: "#388E3C",
      lightColor: "#4CAF50"
    },
    { 
      value: "Forest", 
      icon: "leaf-outline", 
      color: "#689F38",
      lightColor: "#8BC34A"
    },
    { 
      value: "Urban", 
      icon: "business-outline", 
      color: "#455A64",
      lightColor: "#607D8B"
    },
    { 
      value: "Cultural", 
      icon: "color-palette-outline", 
      color: "#F57C00",
      lightColor: "#FF9800"
    },
    { 
      value: "Mixed", 
      icon: "shuffle-outline", 
      color: "#7B1FA2",
      lightColor: "#9C27B0"
    },
  ];

  const weatherOptions: Option[] = [
    { 
      value: "Clear", 
      icon: "sunny-outline", 
      color: "#FFA000",
      lightColor: "#FFC107"
    },
    { 
      value: "Clouds", 
      icon: "cloud-outline", 
      color: "#546E7A",
      lightColor: "#78909C"
    },
    { 
      value: "Rain", 
      icon: "rainy-outline", 
      color: "#0288D1",
      lightColor: "#03A9F4"
    },
  ];

  const monthOptions: Option[] = [
    { value: "January", color: "#C2185B", lightColor: "#E91E63" },
    { value: "February", color: "#7B1FA2", lightColor: "#9C27B0" },
    { value: "March", color: "#512DA8", lightColor: "#673AB7" },
    { value: "April", color: "#303F9F", lightColor: "#3F51B5" },
    { value: "May", color: "#1976D2", lightColor: "#2196F3" },
    { value: "June", color: "#0097A7", lightColor: "#00BCD4" },
    { value: "July", color: "#00796B", lightColor: "#009688" },
    { value: "August", color: "#388E3C", lightColor: "#4CAF50" },
    { value: "September", color: "#689F38", lightColor: "#8BC34A" },
    { value: "October", color: "#AFB42B", lightColor: "#CDDC39" },
    { value: "November", color: "#FFA000", lightColor: "#FFC107" },
    { value: "December", color: "#F57C00", lightColor: "#FF9800" },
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
    if (maxDistance < 5 || maxDistance > 150) {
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
    };

    if (selectedEngine === 'ml-based') {
      router.push({
        pathname: '/(tabs)/routes/MLResultScreen',
        params: paramsToPass
      });
    } else {
      router.push({
        pathname: '/(tabs)/routes/ResultScreen',
        params: paramsToPass
      });
    }
  };

  const getOptionColor = (option: Option) => {
    return isDark ? (option.lightColor || option.color) : option.color;
  };

  const styles = createStyles(theme, isDark);

  return (
    <>
      <StatusBar 
        barStyle={isDark ? "light-content" : "dark-content"} 
        backgroundColor={theme.background}
      />
      <ScrollView 
        style={[styles.container, { backgroundColor: theme.background }]} 
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Theme Toggle */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.titleContainer}>
              <Text style={[styles.title, { color: theme.primary }]}>
                Find Your Perfect Cycling Route
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Tell us your preferences and we'll recommend the best routes for you
              </Text>
            </View>
            <TouchableOpacity 
              style={[styles.themeToggle, { backgroundColor: theme.surface }]}
              onPress={toggleTheme}
              activeOpacity={0.8}
            >
              <Ionicons 
                name={isDark ? "sunny" : "moon"} 
                size={20} 
                color={theme.primary} 
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Recommendation Engine Choice */}
        <View style={[styles.section, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Recommendation Engine
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
            Choose how you want to find routes:
          </Text>
          <SegmentedControl
            values={['ML-Based (Smart)', 'Rule-Based (Classic)']}
            selectedIndex={selectedEngine === 'ml-based' ? 0 : 1}
            onChange={(event) => {
              setSelectedEngine(event.nativeEvent.selectedSegmentIndex === 0 ? 'ml-based' : 'rule-based');
            }}
            tintColor={theme.primary}
            fontStyle={{ color: theme.textSecondary }}
            activeFontStyle={{ color: isDark ? theme.background : "#FFFFFF", fontWeight: 'bold' }}
            style={styles.segmentedControlStyle}
            backgroundColor={theme.surface}
          />
          <Text style={[styles.engineDescription, { color: theme.textTertiary }]}>
            {selectedEngine === 'ml-based' 
              ? "Uses advanced learning for personalized route suggestions."
              : "Uses traditional rules, including real-time weather."
            }
          </Text>
        </View>

        {/* Preferred Terrain Section */}
        <View style={[styles.section, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Preferred Terrain
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
            What type of landscape do you enjoy?
          </Text>
          <View style={styles.optionsContainer}>
            {terrainOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.optionButton,
                  { backgroundColor: theme.surface },
                  preferences.terrain === option.value && [
                    styles.selectedOption, 
                    { 
                      borderColor: getOptionColor(option),
                      backgroundColor: isDark ? theme.surfaceVariant : `${getOptionColor(option)}15`
                    },
                  ],
                ]}
                onPress={() => handleTerrainSelect(option.value)}
                activeOpacity={0.8}
              >
                {option.icon && (
                  <View style={[
                    styles.optionIcon, 
                    { backgroundColor: getOptionColor(option) }
                  ]}>
                    <Ionicons name={option.icon as any} size={20} color="#FFFFFF" />
                  </View>
                )}
                <Text style={[
                  styles.optionText, 
                  { color: theme.text },
                  preferences.terrain === option.value && styles.selectedOptionText
                ]}>
                  {option.value}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Maximum Distance Section */}
        <View style={[styles.section, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Maximum Distance
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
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
              minimumTrackTintColor={theme.primary}
              maximumTrackTintColor={theme.border}
              thumbTintColor={theme.primary}
            />
            <View style={styles.sliderLabels}>
              <Text style={[styles.sliderMinLabel, { color: theme.textTertiary }]}>
                5 km
              </Text>
              <Text style={[styles.sliderValueLabel, { color: theme.primary }]}>
                {preferences.maxDistance} km
              </Text>
              <Text style={[styles.sliderMaxLabel, { color: theme.textTertiary }]}>
                150 km
              </Text>
            </View>
          </View>
        </View>

        {/* Month of Travel Section */}
        <View style={[styles.section, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Month of Travel
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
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
                  { backgroundColor: theme.surface },
                  preferences.monthOfTravel === option.value && [
                    styles.selectedOption, 
                    { 
                      borderColor: getOptionColor(option),
                      backgroundColor: isDark ? theme.surfaceVariant : `${getOptionColor(option)}15`
                    },
                  ],
                ]}
                onPress={() => handleMonthSelect(option.value)}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.optionText, 
                  styles.monthOptionText,
                  { color: theme.text },
                  preferences.monthOfTravel === option.value && styles.selectedOptionText
                ]}>
                  {option.value}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Preferred Weather Section */}
        <View style={[styles.section, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Preferred Weather
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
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
                  { backgroundColor: theme.surface },
                  preferences.preferredWeather === option.value && [
                    styles.selectedWeatherOption, 
                    { 
                      backgroundColor: `${getOptionColor(option)}20`,
                      borderColor: getOptionColor(option)
                    },
                  ],
                ]}
                onPress={() => handleWeatherSelect(option.value)}
                activeOpacity={0.8}
              >
                <Ionicons 
                  name={option.icon as any} 
                  size={28} 
                  color={preferences.preferredWeather === option.value 
                    ? getOptionColor(option) 
                    : theme.textTertiary
                  }
                />
                <Text style={[
                  styles.weatherOptionText,
                  { color: theme.textSecondary },
                  preferences.preferredWeather === option.value && 
                  { color: getOptionColor(option) }
                ]}>
                  {option.value}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.searchButton, { backgroundColor: theme.primary }]} 
          onPress={handleSearch} 
          disabled={loading}
          activeOpacity={0.9}
        >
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
    </>
  );
};

const createStyles = (theme: Theme, isDark: boolean) => StyleSheet.create({
  scrollContentContainer: {
    paddingBottom: 30,
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleContainer: {
    flex: 1,
    paddingRight: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  themeToggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 18,
    lineHeight: 20,
  },
  engineDescription: {
    fontSize: 12,
    marginTop: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  segmentedControlStyle: { 
    height: 36,
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -4,
  },
  optionButton: {
    flexGrow: 1,
    flexBasis: '46%',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    marginHorizontal: 4,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    elevation: 1,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  selectedOption: {
    borderWidth: 2,
    elevation: 3,
    shadowOpacity: 0.15,
  },
  optionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  optionText: {
    fontSize: 14,
    flexShrink: 1,
  },
  monthOptionText: {
    textAlign: 'center',
    width: '100%',
  },
  selectedOptionText: {
    fontWeight: "600",
  },
  sliderContainer: {
    paddingHorizontal: 4,
  },
  slider: {
    height: 40,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingHorizontal: 4,
  },
  sliderMinLabel: {
    fontSize: 12,
  },
  sliderValueLabel: {
    fontSize: 16,
    fontWeight: "bold",
  },
  sliderMaxLabel: {
    fontSize: 12,
  },
  weatherOptionsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: 'center',
  },
  weatherOption: {
    minWidth: 80,
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginHorizontal: 4,
    borderWidth: 2,
    borderColor: "transparent",
    elevation: 1,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  selectedWeatherOption: {
    borderWidth: 2,
    elevation: 3,
    shadowOpacity: 0.15,
  },
  weatherOptionText: {
    fontSize: 12,
    marginTop: 8,
    fontWeight: '500',
  },
  searchButton: {
    marginHorizontal: 20,
    marginTop: 30,
    paddingVertical: 18,
    borderRadius: 25,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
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