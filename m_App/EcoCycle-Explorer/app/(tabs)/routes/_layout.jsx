import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
// import Home from '@/app/(tabs)/index'; // Import the existing Home component
// import PreferenceScreen from '@/app/(tabs)/routes/PreferenceScreen'; // Import the PreferenceScreen
// import ResultScreen from '@/app/(tabs)/routes/ResultScreen'; // Import the ResultScreen

export default function RoutesLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.light.tint,
        tabBarStyle: {
          backgroundColor: '#121212',
          borderTopColor: '#1E1E1E',
        },
      }}
    >
      {/* Home Screen */}
      <Tabs.Screen
        name="../index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <Ionicons name="home" size={24} color={color} />
          ),
        }}
      />

      {/* Preference Screen */}
      <Tabs.Screen
        name="PreferenceScreen"
        options={{
          title: 'Preferences',
          tabBarIcon: ({ color }) => (
            <Ionicons name="settings" size={24} color={color} />
          ),
        }}
      />

      {/* Result Screen */}
      <Tabs.Screen
        name="ResultScreen"
        options={{
          title: 'Routes',
          tabBarIcon: ({ color }) => (
            <Ionicons name="map" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}