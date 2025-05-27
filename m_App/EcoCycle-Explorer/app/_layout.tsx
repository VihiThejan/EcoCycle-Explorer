import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/useColorScheme';
import { LocationProvider } from '@/components/LocationSearch/LocationContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { AttractionProvider } from '@/contexts/AttractionContext';
import { RideProvider } from '@/contexts/RideContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AttractionProvider>
          <RideProvider>
            <LocationProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <ThemeProvider
                  value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}
                >
                  <Stack
                    screenOptions={{
                      headerShown: false,
                    }}
                  >
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="all-attractions" options={{ headerShown: false }} />
                    <Stack.Screen name="all-routes" options={{ headerShown: false }} />
                    <Stack.Screen name="all-trending" options={{ headerShown: false }} />
                  </Stack>
                  <StatusBar style="auto" />
                </ThemeProvider>
              </GestureHandlerRootView>
            </LocationProvider>
          </RideProvider>
        </AttractionProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
