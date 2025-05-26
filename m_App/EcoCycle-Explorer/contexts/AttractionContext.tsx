import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import attractionService, { Attraction } from '@/services/attractionApi';
import * as Location from 'expo-location';

interface AttractionContextType {
  attractions: Attraction[];
  featuredAttractions: Attraction[];
  trendingAttractions: Attraction[];
  nearbyAttractions: Attraction[];
  searchResults: Attraction[];
  loading: boolean;
  refreshing: boolean;
  isSearching: boolean;
  userLocation: Location.LocationObject | null;
  refreshAttractions: () => Promise<void>;
  getAttractionsByCategory: (category: string) => Attraction[];
  searchAttractions: (
    query: string, 
    filters?: {
      category?: string;
      minRating?: number;
      radius?: number;
    }
  ) => Promise<Attraction[]>;
  getEnhancedNearbyAttractions: (options?: {
    category?: string;
    minRating?: number;
    radius?: number;
    sortBy?: 'distance' | 'rating' | 'visitCount';
  }) => Promise<Attraction[]>;
}

const AttractionContext = createContext<AttractionContextType | undefined>(undefined);

interface AttractionProviderProps {
  children: ReactNode;
}

export const AttractionProvider: React.FC<AttractionProviderProps> = ({ children }) => {
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [featuredAttractions, setFeaturedAttractions] = useState<Attraction[]>([]);
  const [trendingAttractions, setTrendingAttractions] = useState<Attraction[]>([]);
  const [nearbyAttractions, setNearbyAttractions] = useState<Attraction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [searchResults, setSearchResults] = useState<Attraction[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    initializeAttractions();
  }, []);

  const initializeAttractions = async () => {
    setLoading(true);
    await getUserLocationAndLoadAttractions();
    setLoading(false);
  };

  const getUserLocationAndLoadAttractions = async () => {
    try {
      // Request location permission
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        await loadAttractions();
        return;
      }

      // Get current position
      let location = await Location.getCurrentPositionAsync({});
      setUserLocation(location);

      // Load attractions with location
      await loadAttractions(location);
    } catch (error) {
      console.error('Error getting location:', error);
      await loadAttractions();
    }
  };

  const loadAttractions = async (location?: Location.LocationObject) => {
    try {
      // Load different types of attractions
      const [all, featured, trending, nearby] = await Promise.all([
        attractionService.getPublishedAttractions(),
        attractionService.getFeaturedAttractions(),
        attractionService.getTrendingAttractions(),
        location 
          ? attractionService.getNearbyAttractions(
              location.coords.latitude, 
              location.coords.longitude, 
              50
            )
          : attractionService.getPublishedAttractions(),
      ]);

      // Add distance if location is available
      if (location) {
        const attractionsWithDistance = attractionService.addDistanceToAttractions(
          all, 
          location.coords.latitude, 
          location.coords.longitude
        );
        const featuredWithDistance = attractionService.addDistanceToAttractions(
          featured, 
          location.coords.latitude, 
          location.coords.longitude
        );
        const trendingWithDistance = attractionService.addDistanceToAttractions(
          trending, 
          location.coords.latitude, 
          location.coords.longitude
        );
        const nearbyWithDistance = attractionService.addDistanceToAttractions(
          nearby, 
          location.coords.latitude, 
          location.coords.longitude
        );

        setAttractions(attractionsWithDistance);
        setFeaturedAttractions(featuredWithDistance);
        setTrendingAttractions(trendingWithDistance);
        setNearbyAttractions(nearbyWithDistance);
      } else {
        setAttractions(all);
        setFeaturedAttractions(featured);
        setTrendingAttractions(trending);
        setNearbyAttractions(nearby);
      }
    } catch (error) {
      console.error('Error loading attractions:', error);
    }
  };

  const refreshAttractions = async () => {
    setRefreshing(true);
    await getUserLocationAndLoadAttractions();
    setRefreshing(false);
  };

  const getAttractionsByCategory = (category: string): Attraction[] => {
    return attractions.filter(attraction => 
      attraction.category.toLowerCase() === category.toLowerCase()
    );
  };

  // Search attractions
  const searchAttractions = async (
    query: string, 
    filters?: {
      category?: string;
      minRating?: number;
      radius?: number;
    }
  ) => {
    setIsSearching(true);
    try {
      const results = await attractionService.searchAttractions(query, {
        ...filters,
        latitude: userLocation?.coords.latitude,
        longitude: userLocation?.coords.longitude,
      });
      setSearchResults(results);
      return results;
    } catch (error) {
      console.error('Error searching attractions:', error);
      return [];
    } finally {
      setIsSearching(false);
    }
  };

  // Get enhanced nearby attractions
  const getEnhancedNearbyAttractions = async (options?: {
    category?: string;
    minRating?: number;
    radius?: number;
    sortBy?: 'distance' | 'rating' | 'visitCount';
  }) => {
    if (!userLocation) return [];
    
    try {
      const results = await attractionService.getNearbyAttractionsEnhanced(
        userLocation.coords.latitude,
        userLocation.coords.longitude,
        options?.radius || 50,
        options
      );
      return results;
    } catch (error) {
      console.error('Error getting enhanced nearby attractions:', error);
      return [];
    }
  };

  const value: AttractionContextType = {
    attractions,
    featuredAttractions,
    trendingAttractions,
    nearbyAttractions,
    searchResults,
    loading,
    refreshing,
    isSearching,
    userLocation,
    refreshAttractions,
    getAttractionsByCategory,
    searchAttractions,
    getEnhancedNearbyAttractions,
  };

  return (
    <AttractionContext.Provider value={value}>
      {children}
    </AttractionContext.Provider>
  );
};

export const useAttractions = (): AttractionContextType => {
  const context = useContext(AttractionContext);
  if (context === undefined) {
    throw new Error('useAttractions must be used within an AttractionProvider');
  }
  return context;
};