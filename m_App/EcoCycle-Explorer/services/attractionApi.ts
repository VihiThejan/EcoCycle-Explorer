import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://192.168.142.1:4000/api';

interface AttractionResponse {
  attractions: Attraction[];
  success?: boolean;
}

export interface Attraction {
  _id: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  category: string;
  rating: number;
  images: string[];
  openingHours?: string;
  entryFee?: string;
  contactInfo: {
    phone?: string;
    email?: string;
    website?: string;
  };
  address: string;
  facilities: string[];
  bestTimeToVisit?: string;
  isPublished: boolean;
  showInFeaturedRoutes: boolean;
  showInTrendingRoutes: boolean;
  tags: string[];
  visitCount: number;
  distance?: string | number; // Will be calculated based on user location
}

class AttractionService {
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        console.error(`API request failed: ${response.status} ${response.statusText}`);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      // Return empty attractions array on error instead of throwing
      return { attractions: [] };
    }
  }

  // Get published attractions for mobile app
  async getPublishedAttractions(params: {
    featured?: boolean;
    trending?: boolean;
    category?: string;
    latitude?: number;
    longitude?: number;
    radius?: number;
  } = {}): Promise<Attraction[]> {
    try {
      const queryParams = new URLSearchParams();
      
      if (params.featured) queryParams.append('featured', 'true');
      if (params.trending) queryParams.append('trending', 'true');
      if (params.category) queryParams.append('category', params.category);
      if (params.latitude) queryParams.append('latitude', params.latitude.toString());
      if (params.longitude) queryParams.append('longitude', params.longitude.toString());
      if (params.radius) queryParams.append('radius', params.radius.toString());

      const endpoint = `/attractions/mobile${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response: AttractionResponse = await this.makeRequest(endpoint);
      
      return response.attractions || [];
    } catch (error) {
      console.error('Failed to fetch published attractions:', error);
      return [];
    }
  }

  // Get featured attractions (showInFeaturedRoutes = true)
  async getFeaturedAttractions(): Promise<Attraction[]> {
    return this.getPublishedAttractions({ featured: true });
  }

  // Get trending attractions
  async getTrendingAttractions(): Promise<Attraction[]> {
    return this.getPublishedAttractions({ trending: true });
  }

  // Get nearby attractions based on user location
  async getNearbyAttractions(latitude: number, longitude: number, radius: number = 50): Promise<Attraction[]> {
    return this.getPublishedAttractions({ latitude, longitude, radius });
  }

  // Get attractions by category
  async getAttractionsByCategory(category: string): Promise<Attraction[]> {
    return this.getPublishedAttractions({ category });
  }

  // Calculate distance between two points (Haversine formula)
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Add distance to attractions based on user location
  addDistanceToAttractions(attractions: Attraction[], userLat: number, userLon: number): Attraction[] {
    return attractions.map(attraction => ({
      ...attraction,
      distance: `${this.calculateDistance(userLat, userLon, attraction.latitude, attraction.longitude).toFixed(1)} km`
    }));
  }

  // Get attractions with enhanced location filtering
  async getNearbyAttractionsEnhanced(
    latitude: number, 
    longitude: number, 
    radius: number = 50,
    options: {
      category?: string;
      minRating?: number;
      limit?: number;
      sortBy?: 'distance' | 'rating' | 'visitCount';
    } = {}
  ): Promise<Attraction[]> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('latitude', latitude.toString());
      queryParams.append('longitude', longitude.toString());
      queryParams.append('radius', radius.toString());
      queryParams.append('enhanced', 'true');
      
      if (options.category) queryParams.append('category', options.category);
      if (options.minRating) queryParams.append('minRating', options.minRating.toString());
      if (options.limit) queryParams.append('limit', options.limit.toString());
      if (options.sortBy) queryParams.append('sortBy', options.sortBy);

      const endpoint = `/attractions/mobile?${queryParams.toString()}`;
      const response: AttractionResponse = await this.makeRequest(endpoint);
      
      return response.attractions || [];
    } catch (error) {
      console.error('Failed to fetch enhanced nearby attractions:', error);
      return [];
    }
  }

  // Get attractions by multiple categories
  async getAttractionsByCategories(categories: string[]): Promise<Attraction[]> {
    try {
      const allAttractions = await this.getPublishedAttractions();
      return allAttractions.filter(attraction => 
        categories.includes(attraction.category)
      );
    } catch (error) {
      console.error('Failed to fetch attractions by categories:', error);
      return [];
    }
  }

  // Search attractions with enhanced filters
  async searchAttractions(query: string, filters: {
    category?: string;
    minRating?: number;
    hasEntryFee?: boolean;
    latitude?: number;
    longitude?: number;
    radius?: number;
  } = {}): Promise<Attraction[]> {
    try {
      let attractions = await this.getPublishedAttractions();
      
      // Apply location filter if provided
      if (filters.latitude && filters.longitude) {
        attractions = this.addDistanceToAttractions(
          attractions, 
          filters.latitude, 
          filters.longitude
        );
        
        if (filters.radius) {
          attractions = attractions.filter(attraction => {
            const distance = parseFloat(attraction.distance?.toString().replace(' km', '') || '999');
            return distance <= filters.radius!;
          });
        }
      }

      // Apply text search
      if (query) {
        attractions = attractions.filter(attraction =>
          attraction.name.toLowerCase().includes(query.toLowerCase()) ||
          attraction.description.toLowerCase().includes(query.toLowerCase()) ||
          attraction.address.toLowerCase().includes(query.toLowerCase()) ||
          attraction.category.toLowerCase().includes(query.toLowerCase())
        );
      }

      // Apply filters
      if (filters.category) {
        attractions = attractions.filter(attraction => attraction.category === filters.category);
      }

      if (filters.minRating) {
        attractions = attractions.filter(attraction => attraction.rating >= filters.minRating!);
      }

      if (filters.hasEntryFee !== undefined) {
        attractions = attractions.filter(attraction => 
          filters.hasEntryFee ? attraction.entryFee : !attraction.entryFee
        );
      }

      return attractions;
    } catch (error) {
      console.error('Failed to search attractions:', error);
      return [];
    }
  }
}

export default new AttractionService();