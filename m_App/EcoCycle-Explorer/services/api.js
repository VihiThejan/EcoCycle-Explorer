import { Alert } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NetworkDiagnostics } from '../utils/networkDiagnostics';

// FIXED: Correct API URL without spaces and with proper port
const API_URL = "http://192.168.142.1:4000/api";

// Enhanced fetch with timeout and better error handling
const fetchWithTimeout = async (url, options = {}) => {
  const { timeout = 10000, ...fetchOptions } = options;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    console.log(`🌐 Making request to: ${url}`);
    console.log(`📤 Request options:`, {
      method: fetchOptions.method || 'GET',
      headers: fetchOptions.headers,
      body: fetchOptions.body ? 'Present' : 'None'
    });
    
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    console.log(`📥 Response status: ${response.status}`);
    console.log(`📥 Response ok: ${response.ok}`);
    
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error.name === 'AbortError') {
      console.error('❌ Request timeout');
      throw new Error('Request timeout - please check your network connection');
    }
    
    console.error('❌ Network error:', error);
    throw error;
  }
};

// Utility function to get auth token
const getAuthToken = async () => {
  try {
    const token = await AsyncStorage.getItem('token');
    return token;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

// Utility function to handle API responses
const handleResponse = async (response) => {
  if (!response.ok) {
    let errorText;
    try {
      errorText = await response.text();
      console.error(`❌ API Error (${response.status}):`, errorText);
    } catch (e) {
      errorText = `HTTP ${response.status}`;
    }
    throw new Error(errorText || `API error: ${response.status}`);
  }

  return await response.json();
};

// Error handling wrapper
const handleApiError = (error, fallbackMessage = "An error occurred") => {
  console.error("API Error:", error);

  let message = fallbackMessage;
  if (error.message) {
    if (error.message.includes('Network request failed')) {
      message = "Network connection failed. Please check:\n1. Your WiFi connection\n2. Server is running\n3. Both devices are on same network";
    } else if (error.message.includes('timeout')) {
      message = "Request timed out. Please try again.";
    } else {
      message = error.message;
    }
  }

  Alert.alert("Error", message);
  return { success: false, error: message };
};

// API service object
const apiService = {
  // Test server connection
  testConnection: async () => {
    try {
      console.log('🔍 Testing server connection...');
      NetworkDiagnostics.logNetworkInfo();
      
      const response = await fetchWithTimeout(`${API_URL.replace('/api', '')}/api/alive`, {
        method: 'GET',
        timeout: 5000,
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Server connection successful:', data);
        return true;
      }
      
      console.log('❌ Server responded with error:', response.status);
      return false;
    } catch (error) {
      console.error('❌ Connection test failed:', error);
      return false;
    }
  },

  // Run full diagnostics
  runDiagnostics: async () => {
    return await NetworkDiagnostics.runFullDiagnostics();
  },

  // Authentication Methods
  login: async (email, password) => {
    try {
      console.log('🔐 Attempting login...');
      
      const response = await fetchWithTimeout(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        timeout: 15000,
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to sign in");
    }
  },

  register: async (userData) => {
    try {
      console.log('📝 Attempting registration...');
      console.log('📤 Registration data:', {
        ...userData,
        password: '[HIDDEN]'
      });
      
      // Test connection first
      const connectionTest = await apiService.testConnection();
      if (!connectionTest) {
        throw new Error('Cannot connect to server. Please ensure the server is running and you are on the same network.');
      }
      
      const response = await fetchWithTimeout(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
        timeout: 15000,
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to register");
    }
  },

  verifyOTP: async (email, otp) => {
    try {
      console.log('🔑 Attempting OTP verification...');
      
      const response = await fetchWithTimeout(`${API_URL}/auth/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp }),
        timeout: 15000,
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to verify OTP");
    }
  },

  resendOTP: async (email) => {
    try {
      console.log('🔄 Attempting OTP resend...');
      
      const response = await fetchWithTimeout(`${API_URL}/auth/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
        timeout: 15000,
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to resend OTP");
    }
  },

  validateToken: async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        return { valid: false };
      }

      const response = await fetchWithTimeout(`${API_URL}/auth/validate-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        timeout: 10000,
      });

      return await handleResponse(response);
    } catch (error) {
      return { valid: false, error: error.message };
    }
  },

  // User Profile Methods
  getUserProfile: async () => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_URL}/user/user-details`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        timeout: 10000,
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch user profile");
    }
  },

  updateUserProfile: async (userData) => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_URL}/user/edit-details`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(userData),
        timeout: 10000,
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to update profile");
    }
  },

  // Fetch route recommendations based on user preferences
  getRouteRecommendations: async (userPreferences) => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/route/recommend-routes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ userPreferences }),
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch route recommendations");
    }
  },

  // Get available cycling routes
  getAllRoutes: async () => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/routes`, {
        headers: {
          "Authorization": token ? `Bearer ${token}` : "",
        },
      });
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch cycling routes");
    }
  },

  // Get cultural events
  getCulturalEvents: async () => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/cultural-events`, {
        headers: {
          "Authorization": token ? `Bearer ${token}` : "",
        },
      });
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch cultural events");
    }
  },

  // Get weather data for a location
  getWeather: async (city) => {
    try {
      const response = await fetch(
        `${API_URL}/weather?city=${encodeURIComponent(city)}`
      );
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch weather data");
    }
  },

  // Get traffic conditions between two locations
  getTrafficConditions: async (origin, destination) => {
    try {
      const response = await fetch(
        `${API_URL}/traffic?origin=${encodeURIComponent(
          origin
        )}&destination=${encodeURIComponent(destination)}`
      );
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch traffic conditions");
    }
  },

  // Submit user feedback for a route
  submitRouteFeedback: async (routeId, rating, comments) => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/route/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ routeId, rating, comments }),
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to submit feedback");
    }
  },

  // Save route to user's favorites
  saveFavoriteRoute: async (userId, routeId) => {
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_URL}/user/favorites`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ userId, routeId }),
      });

      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to save to favorites");
    }
  },

  // Get user's saved routes
  getFavoriteRoutes: async (userId) => {
    try {
      const token = await getAuthToken();
      const response = await fetch(
        `${API_URL}/user/favorites?userId=${userId}`,
        {
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        }
      );
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch favorite routes");
    }
  },
};

export default apiService;
