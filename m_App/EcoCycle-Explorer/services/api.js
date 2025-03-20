import { Alert } from "react-native";

// Base URL for the API
const API_URL = "http://178.128.27.126/api"; 
// const API_URL = "http://localhost:4000/api";

// Utility function to handle API responses
const handleResponse = async (response) => {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `API error: ${response.status}`);
  }

  return await response.json();
};

// Error handling wrapper
const handleApiError = (error, fallbackMessage = "An error occurred") => {
  console.error("API Error:", error);

  let message = fallbackMessage;
  if (error.message) {
    message = error.message;
  }

  Alert.alert("Error", message);
  return { success: false, error: message };
};

// API service object
const apiService = {
  // Fetch route recommendations based on user preferences
  getRouteRecommendations: async (userPreferences) => {
    try {
      const response = await fetch(`${API_URL}/route/recommend-routes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
      const response = await fetch(`${API_URL}/routes`);
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch cycling routes");
    }
  },

  // Get cultural events
  getCulturalEvents: async () => {
    try {
      const response = await fetch(`${API_URL}/cultural-events`);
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
      const response = await fetch(`${API_URL}/route/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
      const response = await fetch(`${API_URL}/user/favorites`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
      const response = await fetch(
        `${API_URL}/user/favorites?userId=${userId}`
      );
      return await handleResponse(response);
    } catch (error) {
      return handleApiError(error, "Failed to fetch favorite routes");
    }
  },
};

export default apiService;

// test
