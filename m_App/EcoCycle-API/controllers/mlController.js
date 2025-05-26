// controllers/mlController.js
import axios from 'axios';
// You might still want getWeather, getTrafficConditions for enhancement
import { getWeather, getTrafficConditions } from '../Models/cyclingModel.js';


const PYTHON_ML_SERVICE_URL = process.env.PYTHON_ML_SERVICE_URL || 'http://192.168.142.1:4000:5001/predict';

export const recommendRoutesML = async (req, res) => {
  try {
    const { terrain, maxDistance, monthOfTravel, preferredWeather /* for optional enhancement */ } = req.body;

    if (!terrain || typeof maxDistance !== 'number' || !monthOfTravel) {
      return res.status(400).json({
        success: false,
        message: 'ML Model: terrain, maxDistance (number), and monthOfTravel are required.',
      });
    }

    console.log('ML Request - User preferences:', { terrain, maxDistance, monthOfTravel });

    let mlRecommendations = [];
    try {
      const mlServiceResponse = await axios.post(PYTHON_ML_SERVICE_URL, {
        terrain: terrain,
        distance: maxDistance,
        month: monthOfTravel,
      });
      if (mlServiceResponse.data && mlServiceResponse.data.recommendations) {
        mlRecommendations = mlServiceResponse.data.recommendations;
      }
    } catch (mlError) {
      console.error('Error calling Python ML service:', mlError.message);
      return res.status(503).json({
        success: false,
        message: 'ML Recommendation engine is temporarily unavailable.',
      });
    }

    if (!mlRecommendations.length) {
      return res.status(200).json({
        success: true,
        message: 'No routes matched your criteria (ML Model).',
        count: 0,
        rankedRoutes: [],
      });
    }

    // Optional: Enhance top N ML recommendations with real-time weather/traffic
    // (Similar logic as previously discussed, add currentWeather, currentTraffic to route objects)
    // For brevity, skipping the detailed enhancement loop here, but you'd add it.
    // For example:
    const enhancedMLRoutes = await Promise.all(mlRecommendations.slice(0,5).map(async (route) => {
        const enhancedRoute = {...route};
        // Logic to get cities from route object (ensure Python service provides this)
        const citiesCoveredString = route['Main Cities Covered'] || route['Districts cover'];
        let cities = [];
        if (typeof citiesCoveredString === 'string') {
            cities = citiesCoveredString.split(',').map(c => c.trim()).filter(Boolean);
        } else if (Array.isArray(citiesCoveredString)) {
            cities = citiesCoveredString.filter(Boolean);
        }
        
        if (cities.length > 0) {
            const weatherData = await getWeather(cities[0]);
            enhancedRoute.currentWeather = weatherData;
            if (preferredWeather && weatherData.weather && weatherData.weather.toLowerCase().includes(preferredWeather.toLowerCase())) {
                 enhancedRoute.Final_Score = (enhancedRoute.Final_Score || 0) + 2;
            }
        }
        // Add traffic enhancement if needed
        return enhancedRoute;
    }));
    
    // Combine enhanced top N with the rest of ML recommendations
    const finalMLRecommendations = [...enhancedMLRoutes, ...mlRecommendations.slice(5)];
    finalMLRecommendations.sort((a,b) => (b.Final_Score || 0) - (a.Final_Score || 0));


    res.status(200).json({
      success: true,
      count: finalMLRecommendations.length,
      rankedRoutes: finalMLRecommendations,
    });

  } catch (error) {
    console.error('Error in ML recommendRoutes controller:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while recommending ML-based routes',
      error: error.message,
    });
  }
};