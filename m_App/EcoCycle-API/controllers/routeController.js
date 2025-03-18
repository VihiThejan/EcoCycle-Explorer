import { getCyclingRoutes, getCulturalEvents } from '../Models/cyclingModel.js';
import { getWeather, getTrafficConditions } from '../Models/cyclingModel.js';

export const recommendRoutes = async (req, res) => {
  try {
    const { userPreferences } = req.body;

    // Validate user preferences
    if (!userPreferences) {
      return res.status(400).json({
        success: false,
        message: 'User preferences are required',
      });
    }

    console.log('User preferences received:', userPreferences);

    // Fetch cycling routes and cultural events from MongoDB
    const cyclingRoutes = await getCyclingRoutes();
    const culturalEvents = await getCulturalEvents();

    if (!cyclingRoutes.length) {
      return res.status(404).json({
        success: false,
        message: 'No cycling routes found in database',
      });
    }

    console.log(
      `Processing ${cyclingRoutes.length} routes and ${culturalEvents.length} events`,
    );

    // Rank routes based on user preferences
    const rankedRoutes = await rankRoutes(
      cyclingRoutes,
      userPreferences,
      culturalEvents,
    );

    console.log(`Successfully ranked ${rankedRoutes.length} routes`);

    res.status(200).json({
      success: true,
      count: rankedRoutes.length,
      rankedRoutes,
    });
  } catch (error) {
    console.error('Error in recommendRoutes controller:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while recommending routes',
      error: error.message,
    });
  }
};

// Function to rank routes
async function rankRoutes(routes, userPreferences, culturalEvents) {
  const rankedRoutes = [];

  console.log('Starting route ranking process...');

  for (const route of routes) {
    try {
      let score = 0;
      const routeDetails = {
        id: route._id,
        name: route.name,
        factors: [],
      };

      // Check terrain type
      if (
        route.terrainType &&
        userPreferences.terrain &&
        route.terrainType.includes(userPreferences.terrain)
      ) {
        score += 10;
        routeDetails.factors.push({ factor: 'terrain', points: 10 });
      }

      // Check distance
      if (
        route.totalDistance &&
        userPreferences.maxDistance &&
        route.totalDistance <= userPreferences.maxDistance
      ) {
        score += 5;
        routeDetails.factors.push({ factor: 'distance', points: 5 });
      }

      // Process cities covered - handle cases where data might be missing or in wrong format
      let cities = [];
      if (route.mainCitiesCovered) {
        if (typeof route.mainCitiesCovered === 'string') {
          cities = route.mainCitiesCovered
            .split(',')
            .map(city => city.trim())
            .filter(city => city);
        } else if (Array.isArray(route.mainCitiesCovered)) {
          cities = route.mainCitiesCovered;
        }
      }

      if (cities.length < 2) {
        console.warn(
          `Route ${route.name || route._id} has insufficient city data: ${
            route.mainCitiesCovered
          }`,
        );
        cities = cities.length
          ? [cities[0], cities[0]]
          : ['Unknown', 'Unknown'];
      }

      // Check weather conditions for first city
      const mainCity = cities[0];
      console.log(`Checking weather for ${mainCity}`);

      const weatherData = await getWeather(mainCity);
      if (
        weatherData &&
        weatherData.weather !== 'unknown' &&
        userPreferences.preferredWeather &&
        weatherData.weather === userPreferences.preferredWeather
      ) {
        score += 10;
        routeDetails.factors.push({ factor: 'weather', points: 10 });
      }

      // Check for cultural events
      const eventsInCity = culturalEvents.filter(
        event => event.city === mainCity,
      );
      if (eventsInCity.length > 0) {
        score += 15;
        routeDetails.factors.push({
          factor: 'cultural events',
          points: 15,
          events: eventsInCity.length,
        });
      }

      // Check traffic conditions
      const origin = cities[0];
      const destination = cities[1];

      console.log(`Checking traffic between ${origin} and ${destination}`);

      const trafficConditions = await getTrafficConditions(origin, destination);

      if (trafficConditions) {
        routeDetails.trafficInfo = {
          duration: trafficConditions.duration_in_traffic,
          congestion: trafficConditions.congestion_level,
        };

        if (trafficConditions.congestion_level !== 'unknown') {
          if (trafficConditions.congestion_level === 'low') {
            score += 10;
            routeDetails.factors.push({ factor: 'low traffic', points: 10 });
          } else if (trafficConditions.congestion_level === 'high') {
            score -= 5;
            routeDetails.factors.push({ factor: 'high traffic', points: -5 });
          }
        }
      }

      // Add final score
      routeDetails.totalScore = score;

      // Add route and score to rankedRoutes
      rankedRoutes.push({
        route: route,
        score: score,
        details: routeDetails,
      });
    } catch (error) {
      console.error(
        `Error processing route ${route.name || route._id}:`,
        error,
      );
      // Continue with next route instead of failing the entire process
    }
  }

  console.log(`Completed scoring for ${rankedRoutes.length} routes`);

  // Sort routes by score (highest first)
  rankedRoutes.sort((a, b) => b.score - a.score);
  return rankedRoutes;
}
