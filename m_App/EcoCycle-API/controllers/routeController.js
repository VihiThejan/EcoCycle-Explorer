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
        routeDetails.factors.push({ factor: 'terrain', points: 20 });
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
      // Check weather conditions for first city
const mainCity = cities[0];
console.log(`Checking weather for ${mainCity}`);

const weatherData = await getWeather(mainCity);
if (weatherData && weatherData.weather !== 'unknown') {
  // Initialize weather score
  let weatherScore = 0;
  const weatherFactors = [];
  
  // 1. Exact weather match with user preference
  if (userPreferences.preferredWeather && weatherData.weather === userPreferences.preferredWeather) {
    weatherScore += 10;
    weatherFactors.push('Preferred weather match');
  }
  
  // 2. Temperature comfort scoring
  if (userPreferences.idealTemperature) {
    const tempDifference = Math.abs(weatherData.temperature - userPreferences.idealTemperature);
    if (tempDifference <= 2) {
      weatherScore += 8;
      weatherFactors.push('Ideal temperature (±2°C)');
    } else if (tempDifference <= 5) {
      weatherScore += 5;
      weatherFactors.push('Good temperature (±5°C)');
    } else if (tempDifference <= 10) {
      weatherScore += 2;
      weatherFactors.push('Acceptable temperature (±10°C)');
    }
  }
  
  // 3. Favorable weather conditions bonus
  const favorableWeather = ['Clear', 'Sunny', 'Partly cloudy'];
  if (favorableWeather.includes(weatherData.weather)) {
    weatherScore += 5;
    weatherFactors.push('Favorable weather condition');
  }
  
  // 4. Unfavorable weather conditions penalty
  const unfavorableWeather = ['Thunderstorm', 'Heavy Rain', 'Snow', 'Fog'];
  if (unfavorableWeather.includes(weatherData.weather)) {
    weatherScore -= 5;
    weatherFactors.push('Unfavorable weather condition');
  }
  
  // 5. Season appropriateness
// 5. Sri Lanka monsoon season appropriateness
const currentMonth = new Date().getMonth(); // 0-11
const currentRegion = userPreferences.region || 'southwest'; // Default to southwest if not specified

// Define monsoon seasons by region
const isSouthwestMonsoon = currentMonth >= 4 && currentMonth <= 8; // May to September
const isNortheastMonsoon = currentMonth >= 11 || currentMonth <= 1; // December to February
const isInterMonsoon1 = currentMonth >= 2 && currentMonth <= 3; // March to April
const isInterMonsoon2 = currentMonth >= 9 && currentMonth <= 10; // October to November

// Check region-specific monsoon conditions
if (currentRegion === 'southwest' || currentRegion === 'west' || currentRegion === 'south') {
  // Southwest, West and South regions
  if (!isSouthwestMonsoon) {
    weatherScore += 5;
    weatherFactors.push('Dry season in Southwest region');
  } else if (weatherData.weather !== 'Rain' && weatherData.weather !== 'Thunderstorm') {
    weatherScore += 2;
    weatherFactors.push('Good weather despite monsoon season');
  }
} else if (currentRegion === 'northeast' || currentRegion === 'east' || currentRegion === 'north') {
  // Northeast, East and North regions
  if (!isNortheastMonsoon) {
    weatherScore += 5;
    weatherFactors.push('Dry season in Northeast region');
  } else if (weatherData.weather !== 'Rain' && weatherData.weather !== 'Thunderstorm') {
    weatherScore += 2;
    weatherFactors.push('Good weather despite monsoon season');
  }
} else if (currentRegion === 'central' || currentRegion === 'highlands') {
  // Central highlands (Kandy, Nuwara Eliya)
  if (isInterMonsoon1) {
    weatherScore += 5;
    weatherFactors.push('Ideal season for central highlands');
  } else if (!isSouthwestMonsoon && !isNortheastMonsoon) {
    weatherScore += 3;
    weatherFactors.push('Good season for central highlands');
  }
}

// Temperature appropriateness based on region
if (currentRegion === 'central' || currentRegion === 'highlands') {
  // Central highlands have cooler temperatures
  if (weatherData.temperature >= 18 && weatherData.temperature <= 25) {
    weatherScore += 3;
    weatherFactors.push('Ideal highland temperature');
  }
} else {
  // Coastal and lowland regions
  if (weatherData.temperature >= 25 && weatherData.temperature <= 32) {
    weatherScore += 3;
    weatherFactors.push('Comfortable coastal temperature');
  }
}

// Penalize for heavy rainfall during respective monsoon seasons
if ((isSouthwestMonsoon && (currentRegion === 'southwest' || currentRegion === 'west' || currentRegion === 'south') && weatherData.rain > 10) ||
    (isNortheastMonsoon && (currentRegion === 'northeast' || currentRegion === 'east' || currentRegion === 'north') && weatherData.rain > 10)) {
  weatherScore -= 5;
  weatherFactors.push('Heavy monsoon rainfall');
}

  // Add the weather score to the total
  score += weatherScore;
  routeDetails.factors.push({ 
    factor: 'weather', 
    points: weatherScore,
    details: weatherFactors.join(', ')
  });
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
