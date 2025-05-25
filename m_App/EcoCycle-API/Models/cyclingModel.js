//Models/cyclingModel.js


import axios from 'axios';
import { createClient } from '@google/maps';
import CyclingRoute from '../Models/CyclingRouteModel.js';
import CulturalEvent from '../Models/CulturalEventModel.js';

// Initialize Google Maps client
const googleMapsClient = createClient({
  key: 'AIzaSyAOeL-fUON761cUmmht44wZNFARhVozfe0',
});

// Function to fetch weather data
export async function getWeather(city) {
  if (!city) {
    console.warn('Missing city parameter for weather data');
    return { weather: 'unknown', temperature: 0 };
  }

  const url = `http://api.openweathermap.org/data/2.5/weather?q=${city}&appid=2a6a6470635eba7b2b7c94cb528ee610&units=metric`;
  try {
    const response = await axios.get(url);
    const data = response.data;
    
    return {
      weather: data.weather[0].main,
      description: data.weather[0].description,
      temperature: data.main.temp,
      feelsLike: data.main.feels_like,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      visibility: data.visibility,
      cloudiness: data.clouds.all,
      rain: data.rain ? data.rain['1h'] || 0 : 0,
      snow: data.snow ? data.snow['1h'] || 0 : 0,
      timestamp: new Date(data.dt * 1000)
    };
  } catch (error) {
    console.error(`Error fetching weather data for ${city}:`, error.message);
    return { weather: 'unknown', temperature: 0 };
  }
}


// Function to fetch traffic conditions using Google Maps API
export async function getTrafficConditions(origin, destination) {
  // Validate inputs to avoid API errors
  if (!origin || !destination) {
    console.warn('Missing origin or destination for traffic conditions');
    return {
      duration_in_traffic: 'unknown',
      congestion_level: 'unknown',
    };
  }

  return new Promise((resolve, reject) => {
    googleMapsClient.directions(
      {
        origin,
        destination,
        departure_time: 'now',
        traffic_model: 'best_guess',
      },
      (err, response) => {
        if (err) {
          console.error(
            `Error fetching traffic conditions between ${origin} and ${destination}:`,
            err,
          );
          resolve({
            duration_in_traffic: 'unknown',
            congestion_level: 'unknown',
            error: err.message,
          });
          return;
        }

        // Check if we have a valid response
        if (!response || !response.json) {
          console.error(
            `Invalid response for traffic between ${origin} and ${destination}`,
          );
          resolve({
            duration_in_traffic: 'unknown',
            congestion_level: 'unknown',
            error: 'Invalid API response',
          });
          return;
        }

        // Check if the response status is "NOT_FOUND" or if routes are empty
        if (
          response.json.status === 'NOT_FOUND' ||
          !response.json.routes ||
          response.json.routes.length === 0
        ) {
          console.warn(`No route found between ${origin} and ${destination}`);
          resolve({
            duration_in_traffic: 'unknown',
            congestion_level: 'unknown',
            error: `No route found between ${origin} and ${destination}`,
          });
          return;
        }

        // Extract traffic data
        try {
          const trafficData = response.json.routes[0].legs[0];
          resolve({
            duration_in_traffic:
              trafficData.duration_in_traffic?.text || 'unknown',
            congestion_level: trafficData.congestion_level || 'unknown',
          });
        } catch (error) {
          console.error(
            `Error extracting traffic data between ${origin} and ${destination}:`,
            error,
          );
          resolve({
            duration_in_traffic: 'unknown',
            congestion_level: 'unknown',
            error: 'Could not extract traffic data from response',
          });
        }
      },
    );
  });
}

// async function test() {
//   try {
//     const traffic = await getTrafficConditions('Colombo', 'Negombo');
//     console.log('Traffic Conditions:', traffic);

//     const weather = await getWeather('Colombo');
//     console.log('Weather in Colombo:', weather);
//   } catch (error) {
//     console.error('Test function error:', error);
//   }
// }

// test();

export const getCyclingRoutes = async () => {
  try {
    const routes = await CyclingRoute.find();
    console.log(`Retrieved ${routes.length} cycling routes`);
    return routes;
  } catch (error) {
    console.error('Error fetching cycling routes:', error);
    return [];
  }
};

export const getCulturalEvents = async () => {
  try {
    const events = await CulturalEvent.find();
    console.log(`Retrieved ${events.length} cultural events`);
    return events;
  } catch (error) {
    console.error('Error fetching cultural events:', error);
    return [];
  }
};



