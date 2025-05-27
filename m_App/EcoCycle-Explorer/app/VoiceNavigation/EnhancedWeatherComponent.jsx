import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { weatherStyles as styles } from './WeatherComponentStyles';

const OPEN_WEATHER_API_KEY = '2a6a6470635eba7b2b7c94cb528ee610';

const EnhancedWeatherComponent = ({ 
  latitude, 
  longitude, 
  isExpanded = false, 
  onToggle = () => {} 
}) => {
  const [weatherData, setWeatherData] = useState(null);
  const [forecastData, setForecastData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [animatedHeight] = useState(new Animated.Value(isExpanded ? 200 : 80));

  useEffect(() => {
    if (latitude && longitude) {
      fetchWeatherData();
      fetchForecastData();
    }
  }, [latitude, longitude]);

  useEffect(() => {
    Animated.timing(animatedHeight, {
      toValue: isExpanded ? 220 : 80,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isExpanded]);

  const fetchWeatherData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${OPEN_WEATHER_API_KEY}&units=metric`
      );
      const data = await response.json();
      
      if (response.ok) {
        setWeatherData({
          temperature: Math.round(data.main.temp),
          feelsLike: Math.round(data.main.feels_like),
          humidity: data.main.humidity,
          windSpeed: Math.round(data.wind.speed * 3.6), // Convert m/s to km/h
          windDirection: data.wind.deg,
          visibility: data.visibility / 1000, // Convert to km
          uvIndex: data.uvi || 'N/A',
          description: data.weather[0].description,
          icon: data.weather[0].icon,
          main: data.weather[0].main,
          pressure: data.main.pressure,
          cloudiness: data.clouds.all,
        });
      } else {
        setError('Weather data unavailable');
      }
    } catch (error) {
      console.error('Weather fetch error:', error);
      setError('Failed to load weather');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchForecastData = async () => {
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${OPEN_WEATHER_API_KEY}&units=metric&cnt=8`
      );
      const data = await response.json();
      
      if (response.ok) {
        const forecast = data.list.slice(0, 4).map(item => ({
          time: new Date(item.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          temp: Math.round(item.main.temp),
          icon: item.weather[0].icon,
          description: item.weather[0].description,
          windSpeed: Math.round(item.wind.speed * 3.6),
          humidity: item.main.humidity,
        }));
        setForecastData(forecast);
      }
    } catch (error) {
      console.error('Forecast fetch error:', error);
    }
  };

  const getWindDirection = (degrees) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return directions[Math.round(degrees / 22.5) % 16];
  };

  const getCyclingCondition = () => {
    if (!weatherData) return { text: 'Loading...', color: '#666', icon: 'time' };
    
    const temp = weatherData.temperature;
    const wind = weatherData.windSpeed;
    const visibility = weatherData.visibility;
    const main = weatherData.main.toLowerCase();
    
    // Poor conditions
    if (main.includes('rain') || main.includes('storm') || main.includes('snow')) {
      return { text: 'Poor Cycling', color: '#FF4444', icon: 'warning' };
    }
    
    // Excellent conditions
    if (temp >= 15 && temp <= 25 && wind < 15 && visibility > 5 && 
        (main.includes('clear') || main.includes('few clouds'))) {
      return { text: 'Excellent', color: '#4CAF50', icon: 'checkmark-circle' };
    }
    
    // Good conditions
    if (temp >= 10 && temp <= 30 && wind < 25 && visibility > 3) {
      return { text: 'Good', color: '#8BC34A', icon: 'thumbs-up' };
    }
    
    // Fair conditions
    if (temp >= 5 && temp <= 35 && wind < 35 && visibility > 1) {
      return { text: 'Fair', color: '#FFC107', icon: 'partly-sunny' };
    }
    
    // Poor conditions
    return { text: 'Challenging', color: '#FF9800', icon: 'alert-circle' };
  };

  const getWeatherIcon = (iconCode) => {
    const iconMap = {
      '01d': 'sunny', '01n': 'moon',
      '02d': 'partly-sunny', '02n': 'partly-sunny',
      '03d': 'cloud', '03n': 'cloud',
      '04d': 'cloudy', '04n': 'cloudy',
      '09d': 'rainy', '09n': 'rainy',
      '10d': 'rainy', '10n': 'rainy',
      '11d': 'thunderstorm', '11n': 'thunderstorm',
      '13d': 'snow', '13n': 'snow',
      '50d': 'cloud', '50n': 'cloud',
    };
    return iconMap[iconCode] || 'cloud';
  };

  const cyclingCondition = getCyclingCondition();

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#FF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </View>
    );
  }

  if (isLoading || !weatherData) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="sync" size={20} color="#666" />
          <Text style={styles.loadingText}>Loading weather...</Text>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, { height: animatedHeight }]}>
      {/* Main Weather Info */}
      <TouchableOpacity style={styles.mainWeatherContainer} onPress={onToggle}>
        <View style={styles.leftSection}>
          <View style={styles.temperatureRow}>
            <Ionicons 
              name={getWeatherIcon(weatherData.icon)} 
              size={24} 
              color="#2196F3" 
            />
            <Text style={styles.temperature}>{weatherData.temperature}°C</Text>
            <Text style={styles.feelsLike}>Feels {weatherData.feelsLike}°</Text>
          </View>
          <Text style={styles.description} numberOfLines={1}>
            {weatherData.description}
          </Text>
        </View>

        <View style={styles.rightSection}>
          <View style={[styles.conditionBadge, { backgroundColor: cyclingCondition.color }]}>
            <Ionicons name={cyclingCondition.icon} size={16} color="white" />
            <Text style={styles.conditionText}>{cyclingCondition.text}</Text>
          </View>
          <Ionicons 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color="#666" 
          />
        </View>
      </TouchableOpacity>

      {/* Essential Cycling Info */}
      <View style={styles.essentialInfoRow}>
        <View style={styles.infoItem}>
          <Ionicons name="flag" size={16} color="#666" />
          <Text style={styles.infoValue}>{weatherData.windSpeed}</Text>
          <Text style={styles.infoUnit}>km/h</Text>
          <Text style={styles.infoLabel}>{getWindDirection(weatherData.windDirection)}</Text>
        </View>

        <View style={styles.infoItem}>
          <Ionicons name="water" size={16} color="#666" />
          <Text style={styles.infoValue}>{weatherData.humidity}</Text>
          <Text style={styles.infoUnit}>%</Text>
          <Text style={styles.infoLabel}>Humidity</Text>
        </View>

        <View style={styles.infoItem}>
          <Ionicons name="eye" size={16} color="#666" />
          <Text style={styles.infoValue}>{weatherData.visibility}</Text>
          <Text style={styles.infoUnit}>km</Text>
          <Text style={styles.infoLabel}>Visibility</Text>
        </View>

        <View style={styles.infoItem}>
          <Ionicons name="cloud" size={16} color="#666" />
          <Text style={styles.infoValue}>{weatherData.cloudiness}</Text>
          <Text style={styles.infoUnit}>%</Text>
          <Text style={styles.infoLabel}>Clouds</Text>
        </View>
      </View>

      {/* Expanded Content */}
      {isExpanded && (
        <View style={styles.expandedContent}>
          {/* Next 4 Hours Forecast */}
          <Text style={styles.sectionTitle}>Next 4 Hours</Text>
          <View style={styles.forecastRow}>
            {forecastData.map((item, index) => (
              <View key={index} style={styles.forecastItem}>
                <Text style={styles.forecastTime}>{item.time}</Text>
                <Ionicons 
                  name={getWeatherIcon(item.icon)} 
                  size={20} 
                  color="#2196F3" 
                />
                <Text style={styles.forecastTemp}>{item.temp}°</Text>
                <View style={styles.forecastDetails}>
                  <Text style={styles.forecastWind}>{item.windSpeed} km/h</Text>
                  <Text style={styles.forecastHumidity}>{item.humidity}%</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Cycling Tips */}
          <View style={styles.tipsContainer}>
            <Text style={styles.sectionTitle}>Cycling Tips</Text>
            <View style={styles.tipRow}>
              {weatherData.temperature < 10 && (
                <View style={styles.tip}>
                  <Ionicons name="snow" size={16} color="#2196F3" />
                  <Text style={styles.tipText}>Layer up for warmth</Text>
                </View>
              )}
              {weatherData.temperature > 25 && (
                <View style={styles.tip}>
                  <Ionicons name="sunny" size={16} color="#FF9800" />
                  <Text style={styles.tipText}>Stay hydrated</Text>
                </View>
              )}
              {weatherData.windSpeed > 20 && (
                <View style={styles.tip}>
                  <Ionicons name="flag" size={16} color="#F44336" />
                  <Text style={styles.tipText}>Strong headwinds</Text>
                </View>
              )}
              {weatherData.visibility < 2 && (
                <View style={styles.tip}>
                  <Ionicons name="eye-off" size={16} color="#9C27B0" />
                  <Text style={styles.tipText}>Use lights</Text>
                </View>
              )}
              {weatherData.humidity > 80 && (
                <View style={styles.tip}>
                  <Ionicons name="water" size={16} color="#00BCD4" />
                  <Text style={styles.tipText}>High humidity</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}
    </Animated.View>
  );
};

export default EnhancedWeatherComponent;