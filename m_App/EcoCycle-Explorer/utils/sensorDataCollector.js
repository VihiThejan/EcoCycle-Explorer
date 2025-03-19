import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as Location from 'expo-location';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

class SensorDataCollector {
  constructor() {
    this.accelerometerData = { x: 0, y: 0, z: 0 };
    this.gyroscopeData = { x: 0, y: 0, z: 0 };
    this.isCollecting = false;
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription = null;
    this.dataBuffer = [];
    this.onDataCollectedCallback = null;
    this.pointsToReport = [];
    this.onRoadConditionDetectedCallback = null;
    this.userId = null; // Set this when user logs in
    // this.apiBaseUrl = 'http://178.128.27.126';dk_temp
    this.apiBaseUrl = 'http://192.168.114.175:4000';
    this.lastReportedLocation = null;
    this.minDistanceBetweenReports = 10; // Minimum 10 meters between reports
  }

  setUserId(userId) {
    this.userId = userId;
  }

  // Start collecting sensor data
  startCollection(updateInterval = 100) {
    if (this.isCollecting) return;

    // Configure update interval for sensors
    Accelerometer.setUpdateInterval(updateInterval);
    Gyroscope.setUpdateInterval(updateInterval);

    // Subscribe to accelerometer updates
    this.accelerometerSubscription = Accelerometer.addListener(data => {
      this.accelerometerData = data;
      this.processSensorData();
    });

    // Subscribe to gyroscope updates
    this.gyroscopeSubscription = Gyroscope.addListener(data => {
      this.gyroscopeData = data;
      this.processSensorData();
    });

    this.isCollecting = true;
    this.lastReportedLocation = null;
    this.pointsToReport = [];
    console.log('Sensor data collection started');
  }

  // Stop collecting sensor data
  stopCollection() {
    if (!this.isCollecting) return;

    // Unsubscribe from sensors
    if (this.accelerometerSubscription) {
      this.accelerometerSubscription.remove();
      this.accelerometerSubscription = null;
    }

    if (this.gyroscopeSubscription) {
      this.gyroscopeSubscription.remove();
      this.gyroscopeSubscription = null;
    }
    
    // Report all collected points
    this.reportPointsToServer();

    this.isCollecting = false;
    console.log('Sensor data collection stopped');
    
    // Return the collected data buffer
    return this.dataBuffer;
  }

  // Process and store sensor data with location
  processSensorData() {
    if (!this.isCollecting) return;
    
    // We'll add location data when this is called from trackLocation component
  }

  // Add location data and store the complete sensor reading
  addLocationData(location) {
    if (!this.isCollecting || !location) return;

    const timestamp = new Date().getTime();
    const sensorReading = {
      timestamp,
      accelerometer: { ...this.accelerometerData },
      gyroscope: { ...this.gyroscopeData },
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        speed: location.speed || 0,
        altitude: location.altitude || 0,
        accuracy: location.accuracy || 0,
      }
    };

    // Add to buffer
    this.dataBuffer.push(sensorReading);
    
    // Check if we should report this point
    this.checkPointReporting(sensorReading);
    
    // Call callback if registered
    if (this.onDataCollectedCallback) {
      this.onDataCollectedCallback(sensorReading);
    }
    
    // For debugging
    if (this.dataBuffer.length % 10 === 0) {
      console.log(`Collected ${this.dataBuffer.length} sensor readings`);
    }
  }

  // Check if we should report this point
  checkPointReporting(sensorReading) {
    const currentLocation = sensorReading.location;
    
    // If this is the first point or we've moved enough distance
    if (!this.lastReportedLocation || 
        this.calculateDistance(
          this.lastReportedLocation.latitude,
          this.lastReportedLocation.longitude,
          currentLocation.latitude,
          currentLocation.longitude
        ) >= this.minDistanceBetweenReports) {
      
      // Add to points to report
      this.pointsToReport.push({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        accelerometerData: sensorReading.accelerometer,
        gyroscopeData: sensorReading.gyroscope,
        timestamp: sensorReading.timestamp
      });
      
      // Update last reported location
      this.lastReportedLocation = currentLocation;
      
      // Predict road condition (random until ML model is ready)
      const roadCondition = this.predictRoadCondition(sensorReading);
      
      // Notify about road condition if callback is set
      if (this.onRoadConditionDetectedCallback) {
        this.onRoadConditionDetectedCallback({
          location: currentLocation,
          condition: roadCondition
        });
      }
      
      // If we have enough points, report them to the server
      if (this.pointsToReport.length >= 10) {
        this.reportPointsToServer();
      }
    }
  }
  
  // Predict road condition based on sensor data (random until ML model is ready)
  // Update the predictRoadCondition method to be more accurate
  async predictRoadCondition(sensorReading) {
    // Try to get ML prediction from server first
    try {
      // Only attempt ML prediction if we have a valid location
      if (sensorReading.location && sensorReading.location.latitude) {
        const response = await fetch(`${this.apiBaseUrl}/api/road-segments/predict`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            accelerometer: sensorReading.accelerometer,
            gyroscope: sensorReading.gyroscope,
            location: {
              latitude: sensorReading.location.latitude,
              longitude: sensorReading.location.longitude
            }
          })
        });
        
        if (response.ok) {
          const prediction = await response.json();
          console.log('ML prediction received:', prediction);
          
          // Map the ML model's output format to our condition categories
          if (prediction.predicted_condition) {
            switch(prediction.predicted_condition) {
              case 'smooth_asphalt':
                return 'Smooth Asphalt';
              case 'gravel_road':
                return 'Gravel Road';
              case 'potholes_road':
                return 'Potholes Road';
              case 'hazardous_roads_severe':
                return 'Hazardous Roads (Severe)';
              default:
                // If unknown prediction, fall back to local calculation
                console.log('Unknown ML prediction, using fallback');
            }
          }
        }
      }
    } catch (error) {
      console.log('Error getting ML prediction, using fallback:', error);
    }
    
    // Fallback to local calculation if ML prediction fails or is unavailable
    // Calculate acceleration magnitude
    const accel = sensorReading.accelerometer;
    const magnitude = Math.sqrt(
      Math.pow(accel.x, 2) + 
      Math.pow(accel.y, 2) + 
      Math.pow(accel.z, 2)
    );
    
    // Calculate gyroscope magnitude for rotation detection
    const gyro = sensorReading.gyroscope;
    const gyroMagnitude = Math.sqrt(
      Math.pow(gyro.x, 2) + 
      Math.pow(gyro.y, 2) + 
      Math.pow(gyro.z, 2)
    );
    
    // Road condition categories
    const conditions = [
      'Smooth Asphalt',
      'Gravel Road',
      'Potholes Road',
      'Hazardous Roads (Severe)'
    ];
    
    // More sophisticated condition determination based on both accelerometer and gyroscope
    let conditionIndex;
    
    if (magnitude < 1.0 && gyroMagnitude < 0.3) {
      // Smooth roads with minimal rotation
      conditionIndex = 0;
    } else if (magnitude < 1.5 && gyroMagnitude < 0.5) {
      // Slightly rough roads - map to Gravel for simplicity
      conditionIndex = 1;
    } else if (magnitude < 2.0 && gyroMagnitude < 0.8) {
      // Gravel roads
      conditionIndex = 1;
    } else if (magnitude < 2.5 && gyroMagnitude < 1.0) {
      // Rough gravel - map to Potholes for simplicity
      conditionIndex = 2;
    } else if (magnitude < 3.0 || gyroMagnitude < 1.5) {
      // Potholes
      conditionIndex = 2;
    } else {
      // Hazardous roads
      conditionIndex = 3;
    }
    
    return conditions[conditionIndex];
  }

  
  // Report collected points to the server
  async reportPointsToServer() {
    if (!this.userId || this.pointsToReport.length === 0) return;
    
    try {
      // Get authentication token
      const token = await this.getAuthToken();
      
      // Clone and clear the points to report
      const pointsToReport = [...this.pointsToReport];
      this.pointsToReport = [];
      
      console.log(`Reporting ${pointsToReport.length} points to server...`);
      
      // Report each point
      for (const point of pointsToReport) {
        try {
          // Add more detailed logging
          console.log('Sending point data:', {
            userId: this.userId,
            latitude: point.latitude,
            longitude: point.longitude
          });
          
          const response = await fetch(`${this.apiBaseUrl}/api/road-segments/report-point`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? `Bearer ${token}` : ''
            },
            body: JSON.stringify({
              userId: this.userId,
              latitude: point.latitude,
              longitude: point.longitude,
              accelerometerData: point.accelerometerData,
              gyroscopeData: point.gyroscopeData,
              timestamp: point.timestamp
            })
          });
          
          if (!response.ok) {
            const errorText = await response.text();
            console.error('Failed to report road point. Status:', response.status, 'Error:', errorText);
          } else {
            console.log('Successfully reported point');
          }
        } catch (error) {
          console.error('Network error reporting road point:', error);
        }
      }
      
      console.log(`Reported ${pointsToReport.length} road points to server`);
    } catch (error) {
      console.error('Error reporting road points:', error);
    }
  }
  
  // Calculate distance between two coordinates using Haversine formula
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = this.toRadians(lat1);
    const φ2 = this.toRadians(lat2);
    const Δφ = this.toRadians(lat2 - lat1);
    const Δλ = this.toRadians(lon2 - lon1);
    
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c; // Distance in meters
  }
  
  toRadians(degrees) {
    return degrees * Math.PI / 180;
  }
  
  // Set callback for when road condition is detected
  setOnRoadConditionDetectedCallback(callback) {
    this.onRoadConditionDetectedCallback = callback;
  }
  
  // Set callback for when new data is collected
  setOnDataCollectedCallback(callback) {
    this.onDataCollectedCallback = callback;
  }
  
  // Clear the data buffer
  clearDataBuffer() {
    this.dataBuffer = [];
  }
  
  // Get the current buffer
  getDataBuffer() {
    return this.dataBuffer;
  }
  
  // Get nearby road conditions from server
  async getNearbyRoadConditions(latitude, longitude, radius = 100) {
    try {
      const response = await fetch(
        `${this.apiBaseUrl}/api/road-segments/nearby-points?latitude=${latitude}&longitude=${longitude}&radius=${radius}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch nearby road conditions');
      }
      
      const data = await response.json();
      
      // Process the response data
      const warningInfo = {
        points: data.points || [],
        totalPoints: data.totalPoints || 0,
        dominantCondition: data.dominantCondition || 'Unknown',
        severityPercentages: data.severityPercentages || { low: 0, medium: 0, high: 0 },
        warningLevel: data.warningLevel || 'none',
        warning: data.warning || null
      };
      
      return warningInfo;
    } catch (error) {
      console.error('Error getting nearby road conditions:', error);
      return {
        points: [],
        totalPoints: 0,
        dominantCondition: 'Unknown',
        severityPercentages: { low: 0, medium: 0, high: 0 },
        warningLevel: 'none',
        warning: null
      };
    }
  }
  
  // Check if a route is dangerous
  // Update the checkRouteDanger method to handle errors better
async checkRouteDanger(route) {
  try {
    // Get authentication token
    const token = await this.getAuthToken();
    
    console.log('Checking route danger for', route.length, 'points');
    
    if (!token) {
      console.warn('No authentication token available');
      // Return fallback data when no token is available
      return {
        isDangerous: false,
        hazardousPercentage: 0,
        severityPercentages: { low: 30, medium: 30, high: 40 },
        points: [],
        warning: null,
        warningLevel: 'none'
      };
    }
    
    const response = await fetch(`${this.apiBaseUrl}/api/road-segments/route-points`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ route })
    });
    
    if (!response.ok) {
      const responseText = await response.text();
      console.error('API Error Response:', responseText);
      throw new Error(`API responded with status: ${response.status} - ${response.statusText}`);
    }
    
    const data = await response.json();
    return {
      isDangerous: data.routeStats?.isDangerous || false,
      hazardousPercentage: data.routeStats?.hazardousPercentage || 0,
      severityPercentages: data.severityPercentages || { low: 0, medium: 0, high: 0 },
      points: data.points || [],
      warning: data.warning,
      warningLevel: data.routeStats?.warningLevel || 'none'
    };
  } catch (error) {
    console.error('Error checking route danger:', error);
    
    // Return fallback data
    return {
      isDangerous: false,
      hazardousPercentage: 0,
      severityPercentages: { low: 30, medium: 30, high: 40 },
      points: [],
      warning: null,
      warningLevel: 'none'
    };
  }
}

  
  // Get area road condition statistics
  async getAreaRoadConditionStats(latitude, longitude, radius = 500) {
    try {
      const response = await fetch(
        `${this.apiBaseUrl}/road-segments/area-stats?centerLat=${latitude}&centerLng=${longitude}&radius=${radius}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch area road condition statistics');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting area road condition stats:', error);
      return {
        totalPoints: 0,
        conditionCounts: {},
        conditionPercentages: {},
        severityPercentages: { low: 0, medium: 0, high: 0 },
        areaQuality: 'Unknown'
      };
    }
  }
  
  // Get road condition heatmap data
  async getRoadConditionHeatmap(bounds) {
    try {
      let url = `${this.apiBaseUrl}/road-segments/heatmap`;
      
      if (bounds) {
        url += `?bounds=${bounds.minLat},${bounds.minLng},${bounds.maxLat},${bounds.maxLng}`;
      }
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Failed to fetch road condition heatmap data');
      }
      
      return await response.json();
    } catch (error) {
        console.error('Error getting road condition heatmap data:', error);
        return {
          heatmapData: [],
          pointCount: 0
        };
      }
    }
    
    // Get authentication token
    async getAuthToken() {
      try {
        const userData = await AsyncStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          console.log('Found user token:', !!user.token);
          return user.token;
        }
        console.log('No user data found in AsyncStorage');
        return null;
      } catch (error) {
        console.error('Error getting auth token:', error);
        return null;
      }
    }
    
    // Get user's contribution statistics
    async getUserContributionStats() {
      if (!this.userId) return null;
      
      try {
        const token = await this.getAuthToken();
        
        const response = await fetch(`${this.apiBaseUrl}/road-segments/user-stats/${this.userId}`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch user contribution statistics');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Error getting user contribution stats:', error);
        return {
          totalReports: 0,
          totalDistance: 0,
          contributedAreas: 0,
          lastContribution: null
        };
      }
    }
    
    // Get recommended routes based on road conditions
    async getRecommendedRoutes(startLat, startLng, destLat, destLng) {
      try {
        const response = await fetch(
          `${this.apiBaseUrl}/road-segments/recommended-routes?startLat=${startLat}&startLng=${startLng}&destLat=${destLat}&destLng=${destLng}`
        );
        
        if (!response.ok) {
          throw new Error('Failed to fetch recommended routes');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Error getting recommended routes:', error);
        return {
          routes: [],
          message: 'Failed to get recommended routes'
        };
      }
    }
    
    // Submit feedback about road condition accuracy
    async submitRoadConditionFeedback(pointId, isAccurate, actualCondition = null) {
      if (!this.userId) return false;
      
      try {
        const token = await this.getAuthToken();
        
        const response = await fetch(`${this.apiBaseUrl}/road-segments/feedback`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : ''
          },
          body: JSON.stringify({
            userId: this.userId,
            pointId,
            isAccurate,
            actualCondition
          })
        });
        
        if (!response.ok) {
          throw new Error('Failed to submit road condition feedback');
        }
        
        return true;
      } catch (error) {
        console.error('Error submitting road condition feedback:', error);
        return false;
      }
    }
    
    // Get road condition changes over time for a specific area
    async getRoadConditionHistory(latitude, longitude, radius = 500, timespan = 'month') {
      try {
        const response = await fetch(
          `${this.apiBaseUrl}/road-segments/history?latitude=${latitude}&longitude=${longitude}&radius=${radius}&timespan=${timespan}`
        );
        
        if (!response.ok) {
          throw new Error('Failed to fetch road condition history');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Error getting road condition history:', error);
        return {
          timePoints: [],
          conditionChanges: {},
          message: 'Failed to get road condition history'
        };
      }
    }
    
    // Report a road hazard (immediate danger)
    async reportRoadHazard(latitude, longitude, hazardType, description = '') {
      if (!this.userId) return false;
      
      try {
        const token = await this.getAuthToken();
        
        const response = await fetch(`${this.apiBaseUrl}/road-segments/hazard`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : ''
          },
          body: JSON.stringify({
            userId: this.userId,
            latitude,
            longitude,
            hazardType,
            description,
            timestamp: new Date().toISOString()
          })
        });
        
        if (!response.ok) {
          throw new Error('Failed to report road hazard');
        }
        
        return true;
      } catch (error) {
        console.error('Error reporting road hazard:', error);
        return false;
      }
    }
    
    // Get nearby road hazards
    async getNearbyHazards(latitude, longitude, radius = 1000) {
      try {
        const response = await fetch(
          `${this.apiBaseUrl}/road-segments/hazards?latitude=${latitude}&longitude=${longitude}&radius=${radius}`
        );
        
        if (!response.ok) {
          throw new Error('Failed to fetch nearby hazards');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Error getting nearby hazards:', error);
        return {
          hazards: [],
          message: 'Failed to get nearby hazards'
        };
      }
    }
  }
  
  export default new SensorDataCollector();