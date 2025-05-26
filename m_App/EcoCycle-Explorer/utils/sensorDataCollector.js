import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as Location from 'expo-location';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import rideTrackingService from '../services/rideTrackingService';

class SensorDataCollector {
  constructor() {
    this.accelerometerData = { x: 0, y: 0, z: 0 };
    this.gyroscopeData = { x: 0, y: 0, z: 0 };
    this.isCollecting = false;
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription = null;
    
    // Dynamic timestamp-based buffer
    this.sensorBuffer = [];
    this.gpsPoints = [];
    this.lastGpsPoint = null;
    this.accumulatedDistance = 0;
    this.segmentThreshold = 10; // 10 meters
    
    // Callbacks
    this.onDataCollectedCallback = null;
    this.onSegmentCreatedCallback = null;
    this.onRoadConditionDetectedCallback = null;
    
    // User info
    this.userId = null;
    this.deviceId = null;
    this.currentRideId = null;
  }

  setUserId(userId) {
    this.userId = userId;
  }

  setDeviceId(deviceId) {
    this.deviceId = deviceId;
  }

  setCurrentRideId(rideId) {
    this.currentRideId = rideId;
  }

  // Start collecting sensor data with segmentation
  startCollection(updateInterval = 100) {
    if (this.isCollecting) return;

    console.log('Starting sensor data collection with segmentation...');

    // Configure update interval for sensors
    Accelerometer.setUpdateInterval(updateInterval);
    Gyroscope.setUpdateInterval(updateInterval);

    // Subscribe to accelerometer updates
    this.accelerometerSubscription = Accelerometer.addListener(data => {
      this.accelerometerData = data;
      this.addSensorReading();
    });

    // Subscribe to gyroscope updates
    this.gyroscopeSubscription = Gyroscope.addListener(data => {
      this.gyroscopeData = data;
    });

    this.isCollecting = true;
    this.sensorBuffer = [];
    this.gpsPoints = [];
    this.lastGpsPoint = null;
    this.accumulatedDistance = 0;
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
    
    // Process any remaining data if we have accumulated some distance
    if (this.accumulatedDistance > 0 && this.gpsPoints.length >= 2) {
      this.processSegment();
    }

    this.isCollecting = false;
    console.log('Sensor data collection stopped');
    
    return {
      totalSegments: Math.floor(this.accumulatedDistance / this.segmentThreshold),
      totalDistance: this.accumulatedDistance,
      bufferSize: this.sensorBuffer.length
    };
  }

  // Add sensor reading to timestamp-based buffer
  addSensorReading() {
    if (!this.isCollecting) return;
    
    const timestamp = Date.now();
    const sensorReading = {
      timestamp,
      accelerometer: { ...this.accelerometerData },
      gyroscope: { ...this.gyroscopeData }
    };

    // Add to dynamic buffer
    this.sensorBuffer.push(sensorReading);
    
    // Call callback if registered
    if (this.onDataCollectedCallback) {
      this.onDataCollectedCallback(sensorReading);
    }
    
    // Clean old data (keep last 5 minutes to ensure we don't lose segment data)
    const fiveMinutesAgo = timestamp - (5 * 60 * 1000);
    this.sensorBuffer = this.sensorBuffer.filter(reading => reading.timestamp > fiveMinutesAgo);
  }

  // Add GPS point and check for segmentation
  addGpsPoint(location) {
    if (!this.isCollecting || !location) return;

    const gpsPoint = {
      timestamp: Date.now(),
      latitude: location.latitude,
      longitude: location.longitude,
      speed: location.speed || 0,
      altitude: location.altitude || 0,
      accuracy: location.accuracy || 0
    };

    this.gpsPoints.push(gpsPoint);

    // Calculate distance from last GPS point
    if (this.lastGpsPoint) {
      const distance = this.calculateDistance(
        this.lastGpsPoint.latitude,
        this.lastGpsPoint.longitude,
        gpsPoint.latitude,
        gpsPoint.longitude
      );

      this.accumulatedDistance += distance;

      // Check if we've reached the segmentation threshold
      if (this.accumulatedDistance >= this.segmentThreshold) {
        this.processSegment();
      }
    }

    this.lastGpsPoint = gpsPoint;
  }

  // Process a segment when threshold is reached
  async processSegment() {
    if (this.gpsPoints.length < 2) return;

    const segmentStartPoint = this.gpsPoints[0];
    const segmentEndPoint = this.gpsPoints[this.gpsPoints.length - 1];

    // Extract sensor data for this time window
    const segmentSensorData = this.sensorBuffer.filter(reading =>
      reading.timestamp >= segmentStartPoint.timestamp &&
      reading.timestamp <= segmentEndPoint.timestamp
    );

    if (segmentSensorData.length === 0) {
      console.warn('No sensor data found for segment time window');
      this.resetSegmentData();
      return;
    }

    // Compute features from sensor data
    const features = this.computeFeatures(segmentSensorData);

    // Create segment object
    const segmentData = {
      user_id: this.userId,
      device_id: this.deviceId,
      ride_id: this.currentRideId,
      timestamp_start: new Date(segmentStartPoint.timestamp).toISOString(),
      timestamp_end: new Date(segmentEndPoint.timestamp).toISOString(),
      start_location: {
        lat: segmentStartPoint.latitude,
        lon: segmentStartPoint.longitude
      },
      end_location: {
        lat: segmentEndPoint.latitude,
        lon: segmentEndPoint.longitude
      },
      distance_meters: this.accumulatedDistance,
      features
    };

    try {
      // Submit segment to backend
      await rideTrackingService.submitSegment(segmentData);
      
      // Call callback if registered
      if (this.onSegmentCreatedCallback) {
        this.onSegmentCreatedCallback(segmentData);
      }

      console.log(`Segment processed: ${this.accumulatedDistance.toFixed(2)}m with ${segmentSensorData.length} sensor readings`);
    } catch (error) {
      console.error('Failed to submit segment:', error);
    }

    // Reset for next segment
    this.resetSegmentData();
  }

  // Compute feature vector from sensor data
  computeFeatures(sensorData) {
    if (sensorData.length === 0) return {};

    const accX = sensorData.map(d => d.accelerometer.x);
    const accY = sensorData.map(d => d.accelerometer.y);
    const accZ = sensorData.map(d => d.accelerometer.z);
    const gyroX = sensorData.map(d => d.gyroscope.x);
    const gyroY = sensorData.map(d => d.gyroscope.y);
    const gyroZ = sensorData.map(d => d.gyroscope.z);

    // Calculate magnitude arrays
    const accMagnitude = sensorData.map(d => 
      Math.sqrt(d.accelerometer.x ** 2 + d.accelerometer.y ** 2 + d.accelerometer.z ** 2)
    );
    const gyroMagnitude = sensorData.map(d => 
      Math.sqrt(d.gyroscope.x ** 2 + d.gyroscope.y ** 2 + d.gyroscope.z ** 2)
    );

    return {
      // Accelerometer features
      acc_x_mean: this.mean(accX),
      acc_x_std: this.std(accX),
      acc_x_max: Math.max(...accX),
      acc_x_min: Math.min(...accX),
      acc_y_mean: this.mean(accY),
      acc_y_std: this.std(accY),
      acc_y_max: Math.max(...accY),
      acc_y_min: Math.min(...accY),
      acc_z_mean: this.mean(accZ),
      acc_z_std: this.std(accZ),
      acc_z_max: Math.max(...accZ),
      acc_z_min: Math.min(...accZ),
      
      // Gyroscope features
      gyro_x_mean: this.mean(gyroX),
      gyro_x_std: this.std(gyroX),
      gyro_x_max: Math.max(...gyroX),
      gyro_x_min: Math.min(...gyroX),
      gyro_y_mean: this.mean(gyroY),
      gyro_y_std: this.std(gyroY),
      gyro_y_max: Math.max(...gyroY),
      gyro_y_min: Math.min(...gyroY),
      gyro_z_mean: this.mean(gyroZ),
      gyro_z_std: this.std(gyroZ),
      gyro_z_max: Math.max(...gyroZ),
      gyro_z_min: Math.min(...gyroZ),
      
      // Energy and magnitude features
      acc_energy: this.energy(accMagnitude),
      gyro_energy: this.energy(gyroMagnitude),
      acc_magnitude_mean: this.mean(accMagnitude),
      gyro_magnitude_mean: this.mean(gyroMagnitude)
    };
  }

  // Statistical functions
  mean(arr) {
    return arr.reduce((sum, val) => sum + val, 0) / arr.length;
  }

  std(arr) {
    const mean = this.mean(arr);
    const variance = arr.reduce((sum, val) => sum + (val - mean) ** 2, 0) / arr.length;
    return Math.sqrt(variance);
  }

  energy(arr) {
    return arr.reduce((sum, val) => sum + val ** 2, 0) / arr.length;
  }

  // Reset segment data for next segment
  resetSegmentData() {
    this.gpsPoints = this.gpsPoints.length > 0 ? [this.gpsPoints[this.gpsPoints.length - 1]] : [];
    this.accumulatedDistance = 0;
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

  // Set callbacks
  setOnDataCollectedCallback(callback) {
    this.onDataCollectedCallback = callback;
  }

  setOnSegmentCreatedCallback(callback) {
    this.onSegmentCreatedCallback = callback;
  }

  setOnRoadConditionDetectedCallback(callback) {
    this.onRoadConditionDetectedCallback = callback;
  }

  // Get current buffer stats
  getBufferStats() {
    return {
      sensorBufferSize: this.sensorBuffer.length,
      gpsPointsCount: this.gpsPoints.length,
      accumulatedDistance: this.accumulatedDistance,
      isCollecting: this.isCollecting
    };
  }

  // Legacy methods for compatibility
  async getNearbyRoadConditions(latitude, longitude, radius = 100) {
    console.log('getNearbyRoadConditions called - using new segmentation system');
    return {
      points: [],
      totalPoints: 0,
      dominantCondition: 'Unknown',
      severityPercentages: { low: 0, medium: 0, high: 0 },
      warningLevel: 'none',
      warning: null
    };
  }

  async checkRouteDanger(route) {
    console.log('checkRouteDanger called - using new segmentation system');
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

export default new SensorDataCollector();