import { Accelerometer, Gyroscope } from 'expo-sensors'; 
import * as Location from 'expo-location';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import rideTrackingService from '../services/rideTrackingService';
import sensorStateManager from './sensorStateManager';

class SensorDataCollector {
  constructor() {
    this.accelerometerData = { x: 0, y: 0, z: 0 };
    this.gyroscopeData = { x: 0, y: 0, z: 0 };
    this.isCollecting = false;
    this.isStopping = false; // 🆕 Add flag to prevent multiple stops
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription = null;
    
    // 🆕 Add sensor availability tracking
    this.sensorAvailability = {
      accelerometer: false,
      gyroscope: false,
      lastAccelUpdate: null,
      lastGyroUpdate: null
    };
    
    // Dynamic timestamp-based buffer
    this.sensorBuffer = [];
    this.gpsPoints = [];
    this.lastGpsPoint = null;
    this.accumulatedDistance = 0;
    this.segmentThreshold = 10; // 10 meters
    
    // Add total travel tracking
    this.totalTravelDistance = 0;
    this.segmentCount = 0;
    
    // Callbacks
    this.onDataCollectedCallback = null;
    this.onSegmentCreatedCallback = null;
    this.onRoadConditionDetectedCallback = null;
    
    // User info
    this.userId = null;
    this.deviceId = null;
    this.currentRideId = null;
    this.collectorId = `collector_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.lastStopSummary = null; // 🆕 Store last stop summary
  }

  // 🆕 Add sensor availability check method
  async checkSensorAvailability() {
    try {
      console.log('🔍 Checking sensor availability...');
      
      // Check accelerometer
      try {
        const accelAvailable = await Accelerometer.isAvailableAsync();
        this.sensorAvailability.accelerometer = accelAvailable;
        console.log(`📱 Accelerometer available: ${accelAvailable}`);
      } catch (error) {
        console.error('❌ Error checking accelerometer:', error);
        this.sensorAvailability.accelerometer = false;
      }
      
      // Check gyroscope
      try {
        const gyroAvailable = await Gyroscope.isAvailableAsync();
        this.sensorAvailability.gyroscope = gyroAvailable;
        console.log(`🔄 Gyroscope available: ${gyroAvailable}`);
        
        if (!gyroAvailable) {
          console.warn('⚠️ Gyroscope not available on this device');
          Alert.alert(
            'Sensor Notice', 
            'Gyroscope sensor not available on this device. Data collection will continue with accelerometer only.',
            [{ text: 'OK' }]
          );
        }
      } catch (error) {
        console.error('❌ Error checking gyroscope:', error);
        this.sensorAvailability.gyroscope = false;
      }
      
      return this.sensorAvailability;
    } catch (error) {
      console.error('❌ Error in sensor availability check:', error);
      return {
        accelerometer: false,
        gyroscope: false,
        lastAccelUpdate: null,
        lastGyroUpdate: null
      };
    }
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

  // 🆕 Enhanced start collection with sensor checks
  async startCollection(updateInterval = 100) {
    if (this.isCollecting) {
      console.log('⚠️ Collection already active');
      return;
    }

    console.log('🚴‍♂️ Starting enhanced sensor data collection...');
    
    // Register with state manager
    sensorStateManager.registerCollector(this.collectorId);
    
    // Check sensor availability first
    const sensorStatus = await this.checkSensorAvailability();
    
    if (!sensorStatus.accelerometer) {
      throw new Error('Accelerometer not available. Cannot start data collection.');
    }

    // Configure update interval for sensors
    Accelerometer.setUpdateInterval(updateInterval);
    if (sensorStatus.gyroscope) {
      Gyroscope.setUpdateInterval(updateInterval);
    }

    try {
      // Subscribe to accelerometer updates
      this.accelerometerSubscription = Accelerometer.addListener(data => {
        this.accelerometerData = data;
        this.sensorAvailability.lastAccelUpdate = Date.now();
        this.addSensorReading();
      });
      console.log('✅ Accelerometer subscription active');

      // Subscribe to gyroscope updates only if available
      if (sensorStatus.gyroscope) {
        this.gyroscopeSubscription = Gyroscope.addListener(data => {
          this.gyroscopeData = data;
          this.sensorAvailability.lastGyroUpdate = Date.now();
          // Don't call addSensorReading here to avoid double readings
        });
        console.log('✅ Gyroscope subscription active');
      } else {
        console.log('⚠️ Skipping gyroscope subscription - sensor not available');
        // Set default gyroscope data for devices without gyroscope
        this.gyroscopeData = { x: 0, y: 0, z: 0 };
      }

    } catch (error) {
      console.error('❌ Error setting up sensor subscriptions:', error);
      throw error;
    }

    this.isCollecting = true;
    this.sensorBuffer = [];
    this.gpsPoints = [];
    this.lastGpsPoint = null;
    this.accumulatedDistance = 0;
    this.totalTravelDistance = 0;
    this.segmentCount = 0;
    
    console.log('✅ Sensor collection started successfully');
    console.log(`📊 Sensors active - Accelerometer: ✅, Gyroscope: ${sensorStatus.gyroscope ? '✅' : '❌'}`);
    
    // 🆕 Start sensor health monitoring
    this.startSensorHealthMonitoring();
  }

  // 🆕 Add sensor health monitoring
  startSensorHealthMonitoring() {
    this.healthMonitorInterval = setInterval(() => {
      const now = Date.now();
      const accelTimeout = now - (this.sensorAvailability.lastAccelUpdate || 0);
      const gyroTimeout = now - (this.sensorAvailability.lastGyroUpdate || 0);
      
      if (accelTimeout > 5000) { // 5 seconds without accelerometer data
        console.warn('⚠️ Accelerometer data timeout detected');
      }
      
      if (this.sensorAvailability.gyroscope && gyroTimeout > 5000) {
        console.warn('⚠️ Gyroscope data timeout detected');
      }
      
      // Log current sensor values for debugging
      console.log('📊 Current sensor values:', {
        accel: {
          x: this.accelerometerData.x.toFixed(3),
          y: this.accelerometerData.y.toFixed(3),
          z: this.accelerometerData.z.toFixed(3)
        },
        gyro: {
          x: this.gyroscopeData.x.toFixed(3),
          y: this.gyroscopeData.y.toFixed(3),
          z: this.gyroscopeData.z.toFixed(3)
        },
        gyroAvailable: this.sensorAvailability.gyroscope
      });
    }, 10000); // Check every 10 seconds
  }

  // Enhanced stop collection with cleanup
  stopCollection() {
    console.log('🔄 Stopping sensor data collection...');
    
    // Unregister with state manager
    sensorStateManager.unregisterCollector(this.collectorId);
    
    // Prevent multiple simultaneous stops
    if (this.isStopping) {
      console.log('⚠️ Stop already in progress, returning previous summary');
      return this.getLastStopSummary();
    }

    // If not collecting, return default summary
    if (!this.isCollecting) {
      console.log('⚠️ Sensor collection was not active');
      return this.getLastStopSummary();
    }

    // Set stopping flag
    this.isStopping = true;

    try {
      // Stop health monitoring
      if (this.healthMonitorInterval) {
        clearInterval(this.healthMonitorInterval);
        this.healthMonitorInterval = null;
      }

      // Unsubscribe from sensors
      if (this.accelerometerSubscription) {
        this.accelerometerSubscription.remove();
        this.accelerometerSubscription = null;
        console.log('🔄 Accelerometer subscription removed');
      }

      if (this.gyroscopeSubscription) {
        this.gyroscopeSubscription.remove();
        this.gyroscopeSubscription = null;
        console.log('🔄 Gyroscope subscription removed');
      }
      
      // Process any remaining data if we have accumulated some distance
      if (this.accumulatedDistance > 0 && this.gpsPoints.length >= 2) {
        console.log(`🏁 Processing final segment with ${this.accumulatedDistance.toFixed(2)}m`);
        this.processSegment();
      }

      this.isCollecting = false;
      
      // Create summary
      const summary = {
        totalSegments: this.segmentCount,
        totalDistance: this.totalTravelDistance,
        bufferSize: this.sensorBuffer.length,
        sensorStatus: this.sensorAvailability
      };

      // Store last summary for subsequent calls
      this.lastStopSummary = summary;
      
      // Final travel summary
      console.log('🏁 ===== CYCLING SESSION COMPLETE =====');
      console.log(`📊 Total Distance Traveled: ${this.totalTravelDistance.toFixed(2)} meters`);
      console.log(`📋 Total Segments Created: ${this.segmentCount}`);
      console.log(`⏱️ Average Segment Length: ${this.segmentCount > 0 ? (this.totalTravelDistance / this.segmentCount).toFixed(2) : 0} meters`);
      console.log(`📱 Sensor Status - Accelerometer: ${this.sensorAvailability.accelerometer ? '✅' : '❌'}, Gyroscope: ${this.sensorAvailability.gyroscope ? '✅' : '❌'}`);
      console.log('==========================================');
      
      return summary;
    } finally {
      // Reset stopping flag after a delay to allow for cleanup
      setTimeout(() => {
        this.isStopping = false;
      }, 1000);
    }
  }

  // 🆕 Get last stop summary or default
  getLastStopSummary() {
    return this.lastStopSummary || {
      totalSegments: this.segmentCount || 0,
      totalDistance: this.totalTravelDistance || 0,
      bufferSize: this.sensorBuffer?.length || 0,
      sensorStatus: this.sensorAvailability || {
        accelerometer: false,
        gyroscope: false,
        lastAccelUpdate: null,
        lastGyroUpdate: null
      }
    };
  }

  // 🆕 Reset all state (useful for cleanup)
  resetState() {
    console.log('🔄 Resetting sensor data collector state...');
    this.isCollecting = false;
    this.isStopping = false;
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription = null;
    this.sensorBuffer = [];
    this.gpsPoints = [];
    this.lastGpsPoint = null;
    this.accumulatedDistance = 0;
    this.totalTravelDistance = 0;
    this.segmentCount = 0;
    this.lastStopSummary = null;
    
    if (this.healthMonitorInterval) {
      clearInterval(this.healthMonitorInterval);
      this.healthMonitorInterval = null;
    }
  }

  // 🆕 Check if currently collecting
  getIsCollecting() {
    return this.isCollecting;
  }

  // Enhanced addSensorReading with validation
  addSensorReading() {
    if (!this.isCollecting) return;
    
    const timestamp = Date.now();
    
    // 🆕 Validate sensor data before adding
    const isValidAccelData = this.validateSensorData(this.accelerometerData);
    const isValidGyroData = this.sensorAvailability.gyroscope ? 
      this.validateSensorData(this.gyroscopeData) : true; // Skip validation if gyro not available
    
    if (!isValidAccelData) {
      console.warn('⚠️ Invalid accelerometer data detected, skipping reading');
      return;
    }
    
    const sensorReading = {
      timestamp,
      accelerometer: { ...this.accelerometerData },
      gyroscope: { ...this.gyroscopeData },
      gyroAvailable: this.sensorAvailability.gyroscope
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

  // 🆕 Add sensor data validation
  validateSensorData(sensorData) {
    if (!sensorData || typeof sensorData !== 'object') return false;
    
    const { x, y, z } = sensorData;
    
    // Check if values are valid numbers
    if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return false;
    
    // Check for NaN or Infinity
    if (!isFinite(x) || !isFinite(y) || !isFinite(z)) return false;
    
    return true;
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

      // 🆕 Update both accumulated and total distance
      this.accumulatedDistance += distance;
      this.totalTravelDistance += distance;

      // 🆕 Enhanced logging for every GPS point
      console.log(`📍 GPS Point Added:`);
      console.log(`   Distance from last point: ${distance.toFixed(2)}m`);
      console.log(`   Accumulated distance: ${this.accumulatedDistance.toFixed(2)}m / ${this.segmentThreshold}m`);
      console.log(`   📏 TOTAL TRAVEL DISTANCE: ${this.totalTravelDistance.toFixed(2)}m`);
      console.log(`   Progress: ${((this.accumulatedDistance / this.segmentThreshold) * 100).toFixed(1)}%`);

      // Check if we've reached the segmentation threshold
      if (this.accumulatedDistance >= this.segmentThreshold) {
        console.log('🎯 ===== 10 METER THRESHOLD REACHED! =====');
        console.log(`✅ Creating Segment #${this.segmentCount + 1}`);
        console.log(`📏 Segment Distance: ${this.accumulatedDistance.toFixed(2)}m`);
        this.processSegment();
      }
    } else {
      // First GPS point
      console.log('🌟 First GPS point recorded - Starting distance tracking!');
      console.log(`📍 Starting Location: ${gpsPoint.latitude.toFixed(6)}, ${gpsPoint.longitude.toFixed(6)}`);
    }

    this.lastGpsPoint = gpsPoint;
  }

  // Process a segment when threshold is reached
  async processSegment() {
    if (this.gpsPoints.length < 2) {
      console.log('⚠️ Not enough GPS points for segment creation');
      return;
    }

    const segmentStartPoint = this.gpsPoints[0];
    const segmentEndPoint = this.gpsPoints[this.gpsPoints.length - 1];

    // Extract sensor data for this time window
    const segmentSensorData = this.sensorBuffer.filter(reading =>
      reading.timestamp >= segmentStartPoint.timestamp &&
      reading.timestamp <= segmentEndPoint.timestamp
    );

    if (segmentSensorData.length === 0) {
      console.warn('⚠️ No sensor data found for segment time window');
      this.resetSegmentData();
      return;
    }

    // Compute features from sensor data
    const features = this.computeFeatures(segmentSensorData);

    // 🆕 Increment segment counter
    this.segmentCount++;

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
      
      // 🆕 Enhanced segment creation logging
      console.log('🎉 ===== SEGMENT SUCCESSFULLY CREATED! =====');
      console.log(`📋 Segment #${this.segmentCount} Details:`);
      console.log(`   📏 Segment Distance: ${this.accumulatedDistance.toFixed(2)}m`);
      console.log(`   📊 Sensor Readings: ${segmentSensorData.length}`);
      console.log(`   🗺️ GPS Points: ${this.gpsPoints.length}`);
      console.log(`   📍 Start: ${segmentStartPoint.latitude.toFixed(6)}, ${segmentStartPoint.longitude.toFixed(6)}`);
      console.log(`   📍 End: ${segmentEndPoint.latitude.toFixed(6)}, ${segmentEndPoint.longitude.toFixed(6)}`);
      console.log(`   🚴‍♂️ TOTAL DISTANCE SO FAR: ${this.totalTravelDistance.toFixed(2)}m`);
      console.log('===============================================');
      
      // Call callback if registered
      if (this.onSegmentCreatedCallback) {
        this.onSegmentCreatedCallback(segmentData);
      }

    } catch (error) {
      console.error('❌ Failed to submit segment:', error);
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

    const features = {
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

    // 🆕 Log feature computation
    console.log(`🧮 Features computed from ${sensorData.length} sensor readings`);
    
    return features;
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
    console.log('🔄 Resetting for next segment...');
    console.log(`   Previous accumulated distance: ${this.accumulatedDistance.toFixed(2)}m`);
    
    this.gpsPoints = this.gpsPoints.length > 0 ? [this.gpsPoints[this.gpsPoints.length - 1]] : [];
    this.accumulatedDistance = 0;
    
    console.log('✅ Ready for next 10m segment!');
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

  // 🆕 Get current tracking stats
  getCurrentStats() {
    return {
      totalTravelDistance: this.totalTravelDistance,
      segmentCount: this.segmentCount,
      accumulatedDistance: this.accumulatedDistance,
      progressToNextSegment: (this.accumulatedDistance / this.segmentThreshold) * 100,
      isCollecting: this.isCollecting,
      sensorStatus: this.sensorAvailability
    };
  }

  // Get current buffer stats
  getBufferStats() {
    return {
      sensorBufferSize: this.sensorBuffer.length,
      gpsPointsCount: this.gpsPoints.length,
      accumulatedDistance: this.accumulatedDistance,
      totalTravelDistance: this.totalTravelDistance,
      segmentCount: this.segmentCount,
      isCollecting: this.isCollecting,
      sensorStatus: this.sensorAvailability
    };
  }

  // 🆕 Add method to get sensor diagnostics
  getSensorDiagnostics() {
    return {
      sensorAvailability: this.sensorAvailability,
      currentReadings: {
        accelerometer: this.accelerometerData,
        gyroscope: this.gyroscopeData
      },
      subscriptionStatus: {
        accelerometer: this.accelerometerSubscription !== null,
        gyroscope: this.gyroscopeSubscription !== null
      },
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