import { Alert } from 'react-native';
import sensorDataCollector from '../utils/sensorDataCollector';

class SensorDiagnosticsService {
  constructor() {
    this.diagnosticsInterval = null;
    this.onDiagnosticsUpdate = null;
  }

  // Start continuous sensor diagnostics
  startDiagnostics(updateCallback) {
    this.onDiagnosticsUpdate = updateCallback;
    
    this.diagnosticsInterval = setInterval(() => {
      const diagnostics = sensorDataCollector.getSensorDiagnostics();
      
      if (this.onDiagnosticsUpdate) {
        this.onDiagnosticsUpdate(diagnostics);
      }
      
      this.checkForIssues(diagnostics);
    }, 5000); // Check every 5 seconds
  }

  // Stop diagnostics
  stopDiagnostics() {
    if (this.diagnosticsInterval) {
      clearInterval(this.diagnosticsInterval);
      this.diagnosticsInterval = null;
    }
    this.onDiagnosticsUpdate = null;
  }

  // Check for sensor issues
  checkForIssues(diagnostics) {
    const { sensorAvailability, currentReadings } = diagnostics;
    
    // Check if gyroscope is stuck at zero
    if (sensorAvailability.gyroscope) {
      const { x, y, z } = currentReadings.gyroscope;
      if (x === 0 && y === 0 && z === 0) {
        console.warn('⚠️ Gyroscope readings stuck at zero - possible sensor issue');
      }
    }
    
    // Check for no accelerometer updates
    if (sensorAvailability.lastAccelUpdate) {
      const timeSinceLastUpdate = Date.now() - sensorAvailability.lastAccelUpdate;
      if (timeSinceLastUpdate > 10000) { // 10 seconds
        console.error('❌ No accelerometer updates for 10 seconds');
        Alert.alert(
          'Sensor Warning',
          'Accelerometer has stopped responding. Please restart the app.',
          [{ text: 'OK' }]
        );
      }
    }
  }

  // Run comprehensive sensor test
  async runSensorTest() {
    try {
      console.log('🧪 Running comprehensive sensor test...');
      
      // Check availability
      const availability = await sensorDataCollector.checkSensorAvailability();
      
      // Get current diagnostics
      const diagnostics = sensorDataCollector.getSensorDiagnostics();
      
      const testResults = {
        timestamp: new Date().toISOString(),
        availability,
        diagnostics,
        recommendations: this.generateRecommendations(availability, diagnostics)
      };
      
      console.log('🧪 Sensor test complete:', testResults);
      return testResults;
    } catch (error) {
      console.error('❌ Sensor test failed:', error);
      throw error;
    }
  }

  // Generate recommendations based on sensor status
  generateRecommendations(availability, diagnostics) {
    const recommendations = [];
    
    if (!availability.accelerometer) {
      recommendations.push({
        level: 'error',
        message: 'Accelerometer not available. Cannot collect motion data.',
        action: 'Check device compatibility or restart app.'
      });
    }
    
    if (!availability.gyroscope) {
      recommendations.push({
        level: 'warning',
        message: 'Gyroscope not available. Road condition detection may be less accurate.',
        action: 'Consider using a device with gyroscope sensor for better accuracy.'
      });
    }
    
    if (availability.gyroscope && diagnostics.currentReadings.gyroscope) {
            const { x, y, z } = diagnostics.currentReadings.gyroscope;
      if (x === 0 && y === 0 && z === 0) {
        recommendations.push({
          level: 'warning',
          message: 'Gyroscope readings are zero. Sensor may not be functioning properly.',
          action: 'Try moving the device or restart the app to reinitialize sensors.'
        });
      }
    }
    
    if (!diagnostics.subscriptionStatus.accelerometer) {
      recommendations.push({
        level: 'error',
        message: 'Accelerometer subscription failed.',
        action: 'Restart data collection or check sensor permissions.'
      });
    }
    
    if (availability.gyroscope && !diagnostics.subscriptionStatus.gyroscope) {
      recommendations.push({
        level: 'warning',
        message: 'Gyroscope subscription failed.',
        action: 'Restart data collection to retry gyroscope initialization.'
      });
    }
    
    return recommendations;
  }

  // Get formatted sensor status for UI display
  getFormattedStatus() {
    try {
      const diagnostics = sensorDataCollector.getSensorDiagnostics();
      
      // Add null checks for better error handling
      if (!diagnostics) {
        return {
          accelerometer: {
            available: false,
            active: false,
            currentReading: { x: 0, y: 0, z: 0 },
            status: 'Unknown'
          },
          gyroscope: {
            available: false,
            active: false,
            currentReading: { x: 0, y: 0, z: 0 },
            status: 'Unknown'
          },
          overall: {
            collecting: false,
            healthy: false
          }
        };
      }
      
      return {
        accelerometer: {
          available: diagnostics.sensorAvailability?.accelerometer || false,
          active: diagnostics.subscriptionStatus?.accelerometer || false,
          currentReading: diagnostics.currentReadings?.accelerometer || { x: 0, y: 0, z: 0 },
          status: this.getSensorStatusText('accelerometer', diagnostics)
        },
        gyroscope: {
          available: diagnostics.sensorAvailability?.gyroscope || false,
          active: diagnostics.subscriptionStatus?.gyroscope || false,
          currentReading: diagnostics.currentReadings?.gyroscope || { x: 0, y: 0, z: 0 },
          status: this.getSensorStatusText('gyroscope', diagnostics)
        },
        overall: {
          collecting: diagnostics.isCollecting || false,
          healthy: this.isHealthy(diagnostics)
        }
      };
    } catch (error) {
      console.error('Error getting formatted sensor status:', error);
      return {
        accelerometer: { available: false, active: false, currentReading: { x: 0, y: 0, z: 0 }, status: 'Error' },
        gyroscope: { available: false, active: false, currentReading: { x: 0, y: 0, z: 0 }, status: 'Error' },
        overall: { collecting: false, healthy: false }
      };
    }
  }

  // Get human-readable sensor status text
  getSensorStatusText(sensorType, diagnostics) {
    try {
      const availability = diagnostics.sensorAvailability?.[sensorType];
      const subscription = diagnostics.subscriptionStatus?.[sensorType];
      
      if (!availability) {
        return 'Not Available';
      }
      
      if (!subscription) {
        return 'Available but Not Active';
      }
      
      if (sensorType === 'gyroscope') {
        const gyroReading = diagnostics.currentReadings?.gyroscope;
        if (gyroReading) {
          const { x, y, z } = gyroReading;
          if (x === 0 && y === 0 && z === 0) {
            return 'Active but No Movement Detected';
          }
        }
      }
      
      return 'Active and Working';
    } catch (error) {
      console.error('Error getting sensor status text:', error);
      return 'Error';
    }
  }

  // Check if sensor system is healthy
  isHealthy(diagnostics) {
    try {
      return diagnostics?.sensorAvailability?.accelerometer && 
             diagnostics?.subscriptionStatus?.accelerometer &&
             diagnostics?.isCollecting;
    } catch (error) {
      console.error('Error checking sensor health:', error);
      return false;
    }
  }
}

export default new SensorDiagnosticsService();
