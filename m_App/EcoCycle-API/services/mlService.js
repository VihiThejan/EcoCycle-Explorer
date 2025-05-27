import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

class MLService {
  constructor() {
    this.mlBackendUrl = process.env.FASTAPI_URL || 'http://localhost:8000';
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second
  }

  /**
   * Send segment features to ML model for prediction with retry logic
   * @param {Object} segmentData - Segment data with features
   * @returns {Promise<Object>} Prediction result
   */
  async predictRoadCondition(segmentData) {
    let lastError;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const { features, _id } = segmentData;
        
        if (!features) {
          throw new Error('No features provided for prediction');
        }

        // Create the exact request format
        const requestData = {
          segment_id: _id.toString(),
          features: this.validateAndFormatFeatures(features)
        };

        console.log(`🤖 Prediction attempt ${attempt}/${this.maxRetries} for segment ${_id}`);
        
        const response = await fetch(`${this.mlBackendUrl}/predict_segment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestData),
          timeout: 15000, // Increased timeout
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`ML API Error: ${response.status} - ${errorText}`);
        }

        const result = await response.json();
        
        console.log(`✅ ML prediction successful for segment ${_id}: ${result.predicted_label} (${result.confidence})`);
        
        return {
          predicted_label: result.predicted_label,
          model_confidence: result.confidence,
          status: result.status
        };
      } catch (error) {
        lastError = error;
        console.error(`❌ ML prediction attempt ${attempt} failed for segment ${segmentData._id}:`, error.message);
        
        if (attempt < this.maxRetries) {
          console.log(`⏳ Retrying in ${this.retryDelay}ms...`);
          await this.sleep(this.retryDelay);
          this.retryDelay *= 2; // Exponential backoff
        }
      }
    }
    
    // If all retries failed, return a fallback prediction
    console.warn(`⚠️ All prediction attempts failed for segment ${segmentData._id}, using fallback`);
    return this.getFallbackPrediction(segmentData);
  }

  /**
   * Get fallback prediction when ML service is unavailable
   */
  getFallbackPrediction(segmentData) {
    // Simple heuristic based on accelerometer data
    const { features } = segmentData;
    
    if (features && features.acc_magnitude_mean) {
      const magnitude = features.acc_magnitude_mean;
      
      if (magnitude > 1.5) {
        return { predicted_label: 'bumpy', model_confidence: 0.6, status: 'fallback' };
      } else if (magnitude > 1.2) {
        return { predicted_label: 'rough', model_confidence: 0.6, status: 'fallback' };
      } else {
        return { predicted_label: 'smooth', model_confidence: 0.6, status: 'fallback' };
      }
    }
    
    return { predicted_label: 'unknown', model_confidence: 0.5, status: 'fallback' };
  }

  /**
   * Utility function for delays
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Validate and format features for ML model
   * @param {Object} features - Raw features from sensor data
   * @returns {Object} Formatted features
   */
  validateAndFormatFeatures(features) {
    const requiredFeatures = [
      'acc_x_mean', 'acc_x_std', 'acc_x_max', 'acc_x_min',
      'acc_y_mean', 'acc_y_std', 'acc_y_max', 'acc_y_min',
      'acc_z_mean', 'acc_z_std', 'acc_z_max', 'acc_z_min',
      'gyro_x_mean', 'gyro_x_std', 'gyro_x_max', 'gyro_x_min',
      'gyro_y_mean', 'gyro_y_std', 'gyro_y_max', 'gyro_y_min',
      'gyro_z_mean', 'gyro_z_std', 'gyro_z_max', 'gyro_z_min',
      'acc_energy', 'gyro_energy', 'acc_magnitude_mean', 'gyro_magnitude_mean'
    ];

    const formattedFeatures = {};
    
    requiredFeatures.forEach(feature => {
      formattedFeatures[feature] = features[feature] !== undefined ? 
        parseFloat(features[feature]) : 0.0;
    });

    return formattedFeatures;
  }

  /**
   * Test ML backend connection with better error handling
   * @returns {Promise<boolean>} Connection status
   */
  async testConnection() {
    try {
      console.log(`🔍 Testing ML backend connection to ${this.mlBackendUrl}...`);
      
      const response = await fetch(`${this.mlBackendUrl}/health`, {
        method: 'GET',
        timeout: 5000,
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ ML Backend connected:', data.message);
        console.log('📊 Models loaded:', data.models_loaded);
        return data.models_loaded;
      }
      
      console.warn('⚠️ ML Backend responded but not healthy');
      return false;
    } catch (error) {
      console.error('❌ ML Backend connection failed:', error.message);
      return false;
    }
  }

  /**
   * Get ML model information
   * @returns {Promise<Object>} Model info
   */
  async getModelInfo() {
    try {
      const response = await fetch(`${this.mlBackendUrl}/model_info`, {
        timeout: 5000,
      });
      
      if (response.ok) {
        return await response.json();
      }
      
      throw new Error('Failed to get model info');
    } catch (error) {
      console.error('Error getting model info:', error);
      throw error;
    }
  }
}

export default new MLService();