from flask import Flask, request, jsonify
import tensorflow as tf
import numpy as np
import os
from flask_cors import CORS
import logging

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load the model
model_path = os.path.join(os.path.dirname(__file__), 'road_condition_model.h5')
model = None

try:
    model = tf.keras.models.load_model(model_path)
    logger.info("Model loaded successfully")
except Exception as e:
    logger.error(f"Error loading model: {str(e)}")

# Define road condition classes
ROAD_CONDITIONS = ['smooth_asphalt', 'gravel_road', 'potholes_road', 'hazardous_roads_severe']

@app.route('/predict', methods=['POST'])
def predict():
    try:
        if model is None:
            return jsonify({
                'error': 'Model not loaded',
                'predicted_condition': 'smooth_asphalt',
                'confidence': 0.0
            }), 503
            
        data = request.json
        logger.info(f"Received prediction request: {data}")
        
        # Extract sensor data
        accel_data = data.get('accelerometer', {})
        gyro_data = data.get('gyroscope', {})
        
        # Create feature vector (adjust according to your model's expected input)
        features = np.array([[
            accel_data.get('x', 0), 
            accel_data.get('y', 0), 
            accel_data.get('z', 0),
            gyro_data.get('x', 0), 
            gyro_data.get('y', 0), 
            gyro_data.get('z', 0)
        ]])
        
        logger.info(f"Feature vector: {features}")
        
        # Make prediction
        prediction = model.predict(features)
        predicted_class_index = np.argmax(prediction, axis=1)[0]
        predicted_condition = ROAD_CONDITIONS[predicted_class_index]
        confidence = float(prediction[0][predicted_class_index])
        
        logger.info(f"Prediction: {predicted_condition}, Confidence: {confidence}")
        
        # Format response
        response = {
            'predicted_condition': predicted_condition,
            'confidence': confidence,
            'gps': data.get('location', {}),
            'raw_predictions': [float(x) for x in prediction[0]]
        }
        
        return jsonify(response)
    
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        return jsonify({
            'error': str(e),
            'predicted_condition': 'smooth_asphalt',
            'confidence': 0.0
        }), 500

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy' if model is not None else 'degraded',
        'model_loaded': model is not None,
        'supported_conditions': ROAD_CONDITIONS
    })

@app.route('/', methods=['GET'])
def home():
    return jsonify({
        'service': 'EcoCycle Road Condition ML Service',
        'status': 'running',
        'endpoints': {
            '/predict': 'POST - Predict road condition from sensor data',
            '/health': 'GET - Check service health'
        },
        'model_loaded': model is not None
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5005))
    debug = os.environ.get('DEBUG', 'False').lower() == 'true'
    
    logger.info(f"Starting ML service on port {port}, debug={debug}")
    app.run(host='0.0.0.0', port=port, debug=debug)
