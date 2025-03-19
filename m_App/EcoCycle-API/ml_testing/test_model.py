import os
import sys
import numpy as np
import tensorflow as tf
import json
from datetime import datetime

# Add parent directory to path to import from ml_service
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Path to the model
MODEL_PATH = '../ml_service/road_condition_model.h5'

# Road condition classes
ROAD_CONDITIONS = ['smooth_asphalt', 'gravel_road', 'potholes_road', 'hazardous_roads_severe']

def load_model():
    """Load the TensorFlow model"""
    try:
        model = tf.keras.models.load_model(MODEL_PATH)
        print(f"Model loaded successfully from {MODEL_PATH}")
        return model
    except Exception as e:
        print(f"Error loading model: {str(e)}")
        return None

def predict_road_condition(model, accelerometer_data, gyroscope_data):
    """
    Make a prediction using the model
    
    Args:
        model: TensorFlow model
        accelerometer_data: dict with x, y, z values
        gyroscope_data: dict with x, y, z values
        
    Returns:
        dict with prediction results
    """
    if model is None:
        return {
            'error': 'Model not loaded',
            'predicted_condition': 'unknown',
            'confidence': 0.0
        }
    
    # Create feature vector
    features = np.array([[
        accelerometer_data.get('x', 0), 
        accelerometer_data.get('y', 0), 
        accelerometer_data.get('z', 0),
        gyroscope_data.get('x', 0), 
        gyroscope_data.get('y', 0), 
        gyroscope_data.get('z', 0)
    ]])
    
    # Make prediction
    prediction = model.predict(features)
    predicted_class_index = np.argmax(prediction, axis=1)[0]
    predicted_condition = ROAD_CONDITIONS[predicted_class_index]
    confidence = float(prediction[0][predicted_class_index])
    
    # Format response
    return {
        'predicted_condition': predicted_condition,
        'confidence': confidence,
        'raw_predictions': [float(x) for x in prediction[0]]
    }

def test_with_sample_data():
    """Test the model with sample data"""
    model = load_model()
    
    # Sample test cases
    test_cases = [
        # Smooth asphalt (low vibration)
        {
            'name': 'Smooth Asphalt',
            'accelerometer': {'x': 0.05, 'y': 0.03, 'z': 9.8},
            'gyroscope': {'x': 0.01, 'y': 0.01, 'z': 0.01}
        },
        # Gravel road (medium vibration)
        {
            'name': 'Gravel Road',
            'accelerometer': {'x': 0.8, 'y': 0.7, 'z': 9.5},
            'gyroscope': {'x': 0.3, 'y': 0.4, 'z': 0.2}
        },
        # Pothole road (high vibration)
        {
            'name': 'Pothole Road',
            'accelerometer': {'x': 1.5, 'y': 1.8, 'z': 8.9},
            'gyroscope': {'x': 0.7, 'y': 0.8, 'z': 0.5}
        },
        # Hazardous road (severe vibration)
        {
            'name': 'Hazardous Road',
            'accelerometer': {'x': 3.2, 'y': 2.9, 'z': 7.5},
            'gyroscope': {'x': 1.2, 'y': 1.5, 'z': 0.9}
        }
    ]
    
    print("\n===== TESTING MODEL WITH SAMPLE DATA =====")
    for test_case in test_cases:
        result = predict_road_condition(
            model, 
            test_case['accelerometer'], 
            test_case['gyroscope']
        )
        
        print(f"\nTest Case: {test_case['name']}")
        print(f"Accelerometer: {test_case['accelerometer']}")
        print(f"Gyroscope: {test_case['gyroscope']}")
        print(f"Prediction: {result['predicted_condition']}")
        print(f"Confidence: {result['confidence']:.4f}")
        print(f"Raw predictions: {[f'{p:.4f}' for p in result['raw_predictions']]}")

def test_with_custom_data():
    """Test the model with custom data entered by the user"""
    model = load_model()
    
    print("\n===== CUSTOM DATA TEST =====")
    print("Enter accelerometer and gyroscope values:")
    
    try:
        accel_x = float(input("Accelerometer X: "))
        accel_y = float(input("Accelerometer Y: "))
        accel_z = float(input("Accelerometer Z: "))
        gyro_x = float(input("Gyroscope X: "))
        gyro_y = float(input("Gyroscope Y: "))
        gyro_z = float(input("Gyroscope Z: "))
        
        accelerometer = {'x': accel_x, 'y': accel_y, 'z': accel_z}
        gyroscope = {'x': gyro_x, 'y': gyro_y, 'z': gyro_z}
        
        result = predict_road_condition(model, accelerometer, gyroscope)
        
        print("\nResults:")
        print(f"Prediction: {result['predicted_condition']}")
        print(f"Confidence: {result['confidence']:.4f}")
        print(f"Raw predictions: {[f'{p:.4f}' for p in result['raw_predictions']]}")
        
        # Save the test to a file
        save_test_result(accelerometer, gyroscope, result)
        
    except ValueError:
        print("Invalid input. Please enter numeric values.")

def test_with_json_file(file_path):
    """Test the model with data from a JSON file"""
    model = load_model()
    
    try:
        with open(file_path, 'r') as f:
            data = json.load(f)
        
        print(f"\n===== TESTING WITH DATA FROM {file_path} =====")
        
        # Check if it's a single test case or multiple
        if isinstance(data, list):
            for i, test_case in enumerate(data):
                accelerometer = test_case.get('accelerometer', {})
                gyroscope = test_case.get('gyroscope', {})
                
                result = predict_road_condition(model, accelerometer, gyroscope)
                
                print(f"\nTest Case #{i+1}:")
                print(f"Accelerometer: {accelerometer}")
                print(f"Gyroscope: {gyroscope}")
                print(f"Prediction: {result['predicted_condition']}")
                print(f"Confidence: {result['confidence']:.4f}")
        else:
            # Single test case
            accelerometer = data.get('accelerometer', {})
            gyroscope = data.get('gyroscope', {})
            
            result = predict_road_condition(model, accelerometer, gyroscope)
            
            print(f"Accelerometer: {accelerometer}")
            print(f"Gyroscope: {gyroscope}")
            print(f"Prediction: {result['predicted_condition']}")
            print(f"Confidence: {result['confidence']:.4f}")
            
    except Exception as e:
        print(f"Error testing with JSON file: {str(e)}")

def save_test_result(accelerometer, gyroscope, result):
    """Save test results to a file"""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"data/test_result_{timestamp}.json"
    
    data = {
        'timestamp': timestamp,
        'input': {
            'accelerometer': accelerometer,
            'gyroscope': gyroscope
        },
        'output': result
    }
    
    try:
        with open(filename, 'w') as f:
            json.dump(data, f, indent=2)
        print(f"Test result saved to {filename}")
    except Exception as e:
        print(f"Error saving test result: {str(e)}")

def main():
    print("Road Condition ML Model Tester")
    print("==============================")
    
    while True:
        print("\nSelect an option:")
        print("1. Test with sample data")
        print("2. Test with custom data")
        print("3. Test with data from JSON file")
        print("4. Exit")
        
        choice = input("\nEnter your choice (1-4): ")
        
        if choice == '1':
            test_with_sample_data()
        elif choice == '2':
            test_with_custom_data()
        elif choice == '3':
            file_path = input("Enter the path to the JSON file: ")
            test_with_json_file(file_path)
        elif choice == '4':
            print("Exiting...")
            break
        else:
            print("Invalid choice. Please try again.")

if __name__ == "__main__":
    main()
