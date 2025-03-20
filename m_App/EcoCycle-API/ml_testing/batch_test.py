import os
import sys
import json
import numpy as np
import tensorflow as tf
from datetime import datetime
import csv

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
    """Make a prediction using the model"""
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

def batch_test_from_file(file_path):
    """Run batch tests from a JSON file and save results to CSV"""
    model = load_model()
    
    try:
        with open(file_path, 'r') as f:
            test_cases = json.load(f)
        
        if not isinstance(test_cases, list):
            test_cases = [test_cases]
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        csv_filename = f"data/batch_results_{timestamp}.csv"
        
        with open(csv_filename, 'w', newline='') as csvfile:
            fieldnames = [
                'description', 
                'accel_x', 'accel_y', 'accel_z',
                'gyro_x', 'gyro_y', 'gyro_z',
                'latitude', 'longitude',
                'predicted_condition', 'confidence',
                'smooth_asphalt_prob', 'gravel_road_prob', 
                'potholes_road_prob', 'hazardous_roads_severe_prob'
            ]
            writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
            writer.writeheader()
            
            print(f"\nRunning batch test with {len(test_cases)} test cases...")
            
            for i, test_case in enumerate(test_cases):
                accelerometer = test_case.get('accelerometer', {})
                gyroscope = test_case.get('gyroscope', {})
                location = test_case.get('location', {})
                description = test_case.get('description', f"Test case #{i+1}")
                
                result = predict_road_condition(model, accelerometer, gyroscope)
                
                writer.writerow({
                    'description': description,
                                        'accel_x': accelerometer.get('x', 0),
                    'accel_y': accelerometer.get('y', 0),
                    'accel_z': accelerometer.get('z', 0),
                    'gyro_x': gyroscope.get('x', 0),
                    'gyro_y': gyroscope.get('y', 0),
                    'gyro_z': gyroscope.get('z', 0),
                    'latitude': location.get('latitude', 0),
                    'longitude': location.get('longitude', 0),
                    'predicted_condition': result['predicted_condition'],
                    'confidence': result['confidence'],
                    'smooth_asphalt_prob': result['raw_predictions'][0],
                    'gravel_road_prob': result['raw_predictions'][1],
                    'potholes_road_prob': result['raw_predictions'][2],
                    'hazardous_roads_severe_prob': result['raw_predictions'][3]
                })
                
                print(f"Test case {i+1}/{len(test_cases)}: {description}")
                print(f"  Prediction: {result['predicted_condition']}")
                print(f"  Confidence: {result['confidence']:.4f}")
                print(f"  GPS: ({location.get('latitude', 'N/A')}, {location.get('longitude', 'N/A')})")
            
            print(f"\nResults saved to {csv_filename}")
            return csv_filename
    except Exception as e:
        print(f"Error in batch testing: {str(e)}")
        return None

def generate_test_data(num_samples=10, output_file="data/generated_test_data.json"):
    """Generate synthetic test data with varying levels of vibration"""
    test_cases = []
    
    # Define ranges for different road conditions
    condition_ranges = [
        {
            'name': 'smooth_asphalt',
            'accel_range': (0.01, 0.3),
            'gyro_range': (0.01, 0.2)
        },
        {
            'name': 'gravel_road',
            'accel_range': (0.3, 1.0),
            'gyro_range': (0.2, 0.5)
        },
        {
            'name': 'potholes_road',
            'accel_range': (1.0, 2.0),
            'gyro_range': (0.5, 1.0)
        },
        {
            'name': 'hazardous_roads_severe',
            'accel_range': (2.0, 4.0),
            'gyro_range': (1.0, 2.0)
        }
    ]
    
    # Base coordinates (will be slightly adjusted for each point)
    base_lat, base_lng = 6.9271, 79.8612
    
    for i in range(num_samples):
        # Randomly select a condition type
        condition = condition_ranges[i % len(condition_ranges)]
        
        # Generate random values within the appropriate ranges
        accel_x = np.random.uniform(*condition['accel_range'])
        accel_y = np.random.uniform(*condition['accel_range'])
        accel_z = 9.8 - np.random.uniform(0, condition['accel_range'][1])  # Gravity minus some noise
        
        gyro_x = np.random.uniform(*condition['gyro_range'])
        gyro_y = np.random.uniform(*condition['gyro_range'])
        gyro_z = np.random.uniform(*condition['gyro_range'])
        
        # Slightly adjust coordinates
        lat = base_lat + (i * 0.0005)
        lng = base_lng + (i * 0.0005)
        
        test_case = {
            'description': f"Generated {condition['name']} sample #{i+1}",
            'accelerometer': {
                'x': float(accel_x),
                'y': float(accel_y),
                'z': float(accel_z)
            },
            'gyroscope': {
                'x': float(gyro_x),
                'y': float(gyro_y),
                'z': float(gyro_z)
            },
            'location': {
                'latitude': float(lat),
                'longitude': float(lng)
            },
            'expected_condition': condition['name']
        }
        
        test_cases.append(test_case)
    
    # Save to file
    try:
        with open(output_file, 'w') as f:
            json.dump(test_cases, f, indent=2)
        print(f"Generated {num_samples} test cases and saved to {output_file}")
        return output_file
    except Exception as e:
        print(f"Error generating test data: {str(e)}")
        return None

def analyze_results(csv_file):
    """Analyze the results of a batch test"""
    try:
        with open(csv_file, 'r') as f:
            reader = csv.DictReader(f)
            rows = list(reader)
        
        total = len(rows)
        condition_counts = {}
        confidence_sum = 0
        
        for row in rows:
            condition = row['predicted_condition']
            confidence = float(row['confidence'])
            
            if condition not in condition_counts:
                condition_counts[condition] = 0
            condition_counts[condition] += 1
            confidence_sum += confidence
        
        print("\n===== ANALYSIS RESULTS =====")
        print(f"Total test cases: {total}")
        print("\nCondition distribution:")
        for condition, count in condition_counts.items():
            percentage = (count / total) * 100
            print(f"  {condition}: {count} ({percentage:.1f}%)")
        
        avg_confidence = confidence_sum / total
        print(f"\nAverage confidence: {avg_confidence:.4f}")
        
    except Exception as e:
        print(f"Error analyzing results: {str(e)}")

def main():
    print("Road Condition ML Model Batch Tester")
    print("====================================")
    
    while True:
        print("\nSelect an option:")
        print("1. Run batch test from JSON file")
        print("2. Generate synthetic test data")
        print("3. Analyze results from CSV file")
        print("4. Exit")
        
        choice = input("\nEnter your choice (1-4): ")
        
        if choice == '1':
            file_path = input("Enter the path to the JSON file: ")
            result_file = batch_test_from_file(file_path)
            if result_file:
                analyze = input("Analyze results? (y/n): ")
                if analyze.lower() == 'y':
                    analyze_results(result_file)
        elif choice == '2':
            num_samples = int(input("Enter number of samples to generate: "))
            output_file = input("Enter output file path (or press Enter for default): ")
            if not output_file:
                output_file = "data/generated_test_data.json"
            generate_test_data(num_samples, output_file)
        elif choice == '3':
            file_path = input("Enter the path to the CSV file: ")
            analyze_results(file_path)
        elif choice == '4':
            print("Exiting...")
            break
        else:
            print("Invalid choice. Please try again.")

if __name__ == "__main__":
    # Create data directory if it doesn't exist
    os.makedirs("data", exist_ok=True)
    main()

    

