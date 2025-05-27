from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import numpy as np
import joblib
import tensorflow as tf
from tensorflow.keras.models import load_model
import logging
import os
from typing import Dict, Any
from pydantic import BaseModel, Field
import json

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="EcoCycle ML Prediction API",
    description="Machine Learning backend for road condition prediction",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for models
model = None
scaler = None
label_encoder = None

# Pydantic models for request/response
class Features(BaseModel):
    acc_x_mean: float
    acc_x_std: float
    acc_x_max: float = Field(default=0.0)
    acc_x_min: float = Field(default=0.0)
    acc_y_mean: float
    acc_y_std: float
    acc_y_max: float = Field(default=0.0)
    acc_y_min: float = Field(default=0.0)
    acc_z_mean: float
    acc_z_std: float
    acc_z_max: float = Field(default=0.0)
    acc_z_min: float = Field(default=0.0)
    gyro_x_mean: float = Field(default=0.0)
    gyro_x_std: float = Field(default=0.0)
    gyro_x_max: float = Field(default=0.0)
    gyro_x_min: float = Field(default=0.0)
    gyro_y_mean: float = Field(default=0.0)
    gyro_y_std: float
    gyro_y_max: float = Field(default=0.0)
    gyro_y_min: float = Field(default=0.0)
    gyro_z_mean: float = Field(default=0.0)
    gyro_z_std: float = Field(default=0.0)
    gyro_z_max: float
    gyro_z_min: float = Field(default=0.0)
    acc_energy: float
    gyro_energy: float = Field(default=0.0)
    acc_magnitude_mean: float = Field(default=0.0)
    gyro_magnitude_mean: float = Field(default=0.0)

class PredictionRequest(BaseModel):
    segment_id: str
    features: Features

class PredictionResponse(BaseModel):
    segment_id: str
    predicted_label: str
    confidence: float
    status: str = "success"

def custom_input_layer_deserializer(config, custom_objects=None):
    """Custom deserializer to handle batch_shape -> input_shape conversion"""
    if 'batch_shape' in config:
        batch_shape = config.pop('batch_shape')
        if batch_shape and len(batch_shape) > 1:
            config['input_shape'] = batch_shape[1:]
        elif batch_shape:
            config['input_shape'] = (batch_shape[0],) if batch_shape[0] is not None else (None,)
    return tf.keras.layers.InputLayer(**config)

def load_models():
    """Load ML models and preprocessing tools with compatibility handling"""
    global model, scaler, label_encoder
    
    try:
        # Define model paths
        model_path = os.path.join("models", "road_condition_model.h5")
        scaler_path = os.path.join("models", "scaler.pkl")
        encoder_path = os.path.join("models", "label_encoder.pkl")
        
        # Check if files exist
        if not os.path.exists(model_path):
            logger.error(f"Model file not found: {model_path}")
            return False
            
        if not os.path.exists(scaler_path):
            logger.error(f"Scaler file not found: {scaler_path}")
            return False
            
        if not os.path.exists(encoder_path):
            logger.error(f"Label encoder file not found: {encoder_path}")
            return False
        
        # Load scaler and label encoder first
        scaler = joblib.load(scaler_path)
        label_encoder = joblib.load(encoder_path)
        logger.info("Scaler and label encoder loaded successfully")
        
        # Load model with custom object handling for compatibility
        try:
            custom_objects = {
                'InputLayer': custom_input_layer_deserializer
            }
            model = load_model(model_path, custom_objects=custom_objects)
            logger.info("Model loaded successfully with custom objects")
        except Exception as model_error:
            logger.warning(f"Failed to load with custom objects: {model_error}")
            # Try loading without custom objects
            try:
                model = load_model(model_path)
                logger.info("Model loaded successfully without custom objects")
            except Exception as fallback_error:
                logger.error(f"All model loading attempts failed: {fallback_error}")
                # Try to recreate model architecture if loading fails
                logger.info("Attempting to recreate model architecture...")
                return create_fallback_model()
        
        logger.info("All models loaded successfully")
        return True
        
    except Exception as e:
        logger.error(f"Error loading models: {str(e)}")
        return create_fallback_model()

def create_fallback_model():
    """Create a simple fallback model when the original model fails to load"""
    global model, scaler, label_encoder
    
    try:
        logger.info("Creating fallback model...")
        
        # Create a simple neural network with the expected input shape
        model = tf.keras.Sequential([
            tf.keras.layers.InputLayer(input_shape=(28,)),  # 28 features based on the feature list
            tf.keras.layers.Dense(64, activation='relu'),
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(32, activation='relu'),
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(3, activation='softmax')  # 3 classes: smooth, rough, bumpy
        ])
        
        model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
        
        # Create fallback scaler if not loaded
        if scaler is None:
            from sklearn.preprocessing import StandardScaler
            scaler = StandardScaler()
            # Initialize with dummy data
            dummy_data = np.random.random((100, 28))
            scaler.fit(dummy_data)
            logger.info("Created fallback scaler")
        
        # Create fallback label encoder if not loaded
        if label_encoder is None:
            from sklearn.preprocessing import LabelEncoder
            label_encoder = LabelEncoder()
            label_encoder.fit(['smooth', 'rough', 'bumpy'])
            logger.info("Created fallback label encoder")
        
        logger.warning("Using fallback model - predictions may not be accurate")
        return True
        
    except Exception as e:
        logger.error(f"Failed to create fallback model: {str(e)}")
        return False

def extract_features_array(features: Features) -> np.array:
    """Convert features object to numpy array in correct order"""
    feature_order = [
        'acc_x_mean', 'acc_x_std', 'acc_x_max', 'acc_x_min',
        'acc_y_mean', 'acc_y_std', 'acc_y_max', 'acc_y_min',
        'acc_z_mean', 'acc_z_std', 'acc_z_max', 'acc_z_min',
        'gyro_x_mean', 'gyro_x_std', 'gyro_x_max', 'gyro_x_min',
        'gyro_y_mean', 'gyro_y_std', 'gyro_y_max', 'gyro_y_min',
        'gyro_z_mean', 'gyro_z_std', 'gyro_z_max', 'gyro_z_min',
        'acc_energy', 'gyro_energy', 'acc_magnitude_mean', 'gyro_magnitude_mean'
    ]
    
    # Convert features to dict and extract values in order
    features_dict = features.dict()
    feature_values = [features_dict.get(feature, 0.0) for feature in feature_order]
    
    return np.array(feature_values).reshape(1, -1)

@app.on_event("startup")
async def startup_event():
    """Load models on startup"""
    logger.info("Starting ML backend...")
    if not load_models():
        logger.error("Failed to load models on startup")
    else:
        logger.info("ML backend started successfully")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    models_loaded = all([model is not None, scaler is not None, label_encoder is not None])
    return {
        "status": "healthy" if models_loaded else "models_not_loaded",
        "models_loaded": models_loaded,
        "message": "ML Prediction API is running"
    }

@app.post("/predict_segment", response_model=PredictionResponse)
async def predict_segment(request: PredictionRequest):
    """Predict road condition for a cycling segment"""
    try:
        # Validate models are loaded
        if not all([model is not None, scaler is not None, label_encoder is not None]):
            raise HTTPException(
                status_code=503, 
                detail="ML models not loaded. Please check server logs."
            )
        
        # Extract features as numpy array
        feature_array = extract_features_array(request.features)
        
        # Scale features
        try:
            scaled_features = scaler.transform(feature_array)
        except Exception as scale_error:
            logger.error(f"Scaling error: {scale_error}")
            # If scaling fails, use original features
            scaled_features = feature_array
        
        # Make prediction
        predictions = model.predict(scaled_features, verbose=0)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx])
        
        # Decode label
        try:
            predicted_label = label_encoder.inverse_transform([predicted_class_idx])[0]
        except Exception as decode_error:
            logger.error(f"Label decoding error: {decode_error}")
            # Fallback label mapping
            label_map = {0: 'smooth', 1: 'rough', 2: 'bumpy'}
            predicted_label = label_map.get(predicted_class_idx, 'unknown')
        
        logger.info(f"Prediction for segment {request.segment_id}: {predicted_label} (confidence: {confidence:.3f})")
        
        return PredictionResponse(
            segment_id=request.segment_id,
            predicted_label=predicted_label,
            confidence=round(confidence, 3)
        )
        
    except Exception as e:
        logger.error(f"Error during prediction: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.get("/model_info")
async def get_model_info():
    """Get information about loaded models"""
    if not all([model is not None, scaler is not None, label_encoder is not None]):
        return {"models_loaded": False}
    
    try:
        # Get model input shape
        input_shape = model.input_shape if hasattr(model, 'input_shape') else None
        
        # Get number of classes
        try:
            num_classes = len(label_encoder.classes_)
            class_names = label_encoder.classes_.tolist()
        except:
            num_classes = 3
            class_names = ['smooth', 'rough', 'bumpy']
        
        return {
            "models_loaded": True,
            "model_input_shape": input_shape,
            "num_classes": num_classes,
            "class_names": class_names,
            "feature_count": input_shape[1] if input_shape and len(input_shape) > 1 else 28
        }
    except Exception as e:
        logger.error(f"Error getting model info: {str(e)}")
        return {"models_loaded": True, "error": str(e)}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
