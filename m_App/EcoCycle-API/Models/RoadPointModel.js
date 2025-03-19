import mongoose from 'mongoose';

const roadPointSchema = new mongoose.Schema({
  gps_coordinate: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    },
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    }
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  },
  Smooth_Asphalt: {
    type: Number,
    default: 0
  },
  Gravel_Road: {
    type: Number,
    default: 0
  },
  Potholes_Road: {
    type: Number,
    default: 0
  },
  Hazardous_Roads_Severe: {
    type: Number,
    default: 0
  },
  dominant_label: {
    type: String,
    enum: [
      'Smooth Asphalt',
      'Gravel Road',
      'Potholes Road',
      'Hazardous Roads (Severe)'
    ],
    default: 'Smooth Asphalt'
  },
  ml_prediction: {
    condition: {
      type: String,
      enum: [
        'smooth_asphalt',
        'gravel_road',
        'potholes_road',
        'hazardous_roads_severe',
        null
      ],
      default: null
    },
    confidence: {
      type: Number,
      default: 0
    },
    timestamp: {
      type: Date,
      default: null
    }
  }
});

// Create a geospatial index for efficient location-based queries
roadPointSchema.index({ 'gps_coordinate': '2dsphere' });

// Pre-save middleware to ensure coordinates are set correctly
roadPointSchema.pre('save', function(next) {
  if (this.gps_coordinate.latitude && this.gps_coordinate.longitude) {
    this.gps_coordinate.coordinates = [
      this.gps_coordinate.longitude,
      this.gps_coordinate.latitude
    ];
  }
  next();
});

const RoadPoint = mongoose.model('RoadPoint', roadPointSchema);

export default RoadPoint;
