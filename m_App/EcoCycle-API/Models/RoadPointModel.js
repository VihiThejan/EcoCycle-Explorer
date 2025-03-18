import mongoose from 'mongoose';

const roadPointSchema = new mongoose.Schema({
  gps_coordinate: {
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
  Slightly_Rough_Asphalt: {
    type: Number,
    default: 0
  },
  Gravel_Road: {
    type: Number,
    default: 0
  },
  Rough_Gravel_Cobblestone: {
    type: Number,
    default: 0
  },
  Potholes_Road: {
    type: Number,
    default: 0
  },
  Bump_Road: {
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
      'Slightly Rough Asphalt',
      'Gravel Road',
      'Rough Gravel & Cobblestone',
      'Potholes Road',
      'Bump Road',
      'Hazardous Roads (Severe)'
    ],
    default: 'Smooth Asphalt'
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Create a geospatial index for efficient location-based queries
roadPointSchema.index({ 'gps_coordinate': '2dsphere' });

const RoadPoint = mongoose.model('RoadPoint', roadPointSchema);

export default RoadPoint;
