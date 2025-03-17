import mongoose from 'mongoose';

const cyclistReportSchema = new mongoose.Schema({
  cyclist_id: {
    type: String,
    required: true
  },
  reported_condition: {
    type: String,
    enum: ['Smooth', 'Rough', 'Bumpy'],
    required: true
  },
  accelerometer_data: {
    x: Number,
    y: Number,
    z: Number
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const roadSegmentSchema = new mongoose.Schema({
  segment_id: {
    type: String,
    required: true,
    unique: true
  },
  start_location: {
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    }
  },
  end_location: {
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    }
  },
  road_condition: {
    type: String,
    enum: ['Smooth Road', 'Rough Road', 'Bumpy Road'],
    default: 'Smooth Road'
  },
  condition_percentages: {
    Smooth: {
      type: Number,
      default: 0
    },
    Rough: {
      type: Number,
      default: 0
    },
    Bumpy: {
      type: Number,
      default: 0
    }
  },
  updated_at: {
    type: Date,
    default: Date.now
  },
  cyclist_reports: [cyclistReportSchema]
});

// Create a geospatial index for efficient location-based queries
roadSegmentSchema.index({ 'start_location': '2dsphere' });
roadSegmentSchema.index({ 'end_location': '2dsphere' });

const RoadSegment = mongoose.model('RoadSegment', roadSegmentSchema);

export default RoadSegment;
