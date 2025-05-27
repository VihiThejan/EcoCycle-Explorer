import mongoose from 'mongoose';

const segmentSchema = new mongoose.Schema({
  user_id: {
    type: String,
    required: true
  },
  device_id: {
    type: String,
    required: true
  },
  ride_id: {
    type: String,
    required: true
  },
  timestamp_start: {
    type: Date,
    required: true
  },
  timestamp_end: {
    type: Date,
    required: true
  },
  start_location: {
    lat: {
      type: Number,
      required: true
    },
    lon: {
      type: Number,
      required: true
    }
  },
  end_location: {
    lat: {
      type: Number,
      required: true
    },
    lon: {
      type: Number,
      required: true
    }
  },
  distance_meters: {
    type: Number,
    required: true
  },
  features: {
    acc_x_mean: Number,
    acc_x_std: Number,
    acc_x_max: Number,
    acc_x_min: Number,
    acc_y_mean: Number,
    acc_y_std: Number,
    acc_y_max: Number,
    acc_y_min: Number,
    acc_z_mean: Number,
    acc_z_std: Number,
    acc_z_max: Number,
    acc_z_min: Number,
    gyro_x_mean: Number,
    gyro_x_std: Number,
    gyro_x_max: Number,
    gyro_x_min: Number,
    gyro_y_mean: Number,
    gyro_y_std: Number,
    gyro_y_max: Number,
    gyro_y_min: Number,
    gyro_z_mean: Number,
    gyro_z_std: Number,
    gyro_z_max: Number,
    gyro_z_min: Number,
    acc_energy: Number,
    gyro_energy: Number,
    acc_magnitude_mean: Number,
    gyro_magnitude_mean: Number
  },
  raw_label: {
    type: String,
    default: null
  },
  predicted_label: {
    type: String,
    default: null
  },
  model_confidence: {
    type: Number,
    default: null
  }
}, {
  timestamps: true
});

// Create geospatial index for location-based queries
segmentSchema.index({ 'start_location': '2dsphere' });
segmentSchema.index({ 'end_location': '2dsphere' });
segmentSchema.index({ ride_id: 1 });
segmentSchema.index({ user_id: 1 });

const SegmentModel = mongoose.model('Segment', segmentSchema);
export default SegmentModel;