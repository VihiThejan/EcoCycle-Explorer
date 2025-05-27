import mongoose from 'mongoose';

const rideSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true
  },
  user_id: {
    type: String,
    required: true
  },
  device_id: {
    type: String,
    required: true
  },
  start_time: {
    type: Date,
    required: true
  },
  end_time: {
    type: Date,
    default: null
  },
  start_location: {
    name: String,
    lat: {
      type: Number,
      required: true
    },
    lon: {
      type: Number,
      required: true
    }
  },
  destination: {
    name: String,
    lat: Number,
    lon: Number
  },
  segment_count: {
    type: Number,
    default: 0
  },
  total_distance_meters: {
    type: Number,
    default: 0
  },
  ride_status: {
    type: String,
    enum: ['in_progress', 'completed', 'cancelled'],
    default: 'in_progress'
  },
  settings: {
    data_sharing: {
      type: Boolean,
      default: true
    },
    notifications: {
      type: Boolean,
      default: true
    }
  }
}, {
  timestamps: true
});

rideSchema.index({ user_id: 1 });
rideSchema.index({ ride_status: 1 });
rideSchema.index({ start_time: -1 });

const RideModel = mongoose.model('Ride', rideSchema);
export default RideModel;