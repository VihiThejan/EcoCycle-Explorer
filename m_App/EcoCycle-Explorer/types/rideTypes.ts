// Location interface
export interface Location {
  lat: number;
  lon: number;
}

// Sensor features interface based on backend SegmentModel
export interface SensorFeatures {
  acc_x_mean: number;
  acc_x_std: number;
  acc_x_max: number;
  acc_x_min: number;
  acc_y_mean: number;
  acc_y_std: number;
  acc_y_max: number;
  acc_y_min: number;
  acc_z_mean: number;
  acc_z_std: number;
  acc_z_max: number;
  acc_z_min: number;
  gyro_x_mean: number;
  gyro_x_std: number;
  gyro_x_max: number;
  gyro_x_min: number;
  gyro_y_mean: number;
  gyro_y_std: number;
  gyro_y_max: number;
  gyro_y_min: number;
  gyro_z_mean: number;
  gyro_z_std: number;
  gyro_z_max: number;
  gyro_z_min: number;
  acc_energy: number;
  gyro_energy: number;
  acc_magnitude_mean: number;
  gyro_magnitude_mean: number;
}

// Segment data interface
export interface SegmentData {
  user_id: string;
  device_id: string;
  ride_id: string;
  timestamp_start: string;
  timestamp_end: string;
  start_location: Location;
  end_location: Location;
  distance_meters: number;
  features: SensorFeatures;
  raw_label?: string;
  predicted_label?: string;
  model_confidence?: number;
}

// Ride data interface
export interface RideData {
  _id: string;
  user_id: string;
  device_id: string;
  start_time: string;
  end_time?: string;
  start_location: {
    name: string;
    lat: number;
    lon: number;
  };
  destination?: {
    name: string;
    lat: number;
    lon: number;
  };
  segment_count: number;
  total_distance_meters: number;
  ride_status: 'in_progress' | 'completed' | 'cancelled';
  settings?: {
    data_sharing: boolean;
    notifications: boolean;
  };
}

// Sensor reading interface
export interface SensorReading {
  timestamp: number;
  accelerometer: {
    x: number;
    y: number;
    z: number;
  };
  gyroscope: {
    x: number;
    y: number;
    z: number;
  };
}

// Ride statistics interface
export interface RideStats {
  segmentCount: number;
  totalDistance: number;
  elapsedTime: number;
  currentSpeed: number;
  sensorDataCount: number;
}

// GPS Point interface
export interface GPSPoint {
  timestamp: number;
  latitude: number;
  longitude: number;
  speed?: number;
  altitude?: number;
  accuracy?: number;
}