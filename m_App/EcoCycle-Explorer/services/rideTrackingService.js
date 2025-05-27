import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/api';

class RideTrackingService {
  constructor() {
    this.currentRide = null;
    this.isTracking = false;
  }

  // Generate unique ride ID
  generateRideId() {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
    const timeStr = now.toISOString().split('T')[1].split('.')[0].replace(/:/g, '');
    return `ride_${dateStr}_${timeStr}`;
  }

  // Start a new ride
  async startRide(userId, deviceId, startLocation, destination = null) {
    try {
      const rideId = this.generateRideId();
      const token = await this.getAuthToken();

      const response = await fetch(`${API_BASE_URL}/rides`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ride_id: rideId,
          user_id: userId,
          device_id: deviceId,
          start_location: startLocation,
          destination: destination
        })
      });

      if (!response.ok) {
        throw new Error('Failed to start ride');
      }

      const data = await response.json();
      this.currentRide = data.ride;
      this.isTracking = true;

      console.log('Ride started successfully:', rideId);
      return this.currentRide;
    } catch (error) {
      console.error('Error starting ride:', error);
      throw error;
    }
  }

  // Submit a segment
  async submitSegment(segmentData) {
    try {
      const token = await this.getAuthToken();

      const response = await fetch(`${API_BASE_URL}/segments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(segmentData)
      });

      if (!response.ok) {
        throw new Error('Failed to submit segment');
      }

      const data = await response.json();
      console.log('Segment submitted successfully:', data.segment_id);
      return data;
    } catch (error) {
      console.error('Error submitting segment:', error);
      throw error;
    }
  }

  // Complete the current ride
  async completeRide() {
    try {
      if (!this.currentRide) {
        throw new Error('No active ride to complete');
      }

      const token = await this.getAuthToken();

      const response = await fetch(`${API_BASE_URL}/rides/${this.currentRide._id}/complete`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to complete ride');
      }

      const data = await response.json();
      console.log('Ride completed successfully');
      
      this.isTracking = false;
      this.currentRide = null;
      
      return data.ride;
    } catch (error) {
      console.error('Error completing ride:', error);
      throw error;
    }
  }

  // Get user rides
  async getUserRides(userId, limit = 20, skip = 0) {
    try {
      const token = await this.getAuthToken();

      const response = await fetch(
        `${API_BASE_URL}/rides/user/${userId}?limit=${limit}&skip=${skip}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch user rides');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching user rides:', error);
      throw error;
    }
  }

  // Get segments for a ride
  async getRideSegments(rideId) {
    try {
      const token = await this.getAuthToken();

      const response = await fetch(`${API_BASE_URL}/segments/ride/${rideId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch ride segments');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching ride segments:', error);
      throw error;
    }
  }

  // Helper function to get auth token
  async getAuthToken() {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        return user.token;
      }
      return null;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  // Get current ride
  getCurrentRide() {
    return this.currentRide;
  }

  // Check if tracking
  getIsTracking() {
    return this.isTracking;
  }
}

export default new RideTrackingService();