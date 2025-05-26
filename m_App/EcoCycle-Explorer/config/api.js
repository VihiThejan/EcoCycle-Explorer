export const API_BASE_URL = 'http://192.168.142.1:4000/api';

export const API_ENDPOINTS = {
  SIGN_IN: '/auth/token',  
  SIGN_UP: '/auth/register',
  PROFILE: '/user/user-details',
  UPDATE_PROFILE: '/user/edit-details',
  UPDATE_IMAGES: '/user/change-profile-and-cover',
  USER_STATS: '/user/stats',
  
  // New ride and segment endpoints
  RIDES: '/rides',
  SEGMENTS: '/segments',
  COMPLETE_RIDE: (rideId) => `/rides/${rideId}/complete`,
  USER_RIDES: (userId) => `/rides/user/${userId}`,
  RIDE_SEGMENTS: (rideId) => `/segments/ride/${rideId}`,
  USER_SEGMENTS: (userId) => `/segments/user/${userId}`,
  SEGMENT_STATS: (userId) => `/segments/stats/${userId}`,
};