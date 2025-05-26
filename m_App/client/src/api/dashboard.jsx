import axiosInstance from "../services/axiosConfig";

export const getDashboardStats = async () => {
  try {
    const response = await axiosInstance.get('/api/dashboard/stats');
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const getUserGrowthData = async () => {
  try {
    const response = await axiosInstance.get('/api/dashboard/user-growth');
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const getRouteUsageData = async () => {
  try {
    const response = await axiosInstance.get('/api/dashboard/route-usage');
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};