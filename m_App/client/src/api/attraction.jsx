import axiosInstance from "../services/axiosConfig";

export const getAllAttractions = async (params = {}) => {
  try {
    const response = await axiosInstance.get('/api/attractions', { params });
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const getAttractionById = async (id) => {
  try {
    const response = await axiosInstance.get(`/api/attractions/${id}`);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const createAttraction = async (attractionData) => {
  try {
    const response = await axiosInstance.post('/api/attractions', attractionData);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const updateAttraction = async (id, attractionData) => {
  try {
    const response = await axiosInstance.put(`/api/attractions/${id}`, attractionData);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const deleteAttraction = async (id) => {
  try {
    const response = await axiosInstance.delete(`/api/attractions/${id}`);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const togglePublishStatus = async (id, isPublished) => {
  try {
    const response = await axiosInstance.patch(`/api/attractions/${id}/publish`, { isPublished });
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

export const getAttractionStats = async () => {
  try {
    const response = await axiosInstance.get('/api/attractions/stats');
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network error');
  }
};

// Updated image upload function - now uses backend
export const uploadAttractionImage = async (imageFile) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('folder', 'ecocycle/attractions');

    const response = await axiosInstance.post('/api/upload/single', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.url;
  } catch (error) {
    console.error('Upload error:', error);
    throw new Error('Failed to upload image');
  }
};

// Upload multiple images
export const uploadMultipleImages = async (imageFiles) => {
  try {
    const formData = new FormData();
    imageFiles.forEach(file => {
      formData.append('images', file);
    });
    formData.append('folder', 'ecocycle/attractions');

    const response = await axiosInstance.post('/api/upload/multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.urls;
  } catch (error) {
    console.error('Multiple upload error:', error);
    throw new Error('Failed to upload images');
  }
};

// Delete image
export const deleteImage = async (publicId) => {
  try {
    const response = await axiosInstance.delete('/api/upload/delete', {
      data: { public_id: publicId }
    });
    return response.data;
  } catch (error) {
    console.error('Delete error:', error);
    throw new Error('Failed to delete image');
  }
};