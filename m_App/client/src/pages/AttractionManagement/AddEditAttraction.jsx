import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Chip,
  IconButton,
  ImageList,
  ImageListItem,
  ImageListItemBar,
  CircularProgress,
  Autocomplete
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  CloudUpload as UploadIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  LocationOn as LocationIcon
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { createAttraction, updateAttraction, getAttractionById } from '../../api/attraction';
import { uploadAttractionImage } from '../../api/attraction';
import { toast } from 'react-toastify';

const GOOGLE_MAPS_API_KEY = 'AIzaSyCwXu_hZC6f6M1tuez0hWwxR0lpFg8rqxg';

const mapContainerStyle = {
  width: '100%',
  height: '400px'
};

const defaultCenter = {
  lat: 7.8731,
  lng: 80.7718
}; // Sri Lanka center

const AddEditAttraction = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    latitude: defaultCenter.lat,
    longitude: defaultCenter.lng,
    address: '',
    openingHours: '',
    entryFee: '',
    contactInfo: {
      phone: '',
      email: '',
      website: ''
    },
    facilities: [],
    bestTimeToVisit: '',
    tags: [],
    images: [],
    isPublished: false,
    showInFeaturedRoutes: false,
    showInTrendingRoutes: false
  });

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [newFacility, setNewFacility] = useState('');
  const [newTag, setNewTag] = useState('');

  const categories = ['Religious', 'Historical', 'Nature', 'Cultural', 'Adventure', 'Beach', 'Mountain'];
  const commonFacilities = ['Parking', 'Restaurant', 'Guide Service', 'Restrooms', 'Gift Shop', 'WiFi', 'ATM'];

  useEffect(() => {
    if (isEdit) {
      fetchAttraction();
    }
  }, [id]);

  const fetchAttraction = async () => {
    try {
      const response = await getAttractionById(id);
      const attraction = response.attraction;
      setFormData(attraction);
      setMapCenter({ lat: attraction.latitude, lng: attraction.longitude });
    } catch (error) {
      toast.error('Failed to fetch attraction details');
      navigate('/attractions');
    }
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleMapClick = (event) => {
    const lat = event.latLng.lat();
    const lng = event.latLng.lng();
    
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }));

    // Reverse geocoding to get address
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode(
      { location: { lat, lng } },
      (results, status) => {
        if (status === 'OK' && results[0]) {
          setFormData(prev => ({
            ...prev,
            address: results[0].formatted_address
          }));
        }
      }
    );
  };

  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files);
    setUploading(true);

    try {
      // Upload images one by one to show progress
      const uploadPromises = files.map(file => uploadAttractionImage(file));
      const imageUrls = await Promise.all(uploadPromises);
      
      setFormData(prev => ({
        ...prev,
        images: [...prev.images, ...imageUrls]
      }));
      
      toast.success(`${imageUrls.length} image(s) uploaded successfully`);
    } catch (error) {
      toast.error('Failed to upload images');
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleAddFacility = () => {
    if (newFacility.trim()) {
      setFormData(prev => ({
        ...prev,
        facilities: [...prev.facilities, newFacility.trim()]
      }));
      setNewFacility('');
    }
  };

  const handleRemoveFacility = (facility) => {
    setFormData(prev => ({
      ...prev,
      facilities: prev.facilities.filter(f => f !== facility)
    }));
  };

  const handleAddTag = () => {
    if (newTag.trim()) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      // Validation
      if (!formData.name.trim()) {
        toast.error('Attraction name is required');
        return;
      }
      if (!formData.description.trim()) {
        toast.error('Description is required');
        return;
      }
      if (!formData.category) {
        toast.error('Category is required');
        return;
      }
      if (formData.images.length === 0) {
        toast.error('At least one image is required');
        return;
      }

      if (isEdit) {
        await updateAttraction(id, formData);
        toast.success('Attraction updated successfully');
      } else {
        await createAttraction(formData);
        toast.success('Attraction created successfully');
      }
      
      navigate('/attractions');
    } catch (error) {
      toast.error(isEdit ? 'Failed to update attraction' : 'Failed to create attraction');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => navigate('/attractions')} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
          {isEdit ? 'Edit Attraction' : 'Add New Attraction'}
        </Typography>
      </Box>

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Basic Information
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Attraction Name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                  />
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth required>
                    <InputLabel>Category</InputLabel>
                    <Select
                      value={formData.category}
                      onChange={(e) => handleInputChange('category', e.target.value)}
                      label="Category"
                    >
                      {categories.map((category) => (
                        <MenuItem key={category} value={category}>
                          {category}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Best Time to Visit"
                    value={formData.bestTimeToVisit}
                    onChange={(e) => handleInputChange('bestTimeToVisit', e.target.value)}
                    placeholder="e.g., Early morning, December to March"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    multiline
                    rows={4}
                    required
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Opening Hours"
                    value={formData.openingHours}
                    onChange={(e) => handleInputChange('openingHours', e.target.value)}
                    placeholder="e.g., 9:00 AM - 5:00 PM"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Entry Fee"
                    value={formData.entryFee}
                    onChange={(e) => handleInputChange('entryFee', e.target.value)}
                    placeholder="e.g., Rs. 500, Free"
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Location */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Location
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    InputProps={{
                      startAdornment: <LocationIcon sx={{ mr: 1, color: '#64748b' }} />
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Latitude"
                    type="number"
                    value={formData.latitude}
                    onChange={(e) => handleInputChange('latitude', parseFloat(e.target.value))}
                    inputProps={{ step: 'any' }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Longitude"
                    type="number"
                    value={formData.longitude}
                    onChange={(e) => handleInputChange('longitude', parseFloat(e.target.value))}
                    inputProps={{ step: 'any' }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="body2" sx={{ mb: 1, color: '#64748b' }}>
                    Click on the map to select location
                  </Typography>
                  <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY}>
                    <GoogleMap
                      mapContainerStyle={mapContainerStyle}
                      center={mapCenter}
                      zoom={10}
                      onClick={handleMapClick}
                    >
                      <Marker
                        position={{
                          lat: formData.latitude,
                          lng: formData.longitude
                        }}
                      />
                    </GoogleMap>
                  </LoadScript>
                </Grid>
              </Grid>
            </Paper>

            {/* Contact Information */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Contact Information
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={formData.contactInfo.phone}
                    onChange={(e) => handleInputChange('contactInfo.phone', e.target.value)}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    value={formData.contactInfo.email}
                    onChange={(e) => handleInputChange('contactInfo.email', e.target.value)}
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Website"
                    value={formData.contactInfo.website}
                    onChange={(e) => handleInputChange('contactInfo.website', e.target.value)}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Facilities */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Facilities
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Autocomplete
                  freeSolo
                  options={commonFacilities}
                  value={newFacility}
                  onInputChange={(event, newValue) => setNewFacility(newValue)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Add Facility"
                      placeholder="Type or select a facility"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddFacility();
                        }
                      }}
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {params.InputProps.endAdornment}
                            <IconButton onClick={handleAddFacility} size="small">
                              <AddIcon />
                            </IconButton>
                          </>
                        )
                      }}
                    />
                  )}
                />
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {formData.facilities.map((facility, index) => (
                  <Chip
                    key={index}
                    label={facility}
                    onDelete={() => handleRemoveFacility(facility)}
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Paper>

            {/* Tags */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Tags
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <TextField
                  fullWidth
                  label="Add Tag"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  InputProps={{
                    endAdornment: (
                      <IconButton onClick={handleAddTag} size="small">
                        <AddIcon />
                      </IconButton>
                    )
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {formData.tags.map((tag, index) => (
                  <Chip
                    key={index}
                    label={tag}
                    onDelete={() => handleRemoveTag(tag)}
                    color="secondary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Paper>
          </Grid>

          {/* Right Sidebar */}
          <Grid item xs={12} md={4}>
            {/* Images */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Images
              </Typography>
              
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageUpload}
              />
              
              <Button
                fullWidth
                variant="outlined"
                startIcon={uploading ? <CircularProgress size={20} /> : <UploadIcon />}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                sx={{ mb: 2 }}
              >
                {uploading ? 'Uploading...' : 'Upload Images'}
              </Button>

              {formData.images.length > 0 && (
                <ImageList cols={2} gap={8}>
                  {formData.images.map((image, index) => (
                    <ImageListItem key={index}>
                      <img
                        src={image}
                        alt={`Attraction ${index + 1}`}
                        loading="lazy"
                        style={{ height: 120, objectFit: 'cover' }}
                      />
                      <ImageListItemBar
                        position="top"
                        actionIcon={
                          <IconButton
                            sx={{ color: 'white' }}
                            onClick={() => handleRemoveImage(index)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        }
                        actionPosition="right"
                      />
                    </ImageListItem>
                  ))}
                </ImageList>
              )}
            </Paper>

            {/* Publishing Options */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Publishing Options
              </Typography>
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isPublished}
                    onChange={(e) => handleInputChange('isPublished', e.target.checked)}
                  />
                }
                label="Publish (visible to users)"
              />
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.showInFeaturedRoutes}
                    onChange={(e) => handleInputChange('showInFeaturedRoutes', e.target.checked)}
                  />
                }
                label="Show in Featured Routes"
              />
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.showInTrendingRoutes}
                    onChange={(e) => handleInputChange('showInTrendingRoutes', e.target.checked)}
                  />
                }
                label="Show in Trending Routes"
              />
            </Paper>

            {/* Action Buttons */}
            <Paper sx={{ p: 3 }}>
              <Button
                fullWidth
                type="submit"
                variant="contained"
                disabled={loading}
                sx={{
                  bgcolor: '#1e3a8a',
                  '&:hover': { bgcolor: '#1e40af' },
                  mb: 2
                }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  isEdit ? 'Update Attraction' : 'Create Attraction'
                )}
              </Button>
              
              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate('/attractions')}
                disabled={loading}
              >
                Cancel
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};

export default AddEditAttraction;