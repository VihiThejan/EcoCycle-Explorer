import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  IconButton,
  Button,
  ImageList,
  ImageListItem,
  Card,
  CardContent,
  Divider,
  Avatar,
  Alert
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  LocationOn as LocationIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  Language as WebsiteIcon,
  AccessTime as TimeIcon,
  AttachMoney as MoneyIcon,
  Star as StarIcon,
  Visibility as VisibilityIcon,
  TrendingUp as TrendingIcon,
  Whatshot as FeaturedIcon
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { getAttractionById } from '../../api/attraction';
import { toast } from 'react-toastify';

const GOOGLE_MAPS_API_KEY = 'AIzaSyCwXu_hZC6f6M1tuez0hWwxR0lpFg8rqxg';

const mapContainerStyle = {
  width: '100%',
  height: '300px'
};

const ViewAttraction = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [attraction, setAttraction] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttraction();
  }, [id]);

  const fetchAttraction = async () => {
    try {
      const response = await getAttractionById(id);
      setAttraction(response.attraction);
    } catch (error) {
      toast.error('Failed to fetch attraction details');
      navigate('/attractions');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      Religious: '#9c27b0',
      Historical: '#ff9800',
      Nature: '#4caf50',
      Cultural: '#2196f3',
      Adventure: '#f44336',
      Beach: '#00bcd4',
      Mountain: '#795548'
    };
    return colors[category] || '#757575';
  };

  if (loading) {
    return (
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <Typography>Loading...</Typography>
      </Box>
    );
  }

  if (!attraction) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Attraction not found</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton onClick={() => navigate('/attractions')} sx={{ mr: 2 }}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
            {attraction.name}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<EditIcon />}
          onClick={() => navigate(`/attractions/edit/${attraction._id}`)}
          sx={{ bgcolor: '#1e3a8a' }}
        >
          Edit Attraction
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Left Column */}
        <Grid item xs={12} md={8}>
          {/* Images */}
          {attraction.images.length > 0 && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Images
              </Typography>
              <ImageList cols={3} gap={8}>
                {attraction.images.map((image, index) => (
                  <ImageListItem key={index}>
                    <img
                      src={image}
                      alt={`${attraction.name} ${index + 1}`}
                      loading="lazy"
                      style={{ height: 200, objectFit: 'cover', borderRadius: 8 }}
                    />
                  </ImageListItem>
                ))}
              </ImageList>
            </Paper>
          )}

          {/* Description */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Description
            </Typography>
            <Typography variant="body1" sx={{ lineHeight: 1.7 }}>
              {attraction.description}
            </Typography>
          </Paper>

          {/* Location */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Location
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Typography variant="body1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocationIcon sx={{ color: '#64748b' }} />
                {attraction.address}
              </Typography>
            </Box>
            <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY}>
              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={{ lat: attraction.latitude, lng: attraction.longitude }}
                zoom={15}
              >
                <Marker
                  position={{ lat: attraction.latitude, lng: attraction.longitude }}
                  title={attraction.name}
                />
              </GoogleMap>
            </LoadScript>
          </Paper>

          {/* Facilities */}
          {attraction.facilities.length > 0 && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Facilities
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {attraction.facilities.map((facility, index) => (
                  <Chip
                    key={index}
                    label={facility}
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Paper>
          )}

          {/* Tags */}
          {attraction.tags.length > 0 && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Tags
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {attraction.tags.map((tag, index) => (
                  <Chip
                    key={index}
                    label={tag}
                    color="secondary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Paper>
          )}
        </Grid>

        {/* Right Column */}
        <Grid item xs={12} md={4}>
          {/* Basic Info */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Basic Information
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <Chip
                label={attraction.category}
                sx={{ 
                  bgcolor: getCategoryColor(attraction.category),
                  color: 'white',
                  mb: 1
                }}
              />
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <StarIcon sx={{ color: '#ffc107' }} />
              <Typography variant="body1">
                {attraction.rating.toFixed(1)} Rating
              </Typography>
            </Box>

            {attraction.openingHours && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <TimeIcon sx={{ color: '#64748b' }} />
                <Typography variant="body2">
                  {attraction.openingHours}
                </Typography>
              </Box>
            )}

            {attraction.entryFee && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <MoneyIcon sx={{ color: '#64748b' }} />
                <Typography variant="body2">
                  {attraction.entryFee}
                </Typography>
              </Box>
            )}

            {attraction.bestTimeToVisit && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="textSecondary">
                  Best time to visit: {attraction.bestTimeToVisit}
                </Typography>
              </Box>
            )}
          </Paper>

          {/* Contact Info */}
          {(attraction.contactInfo.phone || attraction.contactInfo.email || attraction.contactInfo.website) && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Contact Information
              </Typography>
              
              {attraction.contactInfo.phone && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <PhoneIcon sx={{ color: '#64748b' }} />
                  <Typography variant="body2">
                    {attraction.contactInfo.phone}
                  </Typography>
                </Box>
              )}

              {attraction.contactInfo.email && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <EmailIcon sx={{ color: '#64748b' }} />
                  <Typography variant="body2">
                    {attraction.contactInfo.email}
                  </Typography>
                </Box>
              )}

              {attraction.contactInfo.website && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WebsiteIcon sx={{ color: '#64748b' }} />
                  <Typography variant="body2">
                    {attraction.contactInfo.website}
                  </Typography>
                </Box>
              )}
            </Paper>
          )}

          {/* Status */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Status
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <VisibilityIcon sx={{ 
                  color: attraction.isPublished ? '#4caf50' : '#f44336' 
                }} />
                <Typography variant="body2">
                  {attraction.isPublished ? 'Published' : 'Unpublished'}
                </Typography>
              </Box>

              {attraction.showInFeaturedRoutes && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <FeaturedIcon sx={{ color: '#2196f3' }} />
                  <Typography variant="body2">
                    Featured Route
                  </Typography>
                </Box>
              )}

              {attraction.showInTrendingRoutes && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingIcon sx={{ color: '#ff9800' }} />
                  <Typography variant="body2">
                    Trending Route
                  </Typography>
                </Box>
              )}
            </Box>
          </Paper>

          {/* Admin Info */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Admin Information
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="textSecondary">
                Created by: {attraction.createdBy?.name || 'Unknown'}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Created: {new Date(attraction.createdAt).toLocaleDateString()}
              </Typography>
            </Box>

            {attraction.lastModifiedBy && (
              <Box>
                <Typography variant="body2" color="textSecondary">
                  Last modified by: {attraction.lastModifiedBy?.name || 'Unknown'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Last modified: {new Date(attraction.updatedAt).toLocaleDateString()}
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ViewAttraction;