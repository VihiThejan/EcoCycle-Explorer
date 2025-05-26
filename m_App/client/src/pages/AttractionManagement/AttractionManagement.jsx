import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
  CardMedia,
  CardActions,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Switch,
  FormControlLabel,
  TextField,
  InputAdornment,
  Fab,
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Search as SearchIcon,
  LocationOn as LocationIcon,
  Star as StarIcon,
  Publish as PublishIcon,
  UnpublishedOutlined as UnpublishIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getAllAttractions, deleteAttraction, togglePublishStatus } from '../../api/attraction';
import { toast } from 'react-toastify';

const AttractionManagement = () => {
  const navigate = useNavigate();
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [deleteDialog, setDeleteDialog] = useState({ open: false, attraction: null });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  });

  const categories = ['Religious', 'Historical', 'Nature', 'Cultural', 'Adventure', 'Beach', 'Mountain'];

  useEffect(() => {
    fetchAttractions();
  }, [pagination.page, searchTerm, filterCategory]);

  const fetchAttractions = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        category: filterCategory
      };

      const response = await getAllAttractions(params);
      setAttractions(response.attractions);
      setPagination(prev => ({
        ...prev,
        total: response.total,
        totalPages: response.totalPages
      }));
    } catch (error) {
      toast.error('Failed to fetch attractions');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteAttraction(deleteDialog.attraction._id);
      toast.success('Attraction deleted successfully');
      setDeleteDialog({ open: false, attraction: null });
      fetchAttractions();
    } catch (error) {
      toast.error('Failed to delete attraction');
      console.error(error);
    }
  };

  const handleTogglePublish = async (attraction) => {
    try {
      await togglePublishStatus(attraction._id, !attraction.isPublished);
      toast.success(`Attraction ${!attraction.isPublished ? 'published' : 'unpublished'} successfully`);
      fetchAttractions();
    } catch (error) {
      toast.error('Failed to update publish status');
      console.error(error);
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

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, color: '#1e293b' }}>
          Tourist Attractions
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/attractions/add')}
          sx={{
            bgcolor: '#1e3a8a',
            '&:hover': { bgcolor: '#1e40af' },
            borderRadius: '8px',
            px: 3
          }}
        >
          Add New Attraction
        </Button>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              placeholder="Search attractions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              select
              fullWidth
              label="Category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              SelectProps={{ native: true }}
              size="small"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <Typography variant="body2" color="textSecondary">
              {pagination.total} total attractions
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Attractions Grid */}
      <Grid container spacing={3}>
        {attractions.map((attraction) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={attraction._id}>
            <Card 
              sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                transition: 'transform 0.2s',
                '&:hover': { transform: 'translateY(-2px)' }
              }}
            >
              <CardMedia
                component="img"
                height="200"
                image={attraction.images?.[0] || '/placeholder-image.jpg'}
                alt={attraction.name}
                sx={{ objectFit: 'cover' }}
              />
              
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                    {attraction.name}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <StarIcon sx={{ color: '#ffc107', fontSize: 16 }} />
                    <Typography variant="body2">
                      {attraction.rating.toFixed(1)}
                    </Typography>
                  </Box>
                </Box>

                <Chip
                  label={attraction.category}
                  size="small"
                  sx={{ 
                    bgcolor: getCategoryColor(attraction.category),
                    color: 'white',
                    mb: 1
                  }}
                />

                <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                  {attraction.description?.substring(0, 80)}...
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                  <LocationIcon sx={{ fontSize: 14, color: '#64748b' }} />
                  <Typography variant="caption" color="textSecondary">
                    {attraction.address}
                  </Typography>
                </Box>

                {/* Status Indicators */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                  {attraction.isPublished && (
                    <Chip label="Published" size="small" color="success" variant="outlined" />
                  )}
                  {attraction.showInFeaturedRoutes && (
                    <Chip label="Featured" size="small" color="primary" variant="outlined" />
                  )}
                  {attraction.showInTrendingRoutes && (
                    <Chip label="Trending" size="small" color="secondary" variant="outlined" />
                  )}
                </Box>
              </CardContent>

              <CardActions sx={{ p: 2, pt: 0 }}>
                <IconButton 
                  size="small" 
                  onClick={() => navigate(`/attractions/view/${attraction._id}`)}
                  title="View Details"
                >
                  <VisibilityIcon />
                </IconButton>
                <IconButton 
                  size="small" 
                  onClick={() => navigate(`/attractions/edit/${attraction._id}`)}
                  title="Edit"
                >
                  <EditIcon />
                </IconButton>
                <IconButton 
                  size="small" 
                  onClick={() => handleTogglePublish(attraction)}
                  title={attraction.isPublished ? 'Unpublish' : 'Publish'}
                  color={attraction.isPublished ? 'success' : 'default'}
                >
                  {attraction.isPublished ? <PublishIcon /> : <UnpublishIcon />}
                </IconButton>
                <IconButton 
                  size="small" 
                  onClick={() => setDeleteDialog({ open: true, attraction })}
                  title="Delete"
                  color="error"
                >
                  <DeleteIcon />
                </IconButton>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {attractions.length === 0 && !loading && (
        <Paper sx={{ p: 4, textAlign: 'center', mt: 3 }}>
          <Typography variant="h6" color="textSecondary">
            No attractions found
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Start by adding your first tourist attraction
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/attractions/add')}
            sx={{ bgcolor: '#1e3a8a' }}
          >
            Add New Attraction
          </Button>
        </Paper>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, attraction: null })}
      >
        <DialogTitle>Delete Attraction</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{deleteDialog.attraction?.name}"? 
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, attraction: null })}>
            Cancel
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          bgcolor: '#1e3a8a',
          '&:hover': { bgcolor: '#1e40af' }
        }}
        onClick={() => navigate('/attractions/add')}
      >
        <AddIcon />
      </Fab>
    </Box>
  );
};

export default AttractionManagement;