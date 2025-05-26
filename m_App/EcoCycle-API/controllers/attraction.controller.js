import expressAsyncHandler from 'express-async-handler';
import AttractionModel from '../Models/AttractionModel.js';
import mongoose from 'mongoose';

// @GET("/attractions")
export const getAllAttractions = expressAsyncHandler(async (req, res) => {
  try {
    const { page = 1, limit = 10, category, isPublished, search } = req.query;
    
    const query = {};
    
    if (category) query.category = category;
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } }
      ];
    }

    const attractions = await AttractionModel.find(query)
      .populate('createdBy', 'name email')
      .populate('lastModifiedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await AttractionModel.countDocuments(query);

    res.status(200).json({
      attractions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error in getAllAttractions:', error);
    res.status(500).json({ message: error.message });
  }
});

// @GET("/attractions/mobile") - For mobile app (only published)
export const getPublishedAttractions = expressAsyncHandler(async (req, res) => {
  try {
    const { featured, trending, category, latitude, longitude, radius = 50 } = req.query;
    
    const query = { isPublished: true };
    
    if (featured === 'true') query.showInFeaturedRoutes = true;
    if (trending === 'true') query.showInTrendingRoutes = true;
    if (category) query.category = category;

    let attractions;

    // If location provided, find nearby attractions using aggregation
    if (latitude && longitude) {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      const radiusInMeters = parseFloat(radius) * 1000; // Convert km to meters
      
      console.log(`Searching near: ${lat}, ${lng} within ${radiusInMeters}m`);
      
      try {
        attractions = await AttractionModel.aggregate([
          {
            $geoNear: {
              near: { type: "Point", coordinates: [lng, lat] },
              distanceField: "distance",
              maxDistance: radiusInMeters,
              spherical: true,
              query: query
            }
          },
          { $sort: { distance: 1 } },
          { $limit: 50 }
        ]);
      } catch (geoError) {
        console.log('GeoNear failed, falling back to regular query:', geoError.message);
        // Fallback to regular query if geospatial fails
        attractions = await AttractionModel.find(query)
          .sort({ rating: -1, visitCount: -1 })
          .limit(50);
      }
    } else {
      attractions = await AttractionModel.find(query)
        .sort({ rating: -1, visitCount: -1 })
        .limit(50);
    }

    console.log(`Found ${attractions.length} attractions`);
    res.status(200).json({ attractions });
  } catch (error) {
    console.error('Error in getPublishedAttractions:', error);
    res.status(500).json({ 
      message: 'Failed to fetch attractions', 
      error: error.message,
      attractions: [] // Return empty array on error
    });
  }
});

// @POST("/attractions")
export const createAttraction = expressAsyncHandler(async (req, res) => {
  try {
    const attractionData = {
      ...req.body,
      createdBy: req.user.id,
      lastModifiedBy: req.user.id
    };

    const attraction = new AttractionModel(attractionData);
    await attraction.save();

    const populatedAttraction = await AttractionModel.findById(attraction._id)
      .populate('createdBy', 'name email')
      .populate('lastModifiedBy', 'name email');

    res.status(201).json({ 
      message: 'Attraction created successfully', 
      attraction: populatedAttraction 
    });
  } catch (error) {
    console.error('Error in createAttraction:', error);
    res.status(500).json({ message: error.message });
  }
});

// @GET("/attractions/:id")
export const getAttractionById = expressAsyncHandler(async (req, res) => {
  try {
    const attraction = await AttractionModel.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('lastModifiedBy', 'name email');

    if (!attraction) {
      return res.status(404).json({ message: 'Attraction not found' });
    }

    res.status(200).json({ attraction });
  } catch (error) {
    console.error('Error in getAttractionById:', error);
    res.status(500).json({ message: error.message });
  }
});

// @PUT("/attractions/:id")
export const updateAttraction = expressAsyncHandler(async (req, res) => {
  try {
    const updateData = {
      ...req.body,
      lastModifiedBy: req.user.id
    };

    const attraction = await AttractionModel.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email')
     .populate('lastModifiedBy', 'name email');

    if (!attraction) {
      return res.status(404).json({ message: 'Attraction not found' });
    }

    res.status(200).json({ 
      message: 'Attraction updated successfully', 
      attraction 
    });
  } catch (error) {
    console.error('Error in updateAttraction:', error);
    res.status(500).json({ message: error.message });
  }
});

// @DELETE("/attractions/:id")
export const deleteAttraction = expressAsyncHandler(async (req, res) => {
  try {
    const attraction = await AttractionModel.findByIdAndDelete(req.params.id);

    if (!attraction) {
      return res.status(404).json({ message: 'Attraction not found' });
    }

    res.status(200).json({ message: 'Attraction deleted successfully' });
  } catch (error) {
    console.error('Error in deleteAttraction:', error);
    res.status(500).json({ message: error.message });
  }
});

// @PATCH("/attractions/:id/publish")
export const togglePublishStatus = expressAsyncHandler(async (req, res) => {
  try {
    const { isPublished } = req.body;
    
    const attraction = await AttractionModel.findByIdAndUpdate(
      req.params.id,
      { 
        isPublished,
        lastModifiedBy: req.user.id
      },
      { new: true }
    );

    if (!attraction) {
      return res.status(404).json({ message: 'Attraction not found' });
    }

    res.status(200).json({ 
      message: `Attraction ${isPublished ? 'published' : 'unpublished'} successfully`, 
      attraction 
    });
  } catch (error) {
    console.error('Error in togglePublishStatus:', error);
    res.status(500).json({ message: error.message });
  }
});

// @GET("/attractions/stats")
export const getAttractionStats = expressAsyncHandler(async (req, res) => {
  try {
    const stats = await AttractionModel.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          published: { $sum: { $cond: ['$isPublished', 1, 0] } },
          featured: { $sum: { $cond: ['$showInFeaturedRoutes', 1, 0] } },
          trending: { $sum: { $cond: ['$showInTrendingRoutes', 1, 0] } }
        }
      }
    ]);

    const categoryStats = await AttractionModel.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.status(200).json({
      stats: stats[0] || { total: 0, published: 0, featured: 0, trending: 0 },
      categoryStats
    });
  } catch (error) {
    console.error('Error in getAttractionStats:', error);
    res.status(500).json({ message: error.message });
  }
});