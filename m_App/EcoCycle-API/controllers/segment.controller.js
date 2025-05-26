import expressAsyncHandler from 'express-async-handler';
import SegmentModel from '../Models/SegmentModel.js';
import RideModel from '../Models/RideModel.js';

// @POST("/segments")
export const createSegment = expressAsyncHandler(async (req, res) => {
  try {
    const {
      user_id,
      device_id,
      ride_id,
      timestamp_start,
      timestamp_end,
      start_location,
      end_location,
      distance_meters,
      features
    } = req.body;

    // Validate required fields
    if (!user_id || !device_id || !ride_id || !timestamp_start || !timestamp_end || 
        !start_location || !end_location || !distance_meters || !features) {
      return res.status(400).json({ 
        message: 'Missing required fields for segment creation' 
      });
    }

    // Create the segment
    const segment = new SegmentModel({
      user_id,
      device_id,
      ride_id,
      timestamp_start: new Date(timestamp_start),
      timestamp_end: new Date(timestamp_end),
      start_location,
      end_location,
      distance_meters,
      features
    });

    await segment.save();

    // Update ride segment count and total distance
    await RideModel.findByIdAndUpdate(ride_id, {
      $inc: { 
        segment_count: 1,
        total_distance_meters: distance_meters
      }
    });

    res.status(201).json({
      message: 'Segment created successfully',
      segment_id: segment._id
    });
  } catch (error) {
    console.error('Error creating segment:', error);
    res.status(500).json({ message: 'Failed to create segment' });
  }
});

// @GET("/segments/ride/:rideId")
export const getSegmentsByRide = expressAsyncHandler(async (req, res) => {
  try {
    const { rideId } = req.params;
    
    const segments = await SegmentModel.find({ ride_id: rideId })
      .sort({ timestamp_start: 1 });

    res.status(200).json({
      segments,
      count: segments.length
    });
  } catch (error) {
    console.error('Error fetching segments by ride:', error);
    res.status(500).json({ message: 'Failed to fetch segments' });
  }
});

// @GET("/segments/user/:userId")
export const getSegmentsByUser = expressAsyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 100, skip = 0 } = req.query;
    
    const segments = await SegmentModel.find({ user_id: userId })
      .sort({ timestamp_start: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await SegmentModel.countDocuments({ user_id: userId });

    res.status(200).json({
      segments,
      total,
      count: segments.length
    });
  } catch (error) {
    console.error('Error fetching segments by user:', error);
    res.status(500).json({ message: 'Failed to fetch segments' });
  }
});

// @GET("/segments/stats/:userId")
export const getUserSegmentStats = expressAsyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    
    const stats = await SegmentModel.aggregate([
      { $match: { user_id: userId } },
      {
        $group: {
          _id: null,
          total_segments: { $sum: 1 },
          total_distance: { $sum: '$distance_meters' },
          avg_distance: { $avg: '$distance_meters' },
          first_segment: { $min: '$timestamp_start' },
          last_segment: { $max: '$timestamp_end' }
        }
      }
    ]);

    res.status(200).json({
      stats: stats[0] || {
        total_segments: 0,
        total_distance: 0,
        avg_distance: 0,
        first_segment: null,
        last_segment: null
      }
    });
  } catch (error) {
    console.error('Error fetching segment stats:', error);
    res.status(500).json({ message: 'Failed to fetch segment stats' });
  }
});