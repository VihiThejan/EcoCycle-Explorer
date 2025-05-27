import expressAsyncHandler from 'express-async-handler';
import SegmentModel from '../Models/SegmentModel.js';
import RideModel from '../Models/RideModel.js';
import mlService from '../services/mlService.js';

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

    console.log(`📍 Creating segment for ride ${ride_id}`);
    console.log(`📊 Features received:`, Object.keys(features));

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
    console.log(`✅ Segment saved to database: ${segment._id}`);

    // Update ride segment count and total distance
    await RideModel.findByIdAndUpdate(ride_id, {
      $inc: { 
        segment_count: 1,
        total_distance_meters: distance_meters
      }
    });

    // Trigger ML prediction asynchronously (don't wait for it)
    triggerMLPrediction(segment);

    res.status(201).json({
      message: 'Segment created successfully',
      segment_id: segment._id
    });
  } catch (error) {
    console.error('Error creating segment:', error);
    res.status(500).json({ message: 'Failed to create segment' });
  }
});

// @PUT("/segments/:segmentId/prediction")
export const updateSegmentPrediction = expressAsyncHandler(async (req, res) => {
  try {
    const { segmentId } = req.params;
    const { predicted_label, model_confidence } = req.body;

    if (!predicted_label || model_confidence === undefined) {
      return res.status(400).json({ 
        message: 'predicted_label and model_confidence are required' 
      });
    }

    const updatedSegment = await SegmentModel.findByIdAndUpdate(
      segmentId,
      {
        predicted_label,
        model_confidence: parseFloat(model_confidence)
      },
      { new: true }
    );

    if (!updatedSegment) {
      return res.status(404).json({ message: 'Segment not found' });
    }

    console.log(`✅ Segment ${segmentId} updated with prediction: ${predicted_label} (${model_confidence})`);

    res.status(200).json({
      message: 'Segment prediction updated successfully',
      segment: updatedSegment
    });
  } catch (error) {
    console.error('Error updating segment prediction:', error);
    res.status(500).json({ message: 'Failed to update segment prediction' });
  }
});

// @POST("/segments/batch-predict")
export const batchPredictSegments = expressAsyncHandler(async (req, res) => {
  try {
    const { segmentIds } = req.body;

    if (!segmentIds || !Array.isArray(segmentIds)) {
      return res.status(400).json({ message: 'segmentIds array is required' });
    }

    const segments = await SegmentModel.find({
      _id: { $in: segmentIds },
      predicted_label: null
    });

    const results = await Promise.allSettled(
      segments.map(segment => processSinglePrediction(segment))
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    res.status(200).json({
      message: 'Batch prediction completed',
      processed: segments.length,
      successful,
      failed
    });
  } catch (error) {
    console.error('Error in batch prediction:', error);
    res.status(500).json({ message: 'Batch prediction failed' });
  }
});

// @GET("/segments/unpredicted")
export const getUnpredictedSegments = expressAsyncHandler(async (req, res) => {
  try {
    const { limit = 100 } = req.query;
    
    const segments = await SegmentModel.find({
      predicted_label: null,
      features: { $exists: true, $ne: null }
    })
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

    res.status(200).json({
      segments,
      count: segments.length
    });
  } catch (error) {
    console.error('Error fetching unpredicted segments:', error);
    res.status(500).json({ message: 'Failed to fetch unpredicted segments' });
  }
});

// Helper function to trigger ML prediction asynchronously
async function triggerMLPrediction(segment) {
  try {
    console.log(`🚀 Triggering ML prediction for segment ${segment._id}`);
    
    // Add a small delay to ensure segment is saved
    setTimeout(async () => {
      try {
        await processSinglePrediction(segment);
      } catch (error) {
        console.error(`❌ Failed to process prediction for segment ${segment._id}:`, error);
      }
    }, 1000);
  } catch (error) {
    console.error('Error in async ML prediction:', error);
  }
}

// Helper function to process a single prediction
async function processSinglePrediction(segment) {
  try {
    console.log(`🔮 Processing prediction for segment ${segment._id}`);
    
    const prediction = await mlService.predictRoadCondition(segment);
    
    const updatedSegment = await SegmentModel.findByIdAndUpdate(segment._id, {
      predicted_label: prediction.predicted_label,
      model_confidence: prediction.model_confidence
    });

    console.log(`🎯 Prediction complete for segment ${segment._id}: ${prediction.predicted_label} (${prediction.model_confidence})`);
    
    return prediction;
  } catch (error) {
    console.error(`Failed to predict segment ${segment._id}:`, error);
    throw error;
  }
}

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
          predicted_segments: {
            $sum: { $cond: [{ $ne: ["$predicted_label", null] }, 1, 0] }
          },
          first_segment: { $min: '$timestamp_start' },
          last_segment: { $max: '$timestamp_end' }
        }
      }
    ]);

    // Get road condition distribution
    const conditionStats = await SegmentModel.aggregate([
      { 
        $match: { 
          user_id: userId, 
          predicted_label: { $ne: null } 
        } 
      },
      {
        $group: {
          _id: '$predicted_label',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      stats: stats[0] || {
        total_segments: 0,
        total_distance: 0,
        avg_distance: 0,
        predicted_segments: 0,
        first_segment: null,
        last_segment: null
      },
      road_conditions: conditionStats
    });
  } catch (error) {
    console.error('Error fetching segment stats:', error);
    res.status(500).json({ message: 'Failed to fetch segment stats' });
  }
});

// Add this new test endpoint
export const testMLPrediction = expressAsyncHandler(async (req, res) => {
  try {
    const { segmentId } = req.params;
    
    const segment = await SegmentModel.findById(segmentId);
    if (!segment) {
      return res.status(404).json({ message: 'Segment not found' });
    }

    if (!segment.features) {
      return res.status(400).json({ message: 'Segment has no features for prediction' });
    }

    console.log(`🧪 Testing ML prediction for segment ${segmentId}`);
    
    const prediction = await mlService.predictRoadCondition(segment);
    
    // Update the segment with prediction
    const updatedSegment = await SegmentModel.findByIdAndUpdate(
      segmentId,
      {
        predicted_label: prediction.predicted_label,
        model_confidence: prediction.model_confidence
      },
      { new: true }
    );

    res.status(200).json({
      message: 'ML prediction test successful',
      segment_id: segmentId,
      prediction: prediction,
      updated_segment: updatedSegment
    });
  } catch (error) {
    console.error('Error testing ML prediction:', error);
    res.status(500).json({ 
      message: 'ML prediction test failed', 
      error: error.message 
    });
  }
});