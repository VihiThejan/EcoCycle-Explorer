import expressAsyncHandler from 'express-async-handler';
import RideModel from '../Models/RideModel.js';
import SegmentModel from '../Models/SegmentModel.js';

// @POST("/rides")
export const createRide = expressAsyncHandler(async (req, res) => {
  try {
    const {
      ride_id,
      user_id,
      device_id,
      start_location,
      destination
    } = req.body;

    // Validate required fields
    if (!ride_id || !user_id || !device_id || !start_location) {
      return res.status(400).json({ 
        message: 'Missing required fields for ride creation' 
      });
    }

    // Create the ride
    const ride = new RideModel({
      _id: ride_id,
      user_id,
      device_id,
      start_time: new Date(),
      start_location,
      destination: destination || null
    });

    await ride.save();

    res.status(201).json({
      message: 'Ride created successfully',
      ride
    });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(500).json({ message: 'Failed to create ride' });
  }
});

// @PUT("/rides/:rideId/complete")
export const completeRide = expressAsyncHandler(async (req, res) => {
  try {
    const { rideId } = req.params;
    
    const ride = await RideModel.findByIdAndUpdate(
      rideId,
      {
        end_time: new Date(),
        ride_status: 'completed'
      },
      { new: true }
    );

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    res.status(200).json({
      message: 'Ride completed successfully',
      ride
    });
  } catch (error) {
    console.error('Error completing ride:', error);
    res.status(500).json({ message: 'Failed to complete ride' });
  }
});

// @GET("/rides/user/:userId")
export const getUserRides = expressAsyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20, skip = 0, status } = req.query;
    
    const query = { user_id: userId };
    if (status) {
      query.ride_status = status;
    }
    
    const rides = await RideModel.find(query)
      .sort({ start_time: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await RideModel.countDocuments(query);

    res.status(200).json({
      rides,
      total,
      count: rides.length
    });
  } catch (error) {
    console.error('Error fetching user rides:', error);
    res.status(500).json({ message: 'Failed to fetch rides' });
  }
});

// @GET("/rides/:rideId")
export const getRideById = expressAsyncHandler(async (req, res) => {
  try {
    const { rideId } = req.params;
    
    const ride = await RideModel.findById(rideId);
    
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    res.status(200).json({ ride });
  } catch (error) {
    console.error('Error fetching ride:', error);
    res.status(500).json({ message: 'Failed to fetch ride' });
  }
});