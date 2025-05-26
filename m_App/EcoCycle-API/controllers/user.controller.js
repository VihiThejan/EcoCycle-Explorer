import express from 'express';
import bcrypt from 'bcryptjs';
import expressAsyncHandler from 'express-async-handler';

//Models 
import UserModel from '../Models/UserModel.js'
import UserRole from '../enums/UserRole.js';

const router = express.Router();

// @GET("/")
export const getUserDetails = expressAsyncHandler(async (req, res) => {
  const user = await UserModel.findOne({ _id: req.user.id },
    'firstName lastName mobile email profile_pic cover_pic bio roleId isVendor createdAt userType nationality',
  );

  if(!user){
    return res.status(404).send({ message: 'User Not Found.'});
  }
  return res.send(user);
});

export const editUserDetails = expressAsyncHandler(async (req, res) => {
  const { firstName, middleName, lastName, mobile, bio } = req.body;

  const user = await UserModel.findOneAndUpdate({ _id: req.user.id }, { 
    $set: {
      firstName,
      middleName, 
      lastName,
      mobile,
      bio
    }
  });
  
  if(!user){
    return res.status(404).send({ message: 'User Not Found.'});
  }
  return res.send({ message: 'Profile updated successfully.'});
});

export const updateProfilePicturAndCover = expressAsyncHandler(async(req,res) => {
  const { profile_pic, cover_pic } = req.body;
  try{
    const updateData = {};
    
    // Only update fields that are provided
    if (profile_pic !== undefined) {
      updateData.profile_pic = profile_pic;
    }
    
    if (cover_pic !== undefined) {
      updateData.cover_pic = cover_pic;
    }

    const user = await UserModel.findOneAndUpdate(
      { _id: req.user.id },
      { $set: updateData },
      { new: true }
    );
    
    if(!user){
      return res.status(404).send({ message: 'User Not Found.'});
    }
    return res.send({ 
      message: 'Images updated successfully.',
      profile_pic: user.profile_pic,
      cover_pic: user.cover_pic
    });
  }catch(error){
    return res.status(500).send({ message: error.message });
  }
});

// New endpoint to get user stats
export const getUserStats = expressAsyncHandler(async (req, res) => {
  try {
    // For now, return mock data. In a real app, you'd calculate from actual trip data
    const stats = {
      totalTrips: Math.floor(Math.random() * 50) + 5,
      totalDistance: Math.floor(Math.random() * 500) + 50,
      totalBadges: Math.floor(Math.random() * 10) + 1,
    };
    
    res.send(stats);
  } catch (error) {
    return res.status(500).send({ message: error.message });
  }
});
