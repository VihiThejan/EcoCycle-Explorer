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
        'firstName lastName mobile email profile_pic roleId isVendor createdAt',
      );

      if(!user){
        return res.status(404).send({ message: 'User Not Found.'});
      }
      return res.send(user);
});

export const editUserDetails = expressAsyncHandler(async (req, res) => {

  const { firstName, middleName, lastName, mobile } = req.body;

  const user = await UserModel.findOneAndUpdate({ _id: req.user.id },{ $set: {
    firstName,
    middleName, 
    lastName,
    mobile
  }});
  
  if(!user){
    return res.status(404).send({ message: 'User Not Found.'});
  }
  return res.send({ message: 'Update Successfull.'});
});

export const updateProfilePicturAndCover = expressAsyncHandler(async(req,res) => {
  const { profile_pic, cover_pic } = req.body;
  try{

    const user = await UserModel.findOneAndUpdate({ _id: req.user.id },{ $set: {
      profile_pic, 
      cover_pic
    }});
    
    if(!user){
      return res.status(404).send({ message: 'User Not Found.'});
    }
    return res.send({ message: 'Update Successfull.'});
  }catch(error){
    return res.status(500).send({ message: error.message });
  }
});



