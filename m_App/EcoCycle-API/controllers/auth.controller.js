import bcrypt from 'bcryptjs';
import express from 'express';
import expressAsyncHandler from 'express-async-handler';
import speakeasy from 'speakeasy';
import { generateToken } from '../utils.js';

// Utils
import { sendEmail } from '../utils.js'

//Models 
import UserModel from '../Models/UserModel.js'

// @POST("/token")
export const generateTokenHandler = expressAsyncHandler(async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await UserModel.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (user.isVerifiedUser === false) {
      return res.status(400).json({ message: 'Please verify your account first' });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = generateToken(user);

    return res.status(200).json({
      token,
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        mobile: user.mobile,
        profile_pic: user.profile_pic
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
});

//Register User
export const registerUserHandler = expressAsyncHandler(async(req,res) => {
    const { firstName, middleName, lastName, mobile, email, password } = req.body;

    try{
      const secret = speakeasy.generateSecret();
      const token = speakeasy.totp({
        secret: secret.base32,
        encoding: 'base32',
        step: 60,
      });

      const db_user = await UserModel.findOne({
        $or: [{ email }, { mobile }],
      });

      if (db_user) {
        if (db_user.isVerifiedUser == true) {
          res.status(400).send({ message: 'User already Registered!' });
        } else if (db_user.mobile === mobile) {
          return res.status(400)
            .send({ message: 'Mobile Number Already Taken!' });
        } else {
          await sendEmail(email, 'TASKBEAR | OTP', `Your OTP is ${token}`);
          res.send({ status: 'SUCCESS', message: 'Verification OTP send' });
        }
        return;
      }
      const lastUser = await UserModel.findOne().sort({ createdAt: -1 });

      var userID = 1;
      if(lastUser){
        const lastUserID = parseInt(lastUser.userID.replace('U', ''), 10);
        userID = lastUserID + 1; 
      }
      const formattedUserID = `U${userID.toString().padStart(6, '0')}`;

      const hashPassword = await bcrypt.hash(password, 8);

      const user = new UserModel({
        userID : formattedUserID,
        firstName: firstName,
        middleName: middleName,
        lastName: lastName,
        email: email,
        mobile: mobile,
        password: hashPassword,
        twoFactorAuthSecret: secret.base32,
      });

      await user.save();

      await sendEmail(email, 'EcoCycle | OTP', `Your OTP is ${token}`);
      res.send({ status: 'SUCCESS', message: 'Verification OTP send' });

    }catch(error){
      return res.status(500).send({ message: error.message });
    }
});

export const sendOtpForVerification = expressAsyncHandler(async(req,res) => {
  const { email, otp } = req.body;
  
  try {
    const user = await UserModel.findOne({ email: email });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    var tokenValidates = speakeasy.totp.verify({
      secret: user.twoFactorAuthSecret,
      encoding: 'base32',
      token: otp,
      step: 60,
      window: 1,
    });
    
    if (tokenValidates) {
      const filter = { email: email };

      const updateDoc = {
        $set: {
          isVerifiedUser: true,
        },
      };

      await UserModel.updateOne(filter, updateDoc);

      res.status(200).send({ message: 'SUCCESS' });
    } else {
      res.status(400).send({ message: 'Otp code expired or invalid! ' });
    }
  } catch (error) {
    console.error('OTP verification error:', error);
    return res.status(500).json({ message: 'Server error during OTP verification' });
  }
});

export const resendOtpForVerification = expressAsyncHandler(async(req,res) => {
  const { email } = req.body;

  try {
    const user = await UserModel.findOne({ email });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const secret = speakeasy.generateSecret();

    const token = speakeasy.totp({
      secret: secret.base32,
      encoding: 'base32',
      step: 60,
    });

    const filter = { email: email };

    const updateDoc = {
      $set: {
        twoFactorAuthSecret: secret.base32,
      },
    };

    await UserModel.updateOne(filter, updateDoc);

    await sendEmail(email, 'EcoCycle | OTP', `Your OTP is ${token}`);
    return res.send({ message: 'SUCCESS' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return res.status(500).json({ message: 'Server error during OTP resend' });
  }
});
