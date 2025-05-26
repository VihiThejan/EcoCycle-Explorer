import express from 'express';
import bcrypt from 'bcryptjs';
import expressAsyncHandler from 'express-async-handler';
import jwt from 'jsonwebtoken';

// Models
import StaffModel from '../Models/StaffModel.js';

const router = express.Router();

// Check if superadmin exists
export const checkSuperAdminExists = expressAsyncHandler(async (req, res) => {
  try {
    const superadmin = await StaffModel.findOne({ role: 'superadmin' });
    res.status(200).json({ exists: !!superadmin });
  } catch (error) {
    res.status(500).json({ message: 'Error checking superadmin existence' });
  }
});

// Create superadmin (only if none exists)
export const createSuperAdmin = expressAsyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  
  try {
    // Check if superadmin already exists
    const existingSuperAdmin = await StaffModel.findOne({ role: 'superadmin' });
    if (existingSuperAdmin) {
      return res.status(400).json({ message: 'Superadmin already exists' });
    }

    // Check if email already exists
    const existingStaff = await StaffModel.findOne({ email });
    if (existingStaff) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const superAdmin = new StaffModel({ 
      name, 
      employeeType: 'superadmin', 
      email, 
      password: hashedPassword,
      role: 'superadmin'
    });
    
    await superAdmin.save();
    res.status(201).json({ message: 'Superadmin created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating superadmin', error: error.message });
  }
});

// Sign-up (updated to include role)
export const signUp = expressAsyncHandler(async (req, res) => {
  const { name, employeeType, email, password, role = 'admin' } = req.body;
  
  try {
    // Check if email already exists
    const existingStaff = await StaffModel.findOne({ email });
    if (existingStaff) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newStaff = new StaffModel({ 
      name, 
      employeeType, 
      email, 
      password: hashedPassword,
      role: role 
    });
    
    await newStaff.save();
    res.status(201).json({ message: 'Staff created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating staff', error: error.message });
  }
});

// Sign-in (updated to return role info)
export const signIn = expressAsyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const staff = await StaffModel.findOne({ email, isActive: true });
    if (!staff) {
      return res.status(404).json({ message: 'Staff not found or inactive' });
    }
    
    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { 
        id: staff._id, 
        email: staff.email,
        role: staff.role,
        employeeType: staff.employeeType 
      }, 
      process.env.JWT_SECRET || 'your_jwt_secret', 
      { expiresIn: '24h' }
    );
    
    res.status(200).json({ 
      token,
      user: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        employeeType: staff.employeeType
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error during login', error: error.message });
  }
});

// Edit staff
export const editStaff = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  try {
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }
    
    const updatedStaff = await StaffModel.findByIdAndUpdate(id, updates, { new: true });
    if (!updatedStaff) {
      return res.status(404).json({ message: 'Staff not found' });
    }
    
    res.status(200).json(updatedStaff);
  } catch (error) {
    res.status(500).json({ message: 'Error updating staff', error: error.message });
  }
});

// Delete staff
export const deleteStaff = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  
  try {
    const staff = await StaffModel.findById(id);
    if (!staff) {
      return res.status(404).json({ message: 'Staff not found' });
    }
    
    // Prevent deletion of superadmin
    if (staff.role === 'superadmin') {
      return res.status(403).json({ message: 'Cannot delete superadmin' });
    }
    
    await StaffModel.findByIdAndDelete(id);
    res.status(200).json({ message: 'Staff deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting staff', error: error.message });
  }
});

export default router;