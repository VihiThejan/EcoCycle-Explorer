// controllers/cyclingRouteController.js
import CyclingRouteModel from '../Models/CyclingRouteModel.js';

// Get all cycling routes
export const getAllCyclingRoutes = async (req, res) => {
    try {
      const cyclingRoutes = await CyclingRouteModel.find();
      res.status(200).json(cyclingRoutes);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  };
  
  // Get a single cycling route by ID
  export const getCyclingRouteById = async (req, res) => {
    try {
      const cyclingRoute = await CyclingRouteModel.findById(req.params.id);
      if (!cyclingRoute) {
        return res.status(404).json({ message: 'Cycling route not found' });
      }
      res.status(200).json(cyclingRoute);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  };
  
  // Create a new cycling route
  export const createCyclingRoute = async (req, res) => {
    const { routeName, terrainType, mainCitiesCovered, totalDistance, routeDescription } = req.body;
    
    try {
      const newCyclingRoute = new CyclingRouteModel({
        routeName,
        terrainType,
        mainCitiesCovered,
        totalDistance,
        routeDescription
      });
      
      const savedCyclingRoute = await newCyclingRoute.save();
      res.status(201).json(savedCyclingRoute);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  };
  
  // Update a cycling route
  export const updateCyclingRoute = async (req, res) => {
    try {
      const updatedCyclingRoute = await CyclingRouteModel.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );
      
      if (!updatedCyclingRoute) {
        return res.status(404).json({ message: 'Cycling route not found' });
      }
      
      res.status(200).json(updatedCyclingRoute);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  };
  
  // Delete a cycling route
  export const deleteCyclingRoute = async (req, res) => {
    try {
      const deletedCyclingRoute = await CyclingRouteModel.findByIdAndDelete(req.params.id);
      
      if (!deletedCyclingRoute) {
        return res.status(404).json({ message: 'Cycling route not found' });
      }
      
      res.status(200).json({ message: 'Cycling route deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  };
  