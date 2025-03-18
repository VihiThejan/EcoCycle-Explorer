import Location from '../Models/Location.js';

export const getAllLocations = async (req, res) => {
  try {
    const locations = await Location.find();
    res.status(200).json(locations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching locations', error });
  }
};

export const addLocation = async (req, res) => {
  try {
    const { id, latitude, longitude, title, description, images } = req.body;
    const existingLocation = await Location.findOne({ id });
    if (existingLocation) {
      return res.status(400).json({ message: 'Location with this ID already exists' });
    }
    const newLocation = new Location({ id, latitude, longitude, title, description, images });
    await newLocation.save();
    res.status(201).json(newLocation);
  } catch (error) {
    res.status(500).json({ message: 'Error adding location', error });
  }
};

export const deleteLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedLocation = await Location.findOneAndDelete({ id });
    
    if (!deletedLocation) {
      return res.status(404).json({ message: 'Location not found' });
    }
    
    res.status(200).json({ message: 'Location deleted successfully', deletedLocation });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting location', error });
  }
};