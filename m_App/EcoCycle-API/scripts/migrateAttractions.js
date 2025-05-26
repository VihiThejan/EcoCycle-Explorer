import mongoose from 'mongoose';
import AttractionModel from '../Models/AttractionModel.js';
import dotenv from 'dotenv';

dotenv.config();

const migrateAttractions = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all attractions without location field
    const attractions = await AttractionModel.find({
      $or: [
        { location: { $exists: false } },
        { location: null }
      ]
    });

    console.log(`Found ${attractions.length} attractions to migrate`);

    for (const attraction of attractions) {
      if (attraction.latitude && attraction.longitude) {
        attraction.location = {
          type: 'Point',
          coordinates: [attraction.longitude, attraction.latitude]
        };
        await attraction.save();
        console.log(`Migrated: ${attraction.name}`);
      }
    }

    console.log('Migration completed!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrateAttractions();